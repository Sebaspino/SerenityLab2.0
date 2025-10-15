document.addEventListener('DOMContentLoaded', function() {
        const form = document.getElementById('disponibilidadForm');
        const fechaHoraInput = document.getElementById('fecha-hora');
        const errorMessage = document.getElementById('errorMessage');
        const successMessage = document.getElementById('successMessage');

        form.addEventListener('submit', function(e) {
            e.preventDefault();
            
            const fechaSeleccionada = fechaHoraInput.value;
            
            // Validación de fecha
            if (!fechaSeleccionada) {
                mostrarError('Por favor seleccione una fecha y hora');
                return;
            }

            // Validar que la fecha sea futura
            const fechaActual = new Date();
            const fechaElegida = new Date(fechaSeleccionada);
            
            if (fechaElegida <= fechaActual) {
                mostrarError('La fecha debe ser posterior a la actual');
                return;
            }

                // Guardar fecha en localStorage asociada al psicólogo (por id)
                // Se espera que la página tenga un input oculto o un atributo con el id del psicólogo, por ejemplo
                // <input type="hidden" id="psicologo-id" value="lorenzo-saenz">
                const psicologoIdEl = document.getElementById('psicologo-id');
                const psicologoId = psicologoIdEl ? psicologoIdEl.value : 'default-psicologo';
                guardarFecha(psicologoId, fechaSeleccionada);
            
            // Limpiar formulario y mostrar mensaje de éxito
            form.reset();
            mostrarExito('Fecha guardada correctamente');
        });

    // Nuevo formato: objeto en localStorage bajo la clave 'fechasDisponiblesByPsicologo'
    // Ejemplo:
    // {
    //   "lorenzo-saenz": ["2025-10-15T14:00", "2025-10-16T09:00"],
    //   "alexandra-orellana": ["2025-10-17T11:00"]
    // }
    // Esto permite asociar las fechas a cada psicólogo y evitar mostrar todas las fechas a la vez.
    // Migración: si existía la clave antigua 'fechasDisponibles' (array plano), las movemos
    // a 'default-psicologo' para conservar los datos. Puedes limpiar o migrar manualmente
    // los valores después si lo deseas.
        function guardarFecha(psicologoId, fecha) {
            // Migrar formato antiguo si existe
            const old = JSON.parse(localStorage.getItem('fechasDisponibles'));
            if (old && !localStorage.getItem('fechasDisponiblesByPsicologo')) {
                const migrated = {};
                // Colocar todas las fechas antiguas en la clave 'default-psicologo'
                migrated['default-psicologo'] = old;
                localStorage.setItem('fechasDisponiblesByPsicologo', JSON.stringify(migrated));
                localStorage.removeItem('fechasDisponibles');
            }

            const all = JSON.parse(localStorage.getItem('fechasDisponiblesByPsicologo')) || {};
            const fechas = Array.isArray(all[psicologoId]) ? all[psicologoId] : [];
            if (!fechas.includes(fecha)) {
                fechas.push(fecha);
                all[psicologoId] = fechas;
                localStorage.setItem('fechasDisponiblesByPsicologo', JSON.stringify(all));
            }
        }

        function mostrarError(mensaje) {
            errorMessage.textContent = mensaje;
            successMessage.textContent = '';
            setTimeout(() => {
                errorMessage.textContent = '';
            }, 3000);
        }

        function mostrarExito(mensaje) {
            successMessage.textContent = mensaje;
            errorMessage.textContent = '';
            setTimeout(() => {
                successMessage.textContent = '';
            }, 3000);
        }
        
        // Renderizar citas guardadas para este psicólogo
        function renderizarCitas() {
            try {
                const psicologoIdEl = document.getElementById('psicologo-id');
                const psicologoId = psicologoIdEl ? psicologoIdEl.value : 'default-psicologo';
                const citasAll = JSON.parse(localStorage.getItem('citasByPsicologo')) || {};
                const citas = Array.isArray(citasAll[psicologoId]) ? citasAll[psicologoId] : [];
                // Llenar select con citas (si existe)
                const select = document.getElementById('citas-select');
                if (!select) return;
                // limpiar opciones y dejar la opción por defecto
                select.innerHTML = '<option value="">-- Selecciona una cita --</option>';
                if (citas.length === 0) {
                    const opt = document.createElement('option');
                    opt.value = '';
                    opt.textContent = 'No hay citas agendadas';
                    opt.disabled = true;
                    select.appendChild(opt);
                    return;
                }

                citas.forEach((c, idx) => {
                    const fechaLegible = new Date(c.fecha).toLocaleString();
                    const option = document.createElement('option');
                    option.value = String(idx);
                    option.textContent = `${c.estudiante} — ${fechaLegible}` + (c.completada ? ' (completada)' : '');
                    select.appendChild(option);
                });

                // Mostrar debug info
                try {
                    const debug = document.getElementById('debug-citas');
                    if (debug) {
                        const fechasAll = JSON.parse(localStorage.getItem('fechasDisponiblesByPsicologo')) || {};
                        const citasAll2 = JSON.parse(localStorage.getItem('citasByPsicologo')) || {};
                        const out = {
                            psicologoId,
                            fechasDisponibles: fechasAll[psicologoId] || [],
                            citas: citasAll2[psicologoId] || []
                        };
                        debug.textContent = JSON.stringify(out, null, 2);
                    }
                } catch (e) { /* ignore */ }
            } catch (e) {
                console.warn('Error renderizando citas:', e);
            }
        }

        // Marcar/Desmarcar como completada una cita por índice para este psicólogo
        function toggleCompletada(idx) {
            try {
                const psicologoIdEl = document.getElementById('psicologo-id');
                const psicologoId = psicologoIdEl ? psicologoIdEl.value : 'default-psicologo';
                const citasAll = JSON.parse(localStorage.getItem('citasByPsicologo')) || {};
                const citas = Array.isArray(citasAll[psicologoId]) ? citasAll[psicologoId] : [];
                if (idx < 0 || idx >= citas.length) return;
                citas[idx].completada = !citas[idx].completada;
                citasAll[psicologoId] = citas;
                localStorage.setItem('citasByPsicologo', JSON.stringify(citasAll));
                renderizarCitas();
            } catch (e) {
                console.warn('Error toggling completada:', e);
            }
        }

        // Botón externo para eliminar la cita seleccionada (marcada como completada)
        const btnEliminar = document.getElementById('btn-eliminar-cita');
        function showInlineMessage(btn, text, isError) {
            const container = btn.parentNode; // .citas-dropdown
            // si ya existe un mensaje justo después del contenedor, reutilizarlo
            let msg = null;
            const next = container.nextElementSibling;
            if (next && next.classList && next.classList.contains('msg-cita')) {
                msg = next;
            } else {
                msg = document.createElement('div');
                msg.className = 'msg-cita';
                // insertar después del contenedor para que quede debajo
                container.parentNode.insertBefore(msg, container.nextSibling);
            }
            msg.textContent = text;
            if (isError) {
                msg.classList.add('error');
            } else {
                msg.classList.remove('error');
            }
            // auto-hide after 3s
            clearTimeout(msg._timeoutId);
            msg._timeoutId = setTimeout(() => { msg.textContent = ''; }, 3000);
        }

        if (btnEliminar) {
            btnEliminar.addEventListener('click', function () {
                // evitar procesar clicks dobles
                if (btnEliminar._processing) return;
                btnEliminar._processing = true;
                btnEliminar.disabled = true;
                // limpiar mensaje previo (buscamos mensaje hermano después del contenedor)
                const container = btnEliminar.parentNode; // .citas-dropdown
                const prevMsg = (container.nextElementSibling && container.nextElementSibling.classList && container.nextElementSibling.classList.contains('msg-cita')) ? container.nextElementSibling : null;
                if (prevMsg) prevMsg.textContent = '';
                try {
                    const select = document.getElementById('citas-select');
                    if (!select) return;
                    const idxStr = select.value;
                    if (!idxStr) {
                        // No mostrar mensaje de error: simplemente no hacer nada si no hay selección
                        btnEliminar._processing = false;
                        btnEliminar.disabled = false;
                        return;
                    }
                    const idx = parseInt(idxStr, 10);
                    const psicologoIdEl = document.getElementById('psicologo-id');
                    const psicologoId = psicologoIdEl ? psicologoIdEl.value : 'default-psicologo';
                    const citasAll = JSON.parse(localStorage.getItem('citasByPsicologo')) || {};
                    const citas = Array.isArray(citasAll[psicologoId]) ? citasAll[psicologoId] : [];
                    if (idx < 0 || idx >= citas.length) {
                        btnEliminar._processing = false;
                        btnEliminar.disabled = false;
                        return;
                    }
                    // eliminar la cita seleccionada sin confirmación
                    citas.splice(idx, 1);
                    citasAll[psicologoId] = citas;
                    localStorage.setItem('citasByPsicologo', JSON.stringify(citasAll));
                    // mostrar mensaje primero (para que el usuario lo vea inmediatamente)
                    showInlineMessage(btnEliminar, 'Cita completada', false);
                    // luego refrescar la lista
                    renderizarCitas();
                } catch (e) {
                    console.warn('Error eliminando cita seleccionada:', e);
                } finally {
                    btnEliminar._processing = false;
                    btnEliminar.disabled = false;
                }
            });
        }

        // Llamar render al cargar la página (la función ya está dentro del handler)
        renderizarCitas();
    });