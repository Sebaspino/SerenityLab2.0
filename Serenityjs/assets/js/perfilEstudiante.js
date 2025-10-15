document.addEventListener('DOMContentLoaded', function() {
            const psicologoSelect = document.getElementById('psicologo-select');
            const fechasDisponibles = document.getElementById('fechas-disponibles');
            const fechasSelect = document.getElementById('fechas-select');
            const fechaHoraCita = document.getElementById('fecha-hora-cita');
            const form = document.getElementById('citaForm');
            const errorMessage = document.getElementById('errorMessage');
            const successMessage = document.getElementById('successMessage');

            // Migración: si existe el formato antiguo (array en 'fechasDisponibles') pero no
            // el nuevo objeto 'fechasDisponiblesByPsicologo', mover las fechas antiguas a
            // 'default-psicologo' para evitar mostrar todas las fechas en cada perfil.
            (function migrateOldFormat() {
                try {
                    const old = JSON.parse(localStorage.getItem('fechasDisponibles'));
                    const hasNew = !!localStorage.getItem('fechasDisponiblesByPsicologo');
                    if (old && Array.isArray(old) && !hasNew) {
                        const migrated = { 'default-psicologo': old };
                        localStorage.setItem('fechasDisponiblesByPsicologo', JSON.stringify(migrated));
                        localStorage.removeItem('fechasDisponibles');
                        console.info('Migrated fechasDisponibles -> fechasDisponiblesByPsicologo.default-psicologo');
                    }
                } catch (e) {
                    console.warn('Error migrating old fechas format:', e);
                }
            })();

            // Manejar cambio de psicólogo
            psicologoSelect.addEventListener('change', function() {
                // Cuando se seleccione un psicólogo, leer sólo las fechas asociadas a ese psicólogo
                // Soporta el nuevo formato en 'fechasDisponiblesByPsicologo' (objeto por id de psicólogo).
                // Si el proyecto todavía tiene la clave antigua 'fechasDisponibles' se usa como fallback
                // para mantener compatibilidad.
                const psicologoId = this.value;
                if (psicologoId) {
                    const all = JSON.parse(localStorage.getItem('fechasDisponiblesByPsicologo')) || {};
                    // Soporte para migración: si no existe el nuevo key, intenta leer el formato antiguo
                    let fechasGuardadas = [];
                    if (Object.keys(all).length > 0) {
                        fechasGuardadas = Array.isArray(all[psicologoId]) ? all[psicologoId] : [];
                    } else {
                        fechasGuardadas = JSON.parse(localStorage.getItem('fechasDisponibles')) || [];
                    }

                    if (fechasGuardadas.length > 0) {
                        fechasSelect.innerHTML = '<option value="">-- Selecciona una fecha disponible --</option>';
                        fechasGuardadas.forEach(fecha => {
                            const option = document.createElement('option');
                            option.value = fecha;
                            option.textContent = new Date(fecha).toLocaleString();
                            fechasSelect.appendChild(option);
                        });
                        fechasDisponibles.style.display = 'block';
                        fechaHoraCita.style.display = 'none';
                        errorMessage.textContent = '';
                    } else {
                        errorMessage.textContent = 'No hay citas disponibles con este psicólogo';
                        fechasDisponibles.style.display = 'none';
                        fechaHoraCita.style.display = 'none';
                    }
                } else {
                    fechasDisponibles.style.display = 'none';
                    fechaHoraCita.style.display = 'block';
                    errorMessage.textContent = '';
                }
            });

            // Manejar envío del formulario
            form.addEventListener('submit', function(e) {
                e.preventDefault();
                
                if (!psicologoSelect.value) {
                    mostrarError('Por favor seleccione un psicólogo');
                    return;
                }

                let fechaSeleccionada;
                const psicologoId = psicologoSelect.value;
                if (psicologoId) {
                    fechaSeleccionada = fechasSelect.value;
                    if (!fechaSeleccionada) {
                        mostrarError('Por favor seleccione una fecha disponible');
                        return;
                    }
                    // Eliminar sólo de las fechas del psicólogo seleccionado
                    const all = JSON.parse(localStorage.getItem('fechasDisponiblesByPsicologo')) || {};
                    if (all[psicologoId] && Array.isArray(all[psicologoId])) {
                        const nuevas = all[psicologoId].filter(f => f !== fechaSeleccionada);
                        all[psicologoId] = nuevas;
                        localStorage.setItem('fechasDisponiblesByPsicologo', JSON.stringify(all));
                    } else {
                        // Compatibilidad: si no existe el nuevo formato, actualizar la lista antigua general
                        const fechasGuardadas = JSON.parse(localStorage.getItem('fechasDisponibles')) || [];
                        const nuevasFechas = fechasGuardadas.filter(f => f !== fechaSeleccionada);
                        localStorage.setItem('fechasDisponibles', JSON.stringify(nuevasFechas));
                    }

                    // Guardar la cita en la lista de citas por psicólogo
                    try {
                        const citasAll = JSON.parse(localStorage.getItem('citasByPsicologo')) || {};
                        const citas = Array.isArray(citasAll[psicologoId]) ? citasAll[psicologoId] : [];
                        // Obtener nombre del estudiante desde la tarjeta de perfil en la página
                        let estudianteNombre = 'Estudiante desconocido';
                        try {
                            const nombreEl = document.querySelector('.tarjeta-perfil .info h2');
                            if (nombreEl && nombreEl.textContent.trim()) estudianteNombre = nombreEl.textContent.trim();
                        } catch (e) { /* ignore */ }

                        citas.push({ estudiante: estudianteNombre, fecha: fechaSeleccionada, completada: false });
                        citasAll[psicologoId] = citas;
                        localStorage.setItem('citasByPsicologo', JSON.stringify(citasAll));
                    } catch (e) {
                        console.warn('No se pudo guardar la cita en localStorage', e);
                    }
                } else {
                    fechaSeleccionada = fechaHoraCita.value;
                    if (!fechaSeleccionada) {
                        mostrarError('Por favor seleccione una fecha para la cita');
                        return;
                    }
                }

                mostrarExito('¡Cita agendada con éxito!');
                form.reset();
                fechasDisponibles.style.display = 'none';
                fechaHoraCita.style.display = 'block';
            });

            function mostrarError(mensaje) {
                errorMessage.textContent = mensaje;
                successMessage.textContent = '';
                setTimeout(() => errorMessage.textContent = '', 3000);
            }

            function mostrarExito(mensaje) {
                successMessage.textContent = mensaje;
                errorMessage.textContent = '';
                setTimeout(() => successMessage.textContent = '', 3000);
            }
        });