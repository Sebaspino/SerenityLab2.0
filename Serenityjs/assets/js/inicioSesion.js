document.addEventListener('DOMContentLoaded', function() {
            // Credenciales quemadas
            const USERS = {
                estudiante: {
                    username: 'estudiante123',
                    password: 'estudiante456',
                    redirect: 'perfilEstudiante.html'
                },
                psicologo1: {
                    username: 'psicologo1',
                    password: 'psicologo456',
                    redirect: 'perfilPsicologo1.html'
                },
                psicologo2: {
                    username: 'psicologo2',
                    password: 'psicologo456',
                    redirect: 'perfilPsicologo2.html'
                },
                psicologo3: {
                    username: 'psicologo3',
                    password: 'psicologo456',
                    redirect: 'perfilPsicologo3.html'
                }
            };

            const loginForm = document.getElementById('loginForm');
            const errorMessage = document.getElementById('errorMessage');
            let intentosFallidos = 0;

            loginForm.addEventListener('submit', function(e) {
                e.preventDefault();
                
                const username = document.getElementById('name').value.trim();
                const password = document.getElementById('password').value.trim();

                const usernameNormalized = username.toLowerCase();

                // Validar campos vacíos
                if (!username || !password) {
                    showError('Por favor complete todos los campos');
                    return;
                }

                // Verificar credenciales
                // Permitir que el usuario ingrese el "key" (ej. 'estudiante' o 'psicologo1')
                // o el username completo (ej. 'estudiante123'). Comparar en minsculas.
                const userFound = Object.keys(USERS).map(k => ({ key: k, ...USERS[k] }))
                    .find(u => (
                        (u.key && u.key.toLowerCase() === usernameNormalized) ||
                        (u.username && u.username.toLowerCase() === usernameNormalized)
                    ) && u.password === password);

                if (userFound) {
                    // Éxito - redirigir según el tipo de usuario
                    window.location.href = userFound.redirect;
                } else {
                    // DEBUG: construir información de coincidencias para ayudar a depurar
                    const checks = Object.keys(USERS).map(k => {
                        const u = USERS[k];
                        return {
                            key: k,
                            username: u.username,
                            keyMatch: k.toLowerCase() === usernameNormalized,
                            usernameMatch: (u.username || '').toLowerCase() === usernameNormalized,
                            passwordMatch: u.password === password
                        };
                    });
                    console.debug('Login checks for', usernameNormalized, checks);
                    // Mostrar una pista en el UI (sin exponer contraseñas)
                    const hintMatches = checks.filter(c => c.keyMatch || c.usernameMatch);
                    if (hintMatches.length > 0) {
                        const msgs = hintMatches.map(c => `${c.key} (username: ${c.username}) — contraseña correcta: ${c.passwordMatch}`);
                        showError('Credenciales incorrectas. Pistas: ' + msgs.join('; '));
                    }

                    intentosFallidos++;
                    if (intentosFallidos >= 3) {
                        showError('Usuario bloqueado. Ha excedido el número de intentos.');
                        document.getElementById('loginBtn').disabled = true;
                    } else {
                        showError(`Credenciales incorrectas. Le quedan ${3 - intentosFallidos} intentos.`);
                    }
                }
            });

            function showError(message) {
                errorMessage.textContent = message;
                errorMessage.style.padding = '10px';
                errorMessage.style.marginTop = '10px';
                errorMessage.style.backgroundColor = '#ffebee';
                errorMessage.style.borderRadius = '4px';
            }
        });