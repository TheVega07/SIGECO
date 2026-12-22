let usuariosBD = [];
let pagosGlobales = [];
let ingresosGlobales = [];
let egresosGlobales = [];
let contratosGlobales = [];
let actasGlobales = [];
let actividadesGlobales = [];
let gastosPadres = [];
let usuarioActual = null;
let cursoFiltroActual = "TODOS";
let cursoFiltroGastos = "TODOS";
let padreViendoGastosActual = null;
let padreViendoEstadoCuentaAdmin = null;
let ordenPagosAdminActual = 'fecha_desc';

const API_URL = "/api";
const PRECIO_ADULTO = 101.00;
const PRECIO_NINO = 81.00;

// =========================================================================
// MODO OSCURO Y ORDENAMIENTO CRONOLÓGICO DE FECHAS
// =========================================================================
function inyectarEstilosModoOscuro() {
    if (document.getElementById('sigeco-dark-mode-styles')) return;

    const style = document.createElement('style');
    style.id = 'sigeco-dark-mode-styles';
    style.textContent = `
        body.dark-mode {
            background-color: #0f172a !important;
            color: #e2e8f0 !important;
        }
        body.dark-mode .main-content-area {
            background-color: #0f172a !important;
            color: #e2e8f0 !important;
        }
        body.dark-mode .sidebar {
            background-color: #1e293b !important;
            border-right: 1px solid #334155 !important;
        }
        body.dark-mode .sidebar .nav-link {
            color: #cbd5e1 !important;
        }
        body.dark-mode .sidebar .nav-link:hover,
        body.dark-mode .sidebar .nav-link.active {
            background-color: #2563eb !important;
            color: #ffffff !important;
        }
        body.dark-mode .glass-card {
            background: rgba(30, 41, 59, 0.95) !important;
            color: #f1f5f9 !important;
            border: 1px solid #334155 !important;
        }
        body.dark-mode .bg-white,
        body.dark-mode .card,
        body.dark-mode .modal-content,
        body.dark-mode .table-modern {
            background-color: #1e293b !important;
            color: #e2e8f0 !important;
            border-color: #334155 !important;
        }
        body.dark-mode .bg-light,
        body.dark-mode .alert-light {
            background-color: #263349 !important;
            color: #e2e8f0 !important;
            border-color: #334155 !important;
        }
        body.dark-mode .alert-info {
            background-color: #172554 !important;
            color: #bfdbfe !important;
            border-color: #1d4ed8 !important;
        }
        body.dark-mode .alert-warning {
            background-color: #422006 !important;
            color: #fef08a !important;
            border-color: #a16207 !important;
        }
        body.dark-mode .text-dark,
        body.dark-mode .form-label,
        body.dark-mode label {
            color: #f1f5f9 !important;
        }
        body.dark-mode .text-secondary,
        body.dark-mode .text-muted {
            color: #94a3b8 !important;
        }
        body.dark-mode h1[style*="#1e3c72"],
        body.dark-mode h2[style*="#1e3c72"],
        body.dark-mode h3[style*="#1e3c72"],
        body.dark-mode h4[style*="#1e3c72"],
        body.dark-mode td[style*="#1e3c72"] {
            color: #60a5fa !important;
        }
        body.dark-mode .card[style*="#9cd1ff"] .card-title,
        body.dark-mode .card[style*="#9cd1ff"] h3,
        body.dark-mode .card[style*="#fdfd96"] .card-title,
        body.dark-mode .card[style*="#fdfd96"] h3 {
            color: #0f172a !important;
        }
        body.dark-mode .table {
            --bs-table-bg: #1e293b;
            --bs-table-color: #e2e8f0;
            --bs-table-border-color: #334155;
            --bs-table-striped-bg: #263349;
            --bs-table-striped-color: #f1f5f9;
            --bs-table-hover-bg: #293548;
            --bs-table-hover-color: #ffffff;
            color: #e2e8f0 !important;
        }
        body.dark-mode .table td,
        body.dark-mode .table th {
            border-color: #334155 !important;
        }
        body.dark-mode .table-primary {
            --bs-table-bg: #1e3a8a;
            --bs-table-color: #dbeafe;
            --bs-table-border-color: #1d4ed8;
        }
        body.dark-mode .table-danger {
            --bs-table-bg: #7f1d1d;
            --bs-table-color: #fee2e2;
            --bs-table-border-color: #991b1b;
        }
        body.dark-mode .table-success {
            --bs-table-bg: #14532d;
            --bs-table-color: #dcfce7;
            --bs-table-border-color: #166534;
        }
        body.dark-mode .table-secondary {
            --bs-table-bg: #334155;
            --bs-table-color: #f8fafc;
            --bs-table-border-color: #475569;
        }
        body.dark-mode .table-light {
            --bs-table-bg: #263349;
            --bs-table-color: #f1f5f9;
            --bs-table-border-color: #334155;
        }
        body.dark-mode .form-control,
        body.dark-mode .form-select,
        body.dark-mode .input-group-text {
            background-color: #0f172a !important;
            color: #f1f5f9 !important;
            border-color: #475569 !important;
        }
        body.dark-mode .form-control::placeholder {
            color: #64748b !important;
        }
        body.dark-mode .form-control:disabled,
        body.dark-mode .form-control[readonly] {
            background-color: #1e293b !important;
            color: #94a3b8 !important;
        }
        body.dark-mode .border,
        body.dark-mode .border-top,
        body.dark-mode .border-bottom {
            border-color: #334155 !important;
        }
        body.dark-mode #marca-login-sfs p {
            color: #e2e8f0 !important;
        }
    `;
    document.head.appendChild(style);
}

function aplicarTemaGuardado() {
    inyectarEstilosModoOscuro();
    const tema = localStorage.getItem('temaSIGECO') || 'light';
    if (tema === 'dark') {
        document.body.classList.add('dark-mode');
        document.documentElement.setAttribute('data-bs-theme', 'dark');
    } else {
        document.body.classList.remove('dark-mode');
        document.documentElement.setAttribute('data-bs-theme', 'light');
    }
    actualizarBotonesTema(tema);
}

function alternarModoOscuro() {
    inyectarEstilosModoOscuro();
    const esOscuro = document.body.classList.toggle('dark-mode');
    const nuevoTema = esOscuro ? 'dark' : 'light';
    localStorage.setItem('temaSIGECO', nuevoTema);
    document.documentElement.setAttribute('data-bs-theme', nuevoTema);
    actualizarBotonesTema(nuevoTema);
}

function actualizarBotonesTema(tema) {
    const esOscuro = tema === 'dark';
    const btnApp = document.getElementById('btn-toggle-darkmode');
    if (btnApp) {
        btnApp.className = esOscuro
            ? 'btn btn-warning btn-sm fw-bold me-2 rounded-pill px-3 text-dark'
            : 'btn btn-outline-info btn-sm fw-bold me-2 rounded-pill px-3';
        btnApp.innerHTML = esOscuro
            ? '<i class="bi bi-sun-fill me-1"></i><span>Modo Claro</span>'
            : '<i class="bi bi-moon-stars-fill me-1"></i><span>Modo Oscuro</span>';
    }
    const btnLogin = document.getElementById('btn-toggle-darkmode-login');
    if (btnLogin) {
        btnLogin.className = esOscuro
            ? 'btn btn-warning btn-sm fw-bold rounded-pill px-3 shadow position-fixed top-0 end-0 m-3 text-dark'
            : 'btn btn-dark btn-sm fw-bold rounded-pill px-3 shadow position-fixed top-0 end-0 m-3';
        btnLogin.innerHTML = esOscuro
            ? '<i class="bi bi-sun-fill me-1"></i><span>Modo Claro</span>'
            : '<i class="bi bi-moon-stars-fill me-1"></i><span>Modo Oscuro</span>';
    }
}

function parsearFechaSegura(fechaStr) {
    if (!fechaStr) return 0;
    const limpio = String(fechaStr).trim().split(' ')[0].split('T')[0];

    // Formato YYYY-MM-DD o YYYY/MM/DD
    let mISO = limpio.match(/^(\d{4})[-\/](\d{1,2})[-\/](\d{1,2})$/);
    if (mISO) {
        return new Date(Number(mISO[1]), Number(mISO[2]) - 1, Number(mISO[3])).getTime();
    }

    // Formato DD/MM/YYYY o DD-MM-YYYY
    let mLatam = limpio.match(/^(\d{1,2})[-\/](\d{1,2})[-\/](\d{4})$/);
    if (mLatam) {
        return new Date(Number(mLatam[3]), Number(mLatam[2]) - 1, Number(mLatam[1])).getTime();
    }

    const parsed = Date.parse(limpio);
    return isNaN(parsed) ? 0 : parsed;
}

function normalizarFechaISO(fechaStr) {
    if (!fechaStr) return new Date().toISOString().split('T')[0];
    const limpio = String(fechaStr).trim().split(' ')[0].split('T')[0];

    let mISO = limpio.match(/^(\d{4})[-\/](\d{1,2})[-\/](\d{1,2})$/);
    if (mISO) {
        return `${mISO[1]}-${mISO[2].padStart(2, '0')}-${mISO[3].padStart(2, '0')}`;
    }

    let mLatam = limpio.match(/^(\d{1,2})[-\/](\d{1,2})[-\/](\d{4})$/);
    if (mLatam) {
        return `${mLatam[3]}-${mLatam[2].padStart(2, '0')}-${mLatam[1].padStart(2, '0')}`;
    }

    return limpio;
}

function compararFechasAsc(a, b) {
    const fA = typeof a === 'object' && a !== null ? a.fecha : a;
    const fB = typeof b === 'object' && b !== null ? b.fecha : b;
    return parsearFechaSegura(fA) - parsearFechaSegura(fB);
}

function compararFechasDesc(a, b) {
    const fA = typeof a === 'object' && a !== null ? a.fecha : a;
    const fB = typeof b === 'object' && b !== null ? b.fecha : b;
    return parsearFechaSegura(fB) - parsearFechaSegura(fA);
}


function forzarNombreSIGECO28() {
    document.title = "SIGECO 28";
    const brand = document.querySelector('.navbar-brand');

    if (brand) {
        brand.innerHTML = `
            <div class="d-flex flex-column">
                <span class="fw-bold"><i class="bi bi-shield-check me-2"></i>SIGECO 28</span>
                <span style="font-size: 0.85rem; font-weight: normal; opacity: 0.9; line-height: 1.2; margin-top: 2px; text-transform: none;">
                    <a href="https://www.sfslatams.com/" target="_blank" class="text-white text-decoration-none">Desarrollado por SmartFastSolution LATAM</a><br>infosfs@sfslatams.com
                </span>
            </div>
        `;
    }

    const titulosLogin = document.querySelectorAll('#vista-login h1, #vista-login h2, #vista-login h3, #vista-login h4, #vista-login .card-title, #vista-login .card-header');

    titulosLogin.forEach(el => {
        if(el.innerHTML.includes('SIGECO') && !el.innerHTML.includes('28')) {
            el.innerHTML = el.innerHTML.replace(/SIGECO(\sPortal)?/gi, 'SIGECO 28');
        } else if (!el.innerHTML.includes('SIGECO')) {
            el.innerHTML = 'SIGECO 28 - ' + el.innerHTML;
        }
    });

    const formLogin = document.getElementById('form-login');

    if (formLogin) {
        if (!document.getElementById('marca-login-sfs')) {
            const marcaHTML = `
                <div id="marca-login-sfs" class="text-center mt-4 pt-4 border-top">
                    
                    <p class="mb-3 fw-bold text-dark" style="font-size: 1.1rem; line-height: 1.4;">
                        Toda empresa o negocio necesita un Sistema, llama a SFS Latam tu soporte inmediato.
                    </p>
                    
                    <a href="https://www.sfslatams.com/" target="_blank" class="text-primary d-block mb-3 fw-bold text-decoration-none fs-6">
                        <i class="bi bi-globe me-1"></i> www.sfslatams.com
                    </a>

                    <div class="d-flex justify-content-center align-items-center mb-3">
                        <a href="https://wa.me/593959110281" target="_blank" class="btn btn-outline-success rounded-pill fw-bold d-flex align-items-center px-4 py-2 shadow-sm">
                            <i class="bi bi-whatsapp fs-4 me-2"></i> +593 95 911 0281
                        </a>
                    </div>
                    
                    <a href="mailto:infosfs@sfslatams.com" class="text-success small text-decoration-none d-block">
                        <i class="bi bi-envelope-at-fill me-1"></i> infosfs@sfslatams.com
                    </a>
                </div>
            `;
            formLogin.insertAdjacentHTML('beforeend', marcaHTML);
        }

        if (!document.getElementById('link-olvide-clave')) {
            const btnLogin = formLogin.querySelector('button[type="submit"]');
            if (btnLogin) {
                btnLogin.insertAdjacentHTML('afterend', `
                    <div class="text-center mt-3">
                        <a href="#" id="link-olvide-clave" class="text-decoration-none small fw-bold text-primary">¿Olvidaste tu contraseña?</a>
                    </div>
                `);

                document.getElementById('link-olvide-clave').addEventListener('click', async (e) => {
                    e.preventDefault();
                    const userCedula = prompt("Por favor, ingrese su número de cédula o usuario para enviar la solicitud de restablecimiento al administrador:");
                    if(userCedula && userCedula.trim() !== '') {
                        try {
                            await fetch(`${API_URL}/usuarios/solicitar-clave`, {
                                method: 'POST',
                                headers: { 'Content-Type': 'application/json' },
                                body: JSON.stringify({ username: userCedula.trim() })
                            });
                        } catch(err) {} 
                        
                        mostrarAlerta("Su solicitud ha sido enviada al administrador. Pronto se restablecerá su acceso.", "✅");
                    }
                });
            }
        }
    }
}

function hacerTablasResponsivas() {
    const tablas = document.querySelectorAll('table');

    tablas.forEach(tabla => {
        if (!tabla.parentElement.classList.contains('table-responsive')) {
            const wrapper = document.createElement('div');
            wrapper.classList.add('table-responsive', 'mb-3');
            tabla.parentNode.insertBefore(wrapper, tabla);
            wrapper.appendChild(tabla);
        }
        tabla.classList.add('text-nowrap');
    });
}

document.addEventListener("DOMContentLoaded", async () => {
    aplicarTemaGuardado();
    forzarNombreSIGECO28();

    const sesionGuardada = sessionStorage.getItem('sesionSIGECO');

    if (sesionGuardada) {
        usuarioActual = JSON.parse(sesionGuardada);
        document.getElementById('vista-login').classList.add('oculto');
        document.getElementById('vista-app').style.display = '';
        document.getElementById('vista-app').classList.remove('oculto');

        await cargarDatosDesdeServidor();
        inyectarNuevasFunciones();
        hacerTablasResponsivas();
        cargarPortalSegunRol(usuarioActual);
    } else {
        document.getElementById('vista-app').classList.add('oculto');
        document.getElementById('vista-login').classList.remove('oculto');
    }

    if (document.getElementById('form-login')) {
        document.getElementById('form-login').addEventListener('submit', iniciarSesion);
    }

    if (document.getElementById('form-forzar-clave')) {
        document.getElementById('form-forzar-clave').addEventListener('submit', guardarClaveForzada);
    }

    if (document.getElementById('form-usuario')) {
        document.getElementById('form-usuario').addEventListener('submit', guardarUsuario);
    }

    if (document.getElementById('form-pago')) {
        document.getElementById('form-pago').addEventListener('submit', registrarPago);
    }

    if (document.getElementById('form-cuota')) {
        document.getElementById('form-cuota').addEventListener('submit', guardarNuevaCuota);
    }

    if (document.getElementById('form-contrato')) {
        document.getElementById('form-contrato').addEventListener('submit', (e) => subirDocumento(e, 'CONTRATO'));
    }

    if (document.getElementById('form-egreso')) {
        document.getElementById('form-egreso').addEventListener('submit', registrarEgreso);
    }

    if (document.getElementById('form-acta')) {
        document.getElementById('form-acta').addEventListener('submit', subirActa);
    }

    document.querySelectorAll('input[type="file"]').forEach(input => {
        input.addEventListener('change', function(e) {
            const feedbackEl = document.getElementById('feedback-' + this.id);

            if (feedbackEl) {
                if (this.files.length > 0) {
                    feedbackEl.innerHTML = `<i class="bi bi-check-circle-fill me-1"></i> Archivo adjuntado: <strong>${this.files[0].name}</strong>`;
                    feedbackEl.classList.remove('oculto');
                    this.classList.add('is-valid');
                    this.style.borderColor = '#198754';
                } else {
                    feedbackEl.classList.add('oculto');
                    this.classList.remove('is-valid');
                    this.style.borderColor = '#ced4da';
                }
            }
        });
    });
});

function limpiarFeedbackArchivos() {
    document.querySelectorAll('input[type="file"]').forEach(input => {
        input.value = "";
        input.classList.remove('is-valid');
        input.style.borderColor = '#ced4da';

        const fb = document.getElementById('feedback-' + input.id);
        if (fb) {
            fb.classList.add('oculto');
        }
    });
}

function mostrarAlerta(mensaje, icono = '✅') {
    const alertaIcono = document.getElementById('alerta-icono');
    const alertaMensaje = document.getElementById('alerta-mensaje');
    const modalElement = document.getElementById('modalAlertaSistema');

    if (alertaIcono && alertaMensaje && modalElement) {
        alertaIcono.innerText = icono;
        alertaMensaje.innerText = mensaje;
        bootstrap.Modal.getOrCreateInstance(modalElement).show();
    } else {
        alert(icono + " " + mensaje);
    }
}

async function cargarDatosDesdeServidor() {
    try {
        const resp = await fetch(`${API_URL}/datos?t=${new Date().getTime()}`);

        if (!resp.ok) {
            throw new Error("Error en la conexión con el servidor");
        }

        const data = await resp.json();

        usuariosBD = data.usuarios || [];
        pagosGlobales = data.pagos || [];
        egresosGlobales = data.egresos || [];
        gastosPadres = data.gastos || [];
        contratosGlobales = data.contratos || [];
        actasGlobales = data.actas || [];
        actividadesGlobales = data.actividades || [];
        ingresosGlobales = data.ingresos || [];

    } catch (e) {
        console.error(e);
        mostrarAlerta("Error al descargar la información de la base de datos. Recargue la página.", "❌");
    }
}

function compararCursos(c1, c2) {
    if(!c1 || !c2) {
        return false;
    }
    return c1.toUpperCase().replace(/\s+/g, '') === c2.toUpperCase().replace(/\s+/g, '');
}

function abrirModalActividad() {
    document.getElementById('form-actividad').reset();
    limpiarFeedbackArchivos();
    bootstrap.Modal.getOrCreateInstance(document.getElementById('modalActividad')).show();
}

function aplicarFiltroGastos(curso) {
    cursoFiltroGastos = curso;
    volverListaPadresGastos();
    renderizarTodasLasTablasAdmin();
}

function filtrarPadresGastos() {
    const input = document.getElementById('buscador-padres-gastos').value.toLowerCase();
    const filas = document.querySelectorAll('.fila-padre-gasto');

    filas.forEach(fila => {
        const nombre = fila.querySelector('.nombre-padre-gasto').innerText.toLowerCase();

        if (nombre.includes(input)) {
            fila.style.display = '';
        } else {
            fila.style.display = 'none';
        }
    });
}

function verDetalleGastosPadre(username, reRender = false) {
    padreViendoGastosActual = username;
    const u = usuariosBD.find(x => String(x.username) === String(username));

    if(!u) {
        return;
    }

    document.getElementById('vista-lista-padres-gastos').classList.add('oculto');
    document.getElementById('vista-detalle-padre-gastos').classList.remove('oculto');
    
    const mP = pagosGlobales.filter(p => String(p.usuario) === String(username));
    let sumPagosValidados = mP.filter(p => p.estado === 'VALIDADO').reduce((sum, p) => sum + parseFloat(p.valor || 0), 0);
    const deudas = gastosPadres.filter(g => String(g.username) === String(username)).sort(compararFechasAsc);
    let sumGastosMarcadosPagados = deudas.filter(g => g.estado === 'PAGADO').reduce((sum, g) => sum + parseFloat(g.valor || 0), 0);
    
    let saldoAFavor = sumPagosValidados - sumGastosMarcadosPagados;
    if (saldoAFavor < 0) saldoAFavor = 0;

    document.getElementById('titulo-detalle-gastos-padre').innerHTML = `
        <div class="d-flex flex-column">
            <span><i class="bi bi-person-lines-fill me-2"></i>Deudas de: <span class="text-primary">${u.nombre}</span></span>
            <span class="badge bg-success mt-2 fs-6 text-start p-2 shadow-sm" style="width:fit-content;">
                <i class="bi bi-wallet-fill me-2"></i>Saldo a Favor del Padre para asignar: $${saldoAFavor.toFixed(2)}
            </span>
        </div>
    `;

    const chkAll = document.getElementById('chk-all-gastos');
    if(chkAll) {
        chkAll.checked = false;
    }

    const tbody = document.getElementById('tabla-detalle-gastos');
    tbody.innerHTML = '';

    if (deudas.length === 0) {
        tbody.innerHTML = `<tr><td colspan="7" class="text-muted py-4">Este padre no tiene deudas registradas.</td></tr>`;
    } else {
        deudas.forEach(g => {
            let valorRubro = parseFloat(g.valor || 0);
            let saldoRubro = g.estado === 'PAGADO' ? 0 : valorRubro;
            const bE = g.estado === 'PAGADO' ? '<span class="badge bg-success">PAGADO</span>' : '<span class="badge bg-warning text-dark">PENDIENTE</span>';

            let btnSt = '';
            
            if (g.estado === 'PENDIENTE') {
                if (saldoAFavor >= valorRubro) {
                    btnSt = `<button class="btn btn-sm btn-success fw-bold shadow-sm me-1 mb-1" onclick="cambiarEstadoGastoAdmin(${g.id}, 'PAGADO')" title="Cobrar usando el saldo a favor"><i class="bi bi-cash-coin"></i> Cobrar $${valorRubro.toFixed(2)}</button>`;
                } else if (saldoAFavor > 0) {
                    btnSt = `<button class="btn btn-sm btn-info text-dark fw-bold shadow-sm me-1 mb-1" onclick="aplicarAbonoParcialAdmin(${g.id}, '${g.concepto}', ${valorRubro}, '${g.fecha}', '${username}', ${saldoAFavor})" title="Abonar el saldo sobrante a esta deuda"><i class="bi bi-pie-chart-fill"></i> Abonar $${saldoAFavor.toFixed(2)}</button>`;
                } else {
                    btnSt = `<button class="btn btn-sm btn-outline-secondary shadow-sm me-1 mb-1" disabled title="No hay saldo a favor para cobrar"><i class="bi bi-wallet2"></i> Sin Saldo</button>`;
                }
                
                btnSt += `<button class="btn btn-sm btn-outline-success shadow-sm me-1 mb-1" onclick="cambiarEstadoGastoAdmin(${g.id}, 'PAGADO')" title="Forzar pago sin descontar saldo (Manual)"><i class="bi bi-check-lg"></i></button>`;
            } else {
                btnSt = `<button class="btn btn-sm btn-warning fw-bold shadow-sm me-1 mb-1" onclick="cambiarEstadoGastoAdmin(${g.id}, 'PENDIENTE')" title="Revertir este pago"><i class="bi bi-arrow-counterclockwise"></i> Revertir</button>`;
            }

            tbody.innerHTML += `
            <tr>
                <td><input type="checkbox" class="form-check-input chk-gasto-item" value="${g.id}"></td>
                <td>${g.fecha}</td>
                <td class="fw-bold text-dark text-start">${g.concepto}</td>
                <td class="fw-bold text-dark">$${valorRubro.toFixed(2)}</td>
                <td class="fw-bold text-danger">$${saldoRubro.toFixed(2)}</td>
                <td>${bE}</td>
                <td>
                    <div class="d-flex flex-wrap justify-content-center">
                        ${btnSt}
                        <button class="btn btn-sm btn-danger fw-bold shadow-sm mb-1" onclick="eliminarGastoAdmin(${g.id})"><i class="bi bi-trash-fill"></i></button>
                    </div>
                </td>
            </tr>`;
        });
    }
}

async function aplicarAbonoParcialAdmin(id, concepto, valorTotal, fecha, username, saldoDisponible) {
    if(!confirm(`¿Desea asignar los $${saldoDisponible.toFixed(2)} de saldo a favor a la deuda de "${concepto}"?\n\nPara fines contables, el sistema dividirá automáticamente este rubro en dos partes: un Abono Pagado y un Saldo Restante Pendiente.`)) {
        return;
    }

    try {
        await fetch(`${API_URL}/gastos/${id}`, { method: 'DELETE' });

        let payloadAbono = { 
            usuario: username, 
            concepto: concepto + " (Abono Asignado)", 
            fecha: fecha, 
            valor: saldoDisponible 
        };
        await fetch(`${API_URL}/gastos`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(payloadAbono) });

        let restante = valorTotal - saldoDisponible;
        let payloadRestante = { 
            usuario: username, 
            concepto: concepto + " (Saldo Pendiente)", 
            fecha: fecha, 
            valor: restante 
        };
        await fetch(`${API_URL}/gastos`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(payloadRestante) });

        await cargarDatosDesdeServidor();

        let nuevosAbonos = gastosPadres.filter(g => String(g.username) === String(username) && g.concepto === (concepto + " (Abono Asignado)") && g.estado === 'PENDIENTE');
        if(nuevosAbonos.length > 0) {
            let idNuevoAbono = nuevosAbonos[nuevosAbonos.length - 1].id;
            await fetch(`${API_URL}/gastos/estado`, { 
                method: 'POST', 
                headers: { 'Content-Type': 'application/json' }, 
                body: JSON.stringify({id: idNuevoAbono, estado: 'PAGADO'}) 
            });
        }

        mostrarAlerta("Abono manual aplicado y rubro dividido correctamente.", "✅");
        
        await renderizarTodasLasTablasAdmin();
    } catch (e) {
        console.error(e);
        mostrarAlerta("Error al procesar el abono parcial. Intente de nuevo.", "❌");
    }
}

function volverListaPadresGastos() {
    padreViendoGastosActual = null;

    if(document.getElementById('vista-detalle-padre-gastos')) {
        document.getElementById('vista-detalle-padre-gastos').classList.add('oculto');
        document.getElementById('vista-lista-padres-gastos').classList.remove('oculto');
        document.getElementById('buscador-padres-gastos').value = '';
        filtrarPadresGastos();
    }
}

function toggleAllGastos(source) {
    const checkboxes = document.querySelectorAll('.chk-gasto-item');

    checkboxes.forEach(chk => {
        chk.checked = source.checked;
    });
}

async function cambiarEstadoSeleccionados(nuevoEstado) {
    const checkboxes = document.querySelectorAll('.chk-gasto-item:checked');
    const seleccionados = Array.from(checkboxes).map(chk => chk.value);

    if(seleccionados.length === 0) {
        mostrarAlerta("Debes seleccionar al menos un rubro marcando su casilla.", "⚠️");
        return;
    }

    if(!confirm(`¿Estás seguro de marcar las ${seleccionados.length} deuda(s) seleccionada(s) como ${nuevoEstado}?`)) {
        return;
    }

    const btnAccion = document.getElementById('btn-pagar-seleccionados');
    let originalText = "";

    if (btnAccion) {
        originalText = btnAccion.innerHTML;
        btnAccion.disabled = true;
        btnAccion.innerHTML = `<span class="spinner-border spinner-border-sm me-1"></span>Procesando...`;
    }

    let procesados = 0;

    for(let id of seleccionados) {
        try {
            let payload = {
                id: id,
                estado: nuevoEstado
            };

            let r = await fetch(`${API_URL}/gastos/estado`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(payload)
            });

            if(r.ok) {
                procesados++;
            }
        } catch(e) {
            console.error("Error al cambiar estado", id);
        }
    }

    if (btnAccion) {
        btnAccion.disabled = false;
        btnAccion.innerHTML = originalText;
    }

    mostrarAlerta(`Se marcaron ${procesados} deudas como ${nuevoEstado} correctamente.`, "✅");
    renderizarTodasLasTablasAdmin();
}

async function eliminarGastosSeleccionados() {
    const checkboxes = document.querySelectorAll('.chk-gasto-item:checked');
    const seleccionados = Array.from(checkboxes).map(chk => chk.value);

    if(seleccionados.length === 0) {
        mostrarAlerta("Debes seleccionar al menos una deuda marcando su casilla.", "⚠️");
        return;
    }

    if(!confirm(`¿Estás seguro de borrar permanentemente las ${seleccionados.length} deuda(s)? Esta acción no se puede deshacer.`)) {
        return;
    }

    const btnDelete = document.getElementById('btn-borrar-seleccionados');
    const originalText = btnDelete.innerHTML;

    btnDelete.disabled = true;
    btnDelete.innerHTML = `<span class="spinner-border spinner-border-sm me-1"></span>Borrando...`;

    let borrados = 0;

    for(let id of seleccionados) {
        try {
            let r = await fetch(`${API_URL}/gastos/${id}`, { method: 'DELETE' });
            if(r.ok) {
                borrados++;
            }
        } catch(e) {
            console.error(e);
        }
    }

    btnDelete.disabled = false;
    btnDelete.innerHTML = originalText;

    mostrarAlerta(`Se eliminaron ${borrados} deudas correctamente.`, "✅");
    renderizarTodasLasTablasAdmin();
}

function abrirModalPagoMasivoRubro() {
    document.getElementById('form-pago-masivo-rubro').reset();

    const selCurso = document.getElementById('pmr-curso');
    const cursosBrutos = usuariosBD.map(u => u.curso).filter(c => c && c.trim() !== '');
    const cursosUnicos = [...new Set(cursosBrutos)].sort();

    selCurso.innerHTML = '<option value="TODOS">🌐 A Todos los Paralelos (Colegio entero)</option>';

    cursosUnicos.forEach(c => {
        selCurso.innerHTML += `<option value="${c}">Solo a los de Paralelo ${c}</option>`;
    });

    const conceptosPendientes = [...new Set(gastosPadres.filter(g => g.estado === 'PENDIENTE').map(g => g.concepto))].sort();
    const divRubros = document.getElementById('pmr-lista-rubros');
    divRubros.innerHTML = '';

    if(conceptosPendientes.length === 0) {
        divRubros.innerHTML = '<div class="text-muted small py-2"><i class="bi bi-emoji-smile me-1"></i> No hay ningún rubro pendiente de cobro en este momento.</div>';
        document.getElementById('btn-pmr-submit').disabled = true;
    } else {
        document.getElementById('btn-pmr-submit').disabled = false;

        conceptosPendientes.forEach((c, idx) => {
            divRubros.innerHTML += `
            <div class="form-check border-bottom py-2">
                <input class="form-check-input chk-pmr-concepto ms-1" type="checkbox" value="${c}" id="chk-pmr-${idx}" style="transform: scale(1.2);">
                <label class="form-check-label text-dark fw-bold ms-2" for="chk-pmr-${idx}">${c}</label>
            </div>`;
        });
    }

    bootstrap.Modal.getOrCreateInstance(document.getElementById('modalPagoMasivoRubro')).show();
}

async function procesarPagoMasivoRubro(e) {
    e.preventDefault();
    const cursoSel = document.getElementById('pmr-curso').value;
    const checkboxes = document.querySelectorAll('.chk-pmr-concepto:checked');
    const conceptosSeleccionados = Array.from(checkboxes).map(c => c.value);

    if(conceptosSeleccionados.length === 0) {
        mostrarAlerta("Debes seleccionar al menos un rubro de la lista.", "⚠️");
        return;
    }

    let deudasAfectadas = gastosPadres.filter(g => g.estado === 'PENDIENTE' && conceptosSeleccionados.includes(g.concepto));

    if(cursoSel !== 'TODOS') {
        deudasAfectadas = deudasAfectadas.filter(g => {
            let u = usuariosBD.find(x => String(x.username) === String(g.username));
            return u && compararCursos(u.curso, cursoSel);
        });
    }

    if(deudasAfectadas.length === 0) {
        mostrarAlerta("No se encontraron padres que deban estos rubros en el paralelo seleccionado.", "⚠️");
        return;
    }

    if(!confirm(`Se encontraron ${deudasAfectadas.length} deudas pendientes de estos rubros. ¿Estás seguro de marcarlas todas como PAGADAS automáticamente?`)) {
        return;
    }

    const btn = document.getElementById('btn-pmr-submit');
    const originalHtml = btn.innerHTML;

    btn.disabled = true;
    btn.innerHTML = `<span class="spinner-border spinner-border-sm me-2"></span>Pagando a todos...`;

    let exitos = 0;

    for(let d of deudasAfectadas) {
        try {
            let payload = {
                id: d.id,
                estado: 'PAGADO'
            };

            let r = await fetch(`${API_URL}/gastos/estado`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(payload)
            });

            if(r.ok) {
                exitos++;
            }
        } catch(error) {
            console.error(error);
        }
    }

    btn.disabled = false;
    btn.innerHTML = originalHtml;

    bootstrap.Modal.getInstance(document.getElementById('modalPagoMasivoRubro')).hide();
    mostrarAlerta(`¡Éxito! Se marcaron ${exitos} deudas como PAGADO en el sistema.`, "✅");
    renderizarTodasLasTablasAdmin();
}

// =========================================================================
// NUEVA FUNCIÓN 1: ASIGNAR RUBRO MARCANDO PADRES CON CHECKBOXES (EJ. ANUARIO)
// =========================================================================
function abrirModalAsignarDeudaCheck() {
    document.getElementById('form-asignar-deuda-check').reset();
    document.getElementById('adc-fecha').value = new Date().toISOString().split('T')[0];

    const selCurso = document.getElementById('adc-filtro-curso');
    const cursosBrutos = usuariosBD.filter(u => u.rol === 'PADRE').map(u => u.curso).filter(c => c && c.trim() !== '');
    const cursosUnicos = [...new Set(cursosBrutos)].sort();

    selCurso.innerHTML = '<option value="TODOS">Todos los Paralelos</option>';
    cursosUnicos.forEach(c => {
        selCurso.innerHTML += `<option value="${c}">Paralelo ${c}</option>`;
    });

    const tbody = document.getElementById('adc-tabla-padres');
    tbody.innerHTML = '';

    let padres = usuariosBD.filter(u => u.rol === 'PADRE');
    padres.sort((a, b) => {
        const cmpCurso = (a.curso || '').localeCompare(b.curso || '');
        if (cmpCurso !== 0) return cmpCurso;
        return a.nombre.localeCompare(b.nombre);
    });

    if (padres.length === 0) {
        tbody.innerHTML = `<tr><td colspan="4" class="text-muted py-4">No hay padres registrados.</td></tr>`;
    } else {
        padres.forEach(u => {
            const tr = document.createElement('tr');
            tr.className = 'fila-adc-padre';
            tr.setAttribute('data-curso', u.curso || '');
            tr.setAttribute('data-nombre', `${u.nombre} ${u.username}`.toLowerCase());
            tr.style.cursor = 'pointer';

            tr.innerHTML = `
                <td>
                    <input type="checkbox" class="form-check-input chk-adc-padre" value="${u.username}" style="transform: scale(1.25);">
                </td>
                <td class="fw-bold text-start text-dark">${u.nombre}</td>
                <td class="text-primary fw-bold">${u.username}</td>
                <td><span class="badge bg-dark">${u.curso || 'Sin curso'}</span></td>
            `;

            tr.addEventListener('click', (ev) => {
                if (ev.target.type !== 'checkbox') {
                    const cb = tr.querySelector('.chk-adc-padre');
                    cb.checked = !cb.checked;
                }
                actualizarResumenDeudaCheck();
            });

            tbody.appendChild(tr);
        });
    }

    document.getElementById('adc-check-todos').checked = false;
    actualizarResumenDeudaCheck();
    bootstrap.Modal.getOrCreateInstance(document.getElementById('modalAsignarDeudaCheckboxes')).show();
}

function filtrarTablaDeudaCheck() {
    const cursoSel = document.getElementById('adc-filtro-curso').value;
    const texto = document.getElementById('adc-buscador').value.toLowerCase().trim();
    const filas = document.querySelectorAll('.fila-adc-padre');

    filas.forEach(fila => {
        const cursoFila = fila.getAttribute('data-curso');
        const nombreFila = fila.getAttribute('data-nombre');

        const coincideCurso = (cursoSel === 'TODOS') || compararCursos(cursoFila, cursoSel);
        const coincideTexto = (texto === '') || nombreFila.includes(texto);

        fila.style.display = (coincideCurso && coincideTexto) ? '' : 'none';
    });

    document.getElementById('adc-check-todos').checked = false;
}

function toggleVisiblesDeudaCheck(estadoForzado = null) {
    const chkMaster = document.getElementById('adc-check-todos');
    const marcar = estadoForzado !== null ? estadoForzado : chkMaster.checked;
    chkMaster.checked = marcar;

    const filas = document.querySelectorAll('.fila-adc-padre');
    filas.forEach(fila => {
        if (fila.style.display !== 'none') {
            const cb = fila.querySelector('.chk-adc-padre');
            if (cb) cb.checked = marcar;
        }
    });

    actualizarResumenDeudaCheck();
}

function actualizarResumenDeudaCheck() {
    const seleccionados = document.querySelectorAll('.chk-adc-padre:checked').length;
    const valorUnitario = parseFloat(document.getElementById('adc-valor').value) || 0;
    const totalGeneral = seleccionados * valorUnitario;

    const resumenEl = document.getElementById('adc-resumen-seleccion');
    if (resumenEl) {
        resumenEl.innerHTML = `
            <span class="badge bg-primary fs-6 me-2">${seleccionados} padre(s) marcado(s)</span>
            <span class="text-dark fw-bold">Total a cargar: <span class="text-danger">$${totalGeneral.toFixed(2)}</span></span>
        `;
    }
}

async function procesarAsignarDeudaCheck(e) {
    e.preventDefault();
    const concepto = document.getElementById('adc-concepto').value.trim();
    const valor = parseFloat(document.getElementById('adc-valor').value);
    const fecha = document.getElementById('adc-fecha').value;

    const checkboxes = document.querySelectorAll('.chk-adc-padre:checked');
    const usuariosSeleccionados = Array.from(checkboxes).map(cb => cb.value);

    if (!concepto || isNaN(valor) || valor <= 0 || !fecha) {
        mostrarAlerta("Por favor completa Concepto, Valor ($) y Fecha.", "⚠️");
        return;
    }

    if (usuariosSeleccionados.length === 0) {
        mostrarAlerta("Debes marcar al menos a un padre en la lista.", "⚠️");
        return;
    }

    if (!confirm(`¿Confirmas asignar el rubro "${concepto}" por $${valor.toFixed(2)} a los ${usuariosSeleccionados.length} padres seleccionados?`)) {
        return;
    }

    const btn = document.getElementById('btn-adc-submit');
    const originalHtml = btn.innerHTML;
    btn.disabled = true;
    btn.innerHTML = `<span class="spinner-border spinner-border-sm me-2"></span> Subiendo deudas...`;

    try {
        const resp = await fetch(`${API_URL}/gastos/masivo`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
                usuarios: usuariosSeleccionados,
                concepto: concepto,
                valor: valor,
                fecha: fecha
            })
        });

        const data = await resp.json();

        if (resp.ok && data.exito) {
            bootstrap.Modal.getInstance(document.getElementById('modalAsignarDeudaCheckboxes')).hide();
            mostrarAlerta(`¡Listo! Se asignó "${concepto}" ($${valor.toFixed(2)}) a ${usuariosSeleccionados.length} padres de una sola vez.`, "✅");
            await renderizarTodasLasTablasAdmin();
        } else {
            mostrarAlerta("Error al guardar las deudas: " + (data.mensaje || "Intente nuevamente"), "❌");
        }
    } catch (err) {
        console.error(err);
        mostrarAlerta("Error de conexión al subir las deudas.", "❌");
    } finally {
        btn.disabled = false;
        btn.innerHTML = originalHtml;
    }
}

// =========================================================================
// NUEVA FUNCIÓN 2: MÓDULO ESTADOS DE CUENTA EN EL PORTAL DEL ADMINISTRADOR
// =========================================================================
function actualizarSelectorEstadosCuentaAdmin() {
    const selCurso = document.getElementById('ec-admin-filtro-curso');
    const selPadre = document.getElementById('ec-admin-select-padre');
    const inputBuscar = document.getElementById('ec-admin-buscador');

    if (!selCurso || !selPadre) return;

    const cursoAnterior = selCurso.value || 'TODOS';
    const padreAnterior = selPadre.value || padreViendoEstadoCuentaAdmin || '';
    const textoFiltro = inputBuscar ? inputBuscar.value.toLowerCase().trim() : '';

    const cursosBrutos = usuariosBD.filter(u => u.rol === 'PADRE').map(u => u.curso).filter(c => c && c.trim() !== '');
    const cursosUnicos = [...new Set(cursosBrutos)].sort();

    selCurso.innerHTML = '<option value="TODOS">Todos los Paralelos</option>';
    cursosUnicos.forEach(c => {
        selCurso.innerHTML += `<option value="${c}">Paralelo ${c}</option>`;
    });
    if (cursosUnicos.includes(cursoAnterior) || cursoAnterior === 'TODOS') {
        selCurso.value = cursoAnterior;
    }

    let padres = usuariosBD.filter(u => u.rol === 'PADRE');
    if (selCurso.value !== 'TODOS') {
        padres = padres.filter(u => compararCursos(u.curso, selCurso.value));
    }
    if (textoFiltro !== '') {
        padres = padres.filter(u =>
            u.nombre.toLowerCase().includes(textoFiltro) ||
            String(u.username).toLowerCase().includes(textoFiltro)
        );
    }

    padres.sort((a, b) => a.nombre.localeCompare(b.nombre));

    selPadre.innerHTML = `<option value="">-- Seleccione un Padre / Estudiante (${padres.length}) --</option>`;
    padres.forEach(u => {
        selPadre.innerHTML += `<option value="${u.username}">${u.nombre} — Paralelo ${u.curso || 'Sin curso'} (${u.username})</option>`;
    });

    if (padreAnterior && padres.some(u => String(u.username) === String(padreAnterior))) {
        selPadre.value = padreAnterior;
        renderizarEstadoCuentaAdmin(padreAnterior);
    } else if (padres.length === 1 && textoFiltro !== '') {
        selPadre.value = padres[0].username;
        renderizarEstadoCuentaAdmin(padres[0].username);
    } else {
        padreViendoEstadoCuentaAdmin = null;
        const contenedor = document.getElementById('ec-admin-contenido');
        if (contenedor) {
            contenedor.innerHTML = `
                <div class="alert alert-light border text-center text-muted py-5">
                    <i class="bi bi-person-badge fs-1 d-block mb-2 text-primary"></i>
                    Seleccione un padre o estudiante de la lista superior para visualizar su Estado de Cuenta completo.
                </div>`;
        }
    }
}

function renderizarEstadoCuentaAdmin(username) {
    padreViendoEstadoCuentaAdmin = username;
    const contenedor = document.getElementById('ec-admin-contenido');
    if (!contenedor) return;

    if (!username) {
        contenedor.innerHTML = `
            <div class="alert alert-light border text-center text-muted py-5">
                <i class="bi bi-person-badge fs-1 d-block mb-2 text-primary"></i>
                Seleccione un padre o estudiante de la lista superior para visualizar su Estado de Cuenta completo.
            </div>`;
        return;
    }

    const user = usuariosBD.find(u => String(u.username) === String(username));
    if (!user) return;

    const mP = pagosGlobales.filter(p => String(p.usuario) === String(username));
    const mG = gastosPadres.filter(g => String(g.username) === String(username));
    const mG_calculo = mG.filter(g => g.concepto.toLowerCase() !== 'total').sort(compararFechasAsc);

    let tA = mG_calculo.reduce((s, g) => s + parseFloat(g.valor || 0), 0);
    let sumPagosValidados = mP.filter(p => p.estado === 'VALIDADO').reduce((sum, p) => sum + parseFloat(p.valor || 0), 0);

    let tP = sumPagosValidados;
    let pen = tA - sumPagosValidados;
    let saldoAFavor = 0;

    if (pen < 0) {
        saldoAFavor = Math.abs(pen);
        pen = 0;
    }

    let movimientos = [];

    mG_calculo.forEach(g => {
        movimientos.push({
            fecha: g.fecha,
            comp: '-',
            concepto: g.concepto,
            ingreso: 0,
            gasto: parseFloat(g.valor || 0),
            v: true
        });
    });

    mP.forEach(p => {
        let compTexto = p.voucher || '-';
        let conceptoTexto = 'Cuota / Pago';
        if (compTexto.includes('||')) {
            let partes = compTexto.split('||');
            compTexto = partes[0].trim();
            conceptoTexto = partes[1].trim();
        }
        movimientos.push({
            fecha: p.fecha,
            comp: compTexto,
            concepto: conceptoTexto,
            ingreso: parseFloat(p.valor || 0),
            gasto: 0,
            v: p.estado === 'VALIDADO'
        });
    });

    movimientos.sort(compararFechasAsc);

    let saldoAcumulado = 0;
    let totalIngresos = 0;
    let totalGastos = 0;
    let filasHTML = '';

    if (movimientos.length === 0) {
        filasHTML = `<tr><td colspan="6" class="text-muted py-4">Este padre no tiene movimientos registrados.</td></tr>`;
    } else {
        movimientos.forEach(m => {
            let eE = m.v ? '' : '<br><span class="badge bg-warning text-dark mt-1"><i class="bi bi-hourglass-split me-1"></i>En Espera de Aprobación</span>';

            if (m.v) {
                saldoAcumulado = saldoAcumulado + m.ingreso - m.gasto;
                totalIngresos += m.ingreso;
                totalGastos += m.gasto;
            }

            let vI = m.ingreso > 0 ? '$' + m.ingreso.toFixed(2) : '-';
            let vG = m.gasto > 0 ? '$' + m.gasto.toFixed(2) : '-';
            let colorS = m.v ? (saldoAcumulado < 0 ? 'text-danger' : 'text-primary') : 'text-muted';
            let vS = m.v ? '$' + saldoAcumulado.toFixed(2) : '-';

            filasHTML += `
            <tr>
                <td>${m.fecha}</td>
                <td>${m.comp}</td>
                <td class="fw-bold text-start">${m.concepto} ${eE}</td>
                <td class="text-success fw-bold">${vI}</td>
                <td class="text-danger fw-bold">${vG}</td>
                <td class="fw-bold ${colorS}">${vS}</td>
            </tr>`;
        });

        filasHTML += `
        <tr class="table-secondary fw-bold" style="border-top: 2px solid #000;">
            <td colspan="3" class="text-end text-dark">Total:</td>
            <td class="text-success">$${totalIngresos.toFixed(2)}</td>
            <td class="text-danger">$${totalGastos.toFixed(2)}</td>
            <td class="${saldoAcumulado < 0 ? 'text-danger' : 'text-primary'}">$${saldoAcumulado.toFixed(2)}</td>
        </tr>`;
    }

    contenedor.innerHTML = `
        <div class="d-flex flex-column flex-md-row justify-content-between align-items-md-center bg-light p-3 rounded border mb-4">
            <div>
                <h5 class="fw-bold text-dark mb-1"><i class="bi bi-person-circle me-2 text-primary"></i>${user.nombre}</h5>
                <span class="badge bg-dark me-2">Paralelo ${user.curso || 'Sin curso'}</span>
                <span class="text-muted small fw-bold">Usuario/Cédula: ${user.username}</span>
            </div>
            <div class="mt-2 mt-md-0">
                <button class="btn btn-sm btn-outline-danger fw-bold" onclick="irAGestionarDeudasDesdeEstado('${user.username}')">
                    <i class="bi bi-pencil-square me-1"></i> Gestionar Rubros de este Padre
                </button>
            </div>
        </div>

        <div class="row mb-4">
            <div class="col-md-4 mb-3">
                <div class="card text-dark shadow-sm h-100" style="background-color: #9cd1ff;">
                    <div class="card-body">
                        <h6 class="card-title"><i class="bi bi-piggy-bank-fill me-2"></i>Total Abonado (Ingreso)</h6>
                        <h3 class="fw-bold mb-0">$${tP.toFixed(2)}</h3>
                    </div>
                </div>
            </div>
            <div class="col-md-4 mb-3">
                <div class="card text-dark shadow-sm h-100" style="background-color: #fdfd96;">
                    <div class="card-body">
                        <h6 class="card-title"><i class="bi bi-wallet2 me-2"></i>Total Gastos Asignados</h6>
                        <h3 class="fw-bold mb-0">$${tA.toFixed(2)}</h3>
                    </div>
                </div>
            </div>
            <div class="col-md-4 mb-3">
                <div class="card text-white ${saldoAFavor > 0 || pen === 0 ? 'bg-success' : 'bg-danger'} shadow-sm h-100">
                    <div class="card-body">
                        <h6 class="card-title">
                            <i class="bi ${saldoAFavor > 0 ? 'bi-plus-circle-fill' : 'bi-exclamation-triangle-fill'} me-2"></i>
                            ${saldoAFavor > 0 ? 'Saldo a Favor del Padre' : 'Saldo Pendiente (Deuda)'}
                        </h6>
                        <h3 class="fw-bold mb-0">$${saldoAFavor > 0 ? saldoAFavor.toFixed(2) : pen.toFixed(2)}</h3>
                    </div>
                </div>
            </div>
        </div>

        <div class="card shadow-sm">
            <div class="card-body p-0">
                <div class="table-responsive">
                    <table class="table table-hover align-middle text-center mb-0 text-nowrap">
                        <thead class="table-primary">
                            <tr>
                                <th>Fecha</th>
                                <th>Comprobante</th>
                                <th>Concepto</th>
                                <th>Ingreso</th>
                                <th>Gasto</th>
                                <th>Saldo</th>
                            </tr>
                        </thead>
                        <tbody>
                            ${filasHTML}
                        </tbody>
                    </table>
                </div>
            </div>
        </div>
    `;
}

function irAGestionarDeudasDesdeEstado(username) {
    const linkGastos = Array.from(document.querySelectorAll('#menu-navegacion .nav-link'))
        .find(a => a.getAttribute('onclick') && a.getAttribute('onclick').includes("'gastospadres'"));
    cambiarModuloAdmin('gastospadres', linkGastos).then(() => {
        verDetalleGastosPadre(username);
    });
}

function inyectarNuevasFunciones() {
    aplicarTemaGuardado();
    forzarNombreSIGECO28();

    const navActions = document.querySelector('#navbarApp .ms-auto');
    if (navActions && !document.getElementById('btn-toggle-darkmode')) {
        const btnLogout = navActions.querySelector('button[onclick="cerrarSesion()"]');
        const btnDark = document.createElement('button');
        btnDark.type = 'button';
        btnDark.id = 'btn-toggle-darkmode';
        btnDark.className = 'btn btn-outline-info btn-sm fw-bold me-2 rounded-pill px-3';
        btnDark.onclick = alternarModoOscuro;
        btnDark.innerHTML = '<i class="bi bi-moon-stars-fill me-1"></i><span>Modo Oscuro</span>';
        if (btnLogout) {
            navActions.insertBefore(btnDark, btnLogout);
        } else {
            navActions.appendChild(btnDark);
        }
        actualizarBotonesTema(localStorage.getItem('temaSIGECO') || 'light');
    }

    const vistaApp = document.getElementById('vista-app');
    if (vistaApp && !document.getElementById('sfs-footer-app')) {
        const footerApp = `
            <footer id="sfs-footer-app" class="text-center py-4 mt-5 border-top">
                <p class="mb-1 text-muted small">
                    Desarrollado por <a href="https://www.sfslatams.com/" target="_blank" class="text-primary fw-bold text-decoration-none">SmartFastSolution LATAM</a>
                </p>
                <a href="mailto:infosfs@sfslatams.com" class="text-success fw-bold text-decoration-none small">
                    <i class="bi bi-envelope-at-fill me-1"></i> infosfs@sfslatams.com
                </a>
            </footer>
        `;
        vistaApp.insertAdjacentHTML('beforeend', footerApp);
    }

    const filePago = document.getElementById('pago-voucher-file');
    if(filePago) {
        filePago.setAttribute('accept', '.jpg, .jpeg');
        filePago.setAttribute('title', 'Solo imágenes JPG');
    }

    const formEgreso = document.getElementById('form-egreso');

    if (formEgreso && !document.getElementById('egreso-file')) {
        const btnSubmit = formEgreso.querySelector('button[type="submit"]');

        if (btnSubmit) {
            btnSubmit.insertAdjacentHTML('beforebegin', `
                <div class="mb-3">
                    <label class="fw-bold"><i class="bi bi-cloud-arrow-up-fill me-1"></i> Comprobante de Pago / Factura</label>
                    <input type="file" class="form-control" id="egreso-file" accept=".pdf, .jpg, .jpeg">
                    <div id="feedback-egreso-file" class="text-success small mt-1 oculto"></div>
                </div>
            `);

            document.getElementById('egreso-file').addEventListener('change', function(e) {
                const fb = document.getElementById('feedback-egreso-file');

                if (this.files.length > 0) {
                    fb.innerHTML = `<i class="bi bi-check-circle-fill me-1"></i> ${this.files[0].name}`;
                    fb.classList.remove('oculto');
                    this.classList.add('is-valid');
                } else {
                    fb.classList.add('oculto');
                    this.classList.remove('is-valid');
                }
            });
        }
    }

    const adminPortal = document.getElementById('portal-admin');

    if (adminPortal && !document.getElementById('admin-modulo-curso')) {
        const moduloCursoHTML = `
        <div id="admin-modulo-curso" class="oculto mb-4">
            <div class="card shadow-sm mb-4 border-primary" id="filtro-curso-global">
                <div class="card-body p-3 bg-light rounded">
                    <div class="d-flex flex-column flex-md-row align-items-md-center">
                        <label class="fw-bold text-primary mb-2 mb-md-0 me-md-3 text-nowrap">
                            <i class="bi bi-funnel-fill me-2"></i>Filtrar vistas por Curso/Paralelo:
                        </label>
                        <select class="form-select border-primary shadow-sm w-100" id="select-filtro-curso" onchange="aplicarFiltroCurso(this.value)">
                            <option value="TODOS">Todos los Cursos (General)</option>
                        </select>
                    </div>
                </div>
            </div>

            <h4 class="text-primary fw-bold mb-3"><i class="bi bi-bar-chart-fill me-2"></i>Recaudación por Curso</h4>
            <div class="table-responsive bg-white rounded shadow border p-3 mb-4">
                <table class="table table-hover align-middle text-center">
                    <thead class="table-primary">
                        <tr>
                            <th>Curso / Paralelo</th>
                            <th>Total Alumnos</th>
                            <th>Total Recaudado</th>
                            <th>Meta a Recaudar</th>
                        </tr>
                    </thead>
                    <tbody id="tabla-dashboard-curso"></tbody>
                </table>
            </div>

            <h4 class="text-primary fw-bold mb-3"><i class="bi bi-graph-up-arrow me-2"></i>Avance por Paralelo</h4>
            <div id="contenedor-barras-curso" class="bg-white rounded shadow border p-3">
                <!-- Se llena dinámicamente en renderizarDashboardCurso -->
            </div>
        </div>`;
        adminPortal.insertAdjacentHTML('beforeend', moduloCursoHTML);
    } else if (adminPortal && document.getElementById('admin-modulo-curso') && !document.getElementById('contenedor-barras-curso')) {
        document.getElementById('admin-modulo-curso').insertAdjacentHTML('beforeend', `
            <h4 class="text-primary fw-bold mb-3 mt-4"><i class="bi bi-graph-up-arrow me-2"></i>Avance por Paralelo</h4>
            <div id="contenedor-barras-curso" class="bg-white rounded shadow border p-3"></div>
        `);
    }

    if (!document.getElementById('modalActividad')) {
        const modalHTML = `
        <div class="modal fade" id="modalActividad" tabindex="-1">
            <div class="modal-dialog">
                <div class="modal-content">
                    <div class="modal-header bg-success text-white">
                        <h5 class="modal-title"><i class="bi bi-cash-coin me-2"></i>Registrar Ingreso por Actividad</h5>
                        <button type="button" class="btn-close btn-close-white" data-bs-dismiss="modal"></button>
                    </div>
                    <div class="modal-body">
                        <form id="form-actividad">
                            <div class="alert alert-info small">
                                <strong>Nota Importante:</strong> Al guardar esta actividad, se generará automáticamente una deuda a los padres del paralelo seleccionado para que puedan abonarla en su Estado de Cuenta.
                            </div>
                            <div class="mb-3">
                                <label class="fw-bold">Curso / Paralelo</label>
                                <select class="form-select" id="act-curso" required>
                                    <option value="">-- Seleccione un Curso --</option>
                                    <option value="TODOS">🌐 Todos los Cursos (General)</option>
                                </select>
                            </div>
                            <div class="mb-3">
                                <label class="fw-bold">Descripción (Ej. Rifa, Bingo)</label>
                                <input type="text" class="form-control" id="act-desc" required>
                            </div>
                            <div class="mb-3">
                                <label class="fw-bold">Fecha</label>
                                <input type="date" class="form-control" id="act-fecha" required>
                            </div>
                            <div class="mb-3">
                                <label class="fw-bold">Valor Recaudado / Cuota ($)</label>
                                <input type="number" step="0.01" class="form-control" id="act-valor" required>
                            </div>
                            <div class="mb-3">
                                <label class="fw-bold">Respaldo (PDF - Máx 3MB)</label>
                                <input type="file" class="form-control" id="act-file" accept=".pdf" required>
                                <div id="feedback-act-file" class="text-success small mt-1 oculto"></div>
                            </div>
                            <button type="submit" class="btn btn-success w-100 fw-bold">Guardar Actividad y Asignar Deudas</button>
                        </form>
                    </div>
                </div>
            </div>
        </div>`;

        document.body.insertAdjacentHTML('beforeend', modalHTML);
        document.getElementById('form-actividad').addEventListener('submit', registrarActividad);

        document.getElementById('act-file').addEventListener('change', function(e) {
            const fb = document.getElementById('feedback-act-file');

            if (this.files.length > 0) {
                fb.innerHTML = `<i class="bi bi-check-circle-fill me-1"></i> ${this.files[0].name}`;
                fb.classList.remove('oculto');
                this.classList.add('is-valid');
            } else {
                fb.classList.add('oculto');
                this.classList.remove('is-valid');
            }
        });
    }

    if (!document.getElementById('modalGastosPadreAdmin')) {
        const modalGastosHTML = `
        <div class="modal fade" id="modalGastosPadreAdmin" tabindex="-1">
            <div class="modal-dialog">
                <div class="modal-content">
                    <div class="modal-header bg-danger text-white">
                        <h5 class="modal-title"><i class="bi bi-bag-plus-fill me-2"></i>Asignar Gasto Manual (1x1)</h5>
                        <button type="button" class="btn-close btn-close-white" data-bs-dismiss="modal"></button>
                    </div>
                    <div class="modal-body">
                        <form id="form-asignar-gasto">
                            <div class="mb-3">
                                <label class="fw-bold">Seleccionar Padre:</label>
                                <select class="form-select" id="gasto-asignar-usuario" required>
                                    <!-- Se llena automáticamente -->
                                </select>
                            </div>
                            <div class="mb-3">
                                <label class="fw-bold">Concepto (Ej. Anuario, Chompa)</label>
                                <input type="text" class="form-control" id="gasto-asignar-desc" required>
                            </div>
                            <div class="mb-3">
                                <label class="fw-bold">Fecha</label>
                                <input type="date" class="form-control" id="gasto-asignar-fecha" required>
                            </div>
                            <div class="mb-3">
                                <label class="fw-bold">Valor a Cobrar ($)</label>
                                <input type="number" step="0.01" class="form-control" id="gasto-asignar-valor" required>
                            </div>
                            <button type="submit" class="btn btn-danger w-100 fw-bold">Guardar Gasto Simple</button>
                        </form>
                    </div>
                </div>
            </div>
        </div>`;

        document.body.insertAdjacentHTML('beforeend', modalGastosHTML);
        document.getElementById('form-asignar-gasto').addEventListener('submit', guardarNuevoGastoAdmin);
    }

    // MODAL NUEVO: ASIGNAR RUBRO MARCANDO PADRES CON CHECKBOXES
    if (!document.getElementById('modalAsignarDeudaCheckboxes')) {
        const modalAdcHTML = `
        <div class="modal fade" id="modalAsignarDeudaCheckboxes" tabindex="-1">
            <div class="modal-dialog modal-xl">
                <div class="modal-content">
                    <div class="modal-header bg-primary text-white">
                        <h5 class="modal-title fw-bold"><i class="bi bi-ui-checks me-2"></i>Asignar Rubro / Deuda Seleccionando Padres</h5>
                        <button type="button" class="btn-close btn-close-white" data-bs-dismiss="modal"></button>
                    </div>
                    <div class="modal-body">
                        <form id="form-asignar-deuda-check">
                            <div class="row g-3 mb-3 p-3 bg-light rounded border">
                                <div class="col-md-5">
                                    <label class="fw-bold">Concepto / Rubro:</label>
                                    <input type="text" class="form-control border-primary" id="adc-concepto" placeholder="Ej: Anuario, Chompa, Kit..." required>
                                </div>
                                <div class="col-md-3">
                                    <label class="fw-bold">Valor ($):</label>
                                    <input type="number" step="0.01" class="form-control border-primary fw-bold text-danger" id="adc-valor" placeholder="165.00" oninput="actualizarResumenDeudaCheck()" required>
                                </div>
                                <div class="col-md-4">
                                    <label class="fw-bold">Fecha:</label>
                                    <input type="date" class="form-control border-primary" id="adc-fecha" required>
                                </div>
                            </div>

                            <div class="row g-2 mb-3 align-items-center">
                                <div class="col-md-4">
                                    <select class="form-select border-dark fw-bold" id="adc-filtro-curso" onchange="filtrarTablaDeudaCheck()">
                                        <option value="TODOS">Todos los Paralelos</option>
                                    </select>
                                </div>
                                <div class="col-md-4">
                                    <input type="text" class="form-control" id="adc-buscador" placeholder="Buscar padre por nombre o cédula..." onkeyup="filtrarTablaDeudaCheck()">
                                </div>
                                <div class="col-md-4 d-flex gap-2 justify-content-md-end">
                                    <button type="button" class="btn btn-sm btn-outline-primary fw-bold" onclick="toggleVisiblesDeudaCheck(true)">
                                        <i class="bi bi-check-all me-1"></i>Marcar Visibles
                                    </button>
                                    <button type="button" class="btn btn-sm btn-outline-secondary fw-bold" onclick="toggleVisiblesDeudaCheck(false)">
                                        <i class="bi bi-x-lg me-1"></i>Desmarcar
                                    </button>
                                </div>
                            </div>

                            <div class="table-responsive border rounded shadow-sm" style="max-height: 360px; overflow-y: auto;">
                                <table class="table table-hover align-middle text-center mb-0">
                                    <thead class="table-primary" style="position: sticky; top: 0; z-index: 2;">
                                        <tr>
                                            <th style="width: 50px;">
                                                <input type="checkbox" class="form-check-input" id="adc-check-todos" onchange="toggleVisiblesDeudaCheck()" title="Marcar/Desmarcar visibles">
                                            </th>
                                            <th class="text-start">Padre / Estudiante</th>
                                            <th>Usuario / Cédula</th>
                                            <th>Paralelo</th>
                                        </tr>
                                    </thead>
                                    <tbody id="adc-tabla-padres"></tbody>
                                </table>
                            </div>

                            <div class="d-flex flex-column flex-md-row justify-content-between align-items-md-center mt-3 pt-3 border-top">
                                <div id="adc-resumen-seleccion" class="mb-2 mb-md-0">
                                    <span class="badge bg-primary fs-6 me-2">0 padre(s) marcado(s)</span>
                                    <span class="text-dark fw-bold">Total a cargar: <span class="text-danger">$0.00</span></span>
                                </div>
                                <button type="submit" class="btn btn-primary fw-bold px-4 py-2 shadow" id="btn-adc-submit">
                                    <i class="bi bi-cloud-upload-fill me-2"></i>Subir Deuda a Seleccionados
                                </button>
                            </div>
                        </form>
                    </div>
                </div>
            </div>
        </div>`;

        document.body.insertAdjacentHTML('beforeend', modalAdcHTML);
        document.getElementById('form-asignar-deuda-check').addEventListener('submit', procesarAsignarDeudaCheck);
    }

    if (!document.getElementById('modalCargaMasivaGastos')) {
        const modalMasivaHTML = `
        <div class="modal fade" id="modalCargaMasivaGastos" tabindex="-1">
            <div class="modal-dialog modal-lg">
                <div class="modal-content">
                    <div class="modal-header bg-dark text-white">
                        <h5 class="modal-title"><i class="bi bi-file-earmark-spreadsheet-fill me-2"></i>Carga Masiva desde Texto</h5>
                        <button type="button" class="btn-close btn-close-white" data-bs-dismiss="modal"></button>
                    </div>
                    <div class="modal-body">
                        <form id="form-carga-masiva">
                            <div class="alert alert-info small">
                                <strong>Instrucciones:</strong> Copia en tu Excel las celdas de Concepto y Valor y pégalas abajo. El sistema ignorará las columnas vacías automáticamente.
                            </div>
                            <div class="row mb-3">
                                <div class="col-md-6">
                                    <label class="fw-bold">Seleccionar Padre(s):</label>
                                    <select class="form-select" id="carga-masiva-usuario" required>
                                        <!-- Se llena en abrirModalCargaMasiva() -->
                                    </select>
                                </div>
                                <div class="col-md-6 mt-2 mt-md-0">
                                    <label class="fw-bold">Fecha de Asignación:</label>
                                    <input type="date" class="form-control" id="carga-masiva-fecha" required>
                                </div>
                            </div>
                            <div class="mb-3">
                                <label class="fw-bold"><i class="bi bi-clipboard-data me-1"></i>Pega aquí las celdas copiadas de Excel:</label>
                                <textarea class="form-control" id="carga-masiva-texto" rows="8" required></textarea>
                            </div>
                            <button type="submit" class="btn btn-dark w-100 fw-bold fs-5" id="btn-carga-masiva">Subir Rubros Masivamente</button>
                        </form>
                    </div>
                </div>
            </div>
        </div>`;

        document.body.insertAdjacentHTML('beforeend', modalMasivaHTML);
        document.getElementById('form-carga-masiva').addEventListener('submit', procesarCargaMasiva);
    }

    // MODAL DE EXCEL NUEVO (REEMPLAZA AL DE TEXTO)
    if (!document.getElementById('modalHistorialExcel')) {
        const modalHistorialHTML = `
        <div class="modal fade" id="modalHistorialExcel" tabindex="-1">
            <div class="modal-dialog modal-lg">
                <div class="modal-content">
                    <div class="modal-header bg-warning text-dark">
                        <h5 class="modal-title fw-bold"><i class="bi bi-file-earmark-excel-fill me-2"></i>Subir Historial Directo (Excel)</h5>
                        <button type="button" class="btn-close" data-bs-dismiss="modal"></button>
                    </div>
                    <div class="modal-body">
                        <form id="form-historial-excel">
                            <div class="alert alert-warning small text-dark">
                                <strong>Instrucciones:</strong> Sube directamente el archivo Excel (.xlsx) del alumno que te envió el ingeniero. El sistema leerá los Ingresos y Gastos automáticamente.
                            </div>
                            <div class="mb-3">
                                <label class="fw-bold">Seleccionar Padre/Alumno:</label>
                                <select class="form-select border-warning shadow-sm" id="historial-usuario" required></select>
                            </div>
                            <div class="mb-4">
                                <label class="fw-bold"><i class="bi bi-upload me-1"></i>Archivo Excel del Alumno (.xlsx):</label>
                                <input type="file" class="form-control border-warning shadow-sm" id="historial-file" accept=".xlsx, .xls" required>
                            </div>
                            <button type="submit" class="btn btn-warning w-100 fw-bold fs-5 text-dark shadow" id="btn-historial-excel">
                                <i class="bi bi-magic me-1"></i> Leer Excel y Guardar Datos
                            </button>
                        </form>
                    </div>
                </div>
            </div>
        </div>`;

        document.body.insertAdjacentHTML('beforeend', modalHistorialHTML);
        document.getElementById('form-historial-excel').addEventListener('submit', procesarHistorialExcel);
    }

    if (!document.getElementById('modalPagoMasivoRubro')) {
        const modalPMRHTML = `
        <div class="modal fade" id="modalPagoMasivoRubro" tabindex="-1">
            <div class="modal-dialog">
                <div class="modal-content">
                    <div class="modal-header bg-success text-white">
                        <h5 class="modal-title"><i class="bi bi-check2-all me-2"></i>Marcar Rubros como PAGADOS a Todos</h5>
                        <button type="button" class="btn-close btn-close-white" data-bs-dismiss="modal"></button>
                    </div>
                    <div class="modal-body">
                        <div class="alert alert-info small">
                            <strong>¿Cómo funciona?</strong> Selecciona uno o varios rubros de abajo. El sistema buscará a <b>todos los padres</b> que lo deban y se los marcará como <b>PAGADO</b> instantáneamente.
                        </div>
                        <form id="form-pago-masivo-rubro">
                            <div class="mb-3">
                                <label class="fw-bold">Aplicar a:</label>
                                <select class="form-select border-success" id="pmr-curso"></select>
                            </div>
                            <div class="mb-4">
                                <label class="fw-bold mb-2">Selecciona los Rubros que ya pagaron:</label>
                                <div id="pmr-lista-rubros" class="border border-success rounded p-2 shadow-sm bg-light" style="max-height: 220px; overflow-y: auto;">
                                </div>
                            </div>
                            <button type="submit" class="btn btn-success w-100 fw-bold fs-5 shadow-sm" id="btn-pmr-submit">
                                <i class="bi bi-lightning-charge-fill me-1"></i> Ejecutar Pago Masivo
                            </button>
                        </form>
                    </div>
                </div>
            </div>
        </div>`;

        document.body.insertAdjacentHTML('beforeend', modalPMRHTML);
        document.getElementById('form-pago-masivo-rubro').addEventListener('submit', procesarPagoMasivoRubro);
    }

    if (!document.getElementById('modalFiestaPadre')) {
        const modalFiestaHTML = `
        <div class="modal fade" id="modalFiestaPadre" tabindex="-1">
            <div class="modal-dialog">
                <div class="modal-content">
                    <div class="modal-header bg-primary text-white">
                        <h5 class="modal-title"><i class="bi bi-balloon-fill me-2"></i>Invitados a la Fiesta Familiar</h5>
                        <button type="button" class="btn-close btn-close-white" data-bs-dismiss="modal"></button>
                    </div>
                    <div class="modal-body">
                        <form id="form-fiesta-padre">
                            <div class="alert alert-info small">
                                <strong>Valores Oficiales del Comité:</strong><br>
                                - Adultos: $${PRECIO_ADULTO.toFixed(2)} c/u<br>
                                - Niños: $${PRECIO_NINO.toFixed(2)} c/u
                            </div>
                            <div class="row mb-3">
                                <div class="col-6">
                                    <label class="fw-bold">Cantidad Adultos</label>
                                    <input type="number" class="form-control" id="padre-adultos" min="0" value="0" required>
                                </div>
                                <div class="col-6">
                                    <label class="fw-bold">Cantidad Niños</label>
                                    <input type="number" class="form-control" id="padre-ninos" min="0" value="0" required>
                                </div>
                            </div>
                            <button type="submit" class="btn btn-primary w-100 fw-bold">Confirmar Asistencia</button>
                        </form>
                    </div>
                </div>
            </div>
        </div>`;

        document.body.insertAdjacentHTML('beforeend', modalFiestaHTML);
        document.getElementById('form-fiesta-padre').addEventListener('submit', guardarFiestaPadre);
    }

    if (adminPortal && !document.getElementById('admin-modulo-actividades')) {
        const moduloActividadesHTML = `
        <div id="admin-modulo-actividades" class="oculto mb-4">
            <div class="d-flex flex-column flex-md-row justify-content-between align-items-md-center mb-3 border-bottom pb-2">
                <h4 class="text-primary fw-bold mb-3 mb-md-0"><i class="bi bi-cash-coin me-2"></i>Ingresos por Actividades Extra</h4>
                <button class="btn btn-success shadow-sm fw-bold" onclick="abrirModalActividad()">
                    <i class="bi bi-plus-circle me-1"></i> Registrar Ingreso
                </button>
            </div>
            <div class="table-responsive bg-white rounded shadow border p-3">
                <table class="table table-hover align-middle text-center">
                    <thead class="table-success">
                        <tr>
                            <th>Fecha</th>
                            <th>Paralelo</th>
                            <th>Descripción</th>
                            <th>Valor Recaudado</th>
                            <th>Respaldo</th>
                        </tr>
                    </thead>
                    <tbody id="tabla-actividades"></tbody>
                </table>
            </div>
        </div>`;

        adminPortal.insertAdjacentHTML('beforeend', moduloActividadesHTML);
    }

    // MÓDULO NUEVO: ESTADOS DE CUENTA DESDE LA CUENTA DEL ADMINISTRADOR
    if (adminPortal && !document.getElementById('admin-modulo-estadoscuenta')) {
        const moduloEstadosCuentaHTML = `
        <div id="admin-modulo-estadoscuenta" class="oculto bg-white p-4 rounded-4 shadow-sm mb-4">
            <div class="d-flex flex-column flex-md-row justify-content-between align-items-md-center mb-4 border-bottom pb-2">
                <h3 class="fw-bold mb-2 mb-md-0" style="color: #1e3c72;">
                    <i class="bi bi-file-earmark-spreadsheet me-2 text-primary"></i>Estados de Cuenta por Padre / Estudiante
                </h3>
            </div>

            <div class="row g-3 mb-4 p-3 bg-light rounded border">
                <div class="col-md-3">
                    <label class="fw-bold text-dark small mb-1">1. Filtrar Paralelo:</label>
                    <select id="ec-admin-filtro-curso" class="form-select border-primary fw-bold" onchange="actualizarSelectorEstadosCuentaAdmin()">
                        <option value="TODOS">Todos los Paralelos</option>
                    </select>
                </div>
                <div class="col-md-4">
                    <label class="fw-bold text-dark small mb-1">2. Buscar por Nombre o Cédula:</label>
                    <input type="text" id="ec-admin-buscador" class="form-control border-primary" placeholder="Escribe apellido, nombre o cédula..." onkeyup="actualizarSelectorEstadosCuentaAdmin()">
                </div>
                <div class="col-md-5">
                    <label class="fw-bold text-dark small mb-1">3. Seleccionar Padre / Estudiante:</label>
                    <select id="ec-admin-select-padre" class="form-select border-primary fw-bold" onchange="renderizarEstadoCuentaAdmin(this.value)">
                        <option value="">-- Seleccione un Padre / Estudiante --</option>
                    </select>
                </div>
            </div>

            <div id="ec-admin-contenido">
                <div class="alert alert-light border text-center text-muted py-5">
                    <i class="bi bi-person-badge fs-1 d-block mb-2 text-primary"></i>
                    Seleccione un padre o estudiante de la lista superior para visualizar su Estado de Cuenta completo.
                </div>
            </div>
        </div>`;

        adminPortal.insertAdjacentHTML('afterbegin', moduloEstadosCuentaHTML);
    }

    if (adminPortal && !document.getElementById('admin-modulo-gastospadres')) {
        const moduloGastosHTML = `
        <div id="admin-modulo-gastospadres" class="oculto mb-4">
            <div class="d-flex flex-column flex-md-row justify-content-between align-items-md-center mb-3 border-bottom pb-2">
                <h4 class="text-danger fw-bold mb-3 mb-md-0"><i class="bi bi-bag-x-fill me-2"></i>Deudas por Rubros (Padres)</h4>

                <div class="d-flex flex-wrap gap-2">
                    <button class="btn btn-primary shadow-sm fw-bold" onclick="abrirModalAsignarDeudaCheck()">
                        <i class="bi bi-ui-checks me-1"></i> Asignar Rubro (Marcar Padres)
                    </button>
                    <button class="btn btn-danger shadow-sm fw-bold" onclick="abrirModalGastoAdmin()">
                        <i class="bi bi-plus-circle me-1"></i> Asignar 1x1
                    </button>
                    <button class="btn btn-dark shadow-sm fw-bold" onclick="abrirModalCargaMasiva()">
                        <i class="bi bi-file-earmark-spreadsheet-fill me-1"></i> Carga Masiva (Texto)
                    </button>
                    <button class="btn btn-warning shadow-sm fw-bold text-dark" onclick="abrirModalHistorialExcel()">
                        <i class="bi bi-file-excel-fill me-1"></i> Historial Directo (Excel)
                    </button>
                    <button class="btn btn-success shadow-sm fw-bold" onclick="abrirModalPagoMasivoRubro()">
                        <i class="bi bi-check2-all me-1"></i> Pagar a Todos
                    </button>
                </div>
            </div>

            <div id="vista-lista-padres-gastos">
                <div class="row mb-3">
                    <div class="col-md-6 mb-2 mb-md-0">
                        <div class="input-group shadow-sm">
                            <span class="input-group-text bg-white border-danger text-danger"><i class="bi bi-search"></i></span>
                            <input type="text" id="buscador-padres-gastos" class="form-control border-danger" placeholder="Buscar padre por nombre..." onkeyup="filtrarPadresGastos()">
                        </div>
                    </div>
                    <div class="col-md-6">
                        <select id="filtro-local-gastos" class="form-select border-danger fw-bold shadow-sm" onchange="aplicarFiltroGastos(this.value)">
                            <option value="TODOS">Todos los Paralelos</option>
                        </select>
                    </div>
                </div>
                <div class="table-responsive bg-white rounded shadow border p-3">
                    <table class="table table-hover align-middle text-center">
                        <thead class="table-danger">
                            <tr>
                                <th>Padre de Familia</th>
                                <th>Paralelo</th>
                                <th>Total Deuda Rubros</th>
                                <th>Acciones</th>
                            </tr>
                        </thead>
                        <tbody id="tabla-padres-gastos"></tbody>
                    </table>
                </div>
            </div>

            <div id="vista-detalle-padre-gastos" class="oculto">
                <div class="d-flex flex-column flex-md-row justify-content-between align-items-md-center mb-3 p-3 bg-light rounded border">
                    <h5 class="fw-bold text-dark mb-3 mb-md-0" id="titulo-detalle-gastos-padre"></h5>
                    <div class="d-flex flex-wrap gap-2 mt-2 mt-md-0 align-items-start">
                        <button class="btn btn-sm btn-success fw-bold shadow-sm" id="btn-pagar-seleccionados" onclick="cambiarEstadoSeleccionados('PAGADO')">
                            <i class="bi bi-check-circle-fill me-1"></i>Pagar Seleccionados
                        </button>
                        <button class="btn btn-sm btn-danger fw-bold shadow-sm" id="btn-borrar-seleccionados" onclick="eliminarGastosSeleccionados()">
                            <i class="bi bi-trash-fill me-1"></i>Borrar Seleccionados
                        </button>
                        <button class="btn btn-sm btn-secondary fw-bold shadow-sm" onclick="volverListaPadresGastos()">
                            <i class="bi bi-arrow-left-circle-fill me-1"></i>Volver a la lista
                        </button>
                    </div>
                </div>
                <div class="table-responsive bg-white rounded shadow border p-3">
                    <table class="table table-hover align-middle text-center">
                        <thead class="table-danger">
                            <tr>
                                <th style="width: 40px;">
                                    <input type="checkbox" class="form-check-input" id="chk-all-gastos" onchange="toggleAllGastos(this)" title="Seleccionar Todo">
                                </th>
                                <th>Fecha</th>
                                <th>Concepto (Deuda)</th>
                                <th>Valor Original</th>
                                <th>Saldo Pendiente</th>
                                <th>Estado</th>
                                <th>Acciones Manuales</th>
                            </tr>
                        </thead>
                        <tbody id="tabla-detalle-gastos"></tbody>
                    </table>
                </div>
            </div>
        </div>`;

        adminPortal.insertAdjacentHTML('afterbegin', moduloGastosHTML);
    }

    const moduloPagos = document.getElementById('admin-modulo-pagos');
    if (moduloPagos && !document.getElementById('barra-orden-pagos')) {
        const tablaModernPagos = moduloPagos.querySelector('.table-modern');
        if (tablaModernPagos) {
            const barraOrdenHTML = `
                <div id="barra-orden-pagos" class="d-flex flex-wrap justify-content-end align-items-center gap-2 mb-3">
                    <label for="select-orden-pagos" class="fw-bold text-secondary small mb-0">
                        <i class="bi bi-sort-down me-1 text-primary"></i>Ordenar por:
                    </label>
                    <select id="select-orden-pagos" class="form-select form-select-sm border-primary fw-bold shadow-sm" style="width: auto; min-width: 240px;" onchange="cambiarOrdenPagos(this.value)">
                        <option value="fecha_desc">Fecha (Más reciente primero)</option>
                        <option value="fecha_asc">Fecha (Más antigua primero)</option>
                        <option value="nombre_asc">Nombre (A - Z)</option>
                        <option value="nombre_desc">Nombre (Z - A)</option>
                    </select>
                </div>
            `;
            tablaModernPagos.insertAdjacentHTML('beforebegin', barraOrdenHTML);
        }

        const thsPagos = moduloPagos.querySelectorAll('thead th');
        if (thsPagos.length >= 3) {
            thsPagos[0].style.cursor = 'pointer';
            thsPagos[0].title = 'Clic para ordenar por Nombre';
            thsPagos[0].innerHTML = `Nombre <i id="icono-orden-pagos-nombre" class="bi bi-arrow-down-up ms-1 text-muted"></i>`;
            thsPagos[0].onclick = () => alternarOrdenColumnaPagos('nombre');

            thsPagos[2].style.cursor = 'pointer';
            thsPagos[2].title = 'Clic para ordenar por Fecha';
            thsPagos[2].innerHTML = `Fecha <i id="icono-orden-pagos-fecha" class="bi bi-sort-numeric-down-alt ms-1 text-primary"></i>`;
            thsPagos[2].onclick = () => alternarOrdenColumnaPagos('fecha');
        }

        actualizarIndicadoresOrdenPagos();
    }
}

// LOGICA DE LECTURA DIRECTA DE EXCEL
function abrirModalHistorialExcel() {
    document.getElementById('form-historial-excel').reset();
    const sel = document.getElementById('historial-usuario');
    sel.innerHTML = `<option value="">-- Seleccione a quién subirle el historial --</option>`;
    
    let padres = usuariosBD.filter(u => u.rol === 'PADRE');
    padres.sort((a, b) => a.nombre.localeCompare(b.nombre));
    padres.forEach(u => {
        sel.innerHTML += `<option value="${u.username}">${u.nombre} (Paralelo ${u.curso||'Sin curso'})</option>`;
    });

    bootstrap.Modal.getOrCreateInstance(document.getElementById('modalHistorialExcel')).show();
}

async function procesarHistorialExcel(e) {
    e.preventDefault();
    const usuarioSel = document.getElementById('historial-usuario').value;
    const fileInput = document.getElementById('historial-file');

    if (fileInput.files.length === 0) {
        mostrarAlerta("Por favor, selecciona un archivo Excel.", "⚠️");
        return;
    }

    if (typeof XLSX === 'undefined') {
        mostrarAlerta("Falta el lector de Excel. Asegúrate de poner el script en tu HTML.", "❌");
        return;
    }

    const btn = document.getElementById('btn-historial-excel');
    btn.disabled = true;
    btn.innerHTML = `<span class="spinner-border spinner-border-sm me-2"></span> Analizando Excel...`;

    const file = fileInput.files[0];
    const reader = new FileReader();

    reader.onload = async function(e) {
        try {
            const data = new Uint8Array(e.target.result);
            const workbook = XLSX.read(data, {type: 'array'});
            const firstSheetName = workbook.SheetNames[0]; 
            const worksheet = workbook.Sheets[firstSheetName];
            
            const excelData = XLSX.utils.sheet_to_json(worksheet, {header: 1, raw: false});

            let registros = [];
            let lastDate = new Date().toISOString().split('T')[0];

            for (let i = 0; i < excelData.length; i++) {
                let fila = excelData[i];
                if (!fila || fila.length === 0) continue;

                let rawFecha = fila[0];
                let comp = fila[1] ? String(fila[1]).trim() : '-';
                let concepto = fila[2] ? String(fila[2]).trim() : '';
                
                let strIngreso = String(fila[3] || '0').replace('$', '').replace(',', '').trim();
                let strGasto = String(fila[4] || '0').replace('$', '').replace(',', '').trim();
                
                let ingreso = parseFloat(strIngreso) || 0;
                let gasto = parseFloat(strGasto) || 0;

                // Filtros para ignorar encabezados del Excel
                if (concepto.toLowerCase().includes('concepto') || concepto.toLowerCase().includes('anuario')) continue;
                if (ingreso === 0 && gasto === 0) continue;

                if (rawFecha && String(rawFecha).trim() !== '') {
                    lastDate = normalizarFechaISO(rawFecha);
                }

                registros.push({ fecha: lastDate, comp, concepto, ingreso, gasto });
            }

            if (registros.length === 0) {
                mostrarAlerta("No se encontraron ingresos o gastos en el Excel.", "⚠️");
                btn.disabled = false;
                btn.innerHTML = "<i class='bi bi-magic me-1'></i> Leer Excel y Guardar Datos";
                return;
            }

            if(!confirm(`Se detectaron ${registros.length} movimientos de ingresos y gastos en el Excel. ¿Deseas guardarlos en el sistema?`)) {
                btn.disabled = false;
                btn.innerHTML = "<i class='bi bi-magic me-1'></i> Leer Excel y Guardar Datos";
                return;
            }

            btn.innerHTML = `<span class="spinner-border spinner-border-sm me-2"></span> Guardando en BD...`;

            let exitosIngresos = 0;
            let exitosGastos = 0;

            for (let reg of registros) {
                if (reg.ingreso > 0) {
                    try {
                        let payloadPago = {
                            usuario: usuarioSel,
                            fecha: reg.fecha,
                            voucher: `${reg.comp} || ${reg.concepto}`,
                            valor: reg.ingreso,
                            voucher_b64: ""
                        };
                        await fetch(`${API_URL}/pagos`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(payloadPago) });
                        exitosIngresos++;
                        
                        await cargarDatosDesdeServidor();
                        let pagosUsu = pagosGlobales.filter(p => p.usuario === usuarioSel && p.estado === 'PENDIENTE');
                        if(pagosUsu.length > 0) {
                            let ultPago = pagosUsu[pagosUsu.length - 1];
                            await fetch(`${API_URL}/pagos/validar`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({id: ultPago.id}) });
                        }
                    } catch(e) {
                        console.error(e);
                    }
                }

                if (reg.gasto > 0) {
                    try {
                        let payloadGasto = {
                            usuario: usuarioSel,
                            concepto: reg.concepto,
                            fecha: reg.fecha,
                            valor: reg.gasto
                        };
                        await fetch(`${API_URL}/gastos`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(payloadGasto) });
                        exitosGastos++;
                    } catch(e) {
                        console.error(e);
                    }
                }
            }

            btn.disabled = false;
            btn.innerHTML = `<i class='bi bi-magic me-1'></i> Leer Excel y Guardar Datos`;
            bootstrap.Modal.getInstance(document.getElementById('modalHistorialExcel')).hide();
            mostrarAlerta(`¡Éxito! Archivo procesado: ${exitosIngresos} Ingresos y ${exitosGastos} Gastos registrados.`, "✅");
            renderizarTodasLasTablasAdmin();

        } catch (error) {
            console.error(error);
            mostrarAlerta("Error al leer el archivo Excel. Asegúrate de que no esté corrupto.", "❌");
            btn.disabled = false;
            btn.innerHTML = "<i class='bi bi-magic me-1'></i> Leer Excel y Guardar Datos";
        }
    };
    reader.readAsArrayBuffer(file);
}

function abrirModalCargaMasiva() {
    document.getElementById('form-carga-masiva').reset();

    document.getElementById('carga-masiva-fecha').value = new Date().toISOString().split('T')[0];

    const sel = document.getElementById('carga-masiva-usuario');
    sel.innerHTML = `
        <option value="">-- Seleccione a quién asignar la lista --</option>
        <option value="TODOS" class="fw-bold text-danger">⚠️ A TODOS LOS PADRES DEL COLEGIO</option>
    `;

    let padres = usuariosBD.filter(u => u.rol === 'PADRE');
    padres.sort((a, b) => a.nombre.localeCompare(b.nombre));

    padres.forEach(u => {
        sel.innerHTML += `<option value="${u.username}">${u.nombre} (Paralelo ${u.curso||'Sin curso'})</option>`;
    });

    bootstrap.Modal.getOrCreateInstance(document.getElementById('modalCargaMasivaGastos')).show();
}

async function procesarCargaMasiva(e) {
    e.preventDefault();
    const usuarioSel = document.getElementById('carga-masiva-usuario').value;
    const texto = document.getElementById('carga-masiva-texto').value;
    const fecha = document.getElementById('carga-masiva-fecha').value;

    const lineas = texto.split('\n');
    let rubrosValidos = [];

    for (let linea of lineas) {
        if (linea.trim() === '') {
            continue;
        }

        let celdas = linea.split('\t');
        let concepto = celdas[0] ? celdas[0].trim() : '';
        let valor = 0;

        for (let i = 1; i < celdas.length; i++) {
            let num = parseFloat(celdas[i].replace(',', '.').replace(/[^0-9.-]/g, ''));
            if (!isNaN(num) && num > 0) {
                valor = num;
                break;
            }
        }

        if (concepto !== '' && valor > 0) {
            rubrosValidos.push({ concepto, valor });
        }
    }

    if (rubrosValidos.length === 0) {
        mostrarAlerta("No se detectaron rubros válidos.", "⚠️");
        return;
    }

    if(!confirm(`Se detectaron ${rubrosValidos.length} rubros. ¿Proceder a subirlos?`)) {
        return;
    }

    const btn = document.getElementById('btn-carga-masiva');
    btn.disabled = true;
    btn.innerHTML = `<span class="spinner-border spinner-border-sm me-2"></span> Subiendo...`;

    let exitos = 0;

    for (let rubro of rubrosValidos) {
        try {
            let payload = {
                usuario: usuarioSel,
                concepto: rubro.concepto,
                fecha: fecha,
                valor: rubro.valor
            };

            let r = await fetch(`${API_URL}/gastos`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(payload)
            });

            if(r.ok) {
                exitos++;
            }
        } catch(e) {
            console.error("Error al subir rubro masivo", e);
        }
    }

    btn.disabled = false;
    btn.innerHTML = `Subir Rubros Masivamente`;

    bootstrap.Modal.getInstance(document.getElementById('modalCargaMasivaGastos')).hide();
    mostrarAlerta(`Carga completada: Se guardaron ${exitos} rubros.`, "✅");

    renderizarTodasLasTablasAdmin();
}

async function iniciarSesion(e) {
    e.preventDefault();
    const btnSubmit = document.querySelector('#form-login button[type="submit"]');
    const txtOriginal = btnSubmit ? btnSubmit.innerHTML : 'Iniciar Sesión';

    if (btnSubmit) {
        btnSubmit.disabled = true;
        btnSubmit.innerHTML = `<span class="spinner-border spinner-border-sm me-2"></span> Cargando datos...`;
    }

    let barra = document.getElementById('login-progress-bar');
    if(!barra) {
        barra = document.createElement('div');
        barra.id = 'login-progress-bar';
        barra.className = 'progress mt-3 shadow-sm';
        barra.style.height = '8px';
        barra.innerHTML = `<div class="progress-bar progress-bar-striped progress-bar-animated bg-success w-100"></div>`;
        document.getElementById('form-login').appendChild(barra);
    }
    barra.classList.remove('oculto');

    try {
        const bodyRequest = {
            username: document.getElementById('username').value.trim(),
            password: document.getElementById('password').value
        };

        const resp = await fetch(`${API_URL}/login`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(bodyRequest)
        });

        const data = await resp.json();

        if (data.exito) {
            sessionStorage.setItem('sesionSIGECO', JSON.stringify(data.usuario));

            await cargarDatosDesdeServidor();
            inyectarNuevasFunciones();

            if(data.usuario.debe_cambiar_clave === 1) {
                usuarioActual = data.usuario;
                document.getElementById('vista-login').classList.add('oculto');
                bootstrap.Modal.getOrCreateInstance(document.getElementById('modalForzarClave')).show();
            } else {
                cargarPortalSegunRol(data.usuario);
            }
        } else {
            const errDiv = document.getElementById('mensaje-error');
            if(errDiv) {
                errDiv.classList.remove('oculto');
                errDiv.innerHTML = `<i class="bi bi-exclamation-triangle-fill me-2"></i>${data.mensaje}`;
            }
        }
    } catch (error) {
        mostrarAlerta("Error de conexión.", "❌");
    } finally {
        if (btnSubmit) {
            btnSubmit.disabled = false;
            btnSubmit.innerHTML = txtOriginal;
        }
        if(barra) {
            barra.classList.add('oculto');
        }
    }
}

async function guardarClaveForzada(e) {
    e.preventDefault();
    try {
        const payload = {
            username: usuarioActual.username,
            password: document.getElementById('nueva-clave-forzada').value,
            forzar: 0
        };

        const resp = await fetch(`${API_URL}/usuarios/clave`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(payload)
        });

        const data = await resp.json();

        if(resp.ok && data.exito){
            usuarioActual.debe_cambiar_clave = 0;
            sessionStorage.setItem('sesionSIGECO', JSON.stringify(usuarioActual));

            bootstrap.Modal.getInstance(document.getElementById('modalForzarClave')).hide();
            document.getElementById('form-forzar-clave').reset();

            mostrarAlerta('Contraseña actualizada.', '🔐');
            cargarPortalSegunRol(usuarioActual);
        } else {
            mostrarAlerta("Error al cambiar contraseña.", "❌");
        }
    } catch (error) {
        mostrarAlerta("Error de conexión.", "❌");
    }
}

function cargarPortalSegunRol(usuario) {
    usuarioActual = usuario;
    const errDiv = document.getElementById('mensaje-error');
    if(errDiv) {
        errDiv.classList.add('oculto');
    }

    document.getElementById('vista-login').classList.add('oculto');
    document.getElementById('vista-app').style.display = '';
    document.getElementById('vista-app').classList.remove('oculto');

    document.getElementById('nav-nombre-usuario').innerText = usuario.nombre;
    document.getElementById('badge-rol').innerText = usuario.rol;

    if (usuario.rol === 'ADMIN' || usuario.rol === 'COMITE') {
        let menuHTML = `
            <li class="nav-item"><a class="nav-link active" style="cursor:pointer" onclick="cambiarModuloAdmin('resumen', this)"><i class="bi bi-grid-1x2-fill me-2"></i> Resumen General</a></li>
            <li class="nav-item"><a class="nav-link" style="cursor:pointer" onclick="cambiarModuloAdmin('estadoscuenta', this)"><i class="bi bi-file-earmark-spreadsheet me-2"></i> Estados de Cuenta</a></li>
            <li class="nav-item"><a class="nav-link" style="cursor:pointer" onclick="cambiarModuloAdmin('gastospadres', this)"><i class="bi bi-bag-x-fill me-2"></i> Gastos a Padres</a></li>
            <li class="nav-item"><a class="nav-link" style="cursor:pointer" onclick="cambiarModuloAdmin('pagos', this)"><i class="bi bi-journal-check me-2"></i> Control de Pagos</a></li>
            <li class="nav-item"><a class="nav-link" style="cursor:pointer" onclick="cambiarModuloAdmin('egresos', this)"><i class="bi bi-cart-fill me-2"></i> Egresos Comité</a></li>
            <li class="nav-item"><a class="nav-link" style="cursor:pointer" onclick="cambiarModuloAdmin('curso', this)"><i class="bi bi-bar-chart-fill me-2"></i> Avance por Curso</a></li>
            <li class="nav-item"><a class="nav-link" style="cursor:pointer" onclick="cambiarModuloAdmin('actividades', this)"><i class="bi bi-cash-coin me-2"></i> Actividades Extra</a></li>
            <li class="nav-item"><a class="nav-link" style="cursor:pointer" onclick="cambiarModuloAdmin('contratos', this)"><i class="bi bi-file-earmark-text-fill me-2"></i> Contratos</a></li>
            <li class="nav-item"><a class="nav-link" style="cursor:pointer" onclick="cambiarModuloAdmin('actas', this)"><i class="bi bi-briefcase-fill me-2"></i> Actas de Comité</a></li>
        `;

        if (usuario.rol === 'ADMIN') {
            menuHTML += `
            <li class="nav-item"><a class="nav-link" style="cursor:pointer" onclick="cambiarModuloAdmin('usuarios', this)"><i class="bi bi-people-fill me-2"></i> Usuarios</a></li>
            <li class="nav-item"><a class="nav-link" style="cursor:pointer" onclick="cambiarModuloAdmin('cuotas', this)"><i class="bi bi-wallet2 me-2"></i> Cuota Base</a></li>
            `;
        }

        document.getElementById('menu-navegacion').innerHTML = menuHTML;
        document.getElementById('portal-admin').classList.remove('oculto');

        if(document.getElementById('portal-padre')) {
            document.getElementById('portal-padre').classList.add('oculto');
        }

        actualizarSelectCursos();
        renderizarTodasLasTablasAdmin();
        cambiarModuloAdmin('resumen', document.querySelector('#menu-navegacion .nav-link'));
    } else {
        let menuHTMLPadre = `
            <li class="nav-item"><a class="nav-link active" style="cursor:pointer" onclick="cambiarVistaPadre('estado', this)"><i class="bi bi-clock-history me-2"></i> Estado de Cuenta</a></li>
            <li class="nav-item"><a class="nav-link" style="cursor:pointer" onclick="cambiarVistaPadre('misgastos', this)"><i class="bi bi-bag-x-fill me-2"></i> Mis Gastos Asignados</a></li>
            <li class="nav-item"><a class="nav-link" style="cursor:pointer" onclick="cambiarVistaPadre('documentos', this)"><i class="bi bi-folder2-open-fill me-2"></i> Documentos</a></li>
        `;
        document.getElementById('menu-navegacion').innerHTML = menuHTMLPadre;

        const portalPadre = document.getElementById('portal-padre');

        if (portalPadre && !document.getElementById('padre-vista-misgastos')) {
            const vistaGastosHTML = `
            <div id="padre-vista-misgastos" class="oculto">
                <div class="d-flex flex-column flex-md-row justify-content-between align-items-md-center mb-4 border-bottom pb-2">
                    <h4 class="fw-bold text-danger mb-3 mb-md-0"><i class="bi bi-bag-x-fill me-2"></i>Mis Gastos Asignados (Detalle)</h4>
                    <button class="btn btn-dark fw-bold shadow-sm" onclick="abrirModalFiestaPadre()">
                        <i class="bi bi-balloon-fill me-1"></i> Asistencia Fiesta
                    </button>
                </div>
                <div class="alert alert-info small">
                    Aquí puede ver el desglose de sus rubros. <strong>Recuerde:</strong> Son los administradores quienes aprueban a qué rubro específico se asignan sus abonos. Para hacer un nuevo abono, diríjase a la pestaña <strong>Estado de Cuenta</strong>.
                </div>
                <div class="card shadow-sm mb-4">
                    <div class="card-body p-0">
                        <div class="table-responsive">
                            <table class="table table-hover align-middle text-center mb-0">
                                <thead class="table-danger">
                                    <tr>
                                        <th>Fecha</th>
                                        <th>Rubro / Concepto</th>
                                        <th>Valor Original</th>
                                        <th>Saldo Pendiente</th>
                                        <th>Estado</th>
                                    </tr>
                                </thead>
                                <tbody id="tabla-misgastos-padre"></tbody>
                            </table>
                        </div>
                    </div>
                </div>
            </div>`;
            portalPadre.insertAdjacentHTML('beforeend', vistaGastosHTML);
        }

        if (portalPadre && !document.getElementById('padre-vista-documentos')) {
            const vistaDocsHTML = `
            <div id="padre-vista-documentos" class="oculto">
                <div class="d-flex flex-column flex-md-row justify-content-between align-items-md-center mb-4 border-bottom pb-2">
                    <h4 class="fw-bold text-primary mb-3 mb-md-0"><i class="bi bi-folder2-open-fill me-2"></i>Documentos Públicos</h4>
                </div>
                <div class="alert alert-info small">
                    Aquí podrá visualizar y descargar las Actas, Contratos y respaldos de Actividades del Comité.
                </div>
                <div class="card shadow-sm mb-4">
                    <div class="card-body p-0">
                        <div class="table-responsive">
                            <table class="table table-hover align-middle text-center mb-0">
                                <thead class="table-light">
                                    <tr>
                                        <th>Fecha</th>
                                        <th>Tipo</th>
                                        <th>Descripción</th>
                                        <th>Acción</th>
                                    </tr>
                                </thead>
                                <tbody id="tabla-documentos-padre"></tbody>
                            </table>
                        </div>
                    </div>
                </div>
            </div>`;
            portalPadre.insertAdjacentHTML('beforeend', vistaDocsHTML);
        }

        document.getElementById('portal-padre').classList.remove('oculto');
        document.getElementById('portal-admin').classList.add('oculto');

        cambiarVistaPadre('estado', document.querySelector('#menu-navegacion .nav-link'));
    }

    setTimeout(hacerTablasResponsivas, 500);
}

function cerrarSesion() {
    usuarioActual = null;
    sessionStorage.removeItem('sesionSIGECO');
    location.reload();
}

function cerrarMenuMobile() {
    const toggler = document.querySelector('.navbar-toggler');
    const collapse = document.querySelector('.navbar-collapse');

    if (collapse && collapse.classList.contains('show')) {
        toggler.click();
    }
}

async function cambiarModuloAdmin(modulo, el) {
    document.querySelectorAll('#portal-admin > div').forEach(d => {
        if(d.id && d.id.startsWith('admin-modulo-')) {
            d.classList.add('oculto');
        }
    });

    document.querySelectorAll('#menu-navegacion .nav-link').forEach(n => {
        n.classList.remove('active');
    });

    const targetModule = document.getElementById(`admin-modulo-${modulo}`);
    if (targetModule) {
        targetModule.classList.remove('oculto');
    }

    if (el) {
        el.classList.add('active');
    }

    cerrarMenuMobile();
    await renderizarTodasLasTablasAdmin();
}

async function cambiarVistaPadre(vista, el) {
    document.querySelectorAll('#portal-padre > div').forEach(d => {
        d.classList.add('oculto');
    });

    document.querySelectorAll('#menu-navegacion .nav-link').forEach(n => {
        n.classList.remove('active');
    });

    if (document.getElementById(`padre-vista-${vista}`)) {
        document.getElementById(`padre-vista-${vista}`).classList.remove('oculto');
    }

    if(el) {
        el.classList.add('active');
    }

    cerrarMenuMobile();
    await actualizarDashboardPadre();
}

function aplicarFiltroCurso(curso) {
    cursoFiltroActual = curso;
    renderizarTodasLasTablasAdmin();
}

function actualizarSelectCursos() {
    const selectFiltro = document.getElementById('select-filtro-curso');
    const selectModal = document.getElementById('act-curso');
    const selectGastos = document.getElementById('filtro-local-gastos');

    const cursosBrutos = usuariosBD.map(u => u.curso).filter(c => c && c.trim() !== '');
    const cursosUnicos = [...new Set(cursosBrutos)].sort();

    if(selectFiltro) {
        const val = selectFiltro.value;
        selectFiltro.innerHTML = '<option value="TODOS">Todos los Cursos (General)</option>';

        cursosUnicos.forEach(c => {
            selectFiltro.innerHTML += `<option value="${c}">Solo mostrar Paralelo ${c}</option>`;
        });

        if(cursosUnicos.includes(val)) {
            selectFiltro.value = val;
        }
    }

    if(selectGastos) {
        const val = selectGastos.value;
        selectGastos.innerHTML = '<option value="TODOS">Todos los Paralelos</option>';

        cursosUnicos.forEach(c => {
            selectGastos.innerHTML += `<option value="${c}">Paralelo ${c}</option>`;
        });

        if(cursosUnicos.includes(val)) {
            selectGastos.value = val;
        }
    }

    if(selectModal) {
        const valModal = selectModal.value;
        selectModal.innerHTML = `
            <option value="">-- Seleccione un Curso --</option>
            <option value="TODOS">🌐 Todos los Cursos (General)</option>
        `;

        cursosUnicos.forEach(c => {
            selectModal.innerHTML += `<option value="${c}">Paralelo ${c}</option>`;
        });

        if(cursosUnicos.includes(valModal) || valModal === "TODOS") {
            selectModal.value = valModal;
        }
    }
}

function abrirModalGastoAdmin() {
    document.getElementById('form-asignar-gasto').reset();

    const sel = document.getElementById('gasto-asignar-usuario');
    sel.innerHTML = `
        <option value="">-- Seleccione a quién cobrar --</option>
        <option value="TODOS" class="fw-bold text-danger">⚠ A TODOS LOS PADRES (COBRO GENERAL)</option>
    `;

    let padres = usuariosBD.filter(u => u.rol === 'PADRE');
    padres.sort((a, b) => a.nombre.localeCompare(b.nombre));

    padres.forEach(u => {
        sel.innerHTML += `<option value="${u.username}">${u.nombre}</option>`;
    });

    bootstrap.Modal.getOrCreateInstance(document.getElementById('modalGastosPadreAdmin')).show();
}

async function guardarNuevoGastoAdmin(e) {
    e.preventDefault();
    try {
        const payload = {
            usuario: document.getElementById('gasto-asignar-usuario').value,
            concepto: document.getElementById('gasto-asignar-desc').value,
            fecha: document.getElementById('gasto-asignar-fecha').value,
            valor: parseFloat(document.getElementById('gasto-asignar-valor').value)
        };

        const resp = await fetch(`${API_URL}/gastos`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(payload)
        });

        const data = await resp.json();

        if(resp.ok && data.exito) {
            bootstrap.Modal.getInstance(document.getElementById('modalGastosPadreAdmin')).hide();
            mostrarAlerta("Gasto asignado exitosamente.", "✅");
            renderizarTodasLasTablasAdmin();
        } else {
            mostrarAlerta("Error al asignar el gasto", "❌");
        }
    } catch(err) {
        mostrarAlerta("Error de conexión", "❌");
    }
}

async function cambiarEstadoGastoAdmin(id, nuevoEstado) {
    try {
        const payload = {
            id: id,
            estado: nuevoEstado
        };

        await fetch(`${API_URL}/gastos/estado`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(payload)
        });

        renderizarTodasLasTablasAdmin();
    } catch (error) {
        mostrarAlerta("Error al cambiar estado", "❌");
    }
}

async function eliminarGastoAdmin(id) {
    if(!confirm("¿Borrar permanentemente?")) {
        return;
    }

    try {
        await fetch(`${API_URL}/gastos/${id}`, { method: 'DELETE' });
        mostrarAlerta("Deuda eliminada.", "✅");
        renderizarTodasLasTablasAdmin();
    } catch (error) {
        mostrarAlerta("Error al eliminar", "❌");
    }
}

function obtenerNombrePagoAdmin(pago) {
    const dU = usuariosBD.find(u => String(u.username) === String(pago.usuario));
    return (dU && dU.nombre ? dU.nombre : String(pago.usuario || '')).trim();
}

function ordenarListaPagosAdmin(listaPagos) {
    const copia = [...listaPagos];

    copia.sort((a, b) => {
        if (ordenPagosAdminActual === 'fecha_asc') {
            const cmpFecha = compararFechasAsc(a, b);
            if (cmpFecha !== 0) return cmpFecha;
            return obtenerNombrePagoAdmin(a).localeCompare(obtenerNombrePagoAdmin(b), 'es', { sensitivity: 'base' });
        }

        if (ordenPagosAdminActual === 'nombre_asc') {
            const cmpNombre = obtenerNombrePagoAdmin(a).localeCompare(obtenerNombrePagoAdmin(b), 'es', { sensitivity: 'base' });
            if (cmpNombre !== 0) return cmpNombre;
            return compararFechasDesc(a, b);
        }

        if (ordenPagosAdminActual === 'nombre_desc') {
            const cmpNombre = obtenerNombrePagoAdmin(b).localeCompare(obtenerNombrePagoAdmin(a), 'es', { sensitivity: 'base' });
            if (cmpNombre !== 0) return cmpNombre;
            return compararFechasDesc(a, b);
        }

        const cmpFecha = compararFechasDesc(a, b);
        if (cmpFecha !== 0) return cmpFecha;
        return obtenerNombrePagoAdmin(a).localeCompare(obtenerNombrePagoAdmin(b), 'es', { sensitivity: 'base' });
    });

    return copia;
}

function actualizarIndicadoresOrdenPagos() {
    const selectOrden = document.getElementById('select-orden-pagos');
    if (selectOrden && selectOrden.value !== ordenPagosAdminActual) {
        selectOrden.value = ordenPagosAdminActual;
    }

    const iconNombre = document.getElementById('icono-orden-pagos-nombre');
    const iconFecha = document.getElementById('icono-orden-pagos-fecha');

    if (iconNombre) {
        if (ordenPagosAdminActual === 'nombre_asc') {
            iconNombre.className = 'bi bi-sort-alpha-down ms-1 text-primary';
        } else if (ordenPagosAdminActual === 'nombre_desc') {
            iconNombre.className = 'bi bi-sort-alpha-up ms-1 text-primary';
        } else {
            iconNombre.className = 'bi bi-arrow-down-up ms-1 text-muted';
        }
    }

    if (iconFecha) {
        if (ordenPagosAdminActual === 'fecha_desc') {
            iconFecha.className = 'bi bi-sort-numeric-down-alt ms-1 text-primary';
        } else if (ordenPagosAdminActual === 'fecha_asc') {
            iconFecha.className = 'bi bi-sort-numeric-up ms-1 text-primary';
        } else {
            iconFecha.className = 'bi bi-arrow-down-up ms-1 text-muted';
        }
    }
}

function cambiarOrdenPagos(criterio) {
    ordenPagosAdminActual = criterio;
    actualizarIndicadoresOrdenPagos();

    let pagosParaRender = pagosGlobales;
    if (cursoFiltroActual !== "TODOS") {
        pagosParaRender = pagosGlobales.filter(p => {
            const u = usuariosBD.find(x => String(x.username) === String(p.usuario));
            return u && compararCursos(u.curso, cursoFiltroActual);
        });
    }

    renderizarTablaPagosAdmin(pagosParaRender);
}

function alternarOrdenColumnaPagos(columna) {
    if (columna === 'nombre') {
        const nuevo = ordenPagosAdminActual === 'nombre_asc' ? 'nombre_desc' : 'nombre_asc';
        cambiarOrdenPagos(nuevo);
    } else if (columna === 'fecha') {
        const nuevo = ordenPagosAdminActual === 'fecha_desc' ? 'fecha_asc' : 'fecha_desc';
        cambiarOrdenPagos(nuevo);
    }
}

function renderizarTablaPagosAdmin(pagosParaRender) {
    const tp = document.getElementById('tabla-pagos');
    if (!tp) return;

    tp.innerHTML = '';
    if (pagosParaRender.length === 0) {
        tp.innerHTML = `<tr><td colspan="7" class="text-muted py-4">No hay pagos.</td></tr>`;
        return;
    }

    const pagosOrdenados = ordenarListaPagosAdmin(pagosParaRender);

    pagosOrdenados.forEach(p => {
        const dU = usuariosBD.find(u => String(u.username) === String(p.usuario));

        const btnV = p.tiene_voucher
            ? `<button class="btn btn-sm btn-info text-white ms-2" onclick="abrirVoucher(${p.id})">Voucher</button>`
            : '';

        const btnA = p.estado === 'PENDIENTE'
            ? `<button class="btn btn-sm btn-primary" onclick="validarPago(${p.id})">Aprobar</button>`
            : '<i class="bi bi-check-circle-fill text-success fs-5"></i>';

        const claseEstado = p.estado === 'VALIDADO' ? 'bg-success' : 'bg-warning text-dark';

        let compMostrar = p.voucher;
        if (compMostrar && compMostrar.includes('||')) {
            compMostrar = compMostrar.replace('||', '-');
        }

        tp.innerHTML += `
        <tr>
            <td class="fw-bold text-start">${dU ? dU.nombre : p.usuario}<br><small class="text-muted">${dU ? dU.curso : ''}</small></td>
            <td class="text-primary fw-bold">${p.usuario}</td>
            <td>${p.fecha}</td>
            <td>${compMostrar} ${btnV}</td>
            <td class="fw-bold text-success">$${parseFloat(p.valor || 0).toFixed(2)}</td>
            <td><span class="badge ${claseEstado}">${p.estado}</span></td>
            <td>${btnA}</td>
        </tr>`;
    });
}

async function renderizarTodasLasTablasAdmin() {
    await cargarDatosDesdeServidor();
    actualizarSelectCursos();
    actualizarSelectorEstadosCuentaAdmin();

    let usuariosParaRender = usuariosBD;
    let pagosParaRender = pagosGlobales;
    let actividadesParaRender = actividadesGlobales;

    const selPagoAdmin = document.getElementById('pago-usuario');

    if (selPagoAdmin && usuarioActual && (usuarioActual.rol === 'ADMIN' || usuarioActual.rol === 'COMITE')) {
        const valAnterior = selPagoAdmin.value;
        selPagoAdmin.innerHTML = `<option value="">-- Seleccione un Padre --</option>`;

        let padresSelect = usuariosBD.filter(u => u.rol === 'PADRE');
        padresSelect.sort((a, b) => a.nombre.localeCompare(b.nombre));

        padresSelect.forEach(u => {
            selPagoAdmin.innerHTML += `<option value="${u.username}">${u.nombre} (Paralelo ${u.curso || 'Sin curso'})</option>`;
        });

        if(usuariosBD.some(p => p.username === valAnterior)) {
            selPagoAdmin.value = valAnterior;
        }
    }

    if (cursoFiltroActual !== "TODOS") {
        usuariosParaRender = usuariosBD.filter(u => compararCursos(u.curso, cursoFiltroActual));

        pagosParaRender = pagosGlobales.filter(p => {
            let u = usuariosBD.find(x => x.username === p.usuario);
            return u && compararCursos(u.curso, cursoFiltroActual);
        });

        actividadesParaRender = actividadesGlobales.filter(a => compararCursos(a.curso, cursoFiltroActual) || a.curso.toUpperCase() === 'TODOS');
    }

    renderizarDashboardAdmin(pagosParaRender, actividadesParaRender);
    renderizarDashboardCurso();

    const tbPadresG = document.getElementById('tabla-padres-gastos');

    if (tbPadresG) {
        tbPadresG.innerHTML = '';
        let padresMostrar = usuariosBD.filter(u => u.rol === 'PADRE');

        if (cursoFiltroGastos !== "TODOS") {
            padresMostrar = padresMostrar.filter(u => compararCursos(u.curso, cursoFiltroGastos));
        }

        padresMostrar.sort((a, b) => a.nombre.localeCompare(b.nombre));

        if (padresMostrar.length === 0) {
            tbPadresG.innerHTML = `<tr><td colspan="4" class="text-muted py-4">No hay padres.</td></tr>`;
        } else {
            padresMostrar.forEach(u => {
                const deudasPadre = gastosPadres.filter(g => String(g.username) === String(u.username));
                const totalDeuda = deudasPadre.reduce((s, g) => s + parseFloat(g.valor || 0), 0);
                const deudasPendientes = deudasPadre.filter(g => g.estado === 'PENDIENTE').length;

                let badge = deudasPendientes > 0
                    ? `<span class="badge bg-warning text-dark ms-2">${deudasPendientes} Pendiente(s)</span>`
                    : `<span class="badge bg-success ms-2"><i class="bi bi-check-circle me-1"></i>Al día</span>`;

                tbPadresG.innerHTML += `
                <tr class="fila-padre-gasto">
                    <td class="fw-bold nombre-padre-gasto text-start"><i class="bi bi-person-fill me-2 text-secondary"></i>${u.nombre}</td>
                    <td><span class="badge bg-dark">${u.curso || 'Sin curso'}</span></td>
                    <td class="fw-bold text-danger fs-6">$${totalDeuda.toFixed(2)} ${badge}</td>
                    <td><button class="btn btn-sm btn-primary fw-bold" onclick="verDetalleGastosPadre('${u.username}')">Ver Deudas</button></td>
                </tr>`;
            });
        }

        if (padreViendoGastosActual) {
            verDetalleGastosPadre(padreViendoGastosActual, true);
        }
    }

    const tbU = document.getElementById('tabla-usuarios-admin');

    if(tbU) {
        tbU.innerHTML = '';
        usuariosParaRender.forEach(u => {
            let btnSt = u.estado === "ACTIVO"
                ? `<button class="btn btn-sm btn-outline-danger fw-bold shadow-sm" onclick="toggleEstadoUsuario('${u.username}')">Desactivar</button>`
                : `<button class="btn btn-sm btn-success fw-bold shadow-sm" onclick="toggleEstadoUsuario('${u.username}')">Activar</button>`;

            let claseEstado = u.estado === 'ACTIVO' ? 'bg-success' : 'bg-secondary';

            tbU.innerHTML += `
            <tr>
                <td class="text-primary fw-bold">${u.username}</td>
                <td>${u.nombre}</td>
                <td><span class="badge bg-primary">${u.rol}</span></td>
                <td><span class="badge bg-dark">${u.curso||'-'}</span></td>
                <td><span class="badge ${claseEstado}">${u.estado}</span></td>
                <td>
                    <div class="d-flex gap-1 justify-content-center">
                        <button class="btn btn-sm btn-primary fw-bold shadow-sm" onclick="abrirModalUsuario('${u.username}')">Editar</button>
                        ${btnSt}
                    </div>
                </td>
            </tr>`;
        });
    }

    renderizarTablaPagosAdmin(pagosParaRender);

    const te = document.getElementById('tabla-egresos');

    if(te) {
        te.innerHTML = '';
        if(egresosGlobales.length === 0) {
            te.innerHTML = `<tr><td colspan="6" class="text-muted py-4">No hay egresos.</td></tr>`;
        } else {
            [...egresosGlobales].sort(compararFechasDesc).forEach(e => {
                const bD = e.tiene_doc
                    ? `<button class="btn btn-sm btn-outline-danger" onclick="verEgresoPDF(${e.id})">Factura</button>`
                    : '-';

                const est = e.estado_pago || 'PENDIENTE';

                const bE = est === 'PENDIENTE'
                    ? `<button class="btn btn-sm btn-success" onclick="marcarEgresoEstado(${e.id}, 'PAGADO')">Pagar</button>`
                    : `<button class="btn btn-sm btn-warning" onclick="marcarEgresoEstado(${e.id}, 'PENDIENTE')">Revertir</button>`;

                let claseEstado = est === 'PAGADO' ? 'bg-success' : 'bg-warning text-dark';

                te.innerHTML += `
                <tr>
                    <td>${e.fecha}</td>
                    <td class="fw-bold text-dark">${e.descripcion}</td>
                    <td>${e.proveedor}</td>
                    <td class="fw-bold text-danger">-$${parseFloat(e.valor||0).toFixed(2)}</td>
                    <td><span class="badge ${claseEstado}">${est}</span></td>
                    <td>
                        <div class="d-flex gap-1 justify-content-center">
                            ${bD}
                            ${bE}
                            <button class="btn btn-sm btn-danger" onclick="eliminarEgreso(${e.id})"><i class="bi bi-trash-fill"></i></button>
                        </div>
                    </td>
                </tr>`;
            });
        }
    }

    const tc = document.getElementById('tabla-cuotas');

    if(tc) {
        tc.innerHTML = '';
        usuariosParaRender.filter(u => u.rol === 'PADRE').forEach(u => {
            const mG = gastosPadres.filter(g => String(g.username) === String(u.username));
            const tD = mG.reduce((s, g) => s + parseFloat(g.valor||0), 0);

            const sumPagosFisicos = pagosGlobales.filter(p => String(p.usuario) === String(u.username) && p.estado === 'VALIDADO').reduce((s, p) => s + parseFloat(p.valor||0), 0);
            const sumGastosPagados = mG.filter(g => g.estado === 'PAGADO').reduce((s, g) => s + parseFloat(g.valor||0), 0);

            const tP = Math.max(sumPagosFisicos, sumGastosPagados);
            const sP = tD - sumGastosPagados;

            tc.innerHTML += `
            <tr>
                <td class="text-primary fw-bold">${u.username}</td>
                <td>${u.nombre}</td>
                <td>
                    <div class="small text-muted">Rubros Asignados: $${tD.toFixed(2)}</div>
                    <div class="fw-bold border-top pt-1 mt-1">Total Deuda: $${tD.toFixed(2)}</div>
                </td>
                <td>
                    <div class="small text-success">Abonado: $${tP.toFixed(2)}</div>
                    <div class="fw-bold text-danger border-top pt-1 mt-1">Saldo: $${sP.toFixed(2)}</div>
                </td>
                <td>
                    <button class="btn btn-sm btn-secondary" disabled>
                        <i class="bi bi-slash-circle"></i> N/A
                    </button>
                </td>
            </tr>`;
        });
    }

    const ta = document.getElementById('tabla-actas');

    if(ta) {
        ta.innerHTML = '';
        if(actasGlobales.length === 0) {
            ta.innerHTML = `<tr><td colspan="3" class="text-muted py-4">No hay actas.</td></tr>`;
        } else {
            [...actasGlobales].sort(compararFechasDesc).forEach(a => {
                const bDoc = a.tiene_doc ? `<button class="btn btn-sm btn-dark" onclick="verActaPDF(${a.id})">Abrir Acta</button>` : '-';

                ta.innerHTML += `
                <tr>
                    <td>${a.fecha}</td>
                    <td class="fw-bold">${a.descripcion}</td>
                    <td>${bDoc}</td>
                </tr>`;
            });
        }
    }

    const tact = document.getElementById('tabla-actividades');

    if(tact) {
        tact.innerHTML = '';
        if(actividadesParaRender.length === 0) {
            tact.innerHTML = `<tr><td colspan="5" class="text-muted py-4">No hay actividades.</td></tr>`;
        } else {
            [...actividadesParaRender].sort(compararFechasDesc).forEach(a => {
                const bDoc = a.tiene_doc ? `<button class="btn btn-sm btn-outline-success" onclick="verActividadPDF(${a.id})">Ver Respaldo</button>` : '-';

                tact.innerHTML += `
                <tr>
                    <td>${a.fecha}</td>
                    <td><span class="badge bg-dark">${a.curso}</span></td>
                    <td class="fw-bold">${a.descripcion}</td>
                    <td class="fw-bold text-success">+$${parseFloat(a.valor||0).toFixed(2)}</td>
                    <td>${bDoc}</td>
                </tr>`;
            });
        }
    }

    const tbDocs = document.getElementById('tabla-contratos');

    if(tbDocs) {
        tbDocs.innerHTML = '';
        if (contratosGlobales.length === 0) {
            tbDocs.innerHTML = `<tr><td colspan="5" class="text-muted py-4">No hay contratos.</td></tr>`;
        } else {
            [...contratosGlobales].sort(compararFechasDesc).forEach(c => {
                const cCh = c.visible ? 'checked' : '';

                tbDocs.innerHTML += `
                <tr>
                    <td>${c.fecha}</td>
                    <td class="fw-bold">${c.desc||c.descripcion||''}</td>
                    <td>${c.prov||c.proveedor||''}</td>
                    <td class="fw-bold text-success">$${parseFloat(c.valor||0).toFixed(2)}</td>
                    <td>
                        <input class="form-check-input" type="checkbox" ${cCh} onchange="toggleVisibleDoc(${c.id}, this.checked)">
                    </td>
                </tr>`;
            });
        }
    }

    setTimeout(hacerTablasResponsivas, 200);
}

function renderizarDashboardAdmin(pagosRender, actiRender) {
    let pagosValidados = 0;

    let uMeta = (cursoFiltroActual === "TODOS")
        ? usuariosBD.filter(u => u.rol === 'PADRE')
        : usuariosBD.filter(u => u.rol === 'PADRE' && compararCursos(u.curso, cursoFiltroActual));

    let metaTotal = 0;

    uMeta.forEach(u => {
        let deudasPadre = gastosPadres.filter(g => String(g.username) === String(u.username)).reduce((s, g) => s + parseFloat(g.valor||0), 0);
        metaTotal += deudasPadre;

        let uPagos = pagosRender.filter(p => String(p.usuario) === String(u.username) && p.estado === 'VALIDADO').reduce((s, p) => s + parseFloat(p.valor || 0), 0);
        let uGastosPagados = gastosPadres.filter(g => String(g.username) === String(u.username) && g.estado === 'PAGADO').reduce((s, g) => s + parseFloat(g.valor || 0), 0);

        pagosValidados += Math.max(uPagos, uGastosPagados);
    });

    let totalIngresosBase = cursoFiltroActual === "TODOS" ? ingresosGlobales.reduce((s, i) => s + parseFloat(i.valor || 0), 0) : 0;
    let totalIngresos = totalIngresosBase + pagosValidados + actiRender.reduce((s, a) => s + parseFloat(a.valor || 0), 0);

    let totalEgresos = (cursoFiltroActual === "TODOS") ? egresosGlobales.reduce((s, e) => s + parseFloat(e.valor || 0), 0) : 0;

    if(document.getElementById('dash-ingresos')) {
        document.getElementById('dash-ingresos').innerText = `$${totalIngresos.toFixed(2)}`;
    }
    if(document.getElementById('dash-egresos')) {
        document.getElementById('dash-egresos').innerText = `$${totalEgresos.toFixed(2)}`;
    }
    if(document.getElementById('dash-saldo')) {
        document.getElementById('dash-saldo').innerText = `$${(totalIngresos - totalEgresos).toFixed(2)}`;
    }
    if(document.getElementById('dash-meta')) {
        document.getElementById('dash-meta').innerText = `$${metaTotal.toFixed(2)}`;
    }
}

function renderizarDashboardCurso() {
    const tc = document.getElementById('tabla-dashboard-curso');
    const contenedorBarras = document.getElementById('contenedor-barras-curso');

    if(!tc || !contenedorBarras) {
        return;
    }

    let cursosUnicos = [...new Set(usuariosBD.map(u => u.curso).filter(c => c && c.trim() !== ''))].sort();

    if(cursoFiltroActual !== "TODOS") {
        cursosUnicos = cursosUnicos.filter(c => compararCursos(c, cursoFiltroActual));
    }

    tc.innerHTML = '';
    contenedorBarras.innerHTML = '';

    if(cursosUnicos.length === 0) {
        tc.innerHTML = `<tr><td colspan="4" class="text-muted py-4">No hay datos.</td></tr>`;
        contenedorBarras.innerHTML = '<div class="text-muted text-center py-3">No hay barras de progreso para mostrar.</div>';
        return;
    }

    cursosUnicos.forEach(curso => {
        const alumnos = usuariosBD.filter(u => u.rol === 'PADRE' && compararCursos(u.curso, curso));
        let mC = 0;
        let pV = 0;

        alumnos.forEach(a => {
            let deudaPadre = gastosPadres.filter(g => String(g.username) === String(a.username)).reduce((s, g) => s + parseFloat(g.valor||0), 0);
            mC += deudaPadre;

            let uPagos = pagosGlobales.filter(p => p.estado === 'VALIDADO' && String(p.usuario) === String(a.username)).reduce((s, p) => s + parseFloat(p.valor||0), 0);
            let uGastosPagados = gastosPadres.filter(g => String(g.username) === String(a.username) && g.estado === 'PAGADO').reduce((s, g) => s + parseFloat(g.valor||0), 0);

            pV += Math.max(uPagos, uGastosPagados);
        });

        let aV = actividadesGlobales.filter(a => compararCursos(a.curso, curso)).reduce((s, a) => s + parseFloat(a.valor||0), 0);
        const tR = pV + aV; 

        tc.innerHTML += `
        <tr>
            <td class="fw-bold" style="color:#1e3c72;">Paralelo ${curso}</td>
            <td class="fw-bold">${alumnos.length}</td>
            <td class="fw-bold text-success">$${tR.toFixed(2)}</td>
            <td class="fw-bold text-info">$${mC.toFixed(2)}</td>
        </tr>`;

        let porcentaje = mC > 0 ? (tR / mC) * 100 : 0;
        if(porcentaje > 100) porcentaje = 100;

        let colorBarra = 'bg-danger';
        if(porcentaje >= 50 && porcentaje < 80) colorBarra = 'bg-warning';
        if(porcentaje >= 80) colorBarra = 'bg-success';

        contenedorBarras.innerHTML += `
        <div class="mb-3">
            <div class="d-flex justify-content-between mb-1">
                <span class="fw-bold text-dark small">Paralelo ${curso}</span>
                <span class="text-muted small">$${tR.toFixed(2)} / $${mC.toFixed(2)}</span>
            </div>
            <div class="progress shadow-sm" style="height: 20px;">
                <div class="progress-bar ${colorBarra} fw-bold" role="progressbar" style="width: ${porcentaje.toFixed(2)}%;" aria-valuenow="${porcentaje}" aria-valuemin="0" aria-valuemax="100">${porcentaje.toFixed(0)}%</div>
            </div>
        </div>`;
    });
}

function abrirModalPagoPrellenado(valorPredeterminado = null) {
    document.getElementById('form-pago').reset();
    limpiarFeedbackArchivos();

    const sel = document.getElementById('pago-usuario');

    if (usuarioActual && usuarioActual.rol === 'PADRE') {
        sel.innerHTML = `<option value="${usuarioActual.username}">${usuarioActual.nombre}</option>`;
        sel.value = usuarioActual.username;
        sel.style.pointerEvents = "none";
        sel.style.backgroundColor = "#e9ecef";
    } else {
        sel.style.pointerEvents = "auto";
        sel.style.backgroundColor = "";
    }

    if(valorPredeterminado) {
        document.getElementById('pago-valor').value = parseFloat(valorPredeterminado).toFixed(2);
    }

    bootstrap.Modal.getOrCreateInstance(document.getElementById('modalPago')).show();
}

function abrirModalFiestaPadre() {
    const user = usuariosBD.find(u => String(u.username) === String(usuarioActual.username));
    document.getElementById('padre-adultos').value = user.adultos_fiesta || 0;
    document.getElementById('padre-ninos').value = user.ninos_fiesta || 0;

    bootstrap.Modal.getOrCreateInstance(document.getElementById('modalFiestaPadre')).show();
}

async function guardarFiestaPadre(e) {
    e.preventDefault();
    try {
        const payload = {
            username: usuarioActual.username,
            adultos: document.getElementById('padre-adultos').value,
            ninos: document.getElementById('padre-ninos').value
        };

        const resp = await fetch(`${API_URL}/usuarios/fiesta/padre`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(payload)
        });

        if(resp.ok) {
            bootstrap.Modal.getInstance(document.getElementById('modalFiestaPadre')).hide();
            mostrarAlerta("Asistencia guardada.", "✅");
            actualizarDashboardPadre();
        }
    } catch(err) {
        mostrarAlerta("Error al guardar asistencia.", "❌");
    }
}

function actualizarDashboardPadre() {
    cargarDatosDesdeServidor().then(() => {
        let user = usuariosBD.find(u => String(u.username) === String(usuarioActual.username));

        if(!user) {
            user = usuarioActual;
        }

        const mP = pagosGlobales.filter(p => String(p.usuario) === String(usuarioActual.username));
        const mG = gastosPadres.filter(g => String(g.username) === String(usuarioActual.username));

        const mG_calculo = mG.filter(g => g.concepto.toLowerCase() !== 'total').sort(compararFechasAsc);

        let tR = mG_calculo.reduce((s, g) => s + parseFloat(g.valor||0), 0);
        let tA = tR;

        let sumPagosValidados = mP.filter(p => p.estado === 'VALIDADO').reduce((sum, p) => sum + parseFloat(p.valor || 0), 0);
        let sumGastosMarcadosPagados = mG_calculo.filter(g => g.estado === 'PAGADO').reduce((sum, g) => sum + parseFloat(g.valor || 0), 0);

        let tP = sumPagosValidados;
        let pen = tA - sumPagosValidados; 
        
        let saldoAFavor = 0;
        if (pen < 0) {
            saldoAFavor = Math.abs(pen);
            pen = 0;
        }

        const vMG = document.getElementById('tabla-misgastos-padre');

        if(vMG) {
            vMG.innerHTML = '';
            
            if (mG_calculo.length === 0) {
                vMG.innerHTML = `<tr><td colspan="5" class="text-muted py-4">No tiene rubros asignados.</td></tr>`;
            } else {
                mG_calculo.forEach(g => {
                    let valorRubro = parseFloat(g.valor || 0);
                    let saldoRubro = g.estado === 'PAGADO' ? 0 : valorRubro;

                    const bE = g.estado === 'PAGADO' ? '<span class="badge bg-success">PAGADO</span>' : '<span class="badge bg-warning text-dark">PENDIENTE</span>';
                    
                    vMG.innerHTML += `
                    <tr>
                        <td>${g.fecha}</td>
                        <td class="fw-bold text-start">${g.concepto}</td>
                        <td class="text-dark fw-bold">$${valorRubro.toFixed(2)}</td>
                        <td class="fw-bold text-danger">$${saldoRubro.toFixed(2)}</td>
                        <td>${bE}</td>
                    </tr>`;
                });
            }
        }

        const vE = document.getElementById('padre-vista-estado');

        if (vE) {
            let movimientos = [];

            mG_calculo.forEach(g => {
                movimientos.push({
                    fecha: g.fecha,
                    comp: '-',
                    concepto: g.concepto,
                    ingreso: 0,
                    gasto: parseFloat(g.valor || 0),
                    v: true
                });
            });

            mP.forEach(p => {
                let compTexto = p.voucher || '-';
                let conceptoTexto = 'Cuota / Pago';
                if(compTexto.includes('||')) {
                    let partes = compTexto.split('||');
                    compTexto = partes[0].trim();
                    conceptoTexto = partes[1].trim();
                }
                movimientos.push({
                    fecha: p.fecha,
                    comp: compTexto,
                    concepto: conceptoTexto,
                    ingreso: parseFloat(p.valor || 0),
                    gasto: 0,
                    v: p.estado === 'VALIDADO'
                });
            });

            movimientos.sort(compararFechasAsc);

            let saldoAcumulado = 0;
            let totalIngresos = 0;
            let totalGastos = 0;
            let filasHTML = '';

            if (movimientos.length === 0) {
                filasHTML = `<tr><td colspan="6" class="text-muted py-4">No hay movimientos registrados.</td></tr>`;
            } else {
                movimientos.forEach(m => {
                    let eE = m.v ? '' : '<br><span class="badge bg-warning text-dark mt-1"><i class="bi bi-hourglass-split me-1"></i>En Espera de Aprobación</span>';

                    if (m.v) {
                        saldoAcumulado = saldoAcumulado + m.ingreso - m.gasto;
                        totalIngresos += m.ingreso;
                        totalGastos += m.gasto;
                    }

                    let vI = m.ingreso > 0 ? '$' + m.ingreso.toFixed(2) : '-';
                    let vG = m.gasto > 0 ? '$' + m.gasto.toFixed(2) : '-';
                    
                    let colorS = m.v ? 'text-primary' : 'text-muted';
                    let vS = m.v ? '$' + saldoAcumulado.toFixed(2) : '-';

                    filasHTML += `
                    <tr>
                        <td>${m.fecha}</td>
                        <td>${m.comp}</td>
                        <td class="fw-bold text-start">${m.concepto} ${eE}</td>
                        <td class="text-success fw-bold">${vI}</td>
                        <td class="text-danger fw-bold">${vG}</td>
                        <td class="fw-bold ${colorS}">${vS}</td>
                    </tr>`;
                });

                filasHTML += `
                <tr class="table-secondary fw-bold" style="border-top: 2px solid #000;">
                    <td colspan="3" class="text-end text-dark">Total:</td>
                    <td class="text-success">$${totalIngresos.toFixed(2)}</td>
                    <td class="text-danger">$${totalGastos.toFixed(2)}</td>
                    <td class="text-primary">$${saldoAcumulado.toFixed(2)}</td>
                </tr>`;
            }

            vE.innerHTML = `
                <div class="row mb-4">
                    <div class="col-md-4 mb-3">
                        <div class="card text-dark shadow-sm h-100" style="background-color: #9cd1ff;">
                            <div class="card-body">
                                <h6 class="card-title"><i class="bi bi-piggy-bank-fill me-2"></i>Total Abonado (Ingreso)</h6>
                                <h3 class="fw-bold mb-0">$${tP.toFixed(2)}</h3>
                            </div>
                        </div>
                    </div>
                    <div class="col-md-4 mb-3">
                        <div class="card text-dark shadow-sm h-100" style="background-color: #fdfd96;">
                            <div class="card-body">
                                <h6 class="card-title"><i class="bi bi-wallet2 me-2"></i>Total Gastos Asignados</h6>
                                <h3 class="fw-bold mb-0">$${tA.toFixed(2)}</h3>
                            </div>
                        </div>
                    </div>
                    <div class="col-md-4 mb-3">
                        <div class="card text-white bg-success shadow-sm h-100">
                            <div class="card-body">
                                <h6 class="card-title">
                                    <i class="bi ${saldoAFavor > 0 ? 'bi-plus-circle-fill' : 'bi-exclamation-triangle-fill'} me-2"></i>
                                    ${saldoAFavor > 0 ? 'Saldo a Favor del Padre' : 'Saldo Pendiente (Deuda)'}
                                </h6>
                                <h3 class="fw-bold mb-0">$${saldoAFavor > 0 ? saldoAFavor.toFixed(2) : pen.toFixed(2)}</h3>
                            </div>
                        </div>
                    </div>
                </div>

                <div class="d-flex flex-column flex-md-row justify-content-between align-items-md-center mb-4 border-bottom pb-2">
                    <h4 class="fw-bold text-primary mb-3 mb-md-0"><i class="bi bi-clock-history me-2"></i>Estado de Cuenta</h4>
                    <button class="btn btn-success fw-bold shadow-sm" onclick="abrirModalPagoPrellenado()">
                        <i class="bi bi-currency-dollar me-1"></i> Registrar Abono Libre
                    </button>
                </div>
                <div class="card shadow-sm mb-4">
                    <div class="card-body p-0">
                        <div class="table-responsive">
                            <table class="table table-hover align-middle text-center mb-0">
                                <thead class="table-primary">
                                    <tr>
                                        <th>Fecha</th>
                                        <th>Comprobante</th>
                                        <th>Concepto</th>
                                        <th>Ingreso</th>
                                        <th>Gasto</th>
                                        <th>Saldo</th>
                                    </tr>
                                </thead>
                                <tbody>
                                    ${filasHTML}
                                </tbody>
                            </table>
                        </div>
                    </div>
                </div>
            `;
        }

        const vDocs = document.getElementById('padre-vista-documentos');
        if (vDocs) {
            if(!document.getElementById('tabla-documentos-padre')) {
                vDocs.innerHTML = `
                    <div class="d-flex flex-column flex-md-row justify-content-between align-items-md-center mb-4 border-bottom pb-2">
                        <h4 class="fw-bold text-primary mb-3 mb-md-0"><i class="bi bi-folder2-open-fill me-2"></i>Documentos Públicos</h4>
                    </div>
                    <div class="alert alert-info small">
                        Aquí podrá visualizar y descargar las Actas, Contratos y respaldos de Actividades del Comité.
                    </div>
                    <div class="card shadow-sm mb-4">
                        <div class="card-body p-0">
                            <div class="table-responsive">
                                <table class="table table-hover align-middle text-center mb-0">
                                    <thead class="table-light">
                                        <tr>
                                            <th>Fecha</th>
                                            <th>Tipo</th>
                                            <th>Descripción</th>
                                            <th>Acción</th>
                                        </tr>
                                    </thead>
                                    <tbody id="tabla-documentos-padre"></tbody>
                                </table>
                            </div>
                        </div>
                    </div>`;
            }

            const tbDocsPadre = document.getElementById('tabla-documentos-padre');
            tbDocsPadre.innerHTML = '';
            let docsArray = [];

            actasGlobales.forEach(a => {
                if(a.tiene_doc) {
                    docsArray.push({
                        fecha: a.fecha,
                        tipo: '<span class="badge bg-primary">Acta de Comité</span>',
                        desc: a.descripcion,
                        btn: `<button class="btn btn-sm btn-outline-primary fw-bold" onclick="verActaPDF(${a.id})"><i class="bi bi-download me-1"></i>Descargar PDF</button>`
                    });
                }
            });

            contratosGlobales.forEach(c => {
                if(c.visible) {
                    docsArray.push({
                        fecha: c.fecha,
                        tipo: '<span class="badge bg-secondary">Contrato</span>',
                        desc: c.desc || c.descripcion || '',
                        btn: `<button class="btn btn-sm btn-outline-secondary fw-bold" onclick="verDocumentoPDF(${c.id})"><i class="bi bi-download me-1"></i>Descargar PDF</button>`
                    });
                }
            });

            let miCurso = user.curso || '';
            actividadesGlobales.forEach(a => {
                if (a.curso === 'TODOS' || compararCursos(a.curso, miCurso)) {
                    if(a.tiene_doc) {
                        docsArray.push({
                            fecha: a.fecha,
                            tipo: '<span class="badge bg-success">Actividad Extra</span>',
                            desc: a.descripcion,
                            btn: `<button class="btn btn-sm btn-outline-success fw-bold" onclick="verActividadPDF(${a.id})"><i class="bi bi-download me-1"></i>Descargar PDF</button>`
                        });
                    }
                }
            });

            docsArray.sort(compararFechasDesc);

            if (docsArray.length === 0) {
                tbDocsPadre.innerHTML = `<tr><td colspan="4" class="text-muted py-4">No hay documentos públicos disponibles en este momento.</td></tr>`;
            } else {
                docsArray.forEach(d => {
                    tbDocsPadre.innerHTML += `
                    <tr>
                        <td>${d.fecha}</td>
                        <td>${d.tipo}</td>
                        <td class="fw-bold">${d.desc}</td>
                        <td>${d.btn}</td>
                    </tr>`;
                });
            }
        }

        setTimeout(hacerTablasResponsivas, 200);
    });
}

async function descargarArchivoInmune(url, nD) {
    try {
        const resp = await fetch(url);
        const data = await resp.json();

        if (data.exito && data.base64) {
            let b64 = data.base64;

            if (!b64.includes('base64,')) {
                if (b64.startsWith('JVBER')) {
                    b64 = 'data:application/pdf;base64,' + b64;
                } else if (b64.startsWith('/9j/') || b64.startsWith('iVBOR')) {
                    b64 = 'data:image/jpeg;base64,' + b64;
                } else {
                    b64 = 'data:application/pdf;base64,' + b64;
                }
            }

            const arr = b64.split(',');
            const mime = arr[0].match(/:(.*?);/)[1];
            const bstr = atob(arr[1]);

            let n = bstr.length;
            const u8arr = new Uint8Array(n);

            while(n--) {
                u8arr[n] = bstr.charCodeAt(n);
            }

            const blob = new Blob([u8arr], {type: mime});
            const blobUrl = window.URL.createObjectURL(blob);

            const a = document.createElement("a");
            a.href = blobUrl;
            a.download = nD;
            document.body.appendChild(a);
            a.click();
            document.body.removeChild(a);
            window.URL.revokeObjectURL(blobUrl);

        } else {
            mostrarAlerta("Documento no encontrado o corrupto.", "❌");
        }
    } catch (e) {
        mostrarAlerta("Error al descargar el archivo desde el servidor.", "❌");
    }
}

function abrirVoucher(id) {
    descargarArchivoInmune(`${API_URL}/pagos/ver/${id}?t=${new Date().getTime()}`, `voucher_pago_${id}.jpg`);
}

function verDocumentoPDF(id) {
    descargarArchivoInmune(`${API_URL}/documentos/ver/${id}?t=${new Date().getTime()}`, `contrato_${id}.pdf`);
}

function verActaPDF(id) {
    descargarArchivoInmune(`${API_URL}/actas/ver/${id}?t=${new Date().getTime()}`, `acta_${id}.pdf`);
}

function verEgresoPDF(id) {
    descargarArchivoInmune(`${API_URL}/egresos/ver/${id}?t=${new Date().getTime()}`, `factura_${id}.pdf`);
}

function verActividadPDF(id) {
    descargarArchivoInmune(`${API_URL}/actividades/ver/${id}?t=${new Date().getTime()}`, `respaldo_${id}.pdf`);
}

function leerArchivoComoBase64(file) {
    return new Promise((res, rej) => {
        if(file.size > 3500000) {
            mostrarAlerta("Archivo muy pesado (Max 3MB).", "⚠️");
            rej("Pesado");
            return;
        }

        const r = new FileReader();

        r.onload = () => {
            res(r.result);
        };

        r.onerror = (e) => {
            rej(e);
        };

        r.readAsDataURL(file);
    });
}

async function registrarPago(e) {
    e.preventDefault();
    let vB64 = "";
    const fI = document.getElementById('pago-voucher-file');

    if(fI && fI.files[0]) {
        if(!fI.files[0].type.match('image/jpeg')) {
            mostrarAlerta("Solo formato JPG o JPEG está permitido para comprobantes.", "⚠️");
            return;
        }

        try {
            vB64 = await leerArchivoComoBase64(fI.files[0]);
        } catch (e) {
            return;
        }
    }

    try {
        const payload = {
            usuario: document.getElementById('pago-usuario').value,
            fecha: document.getElementById('pago-fecha').value,
            voucher: document.getElementById('pago-voucher').value,
            valor: parseFloat(document.getElementById('pago-valor').value),
            voucher_b64: vB64
        };

        const resp = await fetch(`${API_URL}/pagos`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(payload)
        });

        const data = await resp.json();

        if(resp.ok && data.exito) {
            bootstrap.Modal.getInstance(document.getElementById('modalPago')).hide();
            document.getElementById('form-pago').reset();
            limpiarFeedbackArchivos();

            mostrarAlerta("Pago registrado exitosamente. En espera de aprobación del administrador.", "✅");

            if(usuarioActual.rol === 'PADRE') {
                actualizarDashboardPadre();
            } else {
                renderizarTodasLasTablasAdmin();
            }
        } else {
            mostrarAlerta("Error al registrar pago: " + data.mensaje, "❌");
        }
    } catch(err) {
        mostrarAlerta("Error de conexión al subir el pago.", "❌");
    }
}

async function validarPago(id) {
    try {
        const payload = { id: id };

        const resp = await fetch(`${API_URL}/pagos/validar`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(payload)
        });

        const data = await resp.json();

        if(resp.ok && data.exito) {
            mostrarAlerta("Transferencia verificada y aprobada.", "✅");
            renderizarTodasLasTablasAdmin();
        } else {
            mostrarAlerta("Error al validar la transferencia: " + data.mensaje, "❌");
        }
    } catch(err) {
        mostrarAlerta("Error de conexión.", "❌");
    }
}

async function registrarActividad(e) {
    e.preventDefault();
    const fI = document.getElementById('act-file');
    const f = fI ? fI.files[0] : null;

    if(!f) {
        mostrarAlerta("Debes adjuntar el archivo PDF de respaldo obligatoriamente.", "⚠️");
        return;
    }

    let b64 = "";
    try {
        b64 = await leerArchivoComoBase64(f);
    } catch(err) {
        return;
    }

    try {
        const payload = {
            curso: document.getElementById('act-curso').value.trim(),
            descripcion: document.getElementById('act-desc').value.trim(),
            fecha: document.getElementById('act-fecha').value,
            valor: parseFloat(document.getElementById('act-valor').value),
            archivoNombre: f.name,
            archivoData: b64
        };

        const resp = await fetch(`${API_URL}/actividades`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(payload)
        });

        const data = await resp.json();

        if(resp.ok && data.exito) {

            let cursoActividad = document.getElementById('act-curso').value.trim();
            let descActividad = "Actividad: " + document.getElementById('act-desc').value.trim();
            let valorActividad = parseFloat(document.getElementById('act-valor').value);
            let fechaActividad = document.getElementById('act-fecha').value;

            let padresAfectados = usuariosBD.filter(u => u.rol === 'PADRE');
            if(cursoActividad !== 'TODOS') {
                padresAfectados = padresAfectados.filter(u => compararCursos(u.curso, cursoActividad));
            }

            if(padresAfectados.length > 0 && valorActividad > 0) {
                let formBtn = document.querySelector('#form-actividad button[type="submit"]');
                let txtOriginal = formBtn ? formBtn.innerHTML : 'Guardar Actividad y Asignar Deudas';
                if(formBtn) formBtn.innerHTML = `<span class="spinner-border spinner-border-sm me-2"></span>Asignando rubros a padres...`;

                for(let padre of padresAfectados) {
                    try {
                        let payloadGasto = {
                            usuario: padre.username,
                            concepto: descActividad,
                            fecha: fechaActividad,
                            valor: valorActividad
                        };
                        await fetch(`${API_URL}/gastos`, {
                            method: 'POST',
                            headers: { 'Content-Type': 'application/json' },
                            body: JSON.stringify(payloadGasto)
                        });
                    } catch(err) { 
                        console.error("Error asignando actividad como deuda a: ", padre.username); 
                    }
                }
                
                if(formBtn) formBtn.innerHTML = txtOriginal;
            }

            bootstrap.Modal.getInstance(document.getElementById('modalActividad')).hide();
            document.getElementById('form-actividad').reset();
            limpiarFeedbackArchivos();

            mostrarAlerta("Ingreso por Actividad guardado y rubros asignados a padres correctamente.", "✅");
            renderizarTodasLasTablasAdmin();
        } else {
            mostrarAlerta("Error al subir actividad: " + data.mensaje, "❌");
        }
    } catch(e) {
        mostrarAlerta("Error de conexión.", "❌");
    }
}

async function registrarEgreso(e) {
    e.preventDefault();
    const fI = document.getElementById('egreso-file');
    const f = fI ? fI.files[0] : null;

    let b64 = "";
    let fN = "";

    if(f) {
        try {
            b64 = await leerArchivoComoBase64(f);
            fN = f.name;
        } catch(err) {
            return;
        }
    }

    try {
        const payload = {
            fecha: document.getElementById('egreso-fecha').value,
            descripcion: document.getElementById('egreso-desc').value,
            proveedor: document.getElementById('egreso-prov').value,
            valor: parseFloat(document.getElementById('egreso-valor').value),
            archivoNombre: fN,
            archivoData: b64
        };

        const resp = await fetch(`${API_URL}/egresos`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(payload)
        });

        const data = await resp.json();

        if(resp.ok && data.exito) {
            bootstrap.Modal.getInstance(document.getElementById('modalEgreso')).hide();
            document.getElementById('form-egreso').reset();
            limpiarFeedbackArchivos();

            mostrarAlerta("Egreso del Comité registrado en la base de datos.", "✅");
            renderizarTodasLasTablasAdmin();
        } else {
            mostrarAlerta("Error al registrar egreso: " + data.mensaje, "❌");
        }
    } catch(e) {
        mostrarAlerta("Error de conexión al registrar egreso.", "❌");
    }
}

async function subirActa(e) {
    e.preventDefault();
    const fI = document.getElementById('acta-file');
    const f = fI ? fI.files[0] : null;

    if(!f) {
        mostrarAlerta("Por favor, selecciona un documento PDF obligatoriamente.", "⚠️");
        return;
    }

    let b64 = "";
    try {
        b64 = await leerArchivoComoBase64(f);
    } catch(err) {
        return;
    }

    try {
        const payload = {
            fecha: document.getElementById('acta-fecha').value,
            descripcion: document.getElementById('acta-desc').value,
            archivoNombre: f.name,
            archivoData: b64
        };

        const resp = await fetch(`${API_URL}/actas`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(payload)
        });

        const data = await resp.json();

        if(resp.ok && data.exito) {
            bootstrap.Modal.getInstance(document.getElementById('modalActa')).hide();
            document.getElementById('form-acta').reset();
            limpiarFeedbackArchivos();

            mostrarAlerta("Acta subida correctamente al sistema.", "✅");
            renderizarTodasLasTablasAdmin();
        } else {
            mostrarAlerta("Error al subir el acta: " + data.mensaje, "❌");
        }
    } catch(e) {
        mostrarAlerta("Error de conexión.", "❌");
    }
}

function abrirModalUsuario(username = null) {
    const f = document.getElementById('form-usuario');

    if(username) {
        const u = usuariosBD.find(x => String(x.username) === String(username));
        document.getElementById('usu-modo').value = "EDITAR";
        document.getElementById('usu-id').value = u.username;
        document.getElementById('usu-id').readOnly = true;

        document.getElementById('usu-nombre').value = u.nombre;
        document.getElementById('usu-rol').value = u.rol;
        document.getElementById('usu-curso').value = u.curso;

        document.getElementById('div-usu-clave').classList.remove('oculto');
        document.getElementById('usu-clave').required = false;
        document.getElementById('usu-clave').value = '';
        
        const label = document.querySelector('#div-usu-clave label');
        if(label) label.innerHTML = 'Nueva Contraseña <small class="text-muted">(Dejar en blanco para no cambiar)</small>';
    } else {
        f.reset();
        document.getElementById('usu-modo').value = "CREAR";
        document.getElementById('usu-id').readOnly = false;

        document.getElementById('div-usu-clave').classList.remove('oculto');
        document.getElementById('usu-clave').required = true;
        
        const label = document.querySelector('#div-usu-clave label');
        if(label) label.innerHTML = 'Contraseña';
    }

    bootstrap.Modal.getOrCreateInstance(document.getElementById('modalUsuario')).show();
}

async function guardarUsuario(e) {
    e.preventDefault();
    try {
        const isC = document.getElementById('usu-modo').value === "CREAR";
        const method = isC ? 'POST' : 'PUT';
        const username = document.getElementById('usu-id').value.trim();
        const pwd = document.getElementById('usu-clave').value;

        const payload = {
            username: username,
            nombre: document.getElementById('usu-nombre').value,
            rol: document.getElementById('usu-rol').value,
            curso: document.getElementById('usu-curso').value,
            asiste_fiesta: 'NO',
            adultos_fiesta: 0,
            ninos_fiesta: 0
        };

        if(isC) {
            payload.password = pwd.trim();
        }

        const resp = await fetch(`${API_URL}/usuarios`, {
            method: method,
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(payload)
        });

        const data = await resp.json();

        if(resp.ok && data.exito) {
            
            if(!isC && pwd && pwd.trim() !== '') {
                try {
                    await fetch(`${API_URL}/usuarios/clave`, {
                        method: 'POST',
                        headers: { 'Content-Type': 'application/json' },
                        body: JSON.stringify({
                            username: username,
                            password: pwd.trim(),
                            forzar: 0 
                        })
                    });
                } catch(errorClave) {
                    console.error("Error secundario al forzar clave:", errorClave);
                }
            }

            bootstrap.Modal.getInstance(document.getElementById('modalUsuario')).hide();
            mostrarAlerta("Usuario guardado y registrado exitosamente.", "✅");
            renderizarTodasLasTablasAdmin();
        } else {
            mostrarAlerta("Error al guardar el usuario: " + data.mensaje, "❌");
        }
    } catch(e) {
        mostrarAlerta("Error de conexión al guardar usuario.", "❌");
    }
}

async function toggleEstadoUsuario(usr) {
    try {
        const u = usuariosBD.find(x => String(x.username) === String(usr));
        const nuevoEstado = u.estado === "ACTIVO" ? "INACTIVO" : "ACTIVO";

        const payload = {
            username: usr,
            estado: nuevoEstado
        };

        await fetch(`${API_URL}/usuarios/estado`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(payload)
        });

        renderizarTodasLasTablasAdmin();
    } catch(e) {
        mostrarAlerta("Error al cambiar el estado del usuario.", "❌");
    }
}

async function guardarNuevaCuota(e) {
    e.preventDefault();
    try {
        const payload = {
            username: document.getElementById('cuota-usu').value,
            valor: parseFloat(document.getElementById('nueva-cuota-input').value)
        };

        const resp = await fetch(`${API_URL}/usuarios/cuota`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(payload)
        });

        const data = await resp.json();

        if(resp.ok && data.exito) {
            bootstrap.Modal.getInstance(document.getElementById('modalAsignarCuota')).hide();
            mostrarAlerta("La Cuota Base del estudiante ha sido actualizada.", "✅");
            renderizarTodasLasTablasAdmin();
        } else {
            mostrarAlerta("Error al actualizar la cuota base.", "❌");
        }
    } catch(err) {
        mostrarAlerta("Error de conexión.", "❌");
    }
}

async function subirDocumento(e, tipo) {
    e.preventDefault();
    const fI = document.getElementById('ctr-file');
    const f = fI ? fI.files[0] : null;

    if(!f) {
        mostrarAlerta("Por favor, selecciona un documento obligatoriamente.", "⚠️");
        return;
    }

    let b64 = "";
    try {
        b64 = await leerArchivoComoBase64(f);
    } catch(err) {
        return;
    }

    try {
        const payload = {
            tipo: tipo,
            fecha: document.getElementById('ctr-fecha').value,
            desc: document.getElementById('ctr-desc').value,
            prov: document.getElementById('ctr-prov').value,
            valor: parseFloat(document.getElementById('ctr-valor').value),
            archivoNombre: f.name,
            archivoData: b64,
            visible: document.getElementById('ctr-visible').checked ? 1 : 0
        };

        const resp = await fetch(`${API_URL}/documentos`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(payload)
        });

        const data = await resp.json();

        if(resp.ok && data.exito) {
            bootstrap.Modal.getInstance(document.getElementById('modalContrato')).hide();
            document.getElementById('form-contrato').reset();
            limpiarFeedbackArchivos();

            mostrarAlerta("Contrato guardado y subido exitosamente.", "✅");
            renderizarTodasLasTablasAdmin();
        } else {
            mostrarAlerta("Error al guardar el contrato: " + data.mensaje, "❌");
        }
    } catch(e) {
        mostrarAlerta("Error de conexión.", "❌");
    }
}

async function toggleVisibleDoc(id, val) {
    try {
        const payload = {
            id: id,
            visible: val ? 1 : 0
        };

        await fetch(`${API_URL}/documentos/visible`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(payload)
        });

        renderizarTodasLasTablasAdmin();
    } catch(err) {
        mostrarAlerta("Error al cambiar la visibilidad del documento.", "❌");
    }
}

async function marcarEgresoEstado(id, est) {
    try {
        const payload = {
            id: id,
            estado: est
        };

        await fetch(`${API_URL}/egresos/estado`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(payload)
        });

        renderizarTodasLasTablasAdmin();
    } catch(err) {
        mostrarAlerta("Error al cambiar el estado del egreso.", "❌");
    }
}

async function eliminarEgreso(id) {
    if(!confirm("¿Borrar definitivamente este egreso del comité? Esto no se puede deshacer.")) {
        return;
    }

    try {
        await fetch(`${API_URL}/egresos/${id}`, {
            method: 'DELETE'
        });

        mostrarAlerta("Egreso eliminado permanentemente del sistema.", "✅");
        renderizarTodasLasTablasAdmin();
    } catch(err) {
        mostrarAlerta("Error al eliminar el egreso.", "❌");
    }
}

// =========================================================================
// GESTIÓN AVANZADA DE PAGOS (CONTROL DE PAGOS)
// Editar pago, eliminar pago, añadir / reemplazar / quitar voucher.
// BLOQUE AGREGADO: no modifica ninguna función anterior; solo extiende
// renderizarTablaPagosAdmin añadiendo una columna "Gestionar".
// =========================================================================
function gpObtenerToken() {
    try {
        const claves = ['tokenSIGECO', 'sigecoToken', 'token', 'authToken'];
        for (const k of claves) {
            const v = sessionStorage.getItem(k) || localStorage.getItem(k);
            if (v) return v;
        }
        if (usuarioActual && usuarioActual.token) return usuarioActual.token;
    } catch (e) {}
    return null;
}

async function gpFetch(method, ruta, body) {
    const headers = { 'Content-Type': 'application/json' };
    const token = gpObtenerToken();
    if (token) headers['Authorization'] = 'Bearer ' + token;

    const opciones = { method: method, headers: headers };
    if (body !== undefined) opciones.body = JSON.stringify(body);

    const resp = await fetch(`${API_URL}${ruta}`, opciones);
    let data = {};
    try { data = await resp.json(); } catch (e) {}
    return { ok: resp.ok && data.exito !== false, data: data };
}

function gpLimpiarTexto(t) {
    return String(t || '').replace(/\|\|/g, ' ').replace(/\s+/g, ' ').trim();
}

function gpEscapar(t) {
    return String(t == null ? '' : t)
        .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
}

function gpBuscarPago(id) {
    return pagosGlobales.find(x => String(x.id) === String(id));
}

function gpAsegurarModales() {
    if (!document.getElementById('modalGpEditarPago')) {
        document.body.insertAdjacentHTML('beforeend', `
        <div class="modal fade" id="modalGpEditarPago" tabindex="-1">
            <div class="modal-dialog">
                <div class="modal-content rounded-4 border-0 shadow-lg">
                    <div class="modal-header bg-warning rounded-top-4">
                        <h5 class="modal-title fw-bold text-dark"><i class="bi bi-pencil-square me-2"></i>Editar Pago</h5>
                        <button type="button" class="btn-close" data-bs-dismiss="modal"></button>
                    </div>
                    <div class="modal-body p-4">
                        <form id="form-gp-editar-pago">
                            <input type="hidden" id="gp-edit-id">
                            <div class="mb-3">
                                <label class="form-label fw-bold">Usuario / Padre</label>
                                <select id="gp-edit-usuario" class="form-select bg-light" required></select>
                            </div>
                            <div class="row">
                                <div class="col-md-6 mb-3">
                                    <label class="form-label fw-bold">Fecha</label>
                                    <input type="date" id="gp-edit-fecha" class="form-control bg-light" required>
                                </div>
                                <div class="col-md-6 mb-3">
                                    <label class="form-label fw-bold">Valor ($)</label>
                                    <input type="number" step="0.01" min="0.01" id="gp-edit-valor" class="form-control bg-light" required>
                                </div>
                            </div>
                            <div class="mb-3">
                                <label class="form-label fw-bold">N° Referencia / Comprobante</label>
                                <input type="text" id="gp-edit-ref" class="form-control bg-light" maxlength="60" required>
                            </div>
                            <div class="mb-3">
                                <label class="form-label fw-bold">Concepto <small class="text-muted">(opcional)</small></label>
                                <input type="text" id="gp-edit-concepto" class="form-control bg-light" maxlength="35" placeholder="Ej. Cuota de Octubre">
                            </div>
                            <div class="mb-4">
                                <label class="form-label fw-bold">Estado</label>
                                <select id="gp-edit-estado" class="form-select bg-light">
                                    <option value="PENDIENTE">PENDIENTE</option>
                                    <option value="VALIDADO">VALIDADO</option>
                                </select>
                            </div>
                            <div class="alert alert-info small py-2">
                                <i class="bi bi-info-circle me-1"></i>Para añadir, cambiar o quitar la imagen del voucher usa el botón <i class="bi bi-paperclip"></i> de la fila.
                            </div>
                            <button type="submit" id="btn-gp-guardar-edicion" class="btn btn-warning w-100 fw-bold text-dark rounded-pill py-2">Guardar Cambios</button>
                        </form>
                    </div>
                </div>
            </div>
        </div>`);
        document.getElementById('form-gp-editar-pago').addEventListener('submit', gpGuardarEdicionPago);
    }

    if (!document.getElementById('modalGpVoucher')) {
        document.body.insertAdjacentHTML('beforeend', `
        <div class="modal fade" id="modalGpVoucher" tabindex="-1">
            <div class="modal-dialog">
                <div class="modal-content rounded-4 border-0 shadow-lg">
                    <div class="modal-header bg-info text-white rounded-top-4">
                        <h5 class="modal-title fw-bold"><i class="bi bi-paperclip me-2"></i><span id="gp-vou-titulo">Voucher del Pago</span></h5>
                        <button type="button" class="btn-close btn-close-white" data-bs-dismiss="modal"></button>
                    </div>
                    <div class="modal-body p-4">
                        <form id="form-gp-voucher">
                            <input type="hidden" id="gp-vou-id">
                            <div id="gp-vou-resumen" class="p-3 bg-light rounded border mb-3 small"></div>

                            <div id="gp-vou-estado" class="mb-3"></div>
                            <div id="gp-vou-acciones" class="d-flex flex-wrap gap-2 mb-3">
                                <button type="button" id="btn-gp-ver-voucher" class="btn btn-sm btn-outline-primary fw-bold" onclick="gpVerVoucherActual()">
                                    <i class="bi bi-download me-1"></i>Ver / Descargar actual
                                </button>
                                <button type="button" id="btn-gp-quitar-voucher" class="btn btn-sm btn-outline-danger fw-bold" onclick="gpQuitarVoucherPago()">
                                    <i class="bi bi-trash-fill me-1"></i>Quitar voucher
                                </button>
                            </div>

                            <div class="mb-4">
                                <label class="form-label fw-bold" id="gp-vou-label-archivo">Nuevo voucher (imagen JPG)</label>
                                <input type="file" id="gp-vou-file" class="form-control custom-file-input" accept=".jpg,.jpeg,image/jpeg">
                                <div id="feedback-gp-vou-file" class="mt-2 text-success fw-bold file-feedback oculto"></div>
                            </div>
                            <button type="submit" id="btn-gp-guardar-voucher" class="btn btn-info text-white w-100 fw-bold rounded-pill py-2">
                                <i class="bi bi-cloud-arrow-up-fill me-1"></i>Guardar Voucher
                            </button>
                        </form>
                    </div>
                </div>
            </div>
        </div>`);

        document.getElementById('form-gp-voucher').addEventListener('submit', gpGuardarVoucherPago);

        document.getElementById('gp-vou-file').addEventListener('change', function () {
            const fb = document.getElementById('feedback-gp-vou-file');
            if (this.files.length > 0) {
                fb.innerHTML = `<i class="bi bi-check-circle-fill me-1"></i> Archivo adjuntado: <strong>${gpEscapar(this.files[0].name)}</strong>`;
                fb.classList.remove('oculto');
                this.classList.add('is-valid');
            } else {
                fb.classList.add('oculto');
                this.classList.remove('is-valid');
            }
        });
    }
}

// ---------- EDITAR PAGO ----------
function gpAbrirEditarPago(id) {
    gpAsegurarModales();
    const p = gpBuscarPago(id);
    if (!p) {
        mostrarAlerta("No se encontró el pago. Recargue la página e intente de nuevo.", "❌");
        return;
    }

    const sel = document.getElementById('gp-edit-usuario');
    const padres = usuariosBD.filter(u => u.rol === 'PADRE').sort((a, b) => a.nombre.localeCompare(b.nombre));
    let opciones = '';
    let incluyeActual = false;

    padres.forEach(u => {
        if (String(u.username) === String(p.usuario)) incluyeActual = true;
        opciones += `<option value="${gpEscapar(u.username)}">${gpEscapar(u.nombre)} (Paralelo ${gpEscapar(u.curso || 'Sin curso')})</option>`;
    });

    if (!incluyeActual) {
        const uActual = usuariosBD.find(u => String(u.username) === String(p.usuario));
        const etiqueta = uActual ? uActual.nombre : p.usuario;
        opciones = `<option value="${gpEscapar(p.usuario)}">${gpEscapar(etiqueta)}</option>` + opciones;
    }

    sel.innerHTML = opciones;
    sel.value = p.usuario;

    let ref = p.voucher || '';
    let concepto = '';
    if (ref.includes('||')) {
        const partes = ref.split('||');
        ref = partes[0].trim();
        concepto = partes.slice(1).join(' ').trim();
    }

    document.getElementById('gp-edit-id').value = p.id;
    document.getElementById('gp-edit-fecha').value = normalizarFechaISO(p.fecha);
    document.getElementById('gp-edit-valor').value = parseFloat(p.valor || 0).toFixed(2);
    document.getElementById('gp-edit-ref').value = ref;
    document.getElementById('gp-edit-concepto').value = concepto;
    document.getElementById('gp-edit-estado').value = p.estado === 'VALIDADO' ? 'VALIDADO' : 'PENDIENTE';

    bootstrap.Modal.getOrCreateInstance(document.getElementById('modalGpEditarPago')).show();
}

async function gpGuardarEdicionPago(e) {
    e.preventDefault();

    const id = document.getElementById('gp-edit-id').value;
    const ref = gpLimpiarTexto(document.getElementById('gp-edit-ref').value);
    const concepto = gpLimpiarTexto(document.getElementById('gp-edit-concepto').value);
    const valor = parseFloat(document.getElementById('gp-edit-valor').value);
    const voucherTexto = concepto ? `${ref} || ${concepto}` : ref;

    if (!ref) {
        mostrarAlerta("El número de referencia es obligatorio.", "⚠️");
        return;
    }
    if (isNaN(valor) || valor <= 0) {
        mostrarAlerta("El valor debe ser mayor a 0.", "⚠️");
        return;
    }
    if (voucherTexto.length > 100) {
        mostrarAlerta("Referencia + concepto no pueden superar 100 caracteres.", "⚠️");
        return;
    }

    const btn = document.getElementById('btn-gp-guardar-edicion');
    const textoOriginal = btn.innerHTML;
    btn.disabled = true;
    btn.innerHTML = `<span class="spinner-border spinner-border-sm me-2"></span>Guardando...`;

    try {
        const r = await gpFetch('PUT', `/pagos/${id}`, {
            usuario: document.getElementById('gp-edit-usuario').value,
            fecha: document.getElementById('gp-edit-fecha').value,
            voucher: voucherTexto,
            valor: valor,
            estado: document.getElementById('gp-edit-estado').value
        });

        if (r.ok) {
            bootstrap.Modal.getInstance(document.getElementById('modalGpEditarPago')).hide();
            mostrarAlerta("Pago actualizado correctamente.", "✅");
            await renderizarTodasLasTablasAdmin();
        } else {
            mostrarAlerta("Error al editar el pago: " + (r.data.mensaje || "Intente nuevamente."), "❌");
        }
    } catch (err) {
        console.error(err);
        mostrarAlerta("Error de conexión al editar el pago.", "❌");
    } finally {
        btn.disabled = false;
        btn.innerHTML = textoOriginal;
    }
}

// ---------- ELIMINAR PAGO ----------
async function gpEliminarPago(id) {
    const p = gpBuscarPago(id);
    if (!p) {
        mostrarAlerta("No se encontró el pago. Recargue la página e intente de nuevo.", "❌");
        return;
    }

    const u = usuariosBD.find(x => String(x.username) === String(p.usuario));
    const nombre = u ? u.nombre : p.usuario;

    if (!confirm(`¿Eliminar DEFINITIVAMENTE este pago?\n\nPadre: ${nombre}\nFecha: ${p.fecha}\nReferencia: ${p.voucher}\nValor: $${parseFloat(p.valor || 0).toFixed(2)}\n\nEsto también quitará su voucher y afectará el estado de cuenta del padre. No se puede deshacer.`)) {
        return;
    }

    try {
        const r = await gpFetch('DELETE', `/pagos/${id}`);

        if (r.ok) {
            mostrarAlerta("Pago eliminado correctamente.", "✅");
            await renderizarTodasLasTablasAdmin();
        } else {
            mostrarAlerta("Error al eliminar el pago: " + (r.data.mensaje || "Intente nuevamente."), "❌");
        }
    } catch (err) {
        console.error(err);
        mostrarAlerta("Error de conexión al eliminar el pago.", "❌");
    }
}

// ---------- VOUCHER: AÑADIR / REEMPLAZAR / QUITAR ----------
function gpAbrirVoucherPago(id) {
    gpAsegurarModales();
    const p = gpBuscarPago(id);
    if (!p) {
        mostrarAlerta("No se encontró el pago. Recargue la página e intente de nuevo.", "❌");
        return;
    }

    const tiene = Number(p.tiene_voucher) === 1;
    const u = usuariosBD.find(x => String(x.username) === String(p.usuario));
    const nombre = u ? u.nombre : p.usuario;

    document.getElementById('form-gp-voucher').reset();
    const fb = document.getElementById('feedback-gp-vou-file');
    if (fb) fb.classList.add('oculto');
    document.getElementById('gp-vou-file').classList.remove('is-valid');

    document.getElementById('gp-vou-id').value = p.id;
    document.getElementById('gp-vou-titulo').innerText = tiene ? 'Cambiar o Quitar Voucher' : 'Añadir Voucher';
    document.getElementById('gp-vou-label-archivo').innerText = tiene ? 'Reemplazar con una nueva imagen (JPG)' : 'Imagen del voucher (JPG)';
    document.getElementById('btn-gp-guardar-voucher').innerHTML = tiene
        ? '<i class="bi bi-arrow-repeat me-1"></i>Reemplazar Voucher'
        : '<i class="bi bi-cloud-arrow-up-fill me-1"></i>Guardar Voucher';

    document.getElementById('gp-vou-resumen').innerHTML = `
        <div><strong>Padre:</strong> ${gpEscapar(nombre)}</div>
        <div><strong>Fecha:</strong> ${gpEscapar(p.fecha)} &nbsp;|&nbsp; <strong>Valor:</strong> $${parseFloat(p.valor || 0).toFixed(2)}</div>
        <div><strong>Referencia:</strong> ${gpEscapar(String(p.voucher || '').replace('||', '-'))}</div>`;

    document.getElementById('gp-vou-estado').innerHTML = tiene
        ? '<span class="badge bg-success fs-6"><i class="bi bi-check-circle-fill me-1"></i>Este pago YA tiene voucher</span>'
        : '<span class="badge bg-secondary fs-6"><i class="bi bi-exclamation-circle me-1"></i>Este pago NO tiene voucher</span>';

    document.getElementById('gp-vou-acciones').classList.toggle('oculto', !tiene);

    bootstrap.Modal.getOrCreateInstance(document.getElementById('modalGpVoucher')).show();
}

function gpVerVoucherActual() {
    const id = document.getElementById('gp-vou-id').value;
    if (id) abrirVoucher(id);
}

async function gpGuardarVoucherPago(e) {
    e.preventDefault();

    const id = document.getElementById('gp-vou-id').value;
    const fileInput = document.getElementById('gp-vou-file');
    const archivo = fileInput.files[0];

    if (!archivo) {
        mostrarAlerta("Selecciona la imagen del voucher (JPG).", "⚠️");
        return;
    }
    if (!archivo.type.match('image/jpeg')) {
        mostrarAlerta("Solo formato JPG o JPEG está permitido para comprobantes.", "⚠️");
        return;
    }

    let b64 = "";
    try {
        b64 = await leerArchivoComoBase64(archivo);
    } catch (err) {
        return;
    }

    const btn = document.getElementById('btn-gp-guardar-voucher');
    const textoOriginal = btn.innerHTML;
    btn.disabled = true;
    btn.innerHTML = `<span class="spinner-border spinner-border-sm me-2"></span>Subiendo...`;

    try {
        const r = await gpFetch('POST', `/pagos/${id}/voucher`, { voucher_b64: b64 });

        if (r.ok) {
            bootstrap.Modal.getInstance(document.getElementById('modalGpVoucher')).hide();
            mostrarAlerta("Voucher guardado correctamente.", "✅");
            await renderizarTodasLasTablasAdmin();
        } else {
            mostrarAlerta("Error al guardar el voucher: " + (r.data.mensaje || "Intente nuevamente."), "❌");
        }
    } catch (err) {
        console.error(err);
        mostrarAlerta("Error de conexión al guardar el voucher.", "❌");
    } finally {
        btn.disabled = false;
        btn.innerHTML = textoOriginal;
    }
}

async function gpQuitarVoucherPago() {
    const id = document.getElementById('gp-vou-id').value;

    if (!confirm("¿Quitar el voucher de este pago? El pago se conserva, solo se borra la imagen.")) {
        return;
    }

    try {
        const r = await gpFetch('DELETE', `/pagos/${id}/voucher`);

        if (r.ok) {
            bootstrap.Modal.getInstance(document.getElementById('modalGpVoucher')).hide();
            mostrarAlerta("Voucher eliminado. El pago se mantiene.", "✅");
            await renderizarTodasLasTablasAdmin();
        } else {
            mostrarAlerta("Error al quitar el voucher: " + (r.data.mensaje || "Intente nuevamente."), "❌");
        }
    } catch (err) {
        console.error(err);
        mostrarAlerta("Error de conexión al quitar el voucher.", "❌");
    }
}

// ---------- COLUMNA "GESTIONAR" EN LA TABLA DE CONTROL DE PAGOS ----------
function gpDecorarTablaPagos(lista) {
    const modulo = document.getElementById('admin-modulo-pagos');
    const tp = document.getElementById('tabla-pagos');
    if (!modulo || !tp) return;

    cmpInyectarBoton();

    const filaCabecera = modulo.querySelector('thead tr');
    if (filaCabecera && !document.getElementById('gp-th-gestionar')) {
        const th = document.createElement('th');
        th.id = 'gp-th-gestionar';
        th.textContent = 'Gestionar';
        filaCabecera.appendChild(th);
    }

    if (!lista || lista.length === 0) {
        const tdVacio = tp.querySelector('td[colspan]');
        if (tdVacio) tdVacio.setAttribute('colspan', '8');
        return;
    }

    const ordenados = ordenarListaPagosAdmin(lista);
    const filas = tp.querySelectorAll(':scope > tr');
    if (filas.length !== ordenados.length) return;

    filas.forEach((tr, i) => {
        if (tr.querySelector('.gp-celda-gestionar')) return;

        const p = ordenados[i];
        const tiene = Number(p.tiene_voucher) === 1;

        const td = document.createElement('td');
        td.className = 'gp-celda-gestionar';
        td.innerHTML = `
            <div class="d-flex gap-1 justify-content-center">
                <button type="button" class="btn btn-sm btn-warning fw-bold" title="Editar pago" onclick="gpAbrirEditarPago(${p.id})">
                    <i class="bi bi-pencil-square"></i>
                </button>
                <button type="button" class="btn btn-sm ${tiene ? 'btn-outline-info fw-bold' : 'btn-info text-white fw-bold'}" title="${tiene ? 'Cambiar o quitar voucher' : 'Añadir voucher'}" onclick="gpAbrirVoucherPago(${p.id})">
                    <i class="bi ${tiene ? 'bi-image' : 'bi-paperclip'}"></i>${tiene ? '' : ' Añadir'}
                </button>
                <button type="button" class="btn btn-sm btn-danger" title="Eliminar pago" onclick="gpEliminarPago(${p.id})">
                    <i class="bi bi-trash-fill"></i>
                </button>
            </div>`;
        tr.appendChild(td);
    });
}

// =========================================================================
// AUTENTICACIÓN POR TOKEN (BLOQUE AGREGADO)
// El backend exige "Authorization: Bearer <token>". Este bloque:
//  1) captura el token que devuelve /api/login,
//  2) lo envía automáticamente en todas las llamadas a /api/,
//  3) si el servidor responde 401 (sesión vencida o sin token), cierra la
//     sesión local y vuelve al login.
// No modifica ninguna función anterior.
// =========================================================================
(function () {
    if (window.__sigecoFetchToken) return;
    window.__sigecoFetchToken = true;

    const fetchOriginal = window.fetch.bind(window);
    let recargando = false;

    window.fetch = async function (input, init) {
        const url = typeof input === 'string' ? input : ((input && input.url) || '');
        const esApi = url.indexOf(API_URL + '/') === 0;
        const esLogin = url.indexOf(API_URL + '/login') === 0;

        if (esApi && !esLogin) {
            const token = gpObtenerToken();
            if (token) {
                init = Object.assign({}, init);
                const headers = new Headers(init.headers || {});
                if (!headers.has('Authorization')) {
                    headers.set('Authorization', 'Bearer ' + token);
                }
                init.headers = headers;
            }
        }

        const respuesta = await fetchOriginal(input, init);

        if (esLogin) {
            try {
                const data = await respuesta.clone().json();
                if (data && data.token) {
                    sessionStorage.setItem('tokenSIGECO', data.token);
                }
            } catch (e) {}
        } else if (esApi && respuesta.status === 401 && !recargando) {
            recargando = true;
            sessionStorage.removeItem('sesionSIGECO');
            sessionStorage.removeItem('tokenSIGECO');
            location.reload();
        }

        return respuesta;
    };
})();

(function () {
    if (typeof renderizarTablaPagosAdmin !== 'function' || window.__gpPagosDecorado) return;
    window.__gpPagosDecorado = true;

    const renderizarTablaPagosAdminOriginal = renderizarTablaPagosAdmin;

    renderizarTablaPagosAdmin = function (pagosParaRender) {
        renderizarTablaPagosAdminOriginal(pagosParaRender);
        try {
            gpDecorarTablaPagos(pagosParaRender);
        } catch (err) {
            console.error("No se pudo añadir la columna Gestionar:", err);
        }
    };
})();


// =========================================================================
// CARGA MASIVA DE ABONOS DESDE EXCEL - CONTROL DE PAGOS (BLOQUE AGREGADO)
// Se sube un Excel con Fecha | Nombre | Valor (y opcionalmente Referencia,
// Concepto, Cédula/Usuario). Cada fila es un abono que se registra al padre
// cuyo nombre indica el Excel, con la fecha que trae el Excel.
// No modifica ninguna función anterior.
// =========================================================================
const cmpEstado = { filas: [], archivo: '', omitidas: 0, indice: [] };

function cmP2(n) {
    return String(n).padStart(2, '0');
}

function cmNorm(t) {
    return String(t == null ? '' : t).trim().toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
}

function cmFechaValida(iso) {
    const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(iso || '');
    if (!m) return false;
    const y = Number(m[1]), mes = Number(m[2]), d = Number(m[3]);
    if (y < 2000 || y > 2100) return false;
    const f = new Date(y, mes - 1, d);
    return f.getFullYear() === y && f.getMonth() === mes - 1 && f.getDate() === d;
}

function cmFechaAISO(valor) {
    if (valor === null || valor === undefined || String(valor).trim() === '') return '';

    let iso = '';
    if (typeof valor === 'number') {
        const d = XLSX.SSF.parse_date_code(valor);
        if (d && d.y) iso = `${d.y}-${cmP2(d.m)}-${cmP2(d.d)}`;
    } else {
        const limpio = String(valor).trim().split(' ')[0].split('T')[0];
        const m2 = limpio.match(/^(\d{1,2})[-\/](\d{1,2})[-\/](\d{2})$/);
        if (m2) {
            iso = `20${m2[3]}-${cmP2(m2[2])}-${cmP2(m2[1])}`;
        } else {
            iso = normalizarFechaISO(limpio);
        }
    }
    return cmFechaValida(iso) ? iso : '';
}

function cmParsearValor(v) {
    if (typeof v === 'number') {
        return isFinite(v) ? Math.round(v * 100) / 100 : NaN;
    }
    let s = String(v == null ? '' : v).trim().replace(/[^0-9.,-]/g, '');
    if (!s) return NaN;

    if (s.includes(',') && s.includes('.')) {
        if (s.lastIndexOf(',') > s.lastIndexOf('.')) {
            s = s.replace(/\./g, '').replace(',', '.');
        } else {
            s = s.replace(/,/g, '');
        }
    } else if (s.includes(',')) {
        s = /^-?\d{1,3}(,\d{3})+$/.test(s) ? s.replace(/,/g, '') : s.replace(',', '.');
    }

    const n = parseFloat(s);
    return isNaN(n) ? NaN : Math.round(n * 100) / 100;
}

// ---------- Lectura de la hoja ----------
function cmpParsearHoja(ws) {
    if (!ws || !ws['!ref']) return { filas: [], omitidas: 0 };

    const datos = XLSX.utils.sheet_to_json(ws, { header: 1, raw: true, defval: '' });
    const rango = XLSX.utils.decode_range(ws['!ref']);

    const esCeldaFecha = (i, j, v) => {
        if (typeof v === 'number') {
            const cel = ws[XLSX.utils.encode_cell({ r: rango.s.r + i, c: rango.s.c + j })];
            return !!(cel && cel.z && XLSX.SSF.is_date(cel.z));
        }
        if (typeof v === 'string') {
            return /^\s*\d{1,4}[-\/]\d{1,2}[-\/]\d{1,4}/.test(v);
        }
        return false;
    };

    const roles = [
        ['cedula', /cedula|usuario|identificacion/],
        ['ref', /referencia|comprobante|voucher|documento|nro|numero|n°/],
        ['concepto', /concepto|descripcion|detalle|rubro|observacion/],
        ['valor', /valor|monto|abono|importe|total|pago|cuota/],
        ['nombre', /nombre|padre|estudiante|alumno|representante|apellido/]
    ];

    // 1) Buscar la fila de encabezados
    let hFila = -1;
    let col = null;
    for (let i = 0; i < Math.min(datos.length, 15); i++) {
        const c = { fecha: -1, cedula: -1, ref: -1, concepto: -1, valor: -1, nombre: -1 };

        datos[i].forEach((cel, j) => {
            const t = cmNorm(cel);
            if (!t) return;
            if (/fecha/.test(t)) {
                if (c.fecha === -1) c.fecha = j;
                return;
            }
            for (const [rol, re] of roles) {
                if (re.test(t)) {
                    if (c[rol] === -1) c[rol] = j;
                    return;
                }
            }
        });

        if (c.nombre !== -1 && c.valor !== -1 && c.nombre !== c.valor) {
            hFila = i;
            col = c;
            break;
        }
    }

    const texto = (fila, idx) => (idx !== -1 && idx !== undefined && fila[idx] !== '' ? String(fila[idx]).trim() : '');

    const filas = [];
    let omitidas = 0;

    for (let i = hFila + 1; i < datos.length; i++) {
        const fila = datos[i];
        if (!fila.some(x => String(x).trim() !== '')) continue;

        let nombre = '', cedula = '', ref = '', concepto = '', rawFecha = '', valor = NaN;

        if (hFila !== -1) {
            nombre = texto(fila, col.nombre);
            cedula = texto(fila, col.cedula);
            ref = texto(fila, col.ref);
            concepto = texto(fila, col.concepto);
            rawFecha = col.fecha !== -1 ? fila[col.fecha] : '';
            valor = cmParsearValor(fila[col.valor]);
        } else {
            // Sin encabezados: se deduce por el contenido (fecha, nombre, valor)
            for (let j = 0; j < fila.length; j++) {
                const v = fila[j];
                if (v === '' || v === null) continue;

                if (rawFecha === '' && esCeldaFecha(i, j, v)) {
                    rawFecha = v;
                    continue;
                }
                if (typeof v === 'number') {
                    valor = cmParsearValor(v);
                    continue;
                }
                const s = String(v).trim();
                if (/^[\s$]*\d[\d.,]*\s*$/.test(s)) {
                    valor = cmParsearValor(s);
                } else if (nombre === '') {
                    nombre = s;
                }
            }
        }

        if ((!nombre && !cedula) || !(valor > 0) || /^total/.test(cmNorm(nombre))) {
            omitidas++;
            continue;
        }

        filas.push({
            nombreExcel: nombre,
            cedula: cedula,
            fecha: cmFechaAISO(rawFecha),
            valor: valor,
            ref: ref,
            concepto: concepto,
            usuario: '',
            match: 'ninguno'
        });
    }

    return { filas: filas, omitidas: omitidas };
}

// ---------- Asociar el nombre del Excel con el padre del sistema ----------
function cmpNormNombre(t) {
    return cmNorm(t).replace(/[^a-z0-9\s]/g, ' ').replace(/\s+/g, ' ').trim();
}

function cmpConstruirIndice() {
    return usuariosBD
        .filter(u => u.rol === 'PADRE')
        .map(u => {
            const norm = cmpNormNombre(u.nombre);
            const palabras = norm.split(' ').filter(Boolean);
            return {
                u: u,
                norm: norm,
                clave: [...palabras].sort().join(' '),
                set: new Set(palabras)
            };
        });
}

function cmpBuscarPadre(fila, indice) {
    // 1) Por cédula / usuario si el Excel la trae
    if (fila.cedula) {
        const ced = String(fila.cedula).trim().toLowerCase();
        const porCedula = indice.filter(x => String(x.u.username).trim().toLowerCase() === ced);
        if (porCedula.length === 1) return { usuario: porCedula[0].u.username, match: 'ok' };
    }

    const n = cmpNormNombre(fila.nombreExcel);
    if (!n) return { usuario: '', match: 'ninguno' };

    // 2) Nombre idéntico
    const exactos = indice.filter(x => x.norm === n);
    if (exactos.length === 1) return { usuario: exactos[0].u.username, match: 'ok' };
    if (exactos.length > 1) return { usuario: '', match: 'ambiguo' };

    // 3) Mismas palabras en distinto orden (Apellido Nombre / Nombre Apellido)
    const clave = n.split(' ').filter(Boolean).sort().join(' ');
    const mismas = indice.filter(x => x.clave === clave);
    if (mismas.length === 1) return { usuario: mismas[0].u.username, match: 'ok' };
    if (mismas.length > 1) return { usuario: '', match: 'ambiguo' };

    // 4) Aproximado: un nombre contiene al otro
    const palabrasExcel = new Set(n.split(' ').filter(Boolean));
    const aprox = indice.filter(x => {
        const excelEnSistema = [...palabrasExcel].every(w => x.set.has(w));
        const sistemaEnExcel = x.set.size > 0 && [...x.set].every(w => palabrasExcel.has(w));
        return excelEnSistema || sistemaEnExcel;
    });
    if (aprox.length === 1) return { usuario: aprox[0].u.username, match: 'aprox' };
    if (aprox.length > 1) return { usuario: '', match: 'ambiguo' };

    return { usuario: '', match: 'ninguno' };
}

// ---------- Modal ----------
function cmpAsegurarModal() {
    if (document.getElementById('modalCargaExcelPagos')) return;

    document.body.insertAdjacentHTML('beforeend', `
    <div class="modal fade" id="modalCargaExcelPagos" tabindex="-1">
        <div class="modal-dialog modal-xl">
            <div class="modal-content rounded-4 border-0 shadow-lg">
                <div class="modal-header bg-success text-white rounded-top-4">
                    <h5 class="modal-title fw-bold"><i class="bi bi-file-earmark-excel-fill me-2"></i>Carga Masiva de Abonos desde Excel</h5>
                    <button type="button" class="btn-close btn-close-white" data-bs-dismiss="modal"></button>
                </div>
                <div class="modal-body p-4">
                    <form id="form-carga-excel-pagos">
                        <div class="alert alert-info small">
                            <strong>Formato del Excel:</strong> primera hoja con las columnas
                            <strong>Fecha | Nombre | Valor</strong>. Opcionales: <strong>Referencia</strong>, <strong>Concepto</strong> y <strong>Cédula/Usuario</strong>.
                            Cada fila es un abono para el padre que indica el <strong>Nombre</strong>, con la <strong>Fecha</strong> del Excel.
                            Las filas de "Total" y las vacías se ignoran.
                            <button type="button" class="btn btn-sm btn-outline-primary fw-bold ms-2" onclick="cmpDescargarPlantilla()">
                                <i class="bi bi-download me-1"></i>Descargar plantilla
                            </button>
                        </div>

                        <div class="row g-3 mb-3">
                            <div class="col-md-5">
                                <label class="form-label fw-bold"><i class="bi bi-upload me-1"></i>Archivo Excel (.xlsx / .xls / .csv)</label>
                                <input type="file" id="cmp-archivo" class="form-control border-success" accept=".xlsx,.xls,.csv">
                            </div>
                            <div class="col-md-3">
                                <label class="form-label fw-bold">Fecha si falta <small class="text-muted">(opcional)</small></label>
                                <input type="date" id="cmp-fecha-defecto" class="form-control border-success" onchange="cmpRenderPreview()">
                            </div>
                            <div class="col-md-4 d-flex flex-column justify-content-end">
                                <div class="form-check form-switch">
                                    <input class="form-check-input" type="checkbox" id="cmp-validar" checked>
                                    <label class="form-check-label fw-bold small" for="cmp-validar">Aprobar automáticamente (VALIDADO)</label>
                                </div>
                                <div class="form-check form-switch">
                                    <input class="form-check-input" type="checkbox" id="cmp-omitir-dup" checked onchange="cmpRenderPreview()">
                                    <label class="form-check-label fw-bold small" for="cmp-omitir-dup">Omitir abonos que ya existen</label>
                                </div>
                            </div>
                        </div>

                        <div id="cmp-preview" class="mb-3"></div>

                        <button type="submit" id="btn-cmp-submit" class="btn btn-success w-100 fw-bold fs-5 rounded-pill py-2" disabled>
                            <i class="bi bi-cloud-upload-fill me-2"></i>Subir Abonos
                        </button>
                    </form>
                </div>
            </div>
        </div>
    </div>`);

    document.getElementById('form-carga-excel-pagos').addEventListener('submit', cmpProcesarCarga);
    document.getElementById('cmp-archivo').addEventListener('change', cmpLeerArchivo);
}

function cmpAbrirModal() {
    cmpAsegurarModal();

    cmpEstado.filas = [];
    cmpEstado.archivo = '';
    cmpEstado.omitidas = 0;

    document.getElementById('form-carga-excel-pagos').reset();
    document.getElementById('cmp-fecha-defecto').value = '';

    cmpRenderPreview();
    bootstrap.Modal.getOrCreateInstance(document.getElementById('modalCargaExcelPagos')).show();
}

function cmpLeerArchivo() {
    const input = document.getElementById('cmp-archivo');
    const archivo = input.files[0];

    cmpEstado.filas = [];
    cmpEstado.archivo = '';
    cmpEstado.omitidas = 0;

    if (!archivo) {
        cmpRenderPreview();
        return;
    }

    if (typeof XLSX === 'undefined') {
        mostrarAlerta("Falta el lector de Excel (librería XLSX). Revise su conexión a internet y recargue.", "❌");
        return;
    }

    if (archivo.size > 5 * 1024 * 1024) {
        mostrarAlerta("El archivo es muy pesado (máx. 5 MB).", "⚠️");
        input.value = '';
        cmpRenderPreview();
        return;
    }

    const lector = new FileReader();

    lector.onload = function (ev) {
        try {
            const libro = XLSX.read(new Uint8Array(ev.target.result), { type: 'array', cellNF: true });
            const hoja = libro.Sheets[libro.SheetNames[0]];
            const res = cmpParsearHoja(hoja);

            const indice = cmpConstruirIndice();
            res.filas.forEach(f => {
                const r = cmpBuscarPadre(f, indice);
                f.usuario = r.usuario;
                f.match = r.match;
            });

            cmpEstado.filas = res.filas;
            cmpEstado.omitidas = res.omitidas;
            cmpEstado.archivo = archivo.name;

            if (res.filas.length === 0) {
                mostrarAlerta("No se encontraron abonos válidos. Revise que tenga las columnas Fecha, Nombre y Valor.", "⚠️");
            }
        } catch (err) {
            console.error(err);
            mostrarAlerta("No se pudo leer el archivo. Asegúrese de que sea un Excel válido y no esté dañado.", "❌");
        }
        cmpRenderPreview();
    };

    lector.onerror = function () {
        mostrarAlerta("Error al leer el archivo.", "❌");
    };

    lector.readAsArrayBuffer(archivo);
}

function cmpAsignarManual(indiceFila, username) {
    const f = cmpEstado.filas[indiceFila];
    if (!f) return;
    f.usuario = username;
    f.match = username ? 'manual' : 'ninguno';
    cmpRenderPreview();
}

function cmpEsDuplicado(f, fechaFinal) {
    if (!f.usuario || !fechaFinal) return false;
    return pagosGlobales.some(p =>
        String(p.usuario) === String(f.usuario) &&
        normalizarFechaISO(p.fecha) === fechaFinal &&
        Math.abs(parseFloat(p.valor || 0) - f.valor) < 0.005
    );
}

function cmpRenderPreview() {
    const cont = document.getElementById('cmp-preview');
    const btn = document.getElementById('btn-cmp-submit');
    if (!cont || !btn) return;

    const filas = cmpEstado.filas;

    if (filas.length === 0) {
        cont.innerHTML = `
            <div class="alert alert-light border text-center text-muted py-4 mb-0">
                <i class="bi bi-file-earmark-excel fs-1 d-block mb-2 text-success"></i>
                Seleccione el archivo Excel para ver aquí la vista previa antes de subirlo.
            </div>`;
        btn.disabled = true;
        btn.innerHTML = '<i class="bi bi-cloud-upload-fill me-2"></i>Subir Abonos';
        return;
    }

    const contAnterior = document.getElementById('cmp-scroll');
    const scrollPrevio = contAnterior ? contAnterior.scrollTop : 0;

    const fechaDef = document.getElementById('cmp-fecha-defecto').value;
    const omitirDup = document.getElementById('cmp-omitir-dup').checked;

    const padres = usuariosBD.filter(u => u.rol === 'PADRE').sort((a, b) => a.nombre.localeCompare(b.nombre));
    const opcionesPadres = padres
        .map(u => `<option value="${gpEscapar(u.username)}">${gpEscapar(u.nombre)} (${gpEscapar(u.curso || 'Sin curso')})</option>`)
        .join('');

    let listos = 0, sinPadre = 0, sinFecha = 0, duplicados = 0, totalListos = 0;
    let html = '';

    filas.forEach((f, i) => {
        const fechaFinal = f.fecha || fechaDef;
        const dup = cmpEsDuplicado(f, fechaFinal);
        const padre = f.usuario ? usuariosBD.find(u => String(u.username) === String(f.usuario)) : null;

        let estadoFila = '';
        let claseFila = '';

        if (!f.usuario) {
            sinPadre++;
            claseFila = 'table-danger';
        } else if (!fechaFinal) {
            sinFecha++;
            claseFila = 'table-danger';
        } else if (dup && omitirDup) {
            duplicados++;
            claseFila = 'table-secondary';
        } else {
            listos++;
            totalListos += f.valor;
        }

        let celdaPadre = '';
        if (f.usuario && padre) {
            const etiquetas = {
                ok: '<span class="badge bg-success ms-1">✓</span>',
                aprox: '<span class="badge bg-warning text-dark ms-1" title="Coincidencia aproximada, verifique">aprox.</span>',
                manual: '<span class="badge bg-primary ms-1">manual</span>'
            };
            celdaPadre = `<span class="fw-bold">${gpEscapar(padre.nombre)}</span>${etiquetas[f.match] || ''}
                <div class="small text-muted">Paralelo ${gpEscapar(padre.curso || 'Sin curso')}</div>`;
        } else {
            const motivo = f.match === 'ambiguo'
                ? '<span class="badge bg-warning text-dark mb-1">Varios padres coinciden</span>'
                : '<span class="badge bg-danger mb-1">No encontrado</span>';
            celdaPadre = `${motivo}
                <select class="form-select form-select-sm border-danger" onchange="cmpAsignarManual(${i}, this.value)">
                    <option value="">-- elegir padre --</option>${opcionesPadres}
                </select>`;
        }

        let celdaFecha = f.fecha
            ? f.fecha
            : (fechaDef ? `${fechaDef} <span class="badge bg-warning text-dark">por defecto</span>` : '<span class="badge bg-danger">sin fecha</span>');

        if (dup) {
            celdaFecha += `<br><span class="badge ${omitirDup ? 'bg-secondary' : 'bg-warning text-dark'}">ya existe</span>`;
        }

        html += `
        <tr class="${claseFila}">
            <td class="text-muted">${i + 1}</td>
            <td>${celdaFecha}</td>
            <td class="text-start">${gpEscapar(f.nombreExcel || f.cedula)}</td>
            <td class="text-start">${celdaPadre}</td>
            <td>${gpEscapar(f.ref || '-')}</td>
            <td class="text-start">${gpEscapar(f.concepto || 'Abono')}</td>
            <td class="fw-bold text-success">$${f.valor.toFixed(2)}</td>
        </tr>`;
    });

    cont.innerHTML = `
        <div class="d-flex flex-wrap align-items-center gap-2 mb-2">
            <span class="badge bg-success fs-6"><i class="bi bi-file-earmark-check me-1"></i>${gpEscapar(cmpEstado.archivo)}</span>
            <span class="badge bg-primary fs-6">${filas.length} fila(s)</span>
            <span class="badge bg-success fs-6">${listos} listo(s) · $${totalListos.toFixed(2)}</span>
            ${sinPadre ? `<span class="badge bg-danger fs-6">${sinPadre} sin padre asignado</span>` : ''}
            ${sinFecha ? `<span class="badge bg-danger fs-6">${sinFecha} sin fecha</span>` : ''}
            ${duplicados ? `<span class="badge bg-secondary fs-6">${duplicados} ya existente(s) omitido(s)</span>` : ''}
            ${cmpEstado.omitidas ? `<span class="badge bg-secondary fs-6">${cmpEstado.omitidas} fila(s) ignorada(s)</span>` : ''}
        </div>
        <div id="cmp-scroll" class="table-responsive border rounded shadow-sm" style="max-height: 340px; overflow-y: auto;">
            <table class="table table-sm table-hover align-middle text-center mb-0">
                <thead class="table-success" style="position: sticky; top: 0; z-index: 2;">
                    <tr>
                        <th style="width:40px;">#</th><th>Fecha</th><th class="text-start">Nombre en el Excel</th>
                        <th class="text-start" style="min-width:230px;">Padre en el sistema</th>
                        <th>Referencia</th><th class="text-start">Concepto</th><th>Valor</th>
                    </tr>
                </thead>
                <tbody>${html}</tbody>
            </table>
        </div>
        ${(sinPadre || sinFecha) ? '<div class="small text-danger fw-bold mt-2"><i class="bi bi-exclamation-triangle-fill me-1"></i>Las filas en rojo no se subirán hasta que elija el padre (o indique una fecha por defecto).</div>' : ''}`;

    const nuevoScroll = document.getElementById('cmp-scroll');
    if (nuevoScroll) nuevoScroll.scrollTop = scrollPrevio;

    btn.disabled = listos === 0;
    btn.innerHTML = `<i class="bi bi-cloud-upload-fill me-2"></i>Subir ${listos} abono(s)`;
}

function cmpArmarVoucher(f) {
    const ref = (gpLimpiarTexto(f.ref) || '-').slice(0, 60);
    let concepto = gpLimpiarTexto(f.concepto) || 'Abono';
    let texto = `${ref} || ${concepto}`;
    if (texto.length > 100) {
        concepto = concepto.slice(0, Math.max(1, 100 - ref.length - 4));
        texto = `${ref} || ${concepto}`;
    }
    return texto;
}

async function cmpProcesarCarga(e) {
    e.preventDefault();

    const fechaDef = document.getElementById('cmp-fecha-defecto').value;
    const omitirDup = document.getElementById('cmp-omitir-dup').checked;
    const validar = document.getElementById('cmp-validar').checked;

    const pagos = [];
    let sinPadre = 0, sinFecha = 0, duplicados = 0;

    cmpEstado.filas.forEach(f => {
        const fechaFinal = f.fecha || fechaDef;

        if (!f.usuario) { sinPadre++; return; }
        if (!fechaFinal) { sinFecha++; return; }
        if (omitirDup && cmpEsDuplicado(f, fechaFinal)) { duplicados++; return; }

        pagos.push({
            usuario: f.usuario,
            fecha: fechaFinal,
            voucher: cmpArmarVoucher(f),
            valor: f.valor
        });
    });

    if (pagos.length === 0) {
        mostrarAlerta("No hay abonos listos para subir. Revise las filas marcadas en rojo.", "⚠️");
        return;
    }

    const total = pagos.reduce((s, p) => s + p.valor, 0);
    const padresUnicos = new Set(pagos.map(p => p.usuario)).size;

    let aviso = `Se registrarán ${pagos.length} abono(s) de ${padresUnicos} padre(s) por un total de $${total.toFixed(2)}.\n`;
    aviso += validar ? 'Quedarán APROBADOS (VALIDADO) y contarán en el estado de cuenta.\n' : 'Quedarán PENDIENTES de aprobación.\n';
    if (sinPadre + sinFecha + duplicados > 0) {
        aviso += `\nNo se subirán: ${sinPadre} sin padre, ${sinFecha} sin fecha, ${duplicados} ya existentes.\n`;
    }
    aviso += '\n¿Confirmas la carga?';

    if (!confirm(aviso)) return;

    const btn = document.getElementById('btn-cmp-submit');
    const textoOriginal = btn.innerHTML;
    btn.disabled = true;
    btn.innerHTML = `<span class="spinner-border spinner-border-sm me-2"></span>Subiendo...`;

    try {
        const r = await gpFetch('POST', '/pagos/excel', { pagos: pagos, validar: validar });

        if (r.ok) {
            bootstrap.Modal.getInstance(document.getElementById('modalCargaExcelPagos')).hide();
            mostrarAlerta(`¡Listo! Se registraron ${r.data.insertados} abono(s) de ${r.data.padres} padre(s) como ${r.data.estado}.`, "✅");
            cmpEstado.filas = [];
            await renderizarTodasLasTablasAdmin();
        } else {
            mostrarAlerta("Error al cargar los abonos: " + (r.data.mensaje || "Intente nuevamente."), "❌");
        }
    } catch (err) {
        console.error(err);
        mostrarAlerta("Error de conexión al subir los abonos.", "❌");
    } finally {
        btn.disabled = false;
        btn.innerHTML = textoOriginal;
        cmpRenderPreview();
    }
}

function cmpDescargarPlantilla() {
    if (typeof XLSX === 'undefined') {
        mostrarAlerta("Falta el lector de Excel (librería XLSX).", "❌");
        return;
    }

    const padres = usuariosBD.filter(u => u.rol === 'PADRE');
    const n1 = padres[0] ? padres[0].nombre : 'Juan Pérez';
    const n2 = padres[1] ? padres[1].nombre : 'María Gómez';

    const libro = XLSX.utils.book_new();
    const hoja = XLSX.utils.aoa_to_sheet([
        ['Fecha', 'Nombre', 'Valor', 'Referencia', 'Concepto'],
        ['2025-09-15', n1, 30, '550740', 'Cuota de Septiembre'],
        ['2025-10-01', n2, 45.5, '441624', 'Abono']
    ]);
    hoja['!cols'] = [{ wch: 14 }, { wch: 36 }, { wch: 12 }, { wch: 16 }, { wch: 28 }];
    XLSX.utils.book_append_sheet(libro, hoja, 'Abonos');
    XLSX.writeFile(libro, 'plantilla_abonos.xlsx');
}

// Botón "Carga Masiva (Excel)" junto a "Registrar Pago" en Control de Pagos
function cmpInyectarBoton() {
    const modulo = document.getElementById('admin-modulo-pagos');
    if (!modulo || document.getElementById('btn-cmp-excel')) return;

    const btnRegistrar = modulo.querySelector('button[data-bs-target="#modalPago"]');
    if (!btnRegistrar || !btnRegistrar.parentNode) return;

    const contenedor = document.createElement('div');
    contenedor.className = 'd-flex flex-wrap gap-2';
    btnRegistrar.parentNode.insertBefore(contenedor, btnRegistrar);

    const btn = document.createElement('button');
    btn.type = 'button';
    btn.id = 'btn-cmp-excel';
    btn.className = 'btn btn-outline-success fw-bold shadow-sm rounded-pill px-4';
    btn.innerHTML = '<i class="bi bi-file-earmark-excel-fill me-2"></i>Carga Masiva (Excel)';
    btn.onclick = cmpAbrirModal;

    contenedor.appendChild(btn);
    contenedor.appendChild(btnRegistrar);
}

// =========================================================================
// ABONOS A RUBROS CON EL DINERO DEL PADRE (GASTOS A PADRES) - BLOQUE AGREGADO
// - Cada rubro conserva su valor original y acumula "abonado": 48 - 5 = 43 pendiente,
//   SIN crear filas nuevas.
// - Todo se paga con el saldo a favor del padre (pagos validados no asignados).
// - "Pagar Seleccionados" paga lo que alcance y, si falta dinero, abona el resto
//   a la deuda e informa cuánto falta.
// No modifica ninguna función anterior: las extiende.
// =========================================================================
function abR2(n) {
    return Math.round(n * 100) / 100;
}

function abValor(g) {
    return parseFloat(g.valor || 0);
}

// Lo ya cubierto con dinero del padre: rubro pagado completo, o lo abonado si está pendiente
function abAsignado(g) {
    return g.estado === 'PAGADO' ? abValor(g) : parseFloat(g.abonado || 0);
}

function abPendiente(g) {
    return g.estado === 'PAGADO' ? 0 : Math.max(0, abR2(abValor(g) - parseFloat(g.abonado || 0)));
}

function abSaldoAFavorPadre(username) {
    const sumPagos = pagosGlobales
        .filter(p => String(p.usuario) === String(username) && p.estado === 'VALIDADO')
        .reduce((s, p) => s + parseFloat(p.valor || 0), 0);
    const sumAsignado = gastosPadres
        .filter(g => String(g.username) === String(username))
        .reduce((s, g) => s + abAsignado(g), 0);
    return Math.max(0, abR2(sumPagos - sumAsignado));
}

// ---------- Detalle de deudas del padre (misma tabla, con valores actualizados) ----------
function abRenderDetalleGastos(username) {
    const u = usuariosBD.find(x => String(x.username) === String(username));
    const tbody = document.getElementById('tabla-detalle-gastos');
    const titulo = document.getElementById('titulo-detalle-gastos-padre');
    if (!u || !tbody || !titulo) return;

    const deudas = gastosPadres
        .filter(g => String(g.username) === String(username))
        .sort(compararFechasAsc);
    const saldo = abSaldoAFavorPadre(username);

    titulo.innerHTML = `
        <div class="d-flex flex-column">
            <span><i class="bi bi-person-lines-fill me-2"></i>Deudas de: <span class="text-primary">${gpEscapar(u.nombre)}</span></span>
            <span class="badge bg-success mt-2 fs-6 text-start p-2 shadow-sm" style="width:fit-content;">
                <i class="bi bi-wallet-fill me-2"></i>Saldo a Favor del Padre para asignar: $${saldo.toFixed(2)}
            </span>
        </div>`;

    if (deudas.length === 0) {
        tbody.innerHTML = `<tr><td colspan="7" class="text-muted py-4">Este padre no tiene deudas registradas.</td></tr>`;
        return;
    }

    let html = '';
    deudas.forEach(g => {
        const valor = abValor(g);
        const abonado = g.estado === 'PAGADO' ? 0 : parseFloat(g.abonado || 0);
        const pendiente = abPendiente(g);
        const esPendiente = g.estado === 'PENDIENTE';

        const badge = esPendiente
            ? '<span class="badge bg-warning text-dark">PENDIENTE</span>'
            : '<span class="badge bg-success">PAGADO</span>';

        const lineaAbono = (esPendiente && abonado > 0)
            ? `<div class="small text-success fw-bold">Abonado: $${abonado.toFixed(2)} de $${valor.toFixed(2)}</div>`
            : '';

        let botones = `<button class="btn btn-sm btn-primary fw-bold shadow-sm me-1 mb-1" onclick="abAbrirEditarDeuda(${g.id})" title="Editar concepto, valor y fecha de esta deuda"><i class="bi bi-pencil-square"></i> Editar</button>`;
        if (esPendiente) {
            botones += `<button class="btn btn-sm btn-info text-dark fw-bold shadow-sm me-1 mb-1 ab-btn-abonar" onclick="abAbrirModal(${g.id})" title="Abonar el monto que usted elija con el saldo del padre"><i class="bi bi-cash-stack"></i> Abonar monto</button>`;

            if (saldo >= pendiente) {
                botones += `<button class="btn btn-sm btn-success fw-bold shadow-sm me-1 mb-1" onclick="cambiarEstadoGastoAdmin(${g.id}, 'PAGADO')" title="Cobrar lo pendiente usando el saldo a favor"><i class="bi bi-cash-coin"></i> Cobrar $${pendiente.toFixed(2)}</button>`;
            } else if (saldo <= 0) {
                botones += `<button class="btn btn-sm btn-outline-secondary shadow-sm me-1 mb-1" disabled title="No hay saldo a favor para cobrar"><i class="bi bi-wallet2"></i> Sin Saldo</button>`;
            }

            botones += `<button class="btn btn-sm btn-outline-success shadow-sm me-1 mb-1" onclick="cambiarEstadoGastoAdmin(${g.id}, 'PAGADO')" title="Forzar pago sin descontar saldo (Manual)"><i class="bi bi-check-lg"></i></button>`;
            if (abonado > 0) {
                botones += `<button class="btn btn-sm btn-warning fw-bold shadow-sm me-1 mb-1" onclick="abRevertirRubro(${g.id})" title="Devolver el abono a la cuenta del padre"><i class="bi bi-arrow-counterclockwise"></i> Quitar abono</button>`;
            }
        } else {
            botones += `<button class="btn btn-sm btn-warning fw-bold shadow-sm me-1 mb-1" onclick="abRevertirRubro(${g.id})" title="Revertir este pago: el dinero vuelve a la cuenta del padre y el rubro recupera su valor completo"><i class="bi bi-arrow-counterclockwise"></i> Revertir</button>`;
        }

        html += `
        <tr>
            <td><input type="checkbox" class="form-check-input chk-gasto-item" value="${g.id}"></td>
            <td>${gpEscapar(g.fecha)}</td>
            <td class="fw-bold text-dark text-start">${gpEscapar(g.concepto)}${lineaAbono}</td>
            <td class="fw-bold text-dark">$${valor.toFixed(2)}</td>
            <td class="fw-bold text-danger">$${pendiente.toFixed(2)}</td>
            <td>${badge}</td>
            <td>
                <div class="d-flex flex-wrap justify-content-center">
                    ${botones}
                    <button class="btn btn-sm btn-danger fw-bold shadow-sm mb-1" onclick="eliminarGastoAdmin(${g.id})"><i class="bi bi-trash-fill"></i></button>
                </div>
            </td>
        </tr>`;
    });

    tbody.innerHTML = html;
    abActualizarBotonUnificar(username);
}

// ---------- Editor de deudas (concepto, valor y fecha) ----------
function abAsegurarModalEditarDeuda() {
    if (document.getElementById('modalAbEditarDeuda')) return;
    document.body.insertAdjacentHTML('beforeend', `
    <div class="modal fade" id="modalAbEditarDeuda" tabindex="-1">
        <div class="modal-dialog modal-dialog-centered">
            <div class="modal-content rounded-4 border-0 shadow-lg">
                <div class="modal-header bg-primary text-white rounded-top-4">
                    <h5 class="modal-title fw-bold"><i class="bi bi-pencil-square me-2"></i>Editar Deuda</h5>
                    <button type="button" class="btn-close btn-close-white" data-bs-dismiss="modal"></button>
                </div>
                <div class="modal-body p-4">
                    <form id="form-ab-editar-deuda" onsubmit="abGuardarEdicionDeuda(event)">
                        <input type="hidden" id="abe-id">
                        <input type="hidden" id="abe-abonado">
                        <input type="hidden" id="abe-estado">
                        <label class="form-label fw-bold">Concepto</label>
                        <input type="text" id="abe-concepto" class="form-control mb-3" maxlength="255" required>
                        <div class="row g-3 mb-2">
                            <div class="col-6">
                                <label class="form-label fw-bold">Valor ($)</label>
                                <input type="number" step="0.01" min="0.01" id="abe-valor" class="form-control fw-bold text-primary" required>
                            </div>
                            <div class="col-6">
                                <label class="form-label fw-bold">Fecha</label>
                                <input type="date" id="abe-fecha" class="form-control" required>
                            </div>
                        </div>
                        <div id="abe-nota" class="small text-muted mb-3"></div>
                        <button type="submit" id="abe-guardar" class="btn btn-primary w-100 fw-bold rounded-pill py-2">
                            <i class="bi bi-check-circle-fill me-1"></i>Guardar Cambios
                        </button>
                    </form>
                </div>
            </div>
        </div>
    </div>`);
}

function abAbrirEditarDeuda(id) {
    const g = gastosPadres.find(x => String(x.id) === String(id));
    if (!g) {
        mostrarAlerta('No se encontró la deuda. Recargue la página.', '❌');
        return;
    }
    abAsegurarModalEditarDeuda();
    const pagado = g.estado === 'PAGADO';
    const abonado = pagado ? 0 : parseFloat(g.abonado || 0);

    document.getElementById('abe-id').value = g.id;
    document.getElementById('abe-abonado').value = abonado;
    document.getElementById('abe-estado').value = g.estado;
    document.getElementById('abe-concepto').value = g.concepto || '';
    document.getElementById('abe-valor').value = abValor(g).toFixed(2);
    document.getElementById('abe-valor').readOnly = pagado;
    document.getElementById('abe-fecha').value = normalizarFechaISO(g.fecha);

    let nota = '';
    if (pagado) nota = 'Esta deuda está pagada: solo puede cambiar concepto y fecha. Para cambiar el valor, primero use "Revertir".';
    else if (abonado > 0) nota = `Ya tiene $${abonado.toFixed(2)} abonados: el nuevo valor no puede ser menor a ese monto.`;
    document.getElementById('abe-nota').innerText = nota;

    bootstrap.Modal.getOrCreateInstance(document.getElementById('modalAbEditarDeuda')).show();
}

async function abGuardarEdicionDeuda(e) {
    e.preventDefault();
    const id = document.getElementById('abe-id').value;
    const concepto = gpLimpiarTexto(document.getElementById('abe-concepto').value);
    const valor = parseFloat(document.getElementById('abe-valor').value);
    const fecha = document.getElementById('abe-fecha').value;
    const abonado = parseFloat(document.getElementById('abe-abonado').value || 0);

    if (!concepto) { mostrarAlerta('El concepto es obligatorio.', '⚠️'); return; }
    if (!(valor > 0)) { mostrarAlerta('El valor debe ser mayor a 0.', '⚠️'); return; }
    if (!fecha) { mostrarAlerta('Indique la fecha.', '⚠️'); return; }
    if (valor + 0.0001 < abonado) {
        mostrarAlerta(`El valor no puede ser menor a lo ya abonado ($${abonado.toFixed(2)}).`, '⚠️');
        return;
    }

    const g = gastosPadres.find(x => String(x.id) === String(id));
    const btn = document.getElementById('abe-guardar');
    btn.disabled = true;
    try {
        const r = await gpFetch('PUT', `/gastos/${id}`, { concepto, valor: abR2(valor), fecha });
        if (!r.ok || !r.data || !r.data.exito) {
            mostrarAlerta('Error al editar la deuda: ' + ((r.data && r.data.mensaje) || 'Intente nuevamente.'), '❌');
            return;
        }
        bootstrap.Modal.getOrCreateInstance(document.getElementById('modalAbEditarDeuda')).hide();
        mostrarAlerta('Deuda actualizada correctamente.', '✅');
        await abRecargarDespuesDeCambio(g ? g.username : null);
    } catch (err) {
        console.error(err);
        mostrarAlerta('Error de conexión al editar la deuda.', '❌');
    } finally {
        btn.disabled = false;
    }
}

// ---------- Revertir pagos / quitar abonos (el dinero vuelve a la cuenta del padre) ----------
async function abRecargarDespuesDeCambio(username) {
    const r = await gpFetch('GET', '/datos');
    if (r.ok && r.data) {
        if (Array.isArray(r.data.gastos)) gastosPadres = r.data.gastos;
        if (Array.isArray(r.data.pagos)) pagosGlobales = r.data.pagos;
    }
    try { renderizarTodasLasTablasAdmin(); } catch (e) { console.error(e); }
    try { if (username) abRenderDetalleGastos(username); } catch (e) { console.error(e); }
}

async function abRevertirRubro(id) {
    const g = gastosPadres.find(x => String(x.id) === String(id));
    if (!g) return;
    const username = g.username;
    const valor = abValor(g);
    let monto = null;

    if (g.estado === 'PAGADO') {
        if (!confirm(`¿Revertir este pago?\n\nSe devolverán $${valor.toFixed(2)} a la cuenta del padre y "${g.concepto}" volverá a quedar en $${valor.toFixed(2)} pendiente.`)) return;
    } else {
        const abonado = parseFloat(g.abonado || 0);
        const txt = prompt(`Abonado actualmente: $${abonado.toFixed(2)}\n¿Cuánto desea devolver a la cuenta del padre?`, abonado.toFixed(2));
        if (txt === null) return;
        monto = parseFloat(String(txt).replace(',', '.'));
        if (!(monto > 0) || monto > abonado + 0.001) {
            mostrarAlerta(`Monto inválido. Ingrese un valor entre $0.01 y $${abonado.toFixed(2)}.`, '⚠️');
            return;
        }
    }

    const body = { id: g.id };
    if (monto !== null) body.monto = abR2(monto);
    const r = await gpFetch('POST', '/gastos/revertir', body);
    if (!r.ok || !r.data || !r.data.exito) {
        mostrarAlerta('No se pudo revertir: ' + ((r.data && r.data.mensaje) || 'Error de conexión.'), '❌');
        return;
    }
    mostrarAlerta(`Se devolvieron $${Number(r.data.devuelto).toFixed(2)} a la cuenta del padre. "${g.concepto}" vuelve a $${Number(r.data.pendiente).toFixed(2)} pendiente.`, '✅');
    await abRecargarDespuesDeCambio(username);
}

// ---------- Unir filas antiguas "(Saldo Pendiente)" / "(Abono Asignado)" ----------
const AB_SUFIJOS_REGEX = /(\s*\((?:Saldo Pendiente|Abono Asignado)\))+\s*$/i;

function abGruposLegacy(username) {
    const grupos = {};
    gastosPadres
        .filter(g => String(g.username) === String(username) && AB_SUFIJOS_REGEX.test(String(g.concepto || '')))
        .forEach(g => {
            const base = String(g.concepto).replace(AB_SUFIJOS_REGEX, '').trim();
            (grupos[base] = grupos[base] || []).push(g);
        });
    Object.keys(grupos).forEach(k => { if (grupos[k].length < 2) delete grupos[k]; });
    return grupos;
}

function abActualizarBotonUnificar(username) {
    const previo = document.getElementById('btn-unificar-abonos');
    if (previo) previo.remove();
    if (Object.keys(abGruposLegacy(username)).length === 0) return;

    const ref = document.getElementById('btn-pagar-seleccionados');
    const cont = ref ? ref.parentElement : document.getElementById('titulo-detalle-gastos-padre');
    if (!cont) return;
    const btn = document.createElement('button');
    btn.id = 'btn-unificar-abonos';
    btn.type = 'button';
    btn.className = 'btn btn-sm btn-outline-primary fw-bold shadow-sm ms-2';
    btn.innerHTML = '<i class="bi bi-intersect"></i> Unificar abonos anteriores';
    btn.onclick = () => abUnificarAbonos(username);
    if (ref) ref.insertAdjacentElement('afterend', btn); else cont.appendChild(btn);
}

async function abUnificarAbonos(username) {
    const grupos = abGruposLegacy(username);
    const valores = {};
    for (const base of Object.keys(grupos)) {
        const suma = grupos[base].reduce((t, g) => t + abValor(g), 0);
        const txt = prompt(`"${base}": hay ${grupos[base].length} filas separadas que suman $${suma.toFixed(2)}.\n\n¿Cuál es el valor ORIGINAL total de "${base}"?`, suma.toFixed(2));
        if (txt === null) return;
        const v = parseFloat(String(txt).replace(',', '.'));
        if (!(v > 0)) { mostrarAlerta('Valor inválido. Ingrese un valor mayor a 0.', '⚠️'); return; }
        valores[base] = abR2(v);
    }
    if (!confirm('Se unirán las filas separadas en una sola por rubro. ¿Continuar?')) return;

    const r = await gpFetch('POST', '/gastos/unificar', { username, valores });
    if (!r.ok || !r.data || !r.data.exito) {
        mostrarAlerta('No se pudo unificar: ' + ((r.data && r.data.mensaje) || 'Error de conexión.'), '❌');
        return;
    }
    mostrarAlerta('Las filas se unificaron en una sola por rubro.', '✅');
    await abRecargarDespuesDeCambio(username);
}

(function () {
    if (typeof verDetalleGastosPadre !== 'function' || window.__abDetalleDecorado) return;
    window.__abDetalleDecorado = true;

    const verDetalleGastosPadreOriginal = verDetalleGastosPadre;

    verDetalleGastosPadre = function (username) {
        verDetalleGastosPadreOriginal.apply(this, arguments);
        try {
            abRenderDetalleGastos(username);
        } catch (err) {
            console.error("No se pudo actualizar el detalle de deudas:", err);
        }
    };
})();

// ---------- Modal: abonar un monto a un rubro ----------
function abAsegurarModal() {
    if (document.getElementById('modalAbonoGasto')) return;

    document.body.insertAdjacentHTML('beforeend', `
    <div class="modal fade" id="modalAbonoGasto" tabindex="-1">
        <div class="modal-dialog modal-dialog-centered">
            <div class="modal-content rounded-4 border-0 shadow-lg">
                <div class="modal-header bg-info rounded-top-4">
                    <h5 class="modal-title fw-bold text-dark"><i class="bi bi-cash-stack me-2"></i>Abonar a un Rubro</h5>
                    <button type="button" class="btn-close" data-bs-dismiss="modal"></button>
                </div>
                <div class="modal-body p-4">
                    <form id="form-abono-gasto">
                        <input type="hidden" id="ab-id">
                        <input type="hidden" id="ab-pendiente">
                        <input type="hidden" id="ab-saldo">

                        <div id="ab-info" class="p-3 bg-light rounded border mb-3 small"></div>

                        <label class="form-label fw-bold">¿Cuánto desea abonar? ($)</label>
                        <input type="number" step="0.01" min="0.01" id="ab-monto" class="form-control form-control-lg text-center fw-bold text-primary mb-2" oninput="abActualizarResumen()" required>

                        <div class="d-flex flex-wrap gap-2 mb-3">
                            <button type="button" id="ab-btn-max" class="btn btn-sm btn-outline-success fw-bold" onclick="abUsarMaximo()"></button>
                        </div>

                        <div id="ab-resumen" class="small fw-bold mb-3" style="min-height: 44px;"></div>

                        <button type="submit" id="btn-ab-submit" class="btn btn-info text-dark w-100 fw-bold rounded-pill py-2">
                            <i class="bi bi-check-circle-fill me-1"></i>Registrar Abono
                        </button>
                    </form>
                </div>
            </div>
        </div>
    </div>`);

    document.getElementById('form-abono-gasto').addEventListener('submit', abProcesarAbono);
}

function abAbrirModal(id) {
    abAsegurarModal();

    const g = gastosPadres.find(x => String(x.id) === String(id));
    if (!g || g.estado !== 'PENDIENTE') {
        mostrarAlerta("Este rubro ya no está pendiente. Actualice la lista.", "⚠️");
        return;
    }

    const u = usuariosBD.find(x => String(x.username) === String(g.username));
    const valor = abValor(g);
    const abonado = parseFloat(g.abonado || 0);
    const pendiente = abPendiente(g);
    const saldo = abSaldoAFavorPadre(g.username);
    const maximo = Math.min(pendiente, saldo);

    document.getElementById('ab-id').value = g.id;
    document.getElementById('ab-pendiente').value = pendiente.toFixed(2);
    document.getElementById('ab-saldo').value = saldo.toFixed(2);

    document.getElementById('ab-info').innerHTML = `
        <div><strong>Padre:</strong> ${gpEscapar(u ? u.nombre : g.username)}</div>
        <div><strong>Rubro:</strong> ${gpEscapar(g.concepto)}</div>
        <div><strong>Valor original:</strong> $${valor.toFixed(2)}${abonado > 0 ? ` &nbsp;|&nbsp; <strong>Ya abonado:</strong> $${abonado.toFixed(2)}` : ''}</div>
        <div><strong>Pendiente:</strong> <span class="text-danger fw-bold">$${pendiente.toFixed(2)}</span></div>
        <div><strong>Saldo a favor del padre:</strong> <span class="text-success fw-bold">$${saldo.toFixed(2)}</span></div>`;

    const monto = document.getElementById('ab-monto');
    monto.max = maximo.toFixed(2);
    monto.value = '';

    const btnMax = document.getElementById('ab-btn-max');
    btnMax.innerHTML = maximo >= pendiente
        ? `<i class="bi bi-check-all me-1"></i>Pagar todo lo pendiente ($${maximo.toFixed(2)})`
        : `<i class="bi bi-wallet2 me-1"></i>Usar todo el saldo ($${maximo.toFixed(2)})`;
    btnMax.classList.toggle('oculto', maximo <= 0);

    abActualizarResumen();
    bootstrap.Modal.getOrCreateInstance(document.getElementById('modalAbonoGasto')).show();
    setTimeout(() => monto.focus(), 400);
}

function abUsarMaximo() {
    const pendiente = parseFloat(document.getElementById('ab-pendiente').value);
    const saldo = parseFloat(document.getElementById('ab-saldo').value);
    document.getElementById('ab-monto').value = Math.min(pendiente, saldo).toFixed(2);
    abActualizarResumen();
}

function abActualizarResumen() {
    const el = document.getElementById('ab-resumen');
    const btn = document.getElementById('btn-ab-submit');
    if (!el || !btn) return;

    const pendiente = parseFloat(document.getElementById('ab-pendiente').value);
    const saldo = parseFloat(document.getElementById('ab-saldo').value);
    const monto = parseFloat(document.getElementById('ab-monto').value);

    btn.disabled = false;

    if (saldo <= 0) {
        el.innerHTML = '<span class="text-danger"><i class="bi bi-x-circle-fill me-1"></i>El padre no tiene saldo a favor disponible. Primero registre su pago en Control de Pagos.</span>';
        btn.disabled = true;
        return;
    }

    if (isNaN(monto) || monto <= 0) {
        el.innerHTML = '<span class="text-muted">Escriba el monto que desea abonar.</span>';
        btn.disabled = true;
        return;
    }

    if (monto > pendiente + 0.0001) {
        el.innerHTML = `<span class="text-danger"><i class="bi bi-x-circle-fill me-1"></i>El abono no puede superar lo pendiente ($${pendiente.toFixed(2)}).</span>`;
        btn.disabled = true;
        return;
    }

    if (monto > saldo + 0.0001) {
        el.innerHTML = `<span class="text-danger"><i class="bi bi-x-circle-fill me-1"></i>El padre solo tiene $${saldo.toFixed(2)} de saldo a favor. Faltan $${abR2(monto - saldo).toFixed(2)}.</span>`;
        btn.disabled = true;
        return;
    }

    const restante = abR2(pendiente - monto);
    el.innerHTML = restante <= 0
        ? '<span class="text-success"><i class="bi bi-check-circle-fill me-1"></i>Con este monto el rubro queda PAGADO completo.</span>'
        : `<span class="text-primary"><i class="bi bi-info-circle-fill me-1"></i>Se abonan $${monto.toFixed(2)}. El rubro bajará de $${pendiente.toFixed(2)} a <span class="text-danger">$${restante.toFixed(2)}</span>.</span>`;
}

async function abProcesarAbono(e) {
    e.preventDefault();

    const id = document.getElementById('ab-id').value;
    const pendiente = parseFloat(document.getElementById('ab-pendiente').value);
    const saldo = parseFloat(document.getElementById('ab-saldo').value);
    const monto = abR2(parseFloat(document.getElementById('ab-monto').value));

    if (isNaN(monto) || monto <= 0 || monto > pendiente + 0.0001 || monto > saldo + 0.0001) {
        mostrarAlerta("Ingrese un monto válido (sin superar lo pendiente ni el saldo a favor del padre).", "⚠️");
        return;
    }

    const btn = document.getElementById('btn-ab-submit');
    const textoOriginal = btn.innerHTML;
    btn.disabled = true;
    btn.innerHTML = `<span class="spinner-border spinner-border-sm me-2"></span>Guardando...`;

    try {
        const r = await gpFetch('POST', '/gastos/abonar', { id: id, monto: monto });

        if (r.ok) {
            bootstrap.Modal.getInstance(document.getElementById('modalAbonoGasto')).hide();
            mostrarAlerta(
                r.data.completo
                    ? "Rubro pagado completamente."
                    : `Abono de $${monto.toFixed(2)} registrado. Al rubro le quedan $${Number(r.data.pendiente).toFixed(2)} pendientes.`,
                "✅"
            );
            await renderizarTodasLasTablasAdmin();
        } else {
            mostrarAlerta("Error al registrar el abono: " + (r.data.mensaje || "Intente nuevamente."), "❌");
        }
    } catch (err) {
        console.error(err);
        mostrarAlerta("Error de conexión al registrar el abono.", "❌");
    } finally {
        btn.disabled = false;
        btn.innerHTML = textoOriginal;
    }
}

// El botón antiguo "Abonar $saldo" ya no divide el rubro en dos filas: usa el mismo abono
aplicarAbonoParcialAdmin = async function (id, concepto, valorTotal, fecha, username, saldoDisponible) {
    const g = gastosPadres.find(x => String(x.id) === String(id));
    if (!g) return;

    const monto = Math.min(abPendiente(g), abSaldoAFavorPadre(g.username));
    if (monto <= 0) {
        mostrarAlerta("El padre no tiene saldo a favor disponible.", "⚠️");
        return;
    }
    if (!confirm(`¿Abonar $${monto.toFixed(2)} del saldo a favor a "${g.concepto}"?`)) return;

    try {
        const r = await gpFetch('POST', '/gastos/abonar', { id: id, monto: monto });
        if (r.ok) {
            mostrarAlerta("Abono aplicado correctamente.", "✅");
            await renderizarTodasLasTablasAdmin();
        } else {
            mostrarAlerta("Error al abonar: " + (r.data.mensaje || "Intente nuevamente."), "❌");
        }
    } catch (err) {
        mostrarAlerta("Error de conexión al abonar.", "❌");
    }
};

// ---------- Pagar Seleccionados: usa el saldo a favor; si no alcanza, abona el resto ----------
function abPlanPagoSeleccion(username, ids) {
    const seleccion = gastosPadres
        .filter(g => String(g.username) === String(username) && ids.includes(String(g.id)) && g.estado === 'PENDIENTE')
        .sort(compararFechasAsc);

    let disponible = abSaldoAFavorPadre(username);
    const plan = { saldo: disponible, pagados: [], parcial: null, sinFondos: [], faltan: 0, totalAplicado: 0 };

    seleccion.forEach(g => {
        const pend = abPendiente(g);
        if (disponible >= pend) {
            disponible = abR2(disponible - pend);
            plan.totalAplicado = abR2(plan.totalAplicado + pend);
            plan.pagados.push({ concepto: g.concepto, monto: pend });
        } else if (disponible > 0) {
            plan.parcial = { concepto: g.concepto, abonado: disponible, faltan: abR2(pend - disponible) };
            plan.faltan = abR2(plan.faltan + pend - disponible);
            plan.totalAplicado = abR2(plan.totalAplicado + disponible);
            disponible = 0;
        } else {
            plan.sinFondos.push({ concepto: g.concepto, faltan: pend });
            plan.faltan = abR2(plan.faltan + pend);
        }
    });

    plan.cantidad = seleccion.length;
    return plan;
}

function abTextoResultado(d) {
    let t = '';
    if (d.pagados.length > 0) {
        t += `✔ Pagados completos (${d.pagados.length}): ` + d.pagados.map(p => p.concepto).join(', ') + '\n';
    }
    if (d.parcial) {
        t += `⚠ A "${d.parcial.concepto}" se abonaron $${Number(d.parcial.abonado).toFixed(2)}: faltan $${Number(d.parcial.faltan).toFixed(2)} para completar el pago.\n`;
    }
    if (d.sin_fondos && d.sin_fondos.length > 0) {
        t += `✖ Sin saldo para: ` + d.sin_fondos.map(s => `${s.concepto} (faltan $${Number(s.faltan).toFixed(2)})`).join(', ') + '\n';
    }
    if (Number(d.faltan_total) > 0) {
        t += `\nFaltan $${Number(d.faltan_total).toFixed(2)} en total para completar todo lo seleccionado.`;
    } else {
        t += '\nTodo lo seleccionado quedó pagado.';
    }
    return t.trim();
}

async function abPagarSeleccionados() {
    const ids = Array.from(document.querySelectorAll('.chk-gasto-item:checked')).map(c => String(c.value));

    if (ids.length === 0) {
        mostrarAlerta("Debes seleccionar al menos un rubro marcando su casilla.", "⚠️");
        return;
    }

    const username = padreViendoGastosActual;
    if (!username) return;

    const plan = abPlanPagoSeleccion(username, ids);

    if (plan.cantidad === 0) {
        mostrarAlerta("Los rubros seleccionados ya están pagados.", "⚠️");
        return;
    }

    if (plan.saldo <= 0) {
        mostrarAlerta(`El padre no tiene saldo a favor disponible. Faltan $${plan.faltan.toFixed(2)} para pagar lo seleccionado. Registre primero su pago en Control de Pagos.`, "⚠️");
        return;
    }

    let msg = `Saldo a favor del padre: $${plan.saldo.toFixed(2)}\n\n`;
    if (plan.pagados.length > 0) {
        msg += `Se pagarán completos ${plan.pagados.length} rubro(s): ` + plan.pagados.map(p => `${p.concepto} ($${p.monto.toFixed(2)})`).join(', ') + '\n';
    }
    if (plan.parcial) {
        msg += `\nNo alcanza para "${plan.parcial.concepto}": se abonarán $${plan.parcial.abonado.toFixed(2)} y FALTARÁN $${plan.parcial.faltan.toFixed(2)} para completarlo.\n`;
    }
    if (plan.sinFondos.length > 0) {
        msg += `\nSin saldo para: ` + plan.sinFondos.map(s => `${s.concepto} ($${s.faltan.toFixed(2)})`).join(', ') + '\n';
    }
    msg += '\n¿Confirmas?';

    if (!confirm(msg)) return;

    const btn = document.getElementById('btn-pagar-seleccionados');
    let textoOriginal = '';
    if (btn) {
        textoOriginal = btn.innerHTML;
        btn.disabled = true;
        btn.innerHTML = `<span class="spinner-border spinner-border-sm me-1"></span>Procesando...`;
    }

    try {
        const r = await gpFetch('POST', '/gastos/pagar-seleccion', { ids: ids });

        if (r.ok) {
            mostrarAlerta(abTextoResultado(r.data), Number(r.data.faltan_total) > 0 ? "⚠️" : "✅");
            await renderizarTodasLasTablasAdmin();
        } else {
            mostrarAlerta("Error al pagar los rubros: " + (r.data.mensaje || "Intente nuevamente."), "❌");
        }
    } catch (err) {
        console.error(err);
        mostrarAlerta("Error de conexión al pagar los rubros.", "❌");
    } finally {
        if (btn) {
            btn.disabled = false;
            btn.innerHTML = textoOriginal;
        }
    }
}

(function () {
    if (typeof cambiarEstadoSeleccionados !== 'function' || window.__abSeleccionDecorado) return;
    window.__abSeleccionDecorado = true;

    const cambiarEstadoSeleccionadosOriginal = cambiarEstadoSeleccionados;

    cambiarEstadoSeleccionados = function (nuevoEstado) {
        if (nuevoEstado === 'PAGADO') {
            return abPagarSeleccionados();
        }
        return cambiarEstadoSeleccionadosOriginal.apply(this, arguments);
    };
})();

// ---------- Vista del padre: mostrar el saldo pendiente real de los rubros con abono ----------
function abAjustarVistaPadre() {
    if (!usuarioActual || usuarioActual.rol !== 'PADRE') return;

    const tbody = document.getElementById('tabla-misgastos-padre');
    if (!tbody) return;

    const mis = gastosPadres
        .filter(g => String(g.username) === String(usuarioActual.username) && String(g.concepto).toLowerCase() !== 'total')
        .sort(compararFechasAsc);

    const filas = tbody.querySelectorAll(':scope > tr');
    if (filas.length !== mis.length) return;

    filas.forEach((tr, i) => {
        if (tr.dataset.abOk) return;
        const tds = tr.querySelectorAll('td');
        if (tds.length < 5) return;

        tr.dataset.abOk = '1';
        const g = mis[i];
        const abonado = parseFloat(g.abonado || 0);

        if (g.estado === 'PENDIENTE' && abonado > 0) {
            tds[3].textContent = '$' + abPendiente(g).toFixed(2);
            tds[2].insertAdjacentHTML('beforeend', `<div class="small text-success fw-bold">Abonado: $${abonado.toFixed(2)}</div>`);
        }
    });
}

(function () {
    if (window.__abObservadorPadre) return;
    window.__abObservadorPadre = true;

    let temporizador = null;
    new MutationObserver(function () {
        clearTimeout(temporizador);
        temporizador = setTimeout(function () {
            try { abAjustarVistaPadre(); } catch (err) { console.error(err); }
        }, 80);
    }).observe(document.body, { childList: true, subtree: true });
})();