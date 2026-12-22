import datetime
import hmac
import logging
import os
from decimal import Decimal, InvalidOperation
from functools import wraps

import mysql.connector
from flask import Flask, g, jsonify, request
from flask_cors import CORS
from itsdangerous import BadSignature, SignatureExpired, URLSafeTimedSerializer
from werkzeug.security import check_password_hash, generate_password_hash

# ==========================================
# CONFIGURACIÓN GENERAL Y VARIABLES DE ENTORNO
# ==========================================
logging.basicConfig(
    level=os.getenv("LOG_LEVEL", "INFO"),
    format="%(asctime)s [%(levelname)s] %(name)s: %(message)s",
)
logger = logging.getLogger(__name__)

app = Flask(__name__)

# Límite para cargas en Base64 (25 MB por defecto)
app.config["MAX_CONTENT_LENGTH"] = int(os.getenv("MAX_CONTENT_LENGTH_MB", "25")) * 1024 * 1024

cors_origins = [
    origin.strip()
    for origin in os.getenv("CORS_ORIGINS", "*").split(",")
    if origin.strip()
]
CORS(app, resources={r"/api/*": {"origins": cors_origins if cors_origins != ["*"] else "*"}})

TOKEN_MAX_AGE_SECONDS = int(os.getenv("TOKEN_MAX_AGE_SECONDS", "28800"))  # 8 horas
TOKEN_SALT = "sigeco-portal-auth-v1"

# Roles con privilegios administrativos (coincide con ADMIN y COMITE en el frontend)
ROLES_ADMIN = {
    rol.strip().upper()
    for rol in os.getenv("ADMIN_ROLES", "ADMIN,COMITE").split(",")
    if rol.strip()
}

PRECIO_ADULTO_FIESTA = Decimal(os.getenv("PRECIO_ADULTO_FIESTA", "101.00"))
PRECIO_NINO_FIESTA = Decimal(os.getenv("PRECIO_NINO_FIESTA", "81.00"))

ESTADOS_USUARIO_VALIDOS = {"ACTIVO", "INACTIVO"}
ESTADOS_DOC_VISIBLES = {"1", "SI", "SÍ", "TRUE", "PUBLICO", "PÚBLICO", "VISIBLE"}

TABLAS_BASE64_PERMITIDAS = {
    "pagos": "voucher_b64",
    "documentos": "archivoData",
    "actas": "archivoData",
    "egresos": "archivoData",
    "actividades": "archivoData",
}

COLUMNAS_USUARIOS_PUBLICAS = (
    "username, nombre, rol, curso, estado, valor_total_pagar, "
    "debe_cambiar_clave, asiste_fiesta, adultos_fiesta, ninos_fiesta"
)


@app.after_request
def add_header(response):
    response.headers["Cache-Control"] = "no-cache, no-store, must-revalidate"
    response.headers["Pragma"] = "no-cache"
    response.headers["Expires"] = "0"
    return response


@app.errorhandler(413)
def payload_too_large(_error):
    return jsonify({"exito": False, "mensaje": "El archivo excede el tamaño máximo permitido."}), 413


# ==========================================
# CONEXIÓN A BASE DE DATOS (SIN CREDENCIALES FIJAS)
# ==========================================
def obtener_db_config():
    # Valores por defecto (Clever Cloud). Si defines variables de entorno en Vercel, estas tienen prioridad.
    host = os.getenv("DB_HOST", "bofka0yvxs4omirhgxov-mysql.services.clever-cloud.com")
    user = os.getenv("DB_USER", "uqhndfmb7n4qeitj")
    password = os.getenv("DB_PASSWORD", "pCgS8AdKvbLpLdCSpvqK")
    database = os.getenv("DB_NAME", "bofka0yvxs4omirhgxov")
    port = os.getenv("DB_PORT", "3306")

    faltantes = [
        nombre
        for nombre, valor in (
            ("DB_HOST", host),
            ("DB_USER", user),
            ("DB_PASSWORD", password),
            ("DB_NAME", database),
        )
        if not valor
    ]
    if faltantes:
        raise RuntimeError(
            f"Faltan variables de entorno de base de datos: {', '.join(faltantes)}"
        )

    return {
        "host": host,
        "user": user,
        "password": password,
        "database": database,
        "port": int(port),
        "connect_timeout": 10,
    }


def get_db_connection():
    return mysql.connector.connect(**obtener_db_config())


def init_db():
    conexion, cursor = None, None
    try:
        conexion = get_db_connection()
        cursor = conexion.cursor()
        cursor.execute(
            """
            CREATE TABLE IF NOT EXISTS gastos_padres (
                id INT AUTO_INCREMENT PRIMARY KEY,
                username VARCHAR(255),
                concepto VARCHAR(255),
                valor DECIMAL(10,2),
                estado VARCHAR(50) DEFAULT 'PENDIENTE',
                fecha DATETIME DEFAULT CURRENT_TIMESTAMP
            )
            """
        )
        conexion.commit()
    except Exception as e:
        logger.warning("No se pudo inicializar la base de datos al arrancar: %s", e)
    finally:
        if cursor:
            cursor.close()
        if conexion:
            conexion.close()


if os.getenv("SKIP_INIT_DB", "false").lower() != "true":
    init_db()


# ==========================================
# UTILIDADES DE SEGURIDAD, VALIDACIÓN Y SERIALIZACIÓN
# ==========================================
def get_serializer():
    # Valor por defecto; si defines SECRET_KEY en Vercel, esa tiene prioridad.
    secret_key = os.getenv(
        "SECRET_KEY",
        "803ce26ed7411318d674092d58bf3ebe4dd68e7f9b3656b753a852d4a6808bd8",
    )
    if not secret_key:
        raise RuntimeError("Falta la variable de entorno SECRET_KEY")
    return URLSafeTimedSerializer(secret_key, salt=TOKEN_SALT)


def generar_token(username, rol):
    return get_serializer().dumps({"username": username, "rol": str(rol or "").upper()})


def es_password_hasheada(password_guardada):
    if not isinstance(password_guardada, str):
        return False
    return password_guardada.startswith(("scrypt:", "pbkdf2:"))


def verificar_password(password_guardada, password_ingresada):
    """Soporta contraseñas hasheadas y legado en texto plano (migra al iniciar sesión)."""
    if not password_guardada or not isinstance(password_ingresada, str):
        return False, False
    if es_password_hasheada(password_guardada):
        return check_password_hash(password_guardada, password_ingresada), False
    coincide = hmac.compare_digest(str(password_guardada), password_ingresada)
    return coincide, coincide


def es_rol_admin(rol):
    return str(rol or "").strip().upper() in ROLES_ADMIN


def es_visible_publico(valor):
    if isinstance(valor, bool):
        return valor
    if isinstance(valor, (int, Decimal)):
        return int(valor) != 0
    return str(valor or "").strip().upper() in ESTADOS_DOC_VISIBLES


def obtener_json():
    data = request.get_json(silent=True)
    if not isinstance(data, dict):
        return None
    return data


def parse_decimal_no_negativo(valor, permitir_cero=True):
    try:
        num = Decimal(str(valor))
    except (InvalidOperation, TypeError, ValueError):
        return None
    if not num.is_finite():
        return None
    if num < 0 or (not permitir_cero and num == 0):
        return None
    return num.quantize(Decimal("0.01"))


def parse_entero_no_negativo(valor, permitir_cero=True):
    try:
        if isinstance(valor, bool):
            return None
        num = int(valor)
    except (TypeError, ValueError):
        return None
    if num < 0 or (not permitir_cero and num == 0):
        return None
    return num


def sanitize_row(row):
    if not row:
        return row
    for key, val in list(row.items()):
        if isinstance(val, Decimal):
            row[key] = float(val)
        elif isinstance(val, (datetime.date, datetime.datetime)):
            row[key] = str(val)
        elif isinstance(val, bytes):
            try:
                row[key] = val.decode("utf-8")
            except Exception:
                row[key] = ""
    return row


def sanitize_list(rows):
    if not rows:
        return []
    return [sanitize_row(r) for r in rows]


def extraer_bearer_token():
    auth_header = request.headers.get("Authorization", "")
    partes = auth_header.split()
    if len(partes) == 2 and partes[0].lower() == "bearer":
        return partes[1]
    return None


def requiere_auth(admin_only=False):
    def decorator(fn):
        @wraps(fn)
        def wrapper(*args, **kwargs):
            token = extraer_bearer_token()
            if not token:
                return jsonify({"exito": False, "mensaje": "Token de autenticación requerido."}), 401

            try:
                payload = get_serializer().loads(token, max_age=TOKEN_MAX_AGE_SECONDS)
            except SignatureExpired:
                return jsonify({"exito": False, "mensaje": "La sesión ha expirado."}), 401
            except BadSignature:
                return jsonify({"exito": False, "mensaje": "Token inválido."}), 401
            except RuntimeError as e:
                logger.error("Error de configuración de autenticación: %s", e)
                return jsonify({"exito": False, "mensaje": "Error de configuración del servidor."}), 500

            username = payload.get("username")
            if not username:
                return jsonify({"exito": False, "mensaje": "Token inválido."}), 401

            conexion, cursor = None, None
            try:
                conexion = get_db_connection()
                cursor = conexion.cursor(dictionary=True)
                cursor.execute(
                    "SELECT username, rol, estado FROM usuarios WHERE username = %s",
                    (username,),
                )
                usuario = cursor.fetchone()
            except Exception:
                logger.exception("Error validando sesión de usuario")
                return jsonify({"exito": False, "mensaje": "Error interno al validar la sesión."}), 500
            finally:
                if cursor:
                    cursor.close()
                if conexion:
                    conexion.close()

            if not usuario:
                return jsonify({"exito": False, "mensaje": "Usuario no válido."}), 401

            if str(usuario.get("estado") or "").upper() == "INACTIVO":
                return jsonify({"exito": False, "mensaje": "Usuario inactivo."}), 403

            g.usuario_actual = {
                "username": usuario["username"],
                "rol": str(usuario.get("rol") or "").upper(),
                "es_admin": es_rol_admin(usuario.get("rol")),
            }

            if admin_only and not g.usuario_actual["es_admin"]:
                return jsonify({"exito": False, "mensaje": "Permisos insuficientes."}), 403

            return fn(*args, **kwargs)

        return wrapper

    return decorator


def registro_existe(cursor, tabla, columna, valor):
    tablas_permitidas = {
        "usuarios": {"username"},
        "pagos": {"id"},
        "gastos_padres": {"id"},
        "egresos": {"id"},
        "documentos": {"id"},
    }
    if tabla not in tablas_permitidas or columna not in tablas_permitidas[tabla]:
        raise ValueError("Tabla o columna no permitida")
    cursor.execute(f"SELECT 1 FROM {tabla} WHERE {columna} = %s LIMIT 1", (valor,))
    return cursor.fetchone() is not None


# ==========================================
# ABONOS PARCIALES A RUBROS: COLUMNA "abonado" (BLOQUE AGREGADO)
# Cada rubro conserva su valor original y acumula en "abonado" lo ya cubierto con el
# dinero del padre. Pendiente = valor - abonado. Se crea sola si no existe.
# ==========================================
_COLUMNA_ABONADO_LISTA = False


def asegurar_columna_abonado():
    global _COLUMNA_ABONADO_LISTA
    if _COLUMNA_ABONADO_LISTA:
        return
    conexion, cursor = None, None
    try:
        conexion = get_db_connection()
        cursor = conexion.cursor()
        cursor.execute("SHOW COLUMNS FROM gastos_padres LIKE 'abonado'")
        if cursor.fetchone() is None:
            cursor.execute("ALTER TABLE gastos_padres ADD COLUMN abonado DECIMAL(10,2) NOT NULL DEFAULT 0")
            conexion.commit()
        _COLUMNA_ABONADO_LISTA = True
    except Exception as e:
        logger.warning("No se pudo verificar/crear la columna gastos_padres.abonado: %s", e)
    finally:
        if cursor:
            cursor.close()
        if conexion:
            conexion.close()


if os.getenv("SKIP_INIT_DB", "false").lower() != "true":
    asegurar_columna_abonado()


def _dec(valor):
    return Decimal(str(valor if valor is not None else 0)).quantize(Decimal("0.01"))


def cargar_estado_padre(cursor, username):
    """
    Bloquea y devuelve los rubros del padre (ordenados por fecha) y su saldo a favor:
    pagos VALIDADOS menos lo ya asignado (rubros PAGADO completos + abonado de los pendientes).
    """
    cursor.execute(
        "SELECT id, concepto, valor, estado, abonado, fecha FROM gastos_padres "
        "WHERE username = %s ORDER BY fecha ASC, id ASC FOR UPDATE",
        (username,),
    )
    gastos = cursor.fetchall()

    cursor.execute(
        "SELECT COALESCE(SUM(valor), 0) AS total FROM pagos WHERE usuario = %s AND estado = 'VALIDADO'",
        (username,),
    )
    pagos_validados = _dec(cursor.fetchone()["total"])

    asignado = Decimal("0.00")
    for g in gastos:
        if str(g.get("estado") or "").upper() == "PAGADO":
            asignado += _dec(g["valor"])
        else:
            asignado += _dec(g.get("abonado"))

    saldo = pagos_validados - asignado
    if saldo < 0:
        saldo = Decimal("0.00")
    return gastos, saldo


# ==========================================
# AUTENTICACIÓN Y LECTURA DE DATOS
# ==========================================
@app.route("/api/login", methods=["POST"])
def login():
    data = obtener_json()
    if not data:
        return jsonify({"exito": False, "mensaje": "JSON inválido."}), 400

    username = str(data.get("username", "")).strip()
    password = data.get("password")
    if not username or not isinstance(password, str) or not password:
        return jsonify({"exito": False, "mensaje": "Usuario y contraseña requeridos."}), 400

    conexion, cursor = None, None
    try:
        conexion = get_db_connection()
        cursor = conexion.cursor(dictionary=True)
        cursor.execute(
            f"SELECT {COLUMNAS_USUARIOS_PUBLICAS}, password FROM usuarios WHERE username = %s",
            (username,),
        )
        user = cursor.fetchone()

        if not user:
            return jsonify({"exito": False, "mensaje": "Credenciales incorrectas."}), 401

        password_valida, necesita_migracion = verificar_password(user.get("password"), password)
        if not password_valida:
            return jsonify({"exito": False, "mensaje": "Credenciales incorrectas."}), 401

        if str(user.get("estado") or "").upper() == "INACTIVO":
            return jsonify({"exito": False, "mensaje": "Usuario inactivo."}), 403

        if necesita_migracion:
            nuevo_hash = generate_password_hash(password)
            cursor.execute(
                "UPDATE usuarios SET password = %s WHERE username = %s",
                (nuevo_hash, username),
            )
            conexion.commit()

        token = generar_token(user["username"], user.get("rol"))
        user.pop("password", None)
        return jsonify({"exito": True, "token": token, "usuario": sanitize_row(user)}), 200
    except RuntimeError as e:
        logger.error("Error de configuración en login: %s", e)
        return jsonify({"exito": False, "mensaje": "Error de configuración del servidor."}), 500
    except Exception:
        logger.exception("Error en /api/login")
        return jsonify({"exito": False, "mensaje": "Error interno del servidor."}), 500
    finally:
        if cursor:
            cursor.close()
        if conexion:
            conexion.close()


@app.route("/api/datos", methods=["GET"])
@requiere_auth()
def obtener_datos():
    conexion, cursor = None, None
    usuario_actual = g.usuario_actual
    es_admin = usuario_actual["es_admin"]
    username = usuario_actual["username"]

    resp_data = {
        "usuarios": [],
        "pagos": [],
        "ingresos": [],  # Mantenido por compatibilidad con data.ingresos en el frontend
        "egresos": [],
        "contratos": [],
        "actas": [],
        "actividades": [],
        "gastos": [],
    }
    errores = {}

    try:
        conexion = get_db_connection()
        cursor = conexion.cursor(dictionary=True)

        # 1. Usuarios (columnas explícitas, sin password)
        try:
            if es_admin:
                cursor.execute(f"SELECT {COLUMNAS_USUARIOS_PUBLICAS} FROM usuarios")
            else:
                cursor.execute(
                    f"SELECT {COLUMNAS_USUARIOS_PUBLICAS} FROM usuarios WHERE username = %s",
                    (username,),
                )
            resp_data["usuarios"] = sanitize_list(cursor.fetchall())
        except Exception:
            logger.exception("Error consultando usuarios en /api/datos")
            errores["usuarios"] = "No se pudieron cargar los usuarios."

        # 2. Pagos (sin voucher_b64; bandera calculada en SQL)
        try:
            sql_pagos = (
                "SELECT id, usuario, fecha, voucher, valor, estado, "
                "CASE WHEN voucher_b64 IS NOT NULL AND voucher_b64 != '' THEN 1 ELSE 0 END AS tiene_voucher "
                "FROM pagos"
            )
            if es_admin:
                cursor.execute(sql_pagos)
            else:
                cursor.execute(f"{sql_pagos} WHERE usuario = %s", (username,))
            pagos = cursor.fetchall()
            for p in pagos:
                p["tiene_voucher"] = int(p.get("tiene_voucher") or 0)
            resp_data["pagos"] = sanitize_list(pagos)
        except Exception:
            logger.exception("Error consultando pagos en /api/datos")
            errores["pagos"] = "No se pudieron cargar los pagos."

        # 3. Egresos (sin archivoData; bandera calculada en SQL)
        try:
            cursor.execute(
                "SELECT id, fecha, descripcion, proveedor, valor, archivoNombre, estado_pago, "
                "CASE WHEN archivoData IS NOT NULL AND archivoData != '' THEN 1 ELSE 0 END AS tiene_doc "
                "FROM egresos"
            )
            egresos = cursor.fetchall()
            for e in egresos:
                e["tiene_doc"] = int(e.get("tiene_doc") or 0)
            resp_data["egresos"] = sanitize_list(egresos)
        except Exception:
            logger.exception("Error consultando egresos en /api/datos")
            errores["egresos"] = "No se pudieron cargar los egresos."

        # 4. Gastos de padres
        try:
            asegurar_columna_abonado()
            if es_admin:
                cursor.execute("SELECT id, username, concepto, valor, estado, abonado, fecha FROM gastos_padres")
            else:
                cursor.execute(
                    "SELECT id, username, concepto, valor, estado, abonado, fecha FROM gastos_padres WHERE username = %s",
                    (username,),
                )
            resp_data["gastos"] = sanitize_list(cursor.fetchall())
        except Exception:
            logger.exception("Error consultando gastos_padres en /api/datos")
            errores["gastos"] = "No se pudieron cargar los gastos."

        # 5. Documentos / Contratos (sin archivoData; bandera calculada en SQL)
        try:
            cursor.execute(
                "SELECT id, tipo, fecha, descripcion, proveedor, valor, archivoNombre, visible, "
                "CASE WHEN archivoData IS NOT NULL AND archivoData != '' THEN 1 ELSE 0 END AS tiene_doc "
                "FROM documentos"
            )
            docs = cursor.fetchall()
            docs_filtrados = []
            for d in docs:
                if not es_admin and not es_visible_publico(d.get("visible")):
                    continue
                d["tiene_doc"] = int(d.get("tiene_doc") or 0)
                docs_filtrados.append(d)
            resp_data["contratos"] = sanitize_list(docs_filtrados)
        except Exception:
            logger.exception("Error consultando documentos en /api/datos")
            errores["contratos"] = "No se pudieron cargar los contratos."

        # 6. Actas (sin archivoData; bandera calculada en SQL)
        try:
            cursor.execute(
                "SELECT id, fecha, descripcion, archivoNombre, "
                "CASE WHEN archivoData IS NOT NULL AND archivoData != '' THEN 1 ELSE 0 END AS tiene_doc "
                "FROM actas"
            )
            actas = cursor.fetchall()
            for a in actas:
                a["tiene_doc"] = int(a.get("tiene_doc") or 0)
            resp_data["actas"] = sanitize_list(actas)
        except Exception:
            logger.exception("Error consultando actas en /api/datos")
            errores["actas"] = "No se pudieron cargar las actas."

        # 7. Actividades (sin archivoData; bandera calculada en SQL)
        try:
            cursor.execute(
                "SELECT id, curso, descripcion, fecha, valor, archivoNombre, "
                "CASE WHEN archivoData IS NOT NULL AND archivoData != '' THEN 1 ELSE 0 END AS tiene_doc "
                "FROM actividades"
            )
            acts = cursor.fetchall()
            for a in acts:
                a["tiene_doc"] = int(a.get("tiene_doc") or 0)
            resp_data["actividades"] = sanitize_list(acts)
        except Exception:
            logger.exception("Error consultando actividades en /api/datos")
            errores["actividades"] = "No se pudieron cargar las actividades."

        if errores:
            resp_data["errores"] = errores
        return jsonify(resp_data), 200
    except Exception:
        logger.exception("Error crítico en /api/datos")
        return jsonify({"exito": False, "mensaje": "Error interno al obtener los datos."}), 500
    finally:
        if cursor:
            cursor.close()
        if conexion:
            conexion.close()


# ==========================================
# RUTAS DE USUARIOS
# ==========================================
@app.route("/api/usuarios", methods=["POST", "PUT"])
@requiere_auth(admin_only=True)
def guardar_usuario():
    data = obtener_json()
    if not data:
        return jsonify({"exito": False, "mensaje": "JSON inválido."}), 400

    username = str(data.get("username", "")).strip()
    nombre = str(data.get("nombre", "")).strip()
    rol = str(data.get("rol", "")).strip().upper()
    curso = str(data.get("curso", "")).strip()
    fiesta = str(data.get("asiste_fiesta", "NO")).strip().upper()
    adultos = parse_entero_no_negativo(data.get("adultos_fiesta", 0))
    ninos = parse_entero_no_negativo(data.get("ninos_fiesta", 0))

    if not username or not nombre or not rol:
        return jsonify({"exito": False, "mensaje": "username, nombre y rol son obligatorios."}), 400
    if fiesta not in {"SI", "NO"}:
        return jsonify({"exito": False, "mensaje": "asiste_fiesta debe ser SI o NO."}), 400
    if adultos is None or ninos is None:
        return jsonify({"exito": False, "mensaje": "adultos_fiesta y ninos_fiesta deben ser enteros >= 0."}), 400

    conexion, cursor = None, None
    try:
        conexion = get_db_connection()
        cursor = conexion.cursor()

        if request.method == "POST":
            password = data.get("password")
            if not isinstance(password, str) or len(password) < 6:
                return jsonify({"exito": False, "mensaje": "La contraseña debe tener al menos 6 caracteres."}), 400
            password_hash = generate_password_hash(password)
            sql = (
                "INSERT INTO usuarios "
                "(username, nombre, rol, curso, password, estado, valor_total_pagar, debe_cambiar_clave, asiste_fiesta, adultos_fiesta, ninos_fiesta) "
                "VALUES (%s, %s, %s, %s, %s, 'ACTIVO', 0, 1, %s, %s, %s)"
            )
            cursor.execute(sql, (username, nombre, rol, curso, password_hash, fiesta, adultos, ninos))
            conexion.commit()
            return jsonify({"exito": True}), 201

        if not registro_existe(cursor, "usuarios", "username", username):
            return jsonify({"exito": False, "mensaje": "Usuario no encontrado."}), 404

        sql = (
            "UPDATE usuarios "
            "SET nombre=%s, rol=%s, curso=%s, asiste_fiesta=%s, adultos_fiesta=%s, ninos_fiesta=%s "
            "WHERE username=%s"
        )
        cursor.execute(sql, (nombre, rol, curso, fiesta, adultos, ninos, username))
        conexion.commit()
        return jsonify({"exito": True}), 200
    except mysql.connector.IntegrityError:
        if conexion:
            conexion.rollback()
        return jsonify({"exito": False, "mensaje": "El usuario ya existe."}), 409
    except Exception:
        if conexion:
            conexion.rollback()
        logger.exception("Error en guardar_usuario")
        return jsonify({"exito": False, "mensaje": "Error interno al guardar el usuario."}), 500
    finally:
        if cursor:
            cursor.close()
        if conexion:
            conexion.close()


@app.route("/api/usuarios/fiesta/padre", methods=["POST"])
@requiere_auth()
def actualizar_fiesta_padre():
    data = obtener_json()
    if not data:
        return jsonify({"exito": False, "mensaje": "JSON inválido."}), 400

    username = str(data.get("username", g.usuario_actual["username"])).strip()
    if not g.usuario_actual["es_admin"] and username != g.usuario_actual["username"]:
        return jsonify({"exito": False, "mensaje": "No puedes modificar la asistencia de otro usuario."}), 403

    adultos = parse_entero_no_negativo(data.get("adultos"))
    ninos = parse_entero_no_negativo(data.get("ninos"))
    if not username or adultos is None or ninos is None:
        return jsonify({"exito": False, "mensaje": "username, adultos y ninos (>= 0) son obligatorios."}), 400

    conexion, cursor = None, None
    try:
        conexion = get_db_connection()
        cursor = conexion.cursor(dictionary=True)

        if not registro_existe(cursor, "usuarios", "username", username):
            return jsonify({"exito": False, "mensaje": "Usuario no encontrado."}), 404

        cursor.execute(
            "SELECT id, estado FROM gastos_padres WHERE username=%s AND concepto LIKE 'Fiesta Familiar%%' FOR UPDATE",
            (username,),
        )
        rows = cursor.fetchall()

        # Bloquear cambios si algún gasto de Fiesta Familiar ya fue pagado/validado o no está PENDIENTE
        for r in rows:
            estado_actual = str(r.get("estado") or "").strip().upper()
            if estado_actual != "PENDIENTE":
                conexion.rollback()
                return (
                    jsonify(
                        {
                            "exito": False,
                            "mensaje": (
                                f"No se puede modificar ni eliminar el gasto de Fiesta Familiar "
                                f"porque ya se encuentra en estado {estado_actual}."
                            ),
                        }
                    ),
                    409,
                )

        asiste = "SI" if (adultos > 0 or ninos > 0) else "NO"
        valor_fiesta = (
            Decimal(adultos) * PRECIO_ADULTO_FIESTA
            + Decimal(ninos) * PRECIO_NINO_FIESTA
        ).quantize(Decimal("0.01"))
        concepto = f"Fiesta Familiar ({adultos} Adultos, {ninos} Niños)"

        cursor.execute(
            "UPDATE usuarios SET asiste_fiesta=%s, adultos_fiesta=%s, ninos_fiesta=%s WHERE username=%s",
            (asiste, adultos, ninos, username),
        )

        if rows:
            gasto_id = rows[0]["id"]
            if valor_fiesta > 0:
                cursor.execute(
                    "UPDATE gastos_padres SET concepto=%s, valor=%s WHERE id=%s",
                    (concepto, valor_fiesta, gasto_id),
                )
            else:
                cursor.execute("DELETE FROM gastos_padres WHERE id=%s", (gasto_id,))
        elif valor_fiesta > 0:
            cursor.execute(
                "INSERT INTO gastos_padres (username, concepto, valor, estado) VALUES (%s, %s, %s, 'PENDIENTE')",
                (username, concepto, valor_fiesta),
            )

        conexion.commit()
        return jsonify({"exito": True, "valor_fiesta": float(valor_fiesta)}), 200
    except Exception:
        if conexion:
            conexion.rollback()
        logger.exception("Error en actualizar_fiesta_padre")
        return jsonify({"exito": False, "mensaje": "Error interno al actualizar la fiesta."}), 500
    finally:
        if cursor:
            cursor.close()
        if conexion:
            conexion.close()


@app.route("/api/usuarios/estado", methods=["POST"])
@requiere_auth(admin_only=True)
def estado_usuario():
    data = obtener_json()
    if not data:
        return jsonify({"exito": False, "mensaje": "JSON inválido."}), 400

    username = str(data.get("username", "")).strip()
    estado = str(data.get("estado", "")).strip().upper()
    if not username or estado not in ESTADOS_USUARIO_VALIDOS:
        return jsonify({"exito": False, "mensaje": "username y estado (ACTIVO/INACTIVO) son obligatorios."}), 400

    conexion, cursor = None, None
    try:
        conexion = get_db_connection()
        cursor = conexion.cursor()
        if not registro_existe(cursor, "usuarios", "username", username):
            return jsonify({"exito": False, "mensaje": "Usuario no encontrado."}), 404
        cursor.execute("UPDATE usuarios SET estado=%s WHERE username=%s", (estado, username))
        conexion.commit()
        return jsonify({"exito": True}), 200
    except Exception:
        if conexion:
            conexion.rollback()
        logger.exception("Error en estado_usuario")
        return jsonify({"exito": False, "mensaje": "Error interno al actualizar el estado."}), 500
    finally:
        if cursor:
            cursor.close()
        if conexion:
            conexion.close()


@app.route("/api/usuarios/clave", methods=["POST"])
@requiere_auth()
def clave_usuario():
    data = obtener_json()
    if not data:
        return jsonify({"exito": False, "mensaje": "JSON inválido."}), 400

    username = str(data.get("username", g.usuario_actual["username"])).strip()
    password = data.get("password")

    if not g.usuario_actual["es_admin"] and username != g.usuario_actual["username"]:
        return jsonify({"exito": False, "mensaje": "No puedes cambiar la contraseña de otro usuario."}), 403
    if not username or not isinstance(password, str) or len(password) < 6:
        return jsonify({"exito": False, "mensaje": "La contraseña debe tener al menos 6 caracteres."}), 400

    forzar = 1 if (g.usuario_actual["es_admin"] and bool(data.get("forzar", 0))) else 0
    password_hash = generate_password_hash(password)

    conexion, cursor = None, None
    try:
        conexion = get_db_connection()
        cursor = conexion.cursor()
        if not registro_existe(cursor, "usuarios", "username", username):
            return jsonify({"exito": False, "mensaje": "Usuario no encontrado."}), 404
        cursor.execute(
            "UPDATE usuarios SET password=%s, debe_cambiar_clave=%s WHERE username=%s",
            (password_hash, forzar, username),
        )
        conexion.commit()
        return jsonify({"exito": True}), 200
    except Exception:
        if conexion:
            conexion.rollback()
        logger.exception("Error en clave_usuario")
        return jsonify({"exito": False, "mensaje": "Error interno al actualizar la contraseña."}), 500
    finally:
        if cursor:
            cursor.close()
        if conexion:
            conexion.close()


@app.route("/api/usuarios/cuota", methods=["POST"])
@requiere_auth(admin_only=True)
def cuota_usuario():
    data = obtener_json()
    if not data:
        return jsonify({"exito": False, "mensaje": "JSON inválido."}), 400

    username = str(data.get("username", "")).strip()
    valor = parse_decimal_no_negativo(data.get("valor"), permitir_cero=True)
    if not username or valor is None:
        return jsonify({"exito": False, "mensaje": "username y valor numérico (>= 0) son obligatorios."}), 400

    conexion, cursor = None, None
    try:
        conexion = get_db_connection()
        cursor = conexion.cursor()
        if not registro_existe(cursor, "usuarios", "username", username):
            return jsonify({"exito": False, "mensaje": "Usuario no encontrado."}), 404
        cursor.execute("UPDATE usuarios SET valor_total_pagar=%s WHERE username=%s", (valor, username))
        conexion.commit()
        return jsonify({"exito": True}), 200
    except Exception:
        if conexion:
            conexion.rollback()
        logger.exception("Error en cuota_usuario")
        return jsonify({"exito": False, "mensaje": "Error interno al actualizar la cuota."}), 500
    finally:
        if cursor:
            cursor.close()
        if conexion:
            conexion.close()


# ==========================================
# RUTAS PARA LOS GASTOS DE LOS PADRES
# ==========================================
@app.route("/api/gastos", methods=["POST"])
@requiere_auth(admin_only=True)
def asignar_gasto():
    data = obtener_json()
    if not data:
        return jsonify({"exito": False, "mensaje": "JSON inválido."}), 400

    usuario_dest = str(data.get("usuario", "")).strip()
    concepto = str(data.get("concepto", "")).strip()
    valor = parse_decimal_no_negativo(data.get("valor"), permitir_cero=False)
    fecha = str(data.get("fecha", "")).strip()

    if not usuario_dest or not concepto or valor is None or not fecha:
        return jsonify({"exito": False, "mensaje": "Datos incompletos o valor inválido (> 0)."}), 400

    conexion, cursor = None, None
    try:
        conexion = get_db_connection()
        cursor = conexion.cursor(dictionary=True)

        if usuario_dest == "TODOS":
            cursor.execute("SELECT username FROM usuarios WHERE rol='PADRE' AND estado='ACTIVO'")
            padres = cursor.fetchall()
            if not padres:
                return jsonify({"exito": False, "mensaje": "No hay padres activos registrados."}), 404

            sql = (
                "INSERT INTO gastos_padres (username, concepto, valor, fecha, estado) "
                "VALUES (%s, %s, %s, %s, 'PENDIENTE')"
            )
            valores = [(p["username"], concepto, valor, fecha) for p in padres]
            cursor.executemany(sql, valores)
            conexion.commit()
            return jsonify({"exito": True, "insertados": len(valores)}), 201

        if not registro_existe(cursor, "usuarios", "username", usuario_dest):
            return jsonify({"exito": False, "mensaje": "Usuario destino no encontrado."}), 404

        cursor.execute(
            "INSERT INTO gastos_padres (username, concepto, valor, fecha, estado) "
            "VALUES (%s, %s, %s, %s, 'PENDIENTE')",
            (usuario_dest, concepto, valor, fecha),
        )
        conexion.commit()
        return jsonify({"exito": True, "insertados": 1}), 201
    except Exception:
        if conexion:
            conexion.rollback()
        logger.exception("Error en asignar_gasto")
        return jsonify({"exito": False, "mensaje": "Error interno al asignar el gasto."}), 500
    finally:
        if cursor:
            cursor.close()
        if conexion:
            conexion.close()


@app.route("/api/gastos/masivo", methods=["POST"])
@requiere_auth(admin_only=True)
def asignar_gasto_masivo_seleccion():
    data = obtener_json()
    if not data:
        return jsonify({"exito": False, "mensaje": "JSON inválido."}), 400

    usuarios_raw = data.get("usuarios")
    concepto = str(data.get("concepto", "")).strip()
    valor = parse_decimal_no_negativo(data.get("valor"), permitir_cero=False)
    fecha = str(data.get("fecha", "")).strip()

    if not isinstance(usuarios_raw, list) or not usuarios_raw or not concepto or valor is None or not fecha:
        return jsonify({"exito": False, "mensaje": "Datos incompletos o inválidos."}), 400

    usuarios_unicos = list(dict.fromkeys(str(u).strip() for u in usuarios_raw if str(u).strip()))
    if not usuarios_unicos:
        return jsonify({"exito": False, "mensaje": "La lista de usuarios no contiene valores válidos."}), 400

    conexion, cursor = None, None
    try:
        conexion = get_db_connection()
        cursor = conexion.cursor(dictionary=True)

        placeholders = ", ".join(["%s"] * len(usuarios_unicos))
        cursor.execute(
            f"SELECT username FROM usuarios WHERE username IN ({placeholders}) AND estado='ACTIVO'",
            tuple(usuarios_unicos),
        )
        activos_set = {row["username"] for row in cursor.fetchall()}
        usuarios_validos = [u for u in usuarios_unicos if u in activos_set]
        omitidos = [u for u in usuarios_unicos if u not in activos_set]

        if not usuarios_validos:
            return (
                jsonify(
                    {
                        "exito": False,
                        "mensaje": "Ninguno de los usuarios seleccionados existe y está activo.",
                        "omitidos": omitidos,
                    }
                ),
                404,
            )

        sql = (
            "INSERT INTO gastos_padres (username, concepto, valor, fecha, estado) "
            "VALUES (%s, %s, %s, %s, 'PENDIENTE')"
        )
        valores = [(u, concepto, valor, fecha) for u in usuarios_validos]
        cursor.executemany(sql, valores)
        conexion.commit()

        resp = {"exito": True, "insertados": len(valores)}
        if omitidos:
            resp["omitidos"] = omitidos
        return jsonify(resp), 201
    except Exception:
        if conexion:
            conexion.rollback()
        logger.exception("Error en asignar_gasto_masivo_seleccion")
        return jsonify({"exito": False, "mensaje": "Error interno al asignar gastos masivos."}), 500
    finally:
        if cursor:
            cursor.close()
        if conexion:
            conexion.close()


@app.route("/api/gastos/estado", methods=["POST"])
@requiere_auth(admin_only=True)
def estado_gasto():
    data = obtener_json()
    if not data:
        return jsonify({"exito": False, "mensaje": "JSON inválido."}), 400

    gasto_id = parse_entero_no_negativo(data.get("id"), permitir_cero=False)
    estado = str(data.get("estado", "")).strip().upper()
    if gasto_id is None or not estado:
        return jsonify({"exito": False, "mensaje": "id válido y estado son obligatorios."}), 400

    conexion, cursor = None, None
    try:
        conexion = get_db_connection()
        cursor = conexion.cursor()
        if not registro_existe(cursor, "gastos_padres", "id", gasto_id):
            return jsonify({"exito": False, "mensaje": "Gasto no encontrado."}), 404
        cursor.execute("UPDATE gastos_padres SET estado=%s WHERE id=%s", (estado, gasto_id))
        conexion.commit()
        return jsonify({"exito": True}), 200
    except Exception:
        if conexion:
            conexion.rollback()
        logger.exception("Error en estado_gasto")
        return jsonify({"exito": False, "mensaje": "Error interno al actualizar el gasto."}), 500
    finally:
        if cursor:
            cursor.close()
        if conexion:
            conexion.close()


@app.route("/api/gastos/abonar", methods=["POST"])
@requiere_auth(admin_only=True)
def abonar_gasto_parcial():
    """
    Abono parcial a un rubro con el monto que elija el administrador (bloque agregado).
    No crea filas nuevas: el rubro conserva su valor original y suma el monto a "abonado"
    (pendiente = valor - abonado). El abono sale del saldo a favor del padre (pagos validados
    no asignados). Si el monto cubre todo lo pendiente, el rubro queda PAGADO.
    """
    asegurar_columna_abonado()

    data = obtener_json()
    if not data:
        return jsonify({"exito": False, "mensaje": "JSON inválido."}), 400

    gasto_id = parse_entero_no_negativo(data.get("id"), permitir_cero=False)
    monto = parse_decimal_no_negativo(data.get("monto"), permitir_cero=False)
    if gasto_id is None or monto is None:
        return jsonify({"exito": False, "mensaje": "Rubro y monto (> 0) son obligatorios."}), 400

    conexion, cursor = None, None
    try:
        conexion = get_db_connection()
        cursor = conexion.cursor(dictionary=True)

        cursor.execute("SELECT username FROM gastos_padres WHERE id = %s", (gasto_id,))
        fila = cursor.fetchone()
        if not fila:
            conexion.rollback()
            return jsonify({"exito": False, "mensaje": "Rubro no encontrado."}), 404

        gastos, saldo = cargar_estado_padre(cursor, fila["username"])
        gasto = next((g for g in gastos if g["id"] == gasto_id), None)
        if gasto is None:
            conexion.rollback()
            return jsonify({"exito": False, "mensaje": "Rubro no encontrado."}), 404

        if str(gasto.get("estado") or "").upper() != "PENDIENTE":
            conexion.rollback()
            return jsonify({"exito": False, "mensaje": "Este rubro ya está pagado."}), 400

        pendiente = _dec(gasto["valor"]) - _dec(gasto.get("abonado"))
        if pendiente <= 0:
            conexion.rollback()
            return jsonify({"exito": False, "mensaje": "Este rubro no tiene saldo pendiente."}), 400

        if monto > pendiente:
            conexion.rollback()
            return jsonify(
                {"exito": False, "mensaje": f"El abono no puede superar lo pendiente (${pendiente})."}
            ), 400

        if monto > saldo:
            conexion.rollback()
            return jsonify(
                {"exito": False, "mensaje": f"El padre solo tiene ${saldo} de saldo a favor disponible."}
            ), 400

        if monto == pendiente:
            cursor.execute("UPDATE gastos_padres SET estado = 'PAGADO' WHERE id = %s", (gasto_id,))
            completo = True
        else:
            cursor.execute("UPDATE gastos_padres SET abonado = abonado + %s WHERE id = %s", (monto, gasto_id))
            completo = False

        conexion.commit()
        return (
            jsonify(
                {
                    "exito": True,
                    "completo": completo,
                    "pendiente": float(pendiente - monto),
                    "saldo": float(saldo - monto),
                }
            ),
            200,
        )
    except Exception:
        if conexion:
            conexion.rollback()
        logger.exception("Error en abonar_gasto_parcial")
        return jsonify({"exito": False, "mensaje": "Error interno al registrar el abono."}), 500
    finally:
        if cursor:
            cursor.close()
        if conexion:
            conexion.close()


import re as _re

SUFIJOS_ABONO_REGEX = _re.compile(r"(\s*\((?:Saldo Pendiente|Abono Asignado)\))+\s*$", _re.IGNORECASE)


@app.route("/api/gastos/revertir", methods=["POST"])
@requiere_auth(admin_only=True)
def revertir_gasto_abono():
    """
    Deshace un pago o un abono (bloque agregado). El dinero vuelve al saldo a favor del padre
    y el rubro recupera su valor completo:
      - PAGADO  -> PENDIENTE con abonado = 0 (todo el valor vuelve a la cuenta).
      - PENDIENTE con abonado > 0 -> resta "monto" (o todo lo abonado si no se indica).
    """
    asegurar_columna_abonado()

    data = obtener_json()
    if not data:
        return jsonify({"exito": False, "mensaje": "JSON inválido."}), 400

    gasto_id = parse_entero_no_negativo(data.get("id"), permitir_cero=False)
    if gasto_id is None:
        return jsonify({"exito": False, "mensaje": "Rubro inválido."}), 400

    monto = None
    if data.get("monto") not in (None, ""):
        monto = parse_decimal_no_negativo(data.get("monto"), permitir_cero=False)
        if monto is None:
            return jsonify({"exito": False, "mensaje": "Monto inválido."}), 400

    conexion, cursor = None, None
    try:
        conexion = get_db_connection()
        cursor = conexion.cursor(dictionary=True)

        cursor.execute("SELECT username FROM gastos_padres WHERE id = %s", (gasto_id,))
        fila = cursor.fetchone()
        if not fila:
            conexion.rollback()
            return jsonify({"exito": False, "mensaje": "Rubro no encontrado."}), 404

        gastos, _saldo = cargar_estado_padre(cursor, fila["username"])
        gasto = next((x for x in gastos if x["id"] == gasto_id), None)
        if gasto is None:
            conexion.rollback()
            return jsonify({"exito": False, "mensaje": "Rubro no encontrado."}), 404

        valor = _dec(gasto["valor"])
        abonado = _dec(gasto.get("abonado"))
        estado = str(gasto.get("estado") or "").upper()

        if estado == "PAGADO":
            devuelto = valor
            cursor.execute(
                "UPDATE gastos_padres SET estado = 'PENDIENTE', abonado = 0 WHERE id = %s", (gasto_id,)
            )
            pendiente = valor
        elif abonado > 0:
            devuelto = abonado if monto is None else monto
            if devuelto > abonado:
                conexion.rollback()
                return jsonify(
                    {"exito": False, "mensaje": f"Solo hay ${abonado} abonados en este rubro."}
                ), 400
            cursor.execute(
                "UPDATE gastos_padres SET abonado = abonado - %s WHERE id = %s", (devuelto, gasto_id)
            )
            pendiente = valor - (abonado - devuelto)
        else:
            conexion.rollback()
            return jsonify({"exito": False, "mensaje": "Este rubro no tiene pagos ni abonos que revertir."}), 400

        conexion.commit()
        return jsonify({"exito": True, "devuelto": float(devuelto), "pendiente": float(pendiente)}), 200
    except Exception:
        if conexion:
            conexion.rollback()
        logger.exception("Error en revertir_gasto_abono")
        return jsonify({"exito": False, "mensaje": "Error interno al revertir."}), 500
    finally:
        if cursor:
            cursor.close()
        if conexion:
            conexion.close()


@app.route("/api/gastos/unificar", methods=["POST"])
@requiere_auth(admin_only=True)
def unificar_gastos_abono():
    """
    Une las filas antiguas "X (Saldo Pendiente)" / "X (Abono Asignado)" de un padre en una sola
    fila "X" (bloque agregado). El total puede indicarse en valores[X]; por defecto es la suma.
    Lo ya pagado/abonado queda como "abonado" de la fila unificada.
    """
    asegurar_columna_abonado()

    data = obtener_json()
    if not data:
        return jsonify({"exito": False, "mensaje": "JSON inválido."}), 400

    username = str(data.get("username") or "").strip()
    valores = data.get("valores") if isinstance(data.get("valores"), dict) else {}
    if not username:
        return jsonify({"exito": False, "mensaje": "Padre inválido."}), 400

    conexion, cursor = None, None
    try:
        conexion = get_db_connection()
        cursor = conexion.cursor(dictionary=True)

        gastos, _saldo = cargar_estado_padre(cursor, username)

        grupos = {}
        for gs in gastos:
            concepto = str(gs.get("concepto") or "")
            if SUFIJOS_ABONO_REGEX.search(concepto):
                base = SUFIJOS_ABONO_REGEX.sub("", concepto).strip()
                grupos.setdefault(base, []).append(gs)

        unificados = 0
        for base, filas in grupos.items():
            if len(filas) < 2:
                continue
            filas.sort(key=lambda x: (str(x.get("fecha") or ""), x["id"]))
            aplicado = sum(
                (_dec(x["valor"]) if str(x.get("estado") or "").upper() == "PAGADO" else _dec(x.get("abonado")))
                for x in filas
            )
            total = sum((_dec(x["valor"]) for x in filas), Decimal("0"))
            if base in valores:
                try:
                    total_pedido = Decimal(str(valores[base]))
                except (InvalidOperation, ValueError):
                    conexion.rollback()
                    return jsonify({"exito": False, "mensaje": f"Total inválido para {base}."}), 400
                if total_pedido <= 0 or total_pedido < aplicado:
                    conexion.rollback()
                    return jsonify(
                        {"exito": False, "mensaje": f"El total de {base} debe ser mayor a 0 y al menos ${aplicado} (ya aplicado)."}
                    ), 400
                total = total_pedido

            if aplicado >= total:
                estado, abonado = "PAGADO", Decimal("0")
            else:
                estado, abonado = "PENDIENTE", aplicado

            principal = filas[0]
            cursor.execute(
                "UPDATE gastos_padres SET concepto = %s, valor = %s, estado = %s, abonado = %s WHERE id = %s",
                (base, total, estado, abonado, principal["id"]),
            )
            for otra in filas[1:]:
                cursor.execute("DELETE FROM gastos_padres WHERE id = %s", (otra["id"],))
            unificados += 1

        if unificados == 0:
            conexion.rollback()
            return jsonify({"exito": False, "mensaje": "No hay filas de abonos antiguos para unificar."}), 400

        conexion.commit()
        return jsonify({"exito": True, "unificados": unificados}), 200
    except Exception:
        if conexion:
            conexion.rollback()
        logger.exception("Error en unificar_gastos_abono")
        return jsonify({"exito": False, "mensaje": "Error interno al unificar."}), 500
    finally:
        if cursor:
            cursor.close()
        if conexion:
            conexion.close()


@app.route("/api/gastos/pagar-seleccion", methods=["POST"])
@requiere_auth(admin_only=True)
def pagar_gastos_seleccion():
    """
    Paga los rubros seleccionados de UN padre usando solo su saldo a favor (bloque agregado).
    Va de la fecha más antigua a la más nueva: paga completos los que alcance y, si el dinero no
    alcanza para el siguiente, abona lo que quede a esa deuda e informa cuánto falta.
    Todo ocurre en una sola transacción.
    """
    asegurar_columna_abonado()

    data = obtener_json()
    if not data:
        return jsonify({"exito": False, "mensaje": "JSON inválido."}), 400

    ids_raw = data.get("ids")
    if not isinstance(ids_raw, list) or not ids_raw or len(ids_raw) > 500:
        return jsonify({"exito": False, "mensaje": "Seleccione entre 1 y 500 rubros."}), 400

    ids = []
    for valor in ids_raw:
        gasto_id = parse_entero_no_negativo(valor, permitir_cero=False)
        if gasto_id is None:
            return jsonify({"exito": False, "mensaje": "Lista de rubros inválida."}), 400
        ids.append(gasto_id)
    ids_set = set(ids)

    conexion, cursor = None, None
    try:
        conexion = get_db_connection()
        cursor = conexion.cursor(dictionary=True)

        placeholders = ", ".join(["%s"] * len(ids_set))
        cursor.execute(
            f"SELECT DISTINCT username FROM gastos_padres WHERE id IN ({placeholders})",
            tuple(ids_set),
        )
        usuarios = [row["username"] for row in cursor.fetchall()]
        if not usuarios:
            conexion.rollback()
            return jsonify({"exito": False, "mensaje": "Rubros no encontrados."}), 404
        if len(usuarios) > 1:
            conexion.rollback()
            return jsonify({"exito": False, "mensaje": "Los rubros deben ser de un mismo padre."}), 400

        gastos, saldo = cargar_estado_padre(cursor, usuarios[0])
        seleccion = [
            g for g in gastos
            if g["id"] in ids_set and str(g.get("estado") or "").upper() == "PENDIENTE"
        ]
        if not seleccion:
            conexion.rollback()
            return jsonify({"exito": False, "mensaje": "Los rubros seleccionados ya están pagados."}), 400

        disponible = saldo
        pagados, parcial, sin_fondos = [], None, []
        total_pagado = Decimal("0.00")

        for g in seleccion:
            pendiente = _dec(g["valor"]) - _dec(g.get("abonado"))

            if pendiente <= 0:
                cursor.execute("UPDATE gastos_padres SET estado = 'PAGADO' WHERE id = %s", (g["id"],))
                pagados.append({"id": g["id"], "concepto": g["concepto"], "monto": 0.0})
            elif disponible >= pendiente:
                cursor.execute("UPDATE gastos_padres SET estado = 'PAGADO' WHERE id = %s", (g["id"],))
                disponible -= pendiente
                total_pagado += pendiente
                pagados.append({"id": g["id"], "concepto": g["concepto"], "monto": float(pendiente)})
            elif disponible > 0:
                cursor.execute(
                    "UPDATE gastos_padres SET abonado = abonado + %s WHERE id = %s", (disponible, g["id"])
                )
                parcial = {
                    "id": g["id"],
                    "concepto": g["concepto"],
                    "abonado": float(disponible),
                    "faltan": float(pendiente - disponible),
                }
                total_pagado += disponible
                disponible = Decimal("0.00")
            else:
                sin_fondos.append({"id": g["id"], "concepto": g["concepto"], "faltan": float(pendiente)})

        conexion.commit()

        faltan_total = sum(Decimal(str(x["faltan"])) for x in sin_fondos)
        if parcial:
            faltan_total += Decimal(str(parcial["faltan"]))

        return (
            jsonify(
                {
                    "exito": True,
                    "pagados": pagados,
                    "parcial": parcial,
                    "sin_fondos": sin_fondos,
                    "total_aplicado": float(total_pagado),
                    "faltan_total": float(faltan_total),
                    "saldo_restante": float(disponible),
                }
            ),
            200,
        )
    except Exception:
        if conexion:
            conexion.rollback()
        logger.exception("Error en pagar_gastos_seleccion")
        return jsonify({"exito": False, "mensaje": "Error interno al pagar los rubros."}), 500
    finally:
        if cursor:
            cursor.close()
        if conexion:
            conexion.close()


@app.route("/api/gastos/<int:id>", methods=["PUT"])
@requiere_auth(admin_only=True)
def editar_gasto(id):
    """
    Edita concepto, valor y fecha de una deuda (bloque agregado).
    - Pendiente: el nuevo valor no puede ser menor a lo ya abonado; si lo iguala, queda PAGADO.
    - Pagado: se puede cambiar concepto y fecha; para cambiar el valor primero hay que revertir el pago.
    """
    asegurar_columna_abonado()

    data = obtener_json()
    if not data:
        return jsonify({"exito": False, "mensaje": "JSON inválido."}), 400

    concepto = str(data.get("concepto", "")).strip()
    valor = parse_decimal_no_negativo(data.get("valor"), permitir_cero=False)
    fecha = str(data.get("fecha", "")).strip()

    if not concepto or valor is None:
        return jsonify({"exito": False, "mensaje": "Concepto y valor (> 0) son obligatorios."}), 400
    if len(concepto) > 255:
        return jsonify({"exito": False, "mensaje": "El concepto no puede superar 255 caracteres."}), 400
    try:
        fecha_ok = datetime.date.fromisoformat(fecha)
    except ValueError:
        return jsonify({"exito": False, "mensaje": "Fecha inválida (use AAAA-MM-DD)."}), 400

    conexion, cursor = None, None
    try:
        conexion = get_db_connection()
        cursor = conexion.cursor(dictionary=True)
        cursor.execute(
            "SELECT id, valor, estado, abonado FROM gastos_padres WHERE id = %s FOR UPDATE", (id,)
        )
        gasto = cursor.fetchone()
        if not gasto:
            conexion.rollback()
            return jsonify({"exito": False, "mensaje": "Deuda no encontrada."}), 404

        estado = str(gasto.get("estado") or "").upper()
        abonado = _dec(gasto.get("abonado"))
        valor_actual = _dec(gasto["valor"])

        if estado == "PAGADO":
            if valor != valor_actual:
                conexion.rollback()
                return jsonify(
                    {"exito": False, "mensaje": "Esta deuda ya está pagada. Reviértala primero para cambiar su valor."}
                ), 400
            nuevo_estado, nuevo_abonado = "PAGADO", Decimal("0")
        else:
            if valor < abonado:
                conexion.rollback()
                return jsonify(
                    {"exito": False, "mensaje": f"Ya hay ${abonado} abonados; el valor no puede ser menor. Quite el abono primero."}
                ), 400
            if valor == abonado:
                nuevo_estado, nuevo_abonado = "PAGADO", Decimal("0")
            else:
                nuevo_estado, nuevo_abonado = "PENDIENTE", abonado

        cursor.execute(
            "UPDATE gastos_padres SET concepto = %s, valor = %s, fecha = %s, estado = %s, abonado = %s WHERE id = %s",
            (concepto, valor, fecha_ok.isoformat(), nuevo_estado, nuevo_abonado, id),
        )
        conexion.commit()
        return jsonify({"exito": True, "estado": nuevo_estado}), 200
    except Exception:
        if conexion:
            conexion.rollback()
        logger.exception("Error en editar_gasto")
        return jsonify({"exito": False, "mensaje": "Error interno al editar la deuda."}), 500
    finally:
        if cursor:
            cursor.close()
        if conexion:
            conexion.close()


@app.route("/api/gastos/<int:id>", methods=["DELETE"])
@requiere_auth(admin_only=True)
def eliminar_gasto(id):
    conexion, cursor = None, None
    try:
        conexion = get_db_connection()
        cursor = conexion.cursor()
        cursor.execute("DELETE FROM gastos_padres WHERE id = %s", (id,))
        if cursor.rowcount == 0:
            conexion.rollback()
            return jsonify({"exito": False, "mensaje": "Gasto no encontrado."}), 404
        conexion.commit()
        return jsonify({"exito": True}), 200
    except Exception:
        if conexion:
            conexion.rollback()
        logger.exception("Error en eliminar_gasto")
        return jsonify({"exito": False, "mensaje": "Error interno al eliminar el gasto."}), 500
    finally:
        if cursor:
            cursor.close()
        if conexion:
            conexion.close()


# ==========================================
# PAGOS Y EGRESOS
# ==========================================
@app.route("/api/pagos", methods=["POST"])
@requiere_auth()
def registrar_pago():
    data = obtener_json()
    if not data:
        return jsonify({"exito": False, "mensaje": "JSON inválido."}), 400

    usuario_pago = (
        str(data.get("usuario", "")).strip()
        if g.usuario_actual["es_admin"]
        else g.usuario_actual["username"]
    )
    fecha = str(data.get("fecha", "")).strip()
    voucher = str(data.get("voucher", "")).strip()
    valor = parse_decimal_no_negativo(data.get("valor"), permitir_cero=False)
    voucher_b64 = data.get("voucher_b64", "")

    if not usuario_pago or not fecha or not voucher or valor is None:
        return jsonify({"exito": False, "mensaje": "Datos incompletos o valor inválido (> 0)."}), 400

    conexion, cursor = None, None
    try:
        conexion = get_db_connection()
        cursor = conexion.cursor()
        sql = (
            "INSERT INTO pagos (usuario, fecha, voucher, valor, estado, voucher_b64) "
            "VALUES (%s, %s, %s, %s, 'PENDIENTE', %s)"
        )
        cursor.execute(sql, (usuario_pago, fecha, voucher, valor, voucher_b64))
        conexion.commit()
        return jsonify({"exito": True, "id": cursor.lastrowid}), 201
    except Exception:
        if conexion:
            conexion.rollback()
        logger.exception("Error en registrar_pago")
        return jsonify({"exito": False, "mensaje": "Error interno al registrar el pago."}), 500
    finally:
        if cursor:
            cursor.close()
        if conexion:
            conexion.close()


@app.route("/api/pagos/validar", methods=["POST"])
@requiere_auth(admin_only=True)
def validar_pago():
    data = obtener_json()
    if not data:
        return jsonify({"exito": False, "mensaje": "JSON inválido."}), 400

    pago_id = parse_entero_no_negativo(data.get("id"), permitir_cero=False)
    if pago_id is None:
        return jsonify({"exito": False, "mensaje": "id del pago requerido."}), 400

    conexion, cursor = None, None
    try:
        conexion = get_db_connection()
        cursor = conexion.cursor()
        if not registro_existe(cursor, "pagos", "id", pago_id):
            return jsonify({"exito": False, "mensaje": "Pago no encontrado."}), 404
        cursor.execute("UPDATE pagos SET estado = 'VALIDADO' WHERE id = %s", (pago_id,))
        conexion.commit()
        return jsonify({"exito": True}), 200
    except Exception:
        if conexion:
            conexion.rollback()
        logger.exception("Error en validar_pago")
        return jsonify({"exito": False, "mensaje": "Error interno al validar el pago."}), 500
    finally:
        if cursor:
            cursor.close()
        if conexion:
            conexion.close()


# ==========================================
# GESTIÓN AVANZADA DE PAGOS (SOLO ADMIN): EDITAR, ELIMINAR Y ADMINISTRAR VOUCHER
# (Bloque agregado: no altera ninguna ruta anterior)
# ==========================================
ESTADOS_PAGO_VALIDOS = {"PENDIENTE", "VALIDADO"}
PREFIJO_VOUCHER_JPG = "data:image/jpeg;base64,"


def validar_voucher_b64(valor):
    """Valida que el voucher sea una imagen JPG/JPEG en formato data URL. Retorna (valor, error)."""
    if not isinstance(valor, str):
        return None, "Voucher inválido."
    valor = valor.strip()
    if not valor.lower().startswith(PREFIJO_VOUCHER_JPG):
        return None, "El voucher debe ser una imagen en formato JPG o JPEG."
    if len(valor) <= len(PREFIJO_VOUCHER_JPG) + 10:
        return None, "El archivo del voucher está vacío."
    return valor, None


@app.route("/api/pagos/<int:id>", methods=["PUT"])
@requiere_auth(admin_only=True)
def editar_pago(id):
    data = obtener_json()
    if not data:
        return jsonify({"exito": False, "mensaje": "JSON inválido."}), 400

    usuario_nuevo = str(data.get("usuario", "")).strip()
    fecha = str(data.get("fecha", "")).strip()
    voucher = str(data.get("voucher", "")).strip()
    valor = parse_decimal_no_negativo(data.get("valor"), permitir_cero=False)
    estado = str(data.get("estado", "")).strip().upper()

    if not fecha or not voucher or valor is None:
        return jsonify({"exito": False, "mensaje": "Datos incompletos o valor inválido (> 0)."}), 400
    if len(voucher) > 100:
        return jsonify({"exito": False, "mensaje": "La referencia/concepto no puede superar 100 caracteres."}), 400
    if estado not in ESTADOS_PAGO_VALIDOS:
        return jsonify({"exito": False, "mensaje": "Estado de pago no válido."}), 400
    try:
        datetime.date.fromisoformat(fecha)
    except ValueError:
        return jsonify({"exito": False, "mensaje": "Fecha inválida (use AAAA-MM-DD)."}), 400

    conexion, cursor = None, None
    try:
        conexion = get_db_connection()
        cursor = conexion.cursor()

        cursor.execute("SELECT usuario FROM pagos WHERE id = %s", (id,))
        fila = cursor.fetchone()
        if not fila:
            return jsonify({"exito": False, "mensaje": "Pago no encontrado."}), 404

        usuario_final = usuario_nuevo or fila[0]
        if usuario_final != fila[0] and not registro_existe(cursor, "usuarios", "username", usuario_final):
            return jsonify({"exito": False, "mensaje": "El usuario indicado no existe."}), 400

        cursor.execute(
            "UPDATE pagos SET usuario = %s, fecha = %s, voucher = %s, valor = %s, estado = %s WHERE id = %s",
            (usuario_final, fecha, voucher, valor, estado, id),
        )
        conexion.commit()
        return jsonify({"exito": True}), 200
    except Exception:
        if conexion:
            conexion.rollback()
        logger.exception("Error en editar_pago")
        return jsonify({"exito": False, "mensaje": "Error interno al editar el pago."}), 500
    finally:
        if cursor:
            cursor.close()
        if conexion:
            conexion.close()


@app.route("/api/pagos/<int:id>", methods=["DELETE"])
@requiere_auth(admin_only=True)
def eliminar_pago(id):
    conexion, cursor = None, None
    try:
        conexion = get_db_connection()
        cursor = conexion.cursor()
        cursor.execute("DELETE FROM pagos WHERE id = %s", (id,))
        if cursor.rowcount == 0:
            conexion.rollback()
            return jsonify({"exito": False, "mensaje": "Pago no encontrado."}), 404
        conexion.commit()
        return jsonify({"exito": True}), 200
    except Exception:
        if conexion:
            conexion.rollback()
        logger.exception("Error en eliminar_pago")
        return jsonify({"exito": False, "mensaje": "Error interno al eliminar el pago."}), 500
    finally:
        if cursor:
            cursor.close()
        if conexion:
            conexion.close()


@app.route("/api/pagos/<int:id>/voucher", methods=["POST"])
@requiere_auth(admin_only=True)
def guardar_voucher_pago(id):
    """Añade un voucher a un pago que no lo tiene, o reemplaza el existente."""
    data = obtener_json()
    if not data:
        return jsonify({"exito": False, "mensaje": "JSON inválido."}), 400

    voucher_b64, error = validar_voucher_b64(data.get("voucher_b64"))
    if error:
        return jsonify({"exito": False, "mensaje": error}), 400

    conexion, cursor = None, None
    try:
        conexion = get_db_connection()
        cursor = conexion.cursor()
        if not registro_existe(cursor, "pagos", "id", id):
            return jsonify({"exito": False, "mensaje": "Pago no encontrado."}), 404
        cursor.execute("UPDATE pagos SET voucher_b64 = %s WHERE id = %s", (voucher_b64, id))
        conexion.commit()
        return jsonify({"exito": True}), 200
    except Exception:
        if conexion:
            conexion.rollback()
        logger.exception("Error en guardar_voucher_pago")
        return jsonify({"exito": False, "mensaje": "Error interno al guardar el voucher."}), 500
    finally:
        if cursor:
            cursor.close()
        if conexion:
            conexion.close()


@app.route("/api/pagos/<int:id>/voucher", methods=["DELETE"])
@requiere_auth(admin_only=True)
def eliminar_voucher_pago(id):
    """Quita solo la imagen del voucher; el pago se conserva."""
    conexion, cursor = None, None
    try:
        conexion = get_db_connection()
        cursor = conexion.cursor()
        if not registro_existe(cursor, "pagos", "id", id):
            return jsonify({"exito": False, "mensaje": "Pago no encontrado."}), 404
        cursor.execute("UPDATE pagos SET voucher_b64 = '' WHERE id = %s", (id,))
        conexion.commit()
        return jsonify({"exito": True}), 200
    except Exception:
        if conexion:
            conexion.rollback()
        logger.exception("Error en eliminar_voucher_pago")
        return jsonify({"exito": False, "mensaje": "Error interno al eliminar el voucher."}), 500
    finally:
        if cursor:
            cursor.close()
        if conexion:
            conexion.close()


MAX_PAGOS_EXCEL = 1000


@app.route("/api/pagos/excel", methods=["POST"])
@requiere_auth(admin_only=True)
def registrar_pagos_excel():
    """
    Carga masiva de abonos desde Excel (bloque agregado).
    Recibe una lista de pagos (usuario, fecha, voucher, valor) y los registra todos en una sola
    transacción (todo o nada). Si 'validar' es true quedan como VALIDADO, si no como PENDIENTE.
    """
    data = obtener_json()
    if not data:
        return jsonify({"exito": False, "mensaje": "JSON inválido."}), 400

    pagos_raw = data.get("pagos")
    validar = data.get("validar") is True

    if not isinstance(pagos_raw, list) or not pagos_raw:
        return jsonify({"exito": False, "mensaje": "No se recibieron abonos para cargar."}), 400
    if len(pagos_raw) > MAX_PAGOS_EXCEL:
        return jsonify({"exito": False, "mensaje": f"Máximo {MAX_PAGOS_EXCEL} abonos por carga."}), 400

    pagos = []
    for numero, p in enumerate(pagos_raw, start=1):
        if not isinstance(p, dict):
            return jsonify({"exito": False, "mensaje": f"Abono #{numero} inválido."}), 400

        usuario = str(p.get("usuario", "")).strip()
        fecha = str(p.get("fecha", "")).strip()
        voucher = str(p.get("voucher", "")).strip()
        valor = parse_decimal_no_negativo(p.get("valor"), permitir_cero=False)

        try:
            datetime.date.fromisoformat(fecha)
        except ValueError:
            return jsonify({"exito": False, "mensaje": f"Abono #{numero}: fecha inválida."}), 400

        if not usuario or not voucher or len(voucher) > 100 or valor is None:
            return jsonify({"exito": False, "mensaje": f"Abono #{numero}: datos incompletos o inválidos."}), 400

        pagos.append((usuario, fecha, voucher, valor))

    conexion, cursor = None, None
    try:
        conexion = get_db_connection()
        cursor = conexion.cursor()

        usuarios_unicos = list(dict.fromkeys(p[0] for p in pagos))
        placeholders = ", ".join(["%s"] * len(usuarios_unicos))
        cursor.execute(
            f"SELECT username FROM usuarios WHERE username IN ({placeholders})",
            tuple(usuarios_unicos),
        )
        existentes = {fila[0] for fila in cursor.fetchall()}
        faltantes = [u for u in usuarios_unicos if u not in existentes]
        if faltantes:
            return (
                jsonify(
                    {
                        "exito": False,
                        "mensaje": "Usuarios no encontrados: " + ", ".join(faltantes[:5]),
                    }
                ),
                400,
            )

        estado = "VALIDADO" if validar else "PENDIENTE"
        sql = (
            "INSERT INTO pagos (usuario, fecha, voucher, valor, estado, voucher_b64) "
            "VALUES (%s, %s, %s, %s, %s, '')"
        )
        cursor.executemany(sql, [(u, f, v, val, estado) for (u, f, v, val) in pagos])
        conexion.commit()

        return (
            jsonify(
                {
                    "exito": True,
                    "insertados": len(pagos),
                    "padres": len(usuarios_unicos),
                    "estado": estado,
                }
            ),
            201,
        )
    except Exception:
        if conexion:
            conexion.rollback()
        logger.exception("Error en registrar_pagos_excel")
        return jsonify({"exito": False, "mensaje": "Error interno al cargar los abonos del Excel."}), 500
    finally:
        if cursor:
            cursor.close()
        if conexion:
            conexion.close()


@app.route("/api/egresos", methods=["POST"])
@requiere_auth(admin_only=True)
def registrar_egreso():
    data = obtener_json()
    if not data:
        return jsonify({"exito": False, "mensaje": "JSON inválido."}), 400

    fecha = str(data.get("fecha", "")).strip()
    descripcion = str(data.get("descripcion", "")).strip()
    proveedor = str(data.get("proveedor", "")).strip()
    valor = parse_decimal_no_negativo(data.get("valor"), permitir_cero=False)
    archivo_nombre = data.get("archivoNombre", "")
    archivo_data = data.get("archivoData", "")

    if not fecha or not descripcion or not proveedor or valor is None:
        return jsonify({"exito": False, "mensaje": "Datos incompletos o valor inválido (> 0)."}), 400

    conexion, cursor = None, None
    try:
        conexion = get_db_connection()
        cursor = conexion.cursor()
        sql = (
            "INSERT INTO egresos "
            "(fecha, descripcion, proveedor, valor, archivoNombre, archivoData, estado_pago) "
            "VALUES (%s, %s, %s, %s, %s, %s, 'PENDIENTE')"
        )
        cursor.execute(sql, (fecha, descripcion, proveedor, valor, archivo_nombre, archivo_data))
        conexion.commit()
        return jsonify({"exito": True, "id": cursor.lastrowid}), 201
    except Exception:
        if conexion:
            conexion.rollback()
        logger.exception("Error en registrar_egreso")
        return jsonify({"exito": False, "mensaje": "Error interno al registrar el egreso."}), 500
    finally:
        if cursor:
            cursor.close()
        if conexion:
            conexion.close()


@app.route("/api/egresos/estado", methods=["POST"])
@requiere_auth(admin_only=True)
def estado_egreso():
    data = obtener_json()
    if not data:
        return jsonify({"exito": False, "mensaje": "JSON inválido."}), 400

    egreso_id = parse_entero_no_negativo(data.get("id"), permitir_cero=False)
    estado = str(data.get("estado", "")).strip().upper()
    if egreso_id is None or not estado:
        return jsonify({"exito": False, "mensaje": "id válido y estado son obligatorios."}), 400

    conexion, cursor = None, None
    try:
        conexion = get_db_connection()
        cursor = conexion.cursor()
        if not registro_existe(cursor, "egresos", "id", egreso_id):
            return jsonify({"exito": False, "mensaje": "Egreso no encontrado."}), 404
        cursor.execute("UPDATE egresos SET estado_pago=%s WHERE id=%s", (estado, egreso_id))
        conexion.commit()
        return jsonify({"exito": True}), 200
    except Exception:
        if conexion:
            conexion.rollback()
        logger.exception("Error en estado_egreso")
        return jsonify({"exito": False, "mensaje": "Error interno al actualizar el egreso."}), 500
    finally:
        if cursor:
            cursor.close()
        if conexion:
            conexion.close()


@app.route("/api/egresos/<int:id>", methods=["DELETE"])
@requiere_auth(admin_only=True)
def eliminar_egreso(id):
    conexion, cursor = None, None
    try:
        conexion = get_db_connection()
        cursor = conexion.cursor()
        cursor.execute("DELETE FROM egresos WHERE id = %s", (id,))
        if cursor.rowcount == 0:
            conexion.rollback()
            return jsonify({"exito": False, "mensaje": "Egreso no encontrado."}), 404
        conexion.commit()
        return jsonify({"exito": True}), 200
    except Exception:
        if conexion:
            conexion.rollback()
        logger.exception("Error en eliminar_egreso")
        return jsonify({"exito": False, "mensaje": "Error interno al eliminar el egreso."}), 500
    finally:
        if cursor:
            cursor.close()
        if conexion:
            conexion.close()


# ==========================================
# ACTIVIDADES, ACTAS Y DOCUMENTOS
# ==========================================
@app.route("/api/actividades", methods=["POST"])
@requiere_auth(admin_only=True)
def subir_actividad():
    data = obtener_json()
    if not data:
        return jsonify({"exito": False, "mensaje": "JSON inválido."}), 400

    curso = str(data.get("curso", "")).strip()
    descripcion = str(data.get("descripcion", "")).strip()
    fecha = str(data.get("fecha", "")).strip()
    valor = parse_decimal_no_negativo(data.get("valor"), permitir_cero=True)
    archivo_nombre = data.get("archivoNombre", "")
    archivo_data = data.get("archivoData", "")

    if not curso or not descripcion or not fecha or valor is None:
        return jsonify({"exito": False, "mensaje": "Datos incompletos o valor inválido."}), 400

    conexion, cursor = None, None
    try:
        conexion = get_db_connection()
        cursor = conexion.cursor()
        sql = (
            "INSERT INTO actividades (curso, descripcion, fecha, valor, archivoNombre, archivoData) "
            "VALUES (%s, %s, %s, %s, %s, %s)"
        )
        cursor.execute(sql, (curso, descripcion, fecha, valor, archivo_nombre, archivo_data))
        conexion.commit()
        return jsonify({"exito": True, "id": cursor.lastrowid}), 201
    except Exception:
        if conexion:
            conexion.rollback()
        logger.exception("Error en subir_actividad")
        return jsonify({"exito": False, "mensaje": "Error interno al subir la actividad."}), 500
    finally:
        if cursor:
            cursor.close()
        if conexion:
            conexion.close()


@app.route("/api/actas", methods=["POST"])
@requiere_auth(admin_only=True)
def subir_acta():
    data = obtener_json()
    if not data:
        return jsonify({"exito": False, "mensaje": "JSON inválido."}), 400

    fecha = str(data.get("fecha", "")).strip()
    descripcion = str(data.get("descripcion", "")).strip()
    archivo_nombre = data.get("archivoNombre", "")
    archivo_data = data.get("archivoData", "")

    if not fecha or not descripcion:
        return jsonify({"exito": False, "mensaje": "fecha y descripcion son obligatorios."}), 400

    conexion, cursor = None, None
    try:
        conexion = get_db_connection()
        cursor = conexion.cursor()
        sql = (
            "INSERT INTO actas (fecha, descripcion, archivoNombre, archivoData) "
            "VALUES (%s, %s, %s, %s)"
        )
        cursor.execute(sql, (fecha, descripcion, archivo_nombre, archivo_data))
        conexion.commit()
        return jsonify({"exito": True, "id": cursor.lastrowid}), 201
    except Exception:
        if conexion:
            conexion.rollback()
        logger.exception("Error en subir_acta")
        return jsonify({"exito": False, "mensaje": "Error interno al subir el acta."}), 500
    finally:
        if cursor:
            cursor.close()
        if conexion:
            conexion.close()


@app.route("/api/documentos", methods=["POST"])
@requiere_auth(admin_only=True)
def subir_documento():
    data = obtener_json()
    if not data:
        return jsonify({"exito": False, "mensaje": "JSON inválido."}), 400

    tipo = str(data.get("tipo", "")).strip()
    fecha = str(data.get("fecha", "")).strip()
    desc_raw = data.get("desc") if data.get("desc") is not None else data.get("descripcion", "")
    prov_raw = data.get("prov") if data.get("prov") is not None else data.get("proveedor", "")
    desc = str(desc_raw or "").strip()
    prov = str(prov_raw or "").strip()
    valor = parse_decimal_no_negativo(data.get("valor"), permitir_cero=True)
    archivo_nombre = data.get("archivoNombre", "")
    archivo_data = data.get("archivoData", "")
    visible = 1 if es_visible_publico(data.get("visible", 0)) else 0

    if not tipo or not fecha or not desc or valor is None:
        return jsonify({"exito": False, "mensaje": "Datos incompletos o valor inválido."}), 400

    conexion, cursor = None, None
    try:
        conexion = get_db_connection()
        cursor = conexion.cursor()
        sql = (
            "INSERT INTO documentos "
            "(tipo, fecha, descripcion, proveedor, valor, archivoNombre, archivoData, visible) "
            "VALUES (%s, %s, %s, %s, %s, %s, %s, %s)"
        )
        cursor.execute(sql, (tipo, fecha, desc, prov, valor, archivo_nombre, archivo_data, visible))
        conexion.commit()
        return jsonify({"exito": True, "id": cursor.lastrowid}), 201
    except Exception:
        if conexion:
            conexion.rollback()
        logger.exception("Error en subir_documento")
        return jsonify({"exito": False, "mensaje": "Error interno al subir el documento."}), 500
    finally:
        if cursor:
            cursor.close()
        if conexion:
            conexion.close()


@app.route("/api/documentos/visible", methods=["POST"])
@requiere_auth(admin_only=True)
def visible_documento():
    data = obtener_json()
    if not data:
        return jsonify({"exito": False, "mensaje": "JSON inválido."}), 400

    doc_id = parse_entero_no_negativo(data.get("id"), permitir_cero=False)
    if doc_id is None or data.get("visible") is None:
        return jsonify({"exito": False, "mensaje": "id válido y visible son obligatorios."}), 400

    visible = 1 if es_visible_publico(data.get("visible")) else 0

    conexion, cursor = None, None
    try:
        conexion = get_db_connection()
        cursor = conexion.cursor()
        if not registro_existe(cursor, "documentos", "id", doc_id):
            return jsonify({"exito": False, "mensaje": "Documento no encontrado."}), 404
        cursor.execute("UPDATE documentos SET visible=%s WHERE id=%s", (visible, doc_id))
        conexion.commit()
        return jsonify({"exito": True}), 200
    except Exception:
        if conexion:
            conexion.rollback()
        logger.exception("Error en visible_documento")
        return jsonify({"exito": False, "mensaje": "Error interno al actualizar visibilidad."}), 500
    finally:
        if cursor:
            cursor.close()
        if conexion:
            conexion.close()


# ==========================================
# DESCARGA DE ARCHIVOS EN BASE64
# ==========================================
def obtener_base64(tabla, id_registro):
    campo = TABLAS_BASE64_PERMITIDAS.get(tabla)
    if not campo:
        return jsonify({"exito": False, "mensaje": "Recurso no válido."}), 400

    conexion, cursor = None, None
    try:
        conexion = get_db_connection()
        cursor = conexion.cursor(dictionary=True)

        if tabla == "pagos":
            cursor.execute(f"SELECT usuario, {campo} FROM pagos WHERE id = %s", (id_registro,))
            doc = cursor.fetchone()
            if not doc:
                return jsonify({"exito": False, "mensaje": "No encontrado."}), 404
            if not g.usuario_actual["es_admin"] and doc.get("usuario") != g.usuario_actual["username"]:
                return jsonify({"exito": False, "mensaje": "No autorizado para ver este voucher."}), 403
        elif tabla == "documentos":
            cursor.execute(f"SELECT visible, {campo} FROM documentos WHERE id = %s", (id_registro,))
            doc = cursor.fetchone()
            if not doc:
                return jsonify({"exito": False, "mensaje": "No encontrado."}), 404
            if not g.usuario_actual["es_admin"] and not es_visible_publico(doc.get("visible")):
                return jsonify({"exito": False, "mensaje": "Documento no disponible."}), 403
        else:
            cursor.execute(f"SELECT {campo} FROM {tabla} WHERE id = %s", (id_registro,))
            doc = cursor.fetchone()
            if not doc:
                return jsonify({"exito": False, "mensaje": "No encontrado."}), 404

        if doc.get(campo):
            contenido = doc[campo]
            if isinstance(contenido, bytes):
                contenido = contenido.decode("utf-8", errors="ignore")
            return jsonify({"exito": True, "base64": contenido}), 200
        return jsonify({"exito": False, "mensaje": "Archivo no encontrado."}), 404
    except Exception:
        logger.exception("Error obteniendo archivo base64 de %s", tabla)
        return jsonify({"exito": False, "mensaje": "Error interno al obtener el archivo."}), 500
    finally:
        if cursor:
            cursor.close()
        if conexion:
            conexion.close()


@app.route("/api/pagos/ver/<int:id>", methods=["GET"])
@requiere_auth()
def ver_voucher(id):
    return obtener_base64("pagos", id)


@app.route("/api/documentos/ver/<int:id>", methods=["GET"])
@requiere_auth()
def ver_documento(id):
    return obtener_base64("documentos", id)


@app.route("/api/actas/ver/<int:id>", methods=["GET"])
@requiere_auth()
def ver_acta(id):
    return obtener_base64("actas", id)


@app.route("/api/egresos/ver/<int:id>", methods=["GET"])
@requiere_auth()
def ver_egreso(id):
    return obtener_base64("egresos", id)


@app.route("/api/actividades/ver/<int:id>", methods=["GET"])
@requiere_auth()
def ver_actividad(id):
    return obtener_base64("actividades", id)


if __name__ == "__main__":
    app.run(
        host=os.getenv("HOST", "0.0.0.0"),
        port=int(os.getenv("PORT", "5000")),
        debug=os.getenv("FLASK_DEBUG", "false").lower() == "true",
    )