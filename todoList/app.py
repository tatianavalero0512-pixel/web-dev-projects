
from flask import Flask, request, jsonify, session, render_template
from werkzeug.security import generate_password_hash, check_password_hash
from database import conectar, crear_tablas
from functools import wraps

app = Flask(__name__)

# Clave para proteger las sesiones
app.secret_key = "taskplanner_clave_desarrollo_2026"

# Crear las tablas al iniciar la aplicación
crear_tablas()

# ======================================
# PÁGINA PRINCIPAL
# ======================================

@app.route("/")
def inicio():
    return render_template("index.html")
# ======================================
# PROTEGER RUTAS
# ======================================

def requiere_sesion(funcion):
    @wraps(funcion)
    def funcion_protegida(*args, **kwargs):

        if "usuario_id" not in session:
            return jsonify({"error": "Debes iniciar sesión"}), 401

        return funcion(*args, **kwargs)

    return funcion_protegida


# ======================================
# REGISTRO DE USUARIOS
# ======================================

@app.route("/api/register", methods=["POST"])
def registrar():

    datos = request.get_json()

    nombre = datos.get("nombre", "").strip()
    correo = datos.get("correo", "").strip().lower()
    contrasena = datos.get("contrasena", "")

    if not nombre or not correo or not contrasena:
        return jsonify({"error": "Todos los campos son obligatorios"}), 400

    if len(contrasena) < 6:
        return jsonify({"error": "La contraseña debe tener al menos 6 caracteres"}), 400

    # Proteger la contraseña antes de guardarla
    contrasena_hash = generate_password_hash(contrasena)

    conexion = conectar()
    cursor = conexion.cursor()

    try:
        cursor.execute("""
            INSERT INTO usuarios (nombre, correo, contrasena)
            VALUES (?, ?, ?)
        """, (nombre, correo, contrasena_hash))

        conexion.commit()

        return jsonify({"mensaje": "Usuario registrado correctamente"}), 201

    except Exception:
        return jsonify({"error": "Este correo ya está registrado o ocurrió un problema"}), 400

    finally:
        conexion.close()


# ======================================
# INICIO DE SESIÓN
# ======================================

@app.route("/api/login", methods=["POST"])
def iniciar_sesion():

    datos = request.get_json()

    correo = datos.get("correo", "").strip().lower()
    contrasena = datos.get("contrasena", "")

    conexion = conectar()
    cursor = conexion.cursor()

    cursor.execute(
        "SELECT * FROM usuarios WHERE correo = ?",
        (correo,)
    )

    usuario = cursor.fetchone()
    conexion.close()

    if usuario and check_password_hash(usuario["contrasena"], contrasena):

        session["usuario_id"] = usuario["id"]
        session["usuario_nombre"] = usuario["nombre"]

        return jsonify({
            "mensaje": "Inicio de sesión correcto",
            "nombre": usuario["nombre"]
        })

    return jsonify({"error": "Correo o contraseña incorrectos"}), 401

# ======================================
# CONSULTAR TAREAS
# ======================================

@app.route("/api/tasks", methods=["GET"])
@requiere_sesion
def obtener_tareas():

    conexion = conectar()
    cursor = conexion.cursor()

    cursor.execute("""
        SELECT * FROM tareas
        WHERE usuario_id = ?
        ORDER BY fecha, hora
    """, (session["usuario_id"],))

    tareas = cursor.fetchall()
    conexion.close()

    resultado = []

    for tarea in tareas:
        resultado.append({
            "id": tarea["id"],
            "text": tarea["titulo"],
            "completed": bool(tarea["completada"]),
            "priority": tarea["prioridad"],
            "category": tarea["categoria"],
            "date": tarea["fecha"],
            "time": tarea["hora"]
        })

    return jsonify(resultado)

# ======================================
# AGREGAR TAREAS
# ======================================

@app.route("/api/tasks", methods=["POST"])
@requiere_sesion
def agregar_tarea():

    datos = request.get_json() or {}

    titulo = datos.get("text", "").strip()

    if not titulo:
        return jsonify({"error": "El nombre de la tarea es obligatorio"}), 400

    conexion = conectar()
    cursor = conexion.cursor()

    cursor.execute("""
        INSERT INTO tareas (
            usuario_id, titulo, descripcion, fecha,
            hora, prioridad, categoria, completada
        )
        VALUES (?, ?, ?, ?, ?, ?, ?, ?)
    """, (
        session["usuario_id"],
        titulo,
        "",
        datos.get("date"),
        datos.get("time"),
        datos.get("priority", "medium"),
        datos.get("category", "personal"),
        0
    ))

    conexion.commit()

    nuevo_id = cursor.lastrowid
    conexion.close()

    return jsonify({
        "mensaje": "Tarea agregada correctamente",
        "id": nuevo_id
    }), 201

# ======================================
# EDITAR TAREAS
# ======================================

@app.route("/api/tasks/<int:task_id>", methods=["PUT"])
@requiere_sesion
def editar_tarea(task_id):

    datos = request.get_json() or {}

    titulo = datos.get("text", "").strip()

    if not titulo:
        return jsonify({"error": "El nombre de la tarea es obligatorio"}), 400

    conexion = conectar()
    cursor = conexion.cursor()

    cursor.execute("""
        UPDATE tareas
        SET titulo = ?,
            fecha = ?,
            hora = ?,
            prioridad = ?,
            categoria = ?,
            completada = ?
        WHERE id = ? AND usuario_id = ?
    """, (
        titulo,
        datos.get("date"),
        datos.get("time"),
        datos.get("priority", "medium"),
        datos.get("category", "personal"),
        int(bool(datos.get("completed", False))),
        task_id,
        session["usuario_id"]
    ))

    conexion.commit()
    filas = cursor.rowcount
    conexion.close()

    if filas == 0:
        return jsonify({"error": "Tarea no encontrada"}), 404

    return jsonify({"mensaje": "Tarea actualizada correctamente"})

# ======================================
# ELIMINAR TAREAS
# ======================================

@app.route("/api/tasks/<int:task_id>", methods=["DELETE"])
@requiere_sesion
def eliminar_tarea(task_id):

    conexion = conectar()
    cursor = conexion.cursor()

    cursor.execute("""
        DELETE FROM tareas
        WHERE id = ? AND usuario_id = ?
    """, (
        task_id,
        session["usuario_id"]
    ))

    conexion.commit()
    filas = cursor.rowcount
    conexion.close()

    if filas == 0:
        return jsonify({"error": "Tarea no encontrada"}), 404

    return jsonify({"mensaje": "Tarea eliminada correctamente"})


# ======================================
# CERRAR SESIÓN
# ======================================

@app.route("/api/logout", methods=["POST"])
def cerrar_sesion():

    session.clear()

    return jsonify({"mensaje": "Sesión cerrada correctamente"})


# ======================================
# COMPROBAR SESIÓN
# ======================================

@app.route("/api/session", methods=["GET"])
def comprobar_sesion():

    if "usuario_id" in session:
        return jsonify({
            "autenticado": True,
            "nombre": session["usuario_nombre"]
        })

    return jsonify({"autenticado": False})


# ======================================
# INICIAR SERVIDOR
# ======================================

if __name__ == "__main__":
    app.run(debug=True)
