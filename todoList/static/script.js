
// ======================================
// 1. SELECCIONAR ELEMENTOS DEL HTML
// ======================================

// Elementos de inicio de sesión y registro
const authSection = document.getElementById('auth-section');
const appSection = document.getElementById('app-section');

const loginForm = document.getElementById('login-form');
const registerForm = document.getElementById('register-form');

const authTitle = document.getElementById('auth-title');
const authMessage = document.getElementById('auth-message');

const showRegister = document.getElementById('show-register');
const showLogin = document.getElementById('show-login');
const logoutBtn = document.getElementById('logout-btn');

const input = document.getElementById('todo-input');
const priorityInput = document.getElementById('priority-input');
const categoryInput = document.getElementById('category-input');
const dateInput = document.getElementById('date-input');
const timeInput = document.getElementById('time-input');

const addBtn = document.getElementById('add-btn');
const list = document.getElementById('todo-list');

// Elementos del menú lateral
const menuToggle = document.getElementById('menu-toggle');
const sidebar = document.getElementById('sidebar');

// Botones de navegación del menú
const navItems = document.querySelectorAll('.nav-item');

// Vista seleccionada actualmente
let currentView = 'inicio';

// ======================================
// CAMBIAR ENTRE INICIO DE SESIÓN Y REGISTRO
// ======================================

// Mostrar formulario de registro
showRegister.addEventListener('click', (e) => {

    e.preventDefault();

    loginForm.style.display = 'none';
    registerForm.style.display = 'block';

    authTitle.textContent = 'Crear una cuenta';
    authMessage.textContent = '';

});

// Mostrar formulario de inicio de sesión
showLogin.addEventListener('click', (e) => {

    e.preventDefault();

    registerForm.style.display = 'none';
    loginForm.style.display = 'block';

    authTitle.textContent = 'Iniciar sesión';
    authMessage.textContent = '';

});

// Elementos del resumen
const totalCount = document.getElementById('total-count');
const pendingCount = document.getElementById('pending-count');
const completedCount = document.getElementById('completed-count');

// Secciones principales de la aplicación
const dashboard = document.getElementById('dashboard');
const taskForm = document.getElementById('task-form');
const taskSection = document.getElementById('task-section');

// Elementos del calendario
const calendarSection = document.getElementById('calendar-section');
const calendarMonth = document.getElementById('calendar-month');
const calendarDays = document.getElementById('calendar-days');

const prevMonth = document.getElementById('prev-month');
const nextMonth = document.getElementById('next-month');

// Fecha que se mostrará en el calendario
let currentDate = new Date();


// ======================================
// REGISTRAR UN NUEVO USUARIO
// ======================================

registerForm.addEventListener('submit', async (e) => {

    e.preventDefault();

    const nombre = document.getElementById('register-name').value.trim();
    const correo = document.getElementById('register-email').value.trim();
    const contrasena = document.getElementById('register-password').value;

    try {

        const respuesta = await fetch('/api/register', {

            method: 'POST',

            headers: {
                'Content-Type': 'application/json'
            },

            body: JSON.stringify({
                nombre: nombre,
                correo: correo,
                contrasena: contrasena
            })

        });

        const resultado = await respuesta.json();

        if (respuesta.ok) {

            authMessage.textContent = '¡Cuenta creada correctamente! Ahora puedes iniciar sesión.';
            authMessage.style.color = 'green';

            registerForm.reset();

            registerForm.style.display = 'none';
            loginForm.style.display = 'block';

            authTitle.textContent = 'Iniciar sesión';

        } else {

            authMessage.textContent = resultado.error || 'No fue posible crear la cuenta.';
            authMessage.style.color = 'red';

        }

    } catch (error) {

        authMessage.textContent = 'No se pudo conectar con el servidor.';
        authMessage.style.color = 'red';

    }

});

// ======================================
// INICIAR SESIÓN
// ======================================

loginForm.addEventListener('submit', async (e) => {

    e.preventDefault();

    const correo = document.getElementById('login-email').value.trim();
    const contrasena = document.getElementById('login-password').value;

    try {

        const respuesta = await fetch('/api/login', {

            method: 'POST',

            headers: {
                'Content-Type': 'application/json'
            },

            body: JSON.stringify({
                correo: correo,
                contrasena: contrasena
            })

        });

        const resultado = await respuesta.json();

        if (respuesta.ok) {

            authMessage.textContent = '';

            authSection.style.display = 'none';
            appSection.style.display = 'block';

            loginForm.reset();

            // Cargar las actividades del usuario
            await loadTodos();

        } else {

            authMessage.textContent = resultado.error || 'Correo o contraseña incorrectos.';
            authMessage.style.color = 'red';

        }

    } catch (error) {

        authMessage.textContent = 'No se pudo conectar con el servidor.';
        authMessage.style.color = 'red';

    }

});

// ======================================
// CERRAR SESIÓN
// ======================================

logoutBtn.addEventListener('click', async () => {

    try {

        const respuesta = await fetch('/api/logout', {
            method: 'POST'
        });

        if (!respuesta.ok) {
            throw new Error('No se pudo cerrar la sesión');
        }

        // Ocultar la aplicación
        appSection.style.display = 'none';

        // Mostrar el inicio de sesión
        authSection.style.display = 'flex';

        // Limpiar los formularios
        loginForm.reset();
        registerForm.reset();

        authMessage.textContent = '';
        authTitle.textContent = 'Iniciar sesión';

        loginForm.style.display = 'block';
        registerForm.style.display = 'none';

        // Limpiar las actividades de la memoria
        todos = [];

        render();

    } catch (error) {

        console.error('Error al cerrar sesión:', error);

        alert('No se pudo cerrar la sesión.');

    }

});

// ======================================
// 2. CARGAR ACTIVIDADES GUARDADAS
// ======================================

let todos = [];
// ======================================
// CARGAR ACTIVIDADES DESDE SQLITE
// ======================================

async function loadTodos() {

    try {

        const respuesta = await fetch('/api/tasks');

        if (!respuesta.ok) {
            throw new Error('No se pudieron cargar las actividades');
        }

        todos = await respuesta.json();

        render();

        renderCalendar();

    } catch (error) {

        console.error('Error al cargar las actividades:', error);

    }

}

// Identificar si estamos editando una actividad
let editingIndex = null;
// Conservar el texto original del botón
const originalAddBtnText = addBtn.textContent;
// Crear botón para cancelar la edición
const cancelBtn = document.createElement('button');

cancelBtn.textContent = 'Cancelar';
cancelBtn.type = 'button';
cancelBtn.className = 'cancel-btn';
cancelBtn.style.display = 'none';

// Agregarlo junto al botón principal
addBtn.parentElement.appendChild(cancelBtn);

cancelBtn.addEventListener('click', () => {

    // Limpiar los campos del formulario
    input.value = '';
    priorityInput.value = 'medium';
    categoryInput.value = 'personal';
    dateInput.value = '';
    timeInput.value = '';

    // Salir del modo edición
    editingIndex = null;

    // Restaurar el botón principal
    addBtn.textContent = originalAddBtnText;

    // Ocultar el botón Cancelar
    cancelBtn.style.display = 'none';
});

// ======================================
// 3. GUARDAR ACTIVIDADES EN SQLITE
// ======================================




// ======================================
// 4. CREAR UNA ACTIVIDAD EN LA PANTALLA
// ======================================

function createTodoNode(todo, index) {

    // Compatibilidad con las actividades antiguas
    todo.priority = todo.priority || 'medium';
    todo.category = todo.category || 'personal';
    todo.date = todo.date || '';
    todo.time = todo.time || '';

    const li = document.createElement('li');

    // Casilla para completar la actividad
    const checkbox = document.createElement('input');

    checkbox.type = 'checkbox';
    checkbox.checked = !!todo.completed;

    // Cambiar el estado de la actividad
checkbox.addEventListener('change', async () => {

    todo.completed = checkbox.checked;

    try {

        const respuesta = await fetch(`/api/tasks/${todo.id}`, {

            method: 'PUT',

            headers: {
                'Content-Type': 'application/json'
            },

            body: JSON.stringify({
                text: todo.text,
                completed: todo.completed,
                priority: todo.priority,
                category: todo.category,
                date: todo.date,
                time: todo.time
            })

        });

        if (!respuesta.ok) {
            throw new Error('No se pudo actualizar la actividad');
        }

        render();

        renderCalendar();

    } catch (error) {

        console.error('Error al actualizar:', error);

        alert('No se pudo guardar el cambio.');

        todo.completed = !checkbox.checked;
        render();

    }

});

    // Contenedor de información
    const details = document.createElement('div');

    details.className = 'task-details';


    // Nombre de la actividad
    const textSpan = document.createElement('span');

    textSpan.textContent = todo.text;
    textSpan.className = 'task-name';

    if (todo.completed) {
        textSpan.classList.add('completed');
    }



    // Información adicional
    const metadata = document.createElement('div');

    metadata.className = 'task-metadata';


    // Mostrar prioridad
    const priority = document.createElement('span');

    priority.textContent =
        'Prioridad: ' + getPriorityName(todo.priority);

    priority.className = 'priority-' + todo.priority;


    // Mostrar categoría
    const category = document.createElement('span');

    category.textContent =
        'Categoría: ' + getCategoryName(todo.category);


    metadata.appendChild(priority);
    metadata.appendChild(category);


    // Mostrar fecha si existe
    if (todo.date) {

        const date = document.createElement('span');

        date.textContent = 'Fecha: ' + todo.date;

        metadata.appendChild(date);

    }


    // Mostrar hora si existe
    if (todo.time) {

        const time = document.createElement('span');

        time.textContent = 'Hora: ' + todo.time;

        metadata.appendChild(time);

    }


    details.appendChild(textSpan);
    details.appendChild(metadata);

    // Botón para editar
const editBtn = document.createElement('button');

editBtn.textContent = 'Editar';
editBtn.className = 'edit-btn';

editBtn.addEventListener('click', () => {

    // Cargar los datos de la actividad en el formulario
    input.value = todo.text;
    priorityInput.value = todo.priority;
    categoryInput.value = todo.category;
    dateInput.value = todo.date;
    timeInput.value = todo.time;

    // Guardar la posición de la actividad que se editará
    editingIndex = index;

    // Cambiar el texto del botón principal
    addBtn.textContent = 'Guardar cambios';
    cancelBtn.style.display = 'inline-block';//permite cancelar la edición

    // Mostrar el formulario
    currentView = 'inicio';

    navItems.forEach(item => {
        item.classList.remove('active');
    });

    document.querySelector('[data-view="inicio"]').classList.add('active');

    dashboard.style.display = 'grid';
    taskForm.style.display = 'block';
    taskSection.style.display = 'block';
    calendarSection.style.display = 'none';

    input.focus();

});


    // Botón para eliminar
const deleteBtn = document.createElement('button');

deleteBtn.textContent = 'Eliminar';

deleteBtn.addEventListener('click', async () => {

    try {

        const respuesta = await fetch(`/api/tasks/${todo.id}`, {

            method: 'DELETE'

        });

        if (!respuesta.ok) {
            throw new Error('No se pudo eliminar la actividad');
        }

        // Actualizar la lista en pantalla
        todos.splice(index, 1);

        render();

    } catch (error) {

        console.error('Error al eliminar:', error);

        alert('No se pudo eliminar la actividad.');

    }

});

    // Agregar elementos a la tarjeta
    li.appendChild(checkbox);
    li.appendChild(details);
    li.appendChild(deleteBtn);
    li.appendChild(editBtn);

    return li;

}


// ======================================
// 5. TRADUCIR PRIORIDADES
// ======================================

function getPriorityName(priority) {

    const priorities = {
        high: 'Alta',
        medium: 'Media',
        low: 'Baja'
    };

    return priorities[priority] || 'Media';

}


// ======================================
// 6. TRADUCIR CATEGORÍAS
// ======================================

function getCategoryName(category) {

    const categories = {
        personal: 'Personal',
        study: 'Estudio',
        work: 'Trabajo',
        other: 'Otros'
    };

    return categories[category] || 'Personal';

}


// ======================================
// 7. MOSTRAR TODAS LAS ACTIVIDADES
// ======================================



function render() {

    // Limpiar el contenido anterior
    list.innerHTML = '';

    // Crear un objeto para agrupar las actividades
    const groupedTodos = {};

    // --------------------
    // Determinar qué actividades se deben mostrar
const visibleTodos = todos.map((todo, index) => ({
    todo: todo,
    index: index
})).filter(item => {

    if (currentView === 'pendientes') {
        return !item.todo.completed;
    }

    if (currentView === 'completadas') {
        return item.todo.completed;
    }

    return true;

});    

    // Recorrer todas las actividades
    visibleTodos.forEach(item => {

    const todo = item.todo;
    const index = item.index;

        // Si no tiene fecha, asignarla al grupo "Sin fecha"
        const date = todo.date || 'Sin fecha';

        // Crear el grupo si todavía no existe
        if (!groupedTodos[date]) {
            groupedTodos[date] = [];
        }

        // Guardar la actividad junto con su índice original
        groupedTodos[date].push({
            todo: todo,
            index: index
        });

    });

    // Obtener las fechas y ordenarlas cronológicamente
    const dates = Object.keys(groupedTodos)
        .filter(date => date !== 'Sin fecha')
        .sort();

    // Agregar "Sin fecha" al final si hay actividades sin fecha
    if (groupedTodos['Sin fecha']) {
        dates.push('Sin fecha');
    }

    // Crear una sección para cada fecha
    dates.forEach(date => {

        const dayGroup = document.createElement('div');
        dayGroup.className = 'day-group';

        // Crear el título del día
        const dayTitle = document.createElement('h3');

        if (date === 'Sin fecha') {
            dayTitle.textContent = 'Sin fecha';
        } else {
            const dateParts = date.split('-');

            // Crear la fecha sin problemas de zona horaria
            const localDate = new Date(
                Number(dateParts[0]),
                Number(dateParts[1]) - 1,
                Number(dateParts[2])
            );

            dayTitle.textContent = localDate.toLocaleDateString(
                'es-CO',
                {
                    weekday: 'long',
                    day: 'numeric',
                    month: 'long',
                    year: 'numeric'
                }
            );
        }

        dayGroup.appendChild(dayTitle);

        // Crear la lista de actividades de ese día
        const dayList = document.createElement('ul');

        groupedTodos[date].forEach(item => {

            const node = createTodoNode(
                item.todo,
                item.index
            );

            dayList.appendChild(node);

        });

        dayGroup.appendChild(dayList);

        // Agregar el grupo a la pantalla
        list.appendChild(dayGroup);

    });

    // Actualizar los contadores generales
    updateDashboard();

}



// ======================================
// ACTUALIZAR RESUMEN DE ACTIVIDADES
// ======================================

function updateDashboard() {

    // Calcular el total de actividades
    const total = todos.length;

    // Contar las actividades pendientes
    const pending = todos.filter(todo => !todo.completed).length;

    // Contar las actividades completadas
    const completed = todos.filter(todo => todo.completed).length;

    // Mostrar los resultados en el HTML
    totalCount.textContent = total;

    pendingCount.textContent = pending;

    completedCount.textContent = completed;

}

// ======================================
// CALENDARIO MENSUAL
// ======================================

function renderCalendar() {

    // Obtener el año y el mes que estamos visualizando
    const year = currentDate.getFullYear();
    const month = currentDate.getMonth();

    // Mostrar el nombre del mes y el año
    calendarMonth.textContent = currentDate.toLocaleDateString(
        'es-CO',
        {
            month: 'long',
            year: 'numeric'
        }
    );

    // Limpiar los días anteriores
    calendarDays.innerHTML = '';

    // Obtener el primer día del mes
    const firstDay = new Date(year, month, 1);

    // Obtener cuántos días tiene el mes
    const totalDays = new Date(year, month + 1, 0).getDate();

    // Ajustar la posición para que la semana comience el lunes
    let startingDay = firstDay.getDay();

    startingDay = startingDay === 0 ? 6 : startingDay - 1;

    // Crear espacios vacíos antes del primer día
    for (let i = 0; i < startingDay; i++) {

        const emptyDay = document.createElement('div');

        emptyDay.className = 'calendar-day empty';

        calendarDays.appendChild(emptyDay);

    }

    // Obtener la fecha actual
    const today = new Date();

    // Crear cada día del mes
    for (let day = 1; day <= totalDays; day++) {

        const dayCell = document.createElement('div');

        dayCell.className = 'calendar-day';

        // Crear el número del día
        const dayNumber = document.createElement('span');

        dayNumber.className = 'day-number';
        dayNumber.textContent = day;

        dayCell.appendChild(dayNumber);

        // Crear la fecha en formato YYYY-MM-DD
        const dateKey = [
            year,
            String(month + 1).padStart(2, '0'),
            String(day).padStart(2, '0')
        ].join('-');

        // Buscar actividades programadas para este día
        const dayTodos = todos.filter(todo => todo.date === dateKey);

        // Mostrar las actividades del día
        dayTodos.forEach(todo => {

        const taskName = document.createElement('div');

        taskName.className = 'calendar-task';
        taskName.textContent = todo.text;

        // Asignar un color según la prioridad
        if (todo.priority === 'high') {
            taskName.classList.add('priority-high');

        } else if (todo.priority === 'medium') {
            taskName.classList.add('priority-medium');

        } else if (todo.priority === 'low') {
            taskName.classList.add('priority-low');
        }

        dayCell.appendChild(taskName);

    });

        // Resaltar el día actual
        if (
            day === today.getDate() &&
            month === today.getMonth() &&
            year === today.getFullYear()
        ) {
            dayCell.classList.add('today');
        }

        calendarDays.appendChild(dayCell);

    }

}




// ======================================
// 8. AGREGAR UNA NUEVA ACTIVIDAD
// ======================================


async function addTodo() {

    const text = input.value.trim();

    // Evitar actividades sin nombre
    if (!text) {
        alert('Por favor, escribe el nombre de la actividad.');
        input.focus();
        return;
    }

    // Crear el objeto con los datos del formulario
    const newTodo = {

        text: text,

        completed: editingIndex !== null
            ? todos[editingIndex].completed
            : false,

        priority: priorityInput.value,

        category: categoryInput.value,

        date: dateInput.value,

        time: timeInput.value

    };

    try {

        let respuesta;

        // Comprobar si estamos editando o creando
        if (editingIndex !== null) {

            const id = todos[editingIndex].id;

            respuesta = await fetch(`/api/tasks/${id}`, {

                method: 'PUT',

                headers: {
                    'Content-Type': 'application/json'
                },

                body: JSON.stringify(newTodo)

            });

        } else {

            respuesta = await fetch('/api/tasks', {

                method: 'POST',

                headers: {
                    'Content-Type': 'application/json'
                },

                body: JSON.stringify(newTodo)

            });

        }

        if (!respuesta.ok) {
            throw new Error('No se pudo guardar la actividad');
        }

        // Limpiar el formulario
        input.value = '';
        priorityInput.value = 'medium';
        categoryInput.value = 'personal';
        dateInput.value = '';
        timeInput.value = '';

        // Finalizar el modo edición
        editingIndex = null;

        // Restaurar el botón principal
        addBtn.textContent = originalAddBtnText;
        cancelBtn.style.display = 'none';

        // Volver a consultar las actividades desde SQLite
        await loadTodos();

    } catch (error) {

        console.error('Error al guardar la actividad:', error);

        alert('No se pudo guardar la actividad. Inténtalo nuevamente.');

    }

}


// ======================================
// 9. EVENTOS DEL FORMULARIO
// ======================================

// Agregar al presionar el botón
addBtn.addEventListener('click', addTodo);


// Agregar al presionar Enter en el campo de texto
input.addEventListener('keydown', (e) => {

    if (e.key === 'Enter') {

        addTodo();

    }

});


// ======================================
// 10. COMPROBAR SESIÓN AL INICIAR
// ======================================

async function checkSession() {

    try {

        const respuesta = await fetch('/api/session');

        const resultado = await respuesta.json();

        if (resultado.autenticado) {

            // Mostrar la aplicación
            authSection.style.display = 'none';
            appSection.style.display = 'block';

            // Cargar las actividades del usuario
            await loadTodos();

        } else {

            // Mostrar inicio de sesión
            authSection.style.display = 'flex';
            appSection.style.display = 'none';

        }

    } catch (error) {

        console.error('Error al comprobar la sesión:', error);

        authSection.style.display = 'flex';
        appSection.style.display = 'none';

    }

}

// Comprobar la sesión al abrir TaskPlanner
checkSession();



// ======================================
// 11. ABRIR Y CERRAR EL MENÚ LATERAL
// ======================================

menuToggle.addEventListener('click', () => {

    // Alternar la clase "open" del menú
    sidebar.classList.toggle('open');

});

// ======================================
// 12. NAVEGACIÓN ENTRE LAS SECCIONES
// ======================================




navItems.forEach(button => {

    button.addEventListener('click', () => {

        // Obtener la vista seleccionada
        currentView = button.dataset.view;

        // Actualizar el botón activo
        navItems.forEach(item => {
            item.classList.remove('active');
        });

        button.classList.add('active');

        // Mostrar u ocultar las secciones
        if (currentView === 'inicio') {

            dashboard.style.display = 'grid';
            taskForm.style.display = 'block';
            taskSection.style.display = 'block';
            calendarSection.style.display = 'none';

        } else if (currentView === 'calendario') {

            dashboard.style.display = 'none';
            taskForm.style.display = 'none';
            taskSection.style.display = 'none';
            calendarSection.style.display = 'block';

        } else {

            dashboard.style.display = 'none';
            taskForm.style.display = 'none';
            taskSection.style.display = 'block';
            calendarSection.style.display = 'none';

        }

        // Cambiar el título del listado
        const sectionTitle = taskSection.querySelector('h2');

        if (currentView === 'todas') {
            sectionTitle.textContent = 'Todas las actividades';
        } else if (currentView === 'pendientes') {
            sectionTitle.textContent = 'Actividades pendientes';
        } else if (currentView === 'completadas') {
            sectionTitle.textContent = 'Actividades completadas';
        }

        // Actualizar las actividades visibles
        render();

        // Dibujar el calendario cuando se seleccione esa vista
        if (currentView === 'calendario') {
            renderCalendar();
        }

        // Cerrar el menú lateral
        sidebar.classList.remove('open');

    });

}); // Aquí termina la navegación del menú


// ======================================
// CAMBIAR DE MES EN EL CALENDARIO
// ======================================

// Ir al mes anterior
prevMonth.addEventListener('click', () => {

    currentDate = new Date(
        currentDate.getFullYear(),
        currentDate.getMonth() - 1,
        1
    );

    renderCalendar();

});

// Ir al mes siguiente
nextMonth.addEventListener('click', () => {

    currentDate = new Date(
        currentDate.getFullYear(),
        currentDate.getMonth() + 1,
        1
    );

    renderCalendar();

});
