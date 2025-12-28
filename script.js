const taskList = document.getElementById('taskList');
const modalOverlay = document.getElementById('modalOverlay');
const focusOverlay = document.getElementById('focusOverlay');
const historyModalOverlay = document.getElementById('historyModalOverlay');
const historyList = document.getElementById('historyList');
const taskInput = document.getElementById('taskInput');
const priorityInput = document.getElementById('priorityInput');
const deadlineInput = document.getElementById('deadlineInput');

document.addEventListener('DOMContentLoaded', loadTasks);

function openModal() {
    modalOverlay.classList.add('active');
    taskInput.focus();
}

function closeModal() {
    modalOverlay.classList.remove('active');
    taskInput.value = '';
    priorityInput.value = 'medium';
    deadlineInput.value = '';
}

function openHistory() {
    renderHistory();
    historyModalOverlay.classList.add('active');
}

function closeHistory() {
    historyModalOverlay.classList.remove('active');
}

function addTask() {
    const text = taskInput.value.trim();
    const priority = priorityInput.value;
    const deadline = deadlineInput.value;

    if (text === "") return alert("Please enter a mission objective!");

    const taskObj = {
        id: Date.now(),
        text: text,
        priority: priority,
        deadline: deadline,
        completed: false
    };

    saveTaskToLocal(taskObj);
    renderTask(taskObj);
    closeModal();
}

function renderTask(task) {
    const li = document.createElement('li');
    li.classList.add('task-item');
    li.dataset.id = task.id;
    
    if (task.priority === 'high') li.style.borderLeftColor = 'var(--priority-high)';
    else if (task.priority === 'medium') li.style.borderLeftColor = 'var(--priority-medium)';
    else li.style.borderLeftColor = 'var(--priority-low)';

    if (task.completed) li.classList.add('completed');

    let dateDisplay = "No Deadline";
    if (task.deadline) {
        const date = new Date(task.deadline);
        dateDisplay = "Due: " + date.toLocaleString([], { month: 'short', day: 'numeric', hour: '2-digit', minute:'2-digit'});
    }

    li.innerHTML = `
        <div class="task-info">
            <span class="task-title">${task.text}</span>
            <div class="task-meta">
                <span class="priority-badge" style="color:${getPriorityColor(task.priority)}">${task.priority}</span>
                <span><i class="far fa-clock"></i> ${dateDisplay}</span>
            </div>
        </div>
        <div class="actions">
            <button onclick="toggleComplete(${task.id})"><i class="fas fa-check"></i></button>
            <button onclick="deleteTask(${task.id})"><i class="fas fa-trash"></i></button>
        </div>
    `;

    taskList.prepend(li);
}

function getPriorityColor(p) {
    if(p === 'high') return 'var(--priority-high)';
    if(p === 'medium') return 'var(--priority-medium)';
    return 'var(--priority-low)';
}

function toggleComplete(id) {
    let tasks = getTasks();
    tasks = tasks.map(t => {
        if (t.id === id) t.completed = !t.completed;
        return t;
    });
    localStorage.setItem('tasks', JSON.stringify(tasks));
    refreshList();
    checkAllCompleted(tasks);
}

function checkAllCompleted(tasks) {
    if (tasks.length > 0 && tasks.every(t => t.completed)) {
        setTimeout(() => {
            if(confirm("All tasks completed. Move to History?")) {
                moveToHistory(tasks);
            }
        }, 300);
    }
}

function moveToHistory(tasks) {
    let history = getHistory();
    history = [...history, ...tasks];
    localStorage.setItem('taskHistory', JSON.stringify(history));
    localStorage.setItem('tasks', JSON.stringify([]));
    refreshList();
}

function deleteTask(id) {
    let tasks = getTasks();
    tasks = tasks.filter(t => t.id !== id);
    localStorage.setItem('tasks', JSON.stringify(tasks));
    refreshList();
}

function refreshList() {
    taskList.innerHTML = '';
    loadTasks();
}

function saveTaskToLocal(task) {
    let tasks = getTasks();
    tasks.push(task);
    localStorage.setItem('tasks', JSON.stringify(tasks));
}

function getTasks() {
    return localStorage.getItem('tasks') ? JSON.parse(localStorage.getItem('tasks')) : [];
}

function getHistory() {
    return localStorage.getItem('taskHistory') ? JSON.parse(localStorage.getItem('taskHistory')) : [];
}

function loadTasks() {
    const tasks = getTasks();
    tasks.forEach(task => renderTask(task));
}

function renderHistory() {
    const history = getHistory();
    historyList.innerHTML = '';
    
    if(history.length === 0) {
        historyList.innerHTML = '<li class="history-item">No history found.</li>';
        return;
    }

    history.forEach(h => {
        const li = document.createElement('li');
        li.className = 'history-item';
        li.textContent = `${h.text} - (Done)`;
        historyList.appendChild(li);
    });
}

function clearHistory() {
    if(confirm("Clear all history?")) {
        localStorage.setItem('taskHistory', JSON.stringify([]));
        renderHistory();
    }
}

let focusInterval;

function enterFocusMode() {
    const tasks = getTasks();
    
    const pendingTasks = tasks.filter(t => !t.completed).sort((a, b) => {
        const priorities = { 'high': 3, 'medium': 2, 'low': 1 };
        return priorities[b.priority] - priorities[a.priority];
    });

    if (pendingTasks.length === 0) return alert("No pending tasks to focus on!");

    const currentTask = pendingTasks[0]; 

    document.querySelector('#focusTaskDisplay h3').innerText = currentTask.text;
    document.querySelector('.btn-check').setAttribute('onclick', `completeFocusTask(${currentTask.id})`);
    
    if (currentTask.deadline) {
        startCountdown(new Date(currentTask.deadline));
    } else {
        document.getElementById('countdown').innerText = "No Deadline Set";
    }

    focusOverlay.classList.add('active');
}

function exitFocusMode() {
    focusOverlay.classList.remove('active');
    clearInterval(focusInterval);
}

function completeFocusTask(id) {
    if(id) toggleComplete(id);
    exitFocusMode();
}

function startCountdown(endTime) {
    clearInterval(focusInterval);
    function update() {
        const now = new Date();
        const diff = endTime - now;

        if (diff <= 0) {
            document.getElementById('countdown').innerText = "OVERDUE!";
            clearInterval(focusInterval);
            return;
        }

        const hours = Math.floor(diff / (1000 * 60 * 60));
        const minutes = Math.floor((diff % (1000 * 60 * 60)) / (1000 * 60));
        const seconds = Math.floor((diff % (1000 * 60)) / 1000);

        document.getElementById('countdown').innerText = 
            `Time Left: ${hours}h ${minutes}m ${seconds}s`;
    }
    update();
    focusInterval = setInterval(update, 1000);
}