// Gerenciar usuários armazenados no localStorage
const users = JSON.parse(localStorage.getItem('users')) || [];

// Variáveis globais
let editingTaskId = null;
let currentFilter = 'todas';

// Alternar entre formulários
function toggleForms() {
    const loginForm = document.getElementById('loginForm');
    const signupForm = document.getElementById('signupForm');
    
    loginForm.classList.toggle('hidden');
    signupForm.classList.toggle('hidden');
}

// Validar email
function isValidEmail(email) {
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    return emailRegex.test(email);
}

// Gerenciar cadastro
function handleSignup(event) {
    event.preventDefault();
    
    const name = document.getElementById('signupName').value.trim();
    const email = document.getElementById('signupEmail').value.trim();
    const password = document.getElementById('signupPassword').value;
    const confirmPassword = document.getElementById('signupConfirm').value;
    
    // Validações
    if (!name) {
        alert('Por favor, insira seu nome.');
        return;
    }
    
    if (!isValidEmail(email)) {
        alert('Por favor, insira um email válido.');
        return;
    }
    
    if (password.length < 6) {
        alert('A senha deve ter pelo menos 6 caracteres.');
        return;
    }
    
    if (password !== confirmPassword) {
        alert('As senhas não conferem.');
        return;
    }
    
    // Verificar se email já existe
    if (users.some(user => user.email === email)) {
        alert('Este email já está cadastrado.');
        return;
    }
    
    // Adicionar novo usuário
    users.push({
        name: name,
        email: email,
        password: password // Em produção, usar hash!
    });
    
    localStorage.setItem('users', JSON.stringify(users));
    
    alert('Cadastro realizado com sucesso! Faça login agora.');
    
    // Limpar formulário e voltar ao login
    document.getElementById('signupForm').reset();
    toggleForms();
}

// Gerenciar login
function handleLogin(event) {
    event.preventDefault();
    
    const email = document.getElementById('loginEmail').value.trim();
    const password = document.getElementById('loginPassword').value;
    
    // Buscar usuário
    const user = users.find(u => u.email === email && u.password === password);
    
    if (!user) {
        alert('Email ou senha incorretos.');
        return;
    }
    
    // Login bem-sucedido
    localStorage.setItem('currentUser', JSON.stringify(user));
    showDashboard(user.name, user.email);
    
    // Limpar formulário
    document.getElementById('loginForm').reset();
}

// Exibir dashboard
function showDashboard(name, email) {
    document.getElementById('loginForm').classList.add('hidden');
    document.getElementById('signupForm').classList.add('hidden');
    
    const dashboard = document.getElementById('dashboard');
    const welcomeMessage = document.getElementById('welcomeMessage');
    
    welcomeMessage.textContent = `Bem-vindo, ${name}!`;
    dashboard.classList.remove('hidden');
    
    loadTasks();
}

// ===== GERENCIADOR DE TAREFAS =====

// Obter tarefas do usuário atual
function getCurrentUserTasks() {
    const currentUser = JSON.parse(localStorage.getItem('currentUser'));
    if (!currentUser) return [];
    
    const allTasks = JSON.parse(localStorage.getItem('tasks')) || {};
    return allTasks[currentUser.email] || [];
}

// Salvar tarefas do usuário
function saveUserTasks(tasks) {
    const currentUser = JSON.parse(localStorage.getItem('currentUser'));
    if (!currentUser) return;
    
    const allTasks = JSON.parse(localStorage.getItem('tasks')) || {};
    allTasks[currentUser.email] = tasks;
    localStorage.setItem('tasks', JSON.stringify(allTasks));
}

// Criar tarefa
function addTask() {
    const input = document.getElementById('taskInput');
    const priority = document.getElementById('taskPriority').value;
    const taskText = input.value.trim();
    
    if (!taskText) {
        alert('Digite uma tarefa!');
        return;
    }
    
    const tasks = getCurrentUserTasks();
    const newTask = {
        id: Date.now(),
        text: taskText,
        priority: priority,
        description: '',
        completed: false,
        realizadoPor: '',
        createdAt: new Date().toLocaleDateString('pt-BR'),
        updatedAt: new Date().toLocaleDateString('pt-BR')
    };
    
    tasks.push(newTask);
    saveUserTasks(tasks);
    input.value = '';
    document.getElementById('taskPriority').value = 'baixa';
    loadTasks();
}

// Carregar e exibir tarefas com filtro
function loadTasks() {
    const tasks = getCurrentUserTasks();
    const tasksList = document.getElementById('tasksList');
    
    // Atualizar estatísticas
    updateStats(tasks);
    
    // Filtrar tarefas
    let filteredTasks = tasks;
    if (currentFilter === 'pendentes') {
        filteredTasks = tasks.filter(t => !t.completed);
    } else if (currentFilter === 'concluidas') {
        filteredTasks = tasks.filter(t => t.completed);
    } else if (currentFilter === 'alta' || currentFilter === 'média' || currentFilter === 'baixa') {
        filteredTasks = tasks.filter(t => t.priority === currentFilter);
    }
    
    if (filteredTasks.length === 0) {
        tasksList.innerHTML = '<p class="no-tasks">Nenhuma tarefa encontrada com este filtro.</p>';
        return;
    }
    
    // Ordenar por prioridade (alta > média > baixa)
    const priorityOrder = { alta: 1, média: 2, baixa: 3 };
    filteredTasks.sort((a, b) => priorityOrder[a.priority] - priorityOrder[b.priority]);
    
    tasksList.innerHTML = filteredTasks.map(task => `
        <div class="task-item ${task.completed ? 'completed' : ''} ${task.priority}">
            <input 
                type="checkbox" 
                class="task-checkbox" 
                ${task.completed ? 'checked' : ''}
                onchange="toggleTask(${task.id})"
            >
            <div class="task-content">
                <span class="task-text">${escapeHtml(task.text)}</span>
                <div class="task-info">
                    <span class="task-date">Criada em: ${task.createdAt}</span>
                    <span class="task-priority priority-${task.priority}">${task.priority.toUpperCase()}</span>
                    <span class="task-status ${task.completed ? 'status-completed' : 'status-pending'}">
                        ${task.completed ? '✓ Concluída' : '⏱ Pendente'}
                    </span>
                </div>
                ${task.realizadoPor ? `<div class="task-performed">👤 Realizado por: <strong>${escapeHtml(task.realizadoPor)}</strong></div>` : ''}
                ${task.description ? `<div class="task-description">${escapeHtml(task.description)}</div>` : ''}
            </div>
            <div class="task-actions">
                ${!task.completed ? `<button class="task-btn complete-btn" onclick="completeTask(${task.id})">Concluir</button>` : `<button class="task-btn pending-btn" onclick="pendingTask(${task.id})">Pendente</button>`}
                <button class="task-btn edit-btn" onclick="openEditModal(${task.id})">Editar</button>
                <button class="task-btn delete-btn" onclick="deleteTask(${task.id})">Excluir</button>
            </div>
        </div>
    `).join('');
}

// Atualizar estatísticas
function updateStats(tasks) {
    const totalTasks = tasks.length;
    const completedTasks = tasks.filter(t => t.completed).length;
    const pendingTasks = totalTasks - completedTasks;
    
    document.getElementById('totalTasks').textContent = totalTasks;
    document.getElementById('completedTasks').textContent = completedTasks;
    document.getElementById('pendingTasks').textContent = pendingTasks;
}

// Marcar tarefa como concluída
function completeTask(id) {
    const tasks = getCurrentUserTasks();
    const currentUser = JSON.parse(localStorage.getItem('currentUser'));
    const task = tasks.find(t => t.id === id);
    
    if (task) {
        task.completed = true;
        task.realizadoPor = currentUser.name;
        task.updatedAt = new Date().toLocaleDateString('pt-BR');
        saveUserTasks(tasks);
        loadTasks();
    }
}

// Marcar tarefa como pendente
function pendingTask(id) {
    const tasks = getCurrentUserTasks();
    const task = tasks.find(t => t.id === id);
    
    if (task) {
        task.completed = false;
        task.realizadoPor = '';
        task.updatedAt = new Date().toLocaleDateString('pt-BR');
        saveUserTasks(tasks);
        loadTasks();
    }
}

// Abrir modal de edição
function openEditModal(id) {
    const tasks = getCurrentUserTasks();
    const task = tasks.find(t => t.id === id);
    
    if (!task) return;
    
    editingTaskId = id;
    document.getElementById('editTaskInput').value = task.text;
    document.getElementById('editTaskPriority').value = task.priority;
    document.getElementById('editTaskDescription').value = task.description || '';
    document.getElementById('editTaskRealizadoPor').value = task.realizadoPor || '';
    document.getElementById('editModal').classList.add('show');
}

// Fechar modal
function closeEditModal() {
    document.getElementById('editModal').classList.remove('show');
    editingTaskId = null;
}

// Salvar edição
function saveEditTask() {
    if (editingTaskId === null) return;
    
    const newText = document.getElementById('editTaskInput').value.trim();
    const newPriority = document.getElementById('editTaskPriority').value;
    const newDescription = document.getElementById('editTaskDescription').value.trim();
    const newRealizadoPor = document.getElementById('editTaskRealizadoPor').value.trim();
    
    if (!newText) {
        alert('Digite o conteúdo da tarefa!');
        return;
    }
    
    const tasks = getCurrentUserTasks();
    const task = tasks.find(t => t.id === editingTaskId);
    
    if (task) {
        task.text = newText;
        task.priority = newPriority;
        task.description = newDescription;
        task.realizadoPor = newRealizadoPor;
        task.updatedAt = new Date().toLocaleDateString('pt-BR');
        saveUserTasks(tasks);
        loadTasks();
        closeEditModal();
    }
}

// Excluir tarefa
function deleteTask(id) {
    if (!confirm('Tem certeza que deseja excluir esta tarefa?')) return;
    
    let tasks = getCurrentUserTasks();
    tasks = tasks.filter(t => t.id !== id);
    saveUserTasks(tasks);
    loadTasks();
}

// Filtrar tarefas
function filterTasks(filter) {
    currentFilter = filter;
    
    // Atualizar botões de filtro
    document.querySelectorAll('.filter-btn').forEach(btn => {
        btn.classList.remove('active');
    });
    event.target.classList.add('active');
    
    loadTasks();
}

// Escapar HTML para segurança
function escapeHtml(text) {
    const div = document.createElement('div');
    div.textContent = text;
    return div.innerHTML;
}

// Fazer logout
function logout() {
    localStorage.removeItem('currentUser');
    
    document.getElementById('dashboard').classList.add('hidden');
    document.getElementById('loginForm').classList.remove('hidden');
    document.getElementById('loginForm').reset();
}

// Verificar se há usuário logado ao carregar a página
window.addEventListener('DOMContentLoaded', () => {
    const currentUser = JSON.parse(localStorage.getItem('currentUser'));
    
    if (currentUser) {
        showDashboard(currentUser.name, currentUser.email);
    }
});
