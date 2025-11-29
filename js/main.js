class TodoApp {
    constructor() {
        this.tasks = JSON.parse(localStorage.getItem('tasks')) || [];
        this.currentFilter = 'all';
        this.currentSort = 'newest';
        this.currentTheme = localStorage.getItem('theme') || 'light';
        this.currentSection = 'tasks';
        
        this.initializeApp();
    }

    initializeApp() {
        this.cacheDOMElements();
        this.bindEventListeners();
        this.applyThemeSettings();
        this.showActiveSection(this.currentSection);
        this.renderTasks();
    }

    cacheDOMElements() {
        // Navigation Elements
        this.navToggle = document.getElementById('navToggle');
        this.mainNav = document.getElementById('mainNav');
        this.navLinks = document.querySelectorAll('.nav-link');
        this.contentSections = document.querySelectorAll('.content-section');
        
        // Theme Elements
        this.themeToggle = document.getElementById('themeToggle');
        this.themeToggleSettings = document.getElementById('themeToggleSettings');
        
        // Task Elements
        this.taskForm = document.getElementById('taskForm');
        this.taskInput = document.getElementById('taskInput');
        this.prioritySelect = document.getElementById('prioritySelect');
        this.categorySelect = document.getElementById('categorySelect');
        this.tasksGrid = document.getElementById('tasksGrid');
        this.emptyState = document.getElementById('emptyState');
        this.totalTasksCount = document.getElementById('totalTasksCount');
        this.completedTasksCount = document.getElementById('completedTasksCount');
        
        // Filter Elements
        this.filterButtons = document.querySelectorAll('.filter-btn');
        this.sortSelect = document.getElementById('sortSelect');
        
        // Settings Elements
        this.autoSave = document.getElementById('autoSave');
        this.confirmDelete = document.getElementById('confirmDelete');
        this.exportDataBtn = document.getElementById('exportData');
        this.importDataBtn = document.getElementById('importData');
        this.clearDataBtn = document.getElementById('clearData');
    }

    bindEventListeners() {
        // Navigation Events
        this.navToggle.addEventListener('click', () => this.toggleNavigation());
        this.navLinks.forEach(link => {
            link.addEventListener('click', (e) => {
                e.preventDefault();
                const section = e.target.closest('.nav-link').dataset.section;
                this.showActiveSection(section);
            });
        });

        // Theme Events
        this.themeToggle.addEventListener('change', () => this.toggleTheme());
        this.themeToggleSettings.addEventListener('change', () => this.toggleTheme());

        // Task Events
        this.taskForm.addEventListener('submit', (e) => this.handleAddTask(e));
        
        // Filter Events
        this.filterButtons.forEach(btn => {
            btn.addEventListener('click', (e) => {
                const filter = e.target.dataset.filter;
                this.applyFilter(filter);
            });
        });
        this.sortSelect.addEventListener('change', (e) => {
            this.applySort(e.target.value);
        });

        // Settings Events
        this.exportDataBtn.addEventListener('click', () => this.exportTaskData());
        this.importDataBtn.addEventListener('click', () => this.importTaskData());
        this.clearDataBtn.addEventListener('click', () => this.clearAllData());

        // Close navigation when clicking outside
        document.addEventListener('click', (e) => this.closeNavigation(e));
        
        // Handle window resize
        window.addEventListener('resize', () => this.handleWindowResize());
    }

    // Navigation Methods
    toggleNavigation() {
        this.mainNav.classList.toggle('active');
    }

    closeNavigation(e) {
        if (!this.mainNav.contains(e.target) && !this.navToggle.contains(e.target)) {
            this.mainNav.classList.remove('active');
        }
    }

    handleWindowResize() {
        if (window.innerWidth > 768) {
            this.mainNav.classList.remove('active');
        }
    }

    showActiveSection(section) {
        // Update navigation
        this.navLinks.forEach(link => link.classList.remove('active'));
        const activeNavLink = document.querySelector(`[data-section="${section}"]`);
        if (activeNavLink) activeNavLink.classList.add('active');

        // Update content sections
        this.contentSections.forEach(section => section.classList.remove('active'));
        const activeContentSection = document.getElementById(`${section}Section`);
        if (activeContentSection) activeContentSection.classList.add('active');

        this.currentSection = section;

        // Close navigation on mobile
        if (window.innerWidth <= 768) {
            this.mainNav.classList.remove('active');
        }
    }

    // Theme Methods
    applyThemeSettings() {
        const isDarkTheme = this.currentTheme === 'dark';
        this.themeToggle.checked = isDarkTheme;
        this.themeToggleSettings.checked = isDarkTheme;
        document.documentElement.setAttribute('data-theme', this.currentTheme);
    }

    toggleTheme() {
        this.currentTheme = this.themeToggle.checked ? 'dark' : 'light';
        this.themeToggleSettings.checked = this.themeToggle.checked;
        document.documentElement.setAttribute('data-theme', this.currentTheme);
        localStorage.setItem('theme', this.currentTheme);
    }

    // Task Methods
    handleAddTask(e) {
        e.preventDefault();
        
        const taskText = this.taskInput.value.trim();
        const taskPriority = this.prioritySelect.value;
        const taskCategory = this.categorySelect.value;
        
        if (!taskText) {
            this.showNotification('Please enter task text', 'error');
            return;
        }

        const newTask = {
            id: Date.now(),
            text: taskText,
            priority: taskPriority,
            category: taskCategory,
            completed: false,
            createdAt: new Date().toISOString()
        };

        this.tasks.unshift(newTask);
        this.saveTasksToStorage();
        this.renderTasks();
        this.taskForm.reset();
        this.taskInput.focus();
        
        this.showNotification('Task added successfully', 'success');
    }

    deleteTask(taskId) {
        const shouldProceedWithDelete = this.confirmDelete?.checked ? 
            confirm('Are you sure you want to delete this task?') : true;
        
        if (!shouldProceedWithDelete) return;

        const taskElement = document.querySelector(`[data-task-id="${taskId}"]`);
        if (taskElement) {
            taskElement.style.animation = 'fadeOut 0.3s ease forwards';
            setTimeout(() => {
                this.tasks = this.tasks.filter(task => task.id !== taskId);
                this.saveTasksToStorage();
                this.renderTasks();
                this.showNotification('Task deleted', 'success');
            }, 300);
        }
    }

    toggleTaskCompletion(taskId) {
        this.tasks = this.tasks.map(task => 
            task.id === taskId ? { ...task, completed: !task.completed } : task
        );
        this.saveTasksToStorage();
        this.renderTasks();
        
        const task = this.tasks.find(t => t.id === taskId);
        const message = task.completed ? 'Task completed' : 'Task reopened';
        this.showNotification(message, 'success');
    }

    editTask(taskId, newText) {
        if (newText.trim()) {
            this.tasks = this.tasks.map(task => 
                task.id === taskId ? { ...task, text: newText.trim() } : task
            );
            this.saveTasksToStorage();
            this.renderTasks();
            this.showNotification('Task updated', 'success');
        }
    }

    startTaskEdit(task, taskElement) {
        const taskTextElement = taskElement.querySelector('.task-content-text');
        const currentText = task.text;
        
        taskTextElement.innerHTML = `
            <input type="text" class="edit-input" value="${this.escapeHtml(currentText)}">
            <div class="edit-actions">
                <button class="btn btn-primary save-edit">Save</button>
                <button class="btn btn-outline cancel-edit">Cancel</button>
            </div>
        `;
        
        const inputField = taskTextElement.querySelector('.edit-input');
        const saveButton = taskTextElement.querySelector('.save-edit');
        const cancelButton = taskTextElement.querySelector('.cancel-edit');
        
        inputField.focus();
        inputField.select();
        
        const saveEdit = () => this.editTask(task.id, inputField.value);
        const cancelEdit = () => this.renderTasks();
        
        saveButton.addEventListener('click', saveEdit);
        cancelButton.addEventListener('click', cancelEdit);
        inputField.addEventListener('keypress', (e) => e.key === 'Enter' && saveEdit());
        inputField.addEventListener('keydown', (e) => e.key === 'Escape' && cancelEdit());
    }

    // Filter & Sort Methods
    applyFilter(filterType) {
        this.currentFilter = filterType;
        this.filterButtons.forEach(btn => btn.classList.remove('active'));
        document.querySelector(`[data-filter="${filterType}"]`).classList.add('active');
        this.renderTasks();
    }

    applySort(sortType) {
        this.currentSort = sortType;
        this.renderTasks();
    }

    getFilteredTasks() {
        let filteredTasks = [...this.tasks];

        // Apply filter
        switch (this.currentFilter) {
            case 'completed':
                filteredTasks = filteredTasks.filter(task => task.completed);
                break;
            case 'pending':
                filteredTasks = filteredTasks.filter(task => !task.completed);
                break;
        }

        // Apply sort
        switch (this.currentSort) {
            case 'newest':
                filteredTasks.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
                break;
            case 'oldest':
                filteredTasks.sort((a, b) => new Date(a.createdAt) - new Date(b.createdAt));
                break;
            case 'priority':
                const priorityValues = { high: 3, medium: 2, low: 1 };
                filteredTasks.sort((a, b) => priorityValues[b.priority] - priorityValues[a.priority]);
                break;
        }

        return filteredTasks;
    }

    // Render Methods
    renderTasks() {
        const tasksToShow = this.getFilteredTasks();
        this.renderTaskCards(tasksToShow);
        this.updateTaskCounters();
        this.toggleEmptyState(tasksToShow.length === 0);
    }

    renderTaskCards(tasks) {
        this.tasksGrid.innerHTML = '';
        
        tasks.forEach(task => {
            const taskCard = this.createTaskCard(task);
            this.tasksGrid.appendChild(taskCard);
        });
    }

    createTaskCard(task) {
        const taskCard = document.createElement('div');
        taskCard.className = `task-card ${task.completed ? 'completed' : ''} priority-${task.priority}`;
        taskCard.dataset.taskId = task.id;

        taskCard.innerHTML = `
            <div class="task-content">
                <div class="task-content-text">${this.escapeHtml(task.text)}</div>
                <div class="task-meta">
                    <span class="task-category ${task.category}">
                        ${this.getCategoryLabel(task.category)}
                    </span>
                    <span class="task-priority ${task.priority}">
                        ${this.getPriorityLabel(task.priority)}
                    </span>
                </div>
            </div>
            <div class="task-actions">
                <button class="task-action-btn complete-btn" title="${task.completed ? 'Mark as pending' : 'Mark as completed'}">
                    <i class="fas fa-${task.completed ? 'undo' : 'check'}"></i>
                </button>
                <button class="task-action-btn edit-btn" title="Edit task">
                    <i class="fas fa-edit"></i>
                </button>
                <button class="task-action-btn delete-btn" title="Delete task">
                    <i class="fas fa-trash"></i>
                </button>
            </div>
        `;

        // Bind event listeners
        taskCard.querySelector('.complete-btn').addEventListener('click', 
            () => this.toggleTaskCompletion(task.id));
        taskCard.querySelector('.edit-btn').addEventListener('click', 
            () => this.startTaskEdit(task, taskCard));
        taskCard.querySelector('.delete-btn').addEventListener('click', 
            () => this.deleteTask(task.id));

        return taskCard;
    }

    updateTaskCounters() {
        const totalTasks = this.tasks.length;
        const completedTasks = this.tasks.filter(task => task.completed).length;
        
        this.totalTasksCount.textContent = totalTasks;
        this.completedTasksCount.textContent = completedTasks;
    }

    toggleEmptyState(showEmpty) {
        if (showEmpty) {
            this.emptyState.classList.add('show');
        } else {
            this.emptyState.classList.remove('show');
        }
    }

    // Data Management
    saveTasksToStorage() {
        localStorage.setItem('tasks', JSON.stringify(this.tasks));
    }

    exportTaskData() {
        const exportData = {
            tasks: this.tasks,
            exportDate: new Date().toISOString(),
            version: '1.0.0'
        };
        
        const dataBlob = new Blob([JSON.stringify(exportData, null, 2)], { type: 'application/json' });
        const dataUrl = URL.createObjectURL(dataBlob);
        const downloadLink = document.createElement('a');
        downloadLink.href = dataUrl;
        downloadLink.download = `todo-backup-${new Date().toISOString().split('T')[0]}.json`;
        document.body.appendChild(downloadLink);
        downloadLink.click();
        document.body.removeChild(downloadLink);
        URL.revokeObjectURL(dataUrl);
        
        this.showNotification('Data exported successfully', 'success');
    }

    importTaskData() {
        const fileInput = document.createElement('input');
        fileInput.type = 'file';
        fileInput.accept = '.json';
        
        fileInput.onchange = (e) => {
            const selectedFile = e.target.files[0];
            const fileReader = new FileReader();
            
            fileReader.onload = (event) => {
                try {
                    const importedData = JSON.parse(event.target.result);
                    if (importedData.tasks) {
                        this.tasks = importedData.tasks;
                        this.saveTasksToStorage();
                        this.renderTasks();
                        this.showNotification('Data imported successfully', 'success');
                    }
                } catch (error) {
                    this.showNotification('Error importing data', 'error');
                }
            };
            
            fileReader.readAsText(selectedFile);
        };
        
        fileInput.click();
    }

    clearAllData() {
        if (confirm('Are you sure you want to delete all data? This action cannot be undone.')) {
            this.tasks = [];
            this.saveTasksToStorage();
            this.renderTasks();
            this.showNotification('All data cleared', 'success');
        }
    }

    // Utility Methods
    showNotification(message, type) {
        // Remove existing notifications
        document.querySelectorAll('.notification').forEach(notification => notification.remove());

        const notificationElement = document.createElement('div');
        notificationElement.className = `notification ${type}`;
        notificationElement.innerHTML = `
            <i class="fas fa-${type === 'success' ? 'check' : 'exclamation-triangle'}"></i>
            ${message}
        `;

        document.body.appendChild(notificationElement);

        setTimeout(() => {
            notificationElement.classList.add('slide-up');
            setTimeout(() => notificationElement.remove(), 300);
        }, 3000);
    }

    escapeHtml(text) {
        const div = document.createElement('div');
        div.textContent = text;
        return div.innerHTML;
    }

    getCategoryLabel(category) {
        const categoryLabels = {
            personal: 'Personal',
            work: 'Work',
            shopping: 'Shopping',
            health: 'Health'
        };
        return categoryLabels[category] || category;
    }

    getPriorityLabel(priority) {
        const priorityLabels = {
            low: 'Low',
            medium: 'Medium',
            high: 'High'
        };
        return priorityLabels[priority] || priority;
    }
}

// Initialize the application when DOM is fully loaded
document.addEventListener('DOMContentLoaded', () => {
    new TodoApp();
});

// Add fadeOut animation for task removal
const fadeOutStyle = document.createElement('style');
fadeOutStyle.textContent = `
    @keyframes fadeOut {
        to {
            opacity: 0;
            transform: scale(0.8);
        }
    }
`;
document.head.appendChild(fadeOutStyle);
