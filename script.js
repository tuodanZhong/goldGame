class TodoApp {
    constructor() {
        this.tasks = this.loadTasks();
        this.currentFilter = 'all';
        this.taskIdCounter = this.getNextId();
        this.sortBy = 'created';
        this.sortOrder = 'asc';

        this.initializeElements();
        this.bindEvents();
        this.renderTasks();
        this.updateStats();
    }

    initializeElements() {
        this.taskInput = document.getElementById('taskInput');
        this.addBtn = document.getElementById('addBtn');
        this.dueDateInput = document.getElementById('dueDateInput');
        this.prioritySelect = document.getElementById('prioritySelect');
        this.categorySelect = document.getElementById('categorySelect');
        this.taskList = document.getElementById('taskList');
        this.emptyState = document.getElementById('emptyState');
        this.totalTasks = document.getElementById('totalTasks');
        this.completedTasks = document.getElementById('completedTasks');
        this.filterBtns = document.querySelectorAll('.filter-btn');
        this.sortSelect = document.getElementById('sortSelect');
        this.sortOrderBtn = document.getElementById('sortOrderBtn');
    }

    bindEvents() {
        this.addBtn.addEventListener('click', () => this.addTask());
        this.taskInput.addEventListener('keypress', (e) => {
            if (e.key === 'Enter') this.addTask();
        });

        this.filterBtns.forEach(btn => {
            btn.addEventListener('click', (e) => this.setFilter(e.target.dataset.filter));
        });

        this.sortSelect.addEventListener('change', (e) => {
            this.sortBy = e.target.value;
            this.renderTasks();
        });

        this.sortOrderBtn.addEventListener('click', () => this.toggleSortOrder());

        this.taskInput.addEventListener('input', this.handleInputValidation.bind(this));
    }

    handleInputValidation() {
        const value = this.taskInput.value.trim();
        this.addBtn.disabled = value.length === 0;

        if (value.length === 0) {
            this.addBtn.style.opacity = '0.5';
        } else {
            this.addBtn.style.opacity = '1';
        }
    }

    addTask() {
        const taskText = this.taskInput.value.trim();

        if (taskText === '') {
            this.showError('请输入任务内容');
            return;
        }

        if (taskText.length > 100) {
            this.showError('任务内容不能超过100个字符');
            return;
        }

        const task = {
            id: this.taskIdCounter++,
            text: taskText,
            completed: false,
            createdAt: new Date().toISOString(),
            dueDate: this.dueDateInput.value || null,
            priority: this.prioritySelect.value,
            category: this.categorySelect.value
        };

        this.tasks.unshift(task);
        this.saveTasks();
        this.taskInput.value = '';
        this.dueDateInput.value = '';
        this.prioritySelect.value = 'normal';
        this.categorySelect.value = 'personal';
        this.handleInputValidation();
        this.renderTasks();
        this.updateStats();

        this.showSuccess('任务添加成功！');
    }

    toggleTask(id) {
        const task = this.tasks.find(task => task.id === id);
        if (task) {
            task.completed = !task.completed;
            task.completedAt = task.completed ? new Date().toISOString() : null;
            this.saveTasks();
            this.renderTasks();
            this.updateStats();
        }
    }

    deleteTask(id) {
        const taskElement = document.querySelector(`[data-id="${id}"]`);
        if (taskElement) {
            taskElement.classList.add('removing');

            setTimeout(() => {
                this.tasks = this.tasks.filter(task => task.id !== id);
                this.saveTasks();
                this.renderTasks();
                this.updateStats();
                this.showSuccess('任务已删除');
            }, 300);
        }
    }

    setFilter(filter) {
        this.currentFilter = filter;

        this.filterBtns.forEach(btn => {
            btn.classList.remove('active');
        });

        document.querySelector(`[data-filter="${filter}"]`).classList.add('active');
        this.renderTasks();
    }

    getFilteredTasks() {
        let filteredTasks;
        const now = new Date();

        switch (this.currentFilter) {
            case 'pending':
                filteredTasks = this.tasks.filter(task => !task.completed);
                break;
            case 'completed':
                filteredTasks = this.tasks.filter(task => task.completed);
                break;
            case 'overdue':
                filteredTasks = this.tasks.filter(task => {
                    if (!task.dueDate || task.completed) return false;
                    const dueDate = new Date(task.dueDate);
                    return dueDate < now;
                });
                break;
            default:
                filteredTasks = this.tasks;
        }

        return this.sortTasks(filteredTasks);
    }

    sortTasks(tasks) {
        return tasks.sort((a, b) => {
            let comparison = 0;

            switch (this.sortBy) {
                case 'created':
                    comparison = new Date(a.createdAt) - new Date(b.createdAt);
                    break;
                case 'dueDate':
                    if (!a.dueDate && !b.dueDate) comparison = 0;
                    else if (!a.dueDate) comparison = 1;
                    else if (!b.dueDate) comparison = -1;
                    else comparison = new Date(a.dueDate) - new Date(b.dueDate);
                    break;
                case 'priority':
                    const priorityOrder = { high: 3, normal: 2, low: 1 };
                    comparison = priorityOrder[b.priority] - priorityOrder[a.priority];
                    break;
                case 'category':
                    comparison = a.category.localeCompare(b.category);
                    break;
                case 'alphabetic':
                    comparison = a.text.localeCompare(b.text);
                    break;
                default:
                    comparison = 0;
            }

            return this.sortOrder === 'desc' ? -comparison : comparison;
        });
    }

    toggleSortOrder() {
        this.sortOrder = this.sortOrder === 'asc' ? 'desc' : 'asc';
        const icon = this.sortOrderBtn.querySelector('i');

        if (this.sortOrder === 'desc') {
            icon.className = 'fas fa-sort-amount-up';
            this.sortOrderBtn.classList.add('desc');
        } else {
            icon.className = 'fas fa-sort-amount-down';
            this.sortOrderBtn.classList.remove('desc');
        }

        this.renderTasks();
    }

    renderTasks() {
        const filteredTasks = this.getFilteredTasks();
        this.taskList.innerHTML = '';

        if (filteredTasks.length === 0) {
            this.showEmptyState();
            return;
        }

        this.hideEmptyState();

        filteredTasks.forEach(task => {
            const taskElement = this.createTaskElement(task);
            this.taskList.appendChild(taskElement);
        });
    }

    createTaskElement(task) {
        const li = document.createElement('li');
        li.className = `task-item ${task.completed ? 'completed' : ''}`;
        li.setAttribute('data-id', task.id);

        const createdTime = this.formatTime(new Date(task.createdAt));
        const dueDateInfo = this.getDueDateInfo(task.dueDate);
        const priorityInfo = this.getPriorityInfo(task.priority);
        const categoryInfo = this.getCategoryInfo(task.category);

        li.innerHTML = `
            <div class="task-main">
                <input type="checkbox"
                       class="task-checkbox"
                       ${task.completed ? 'checked' : ''}
                       onchange="todoApp.toggleTask(${task.id})">
                <div class="task-content">
                    <div class="task-text">${this.escapeHtml(task.text)}</div>
                    <div class="task-meta">
                        <div class="task-time">
                            <i class="fas fa-clock"></i>
                            创建于 ${createdTime}
                        </div>
                        ${dueDateInfo}
                        ${priorityInfo}
                        ${categoryInfo}
                    </div>
                </div>
                <div class="task-actions">
                    <button class="delete-btn" onclick="todoApp.deleteTask(${task.id})">
                        <i class="fas fa-trash"></i>
                    </button>
                </div>
            </div>
        `;

        return li;
    }

    escapeHtml(text) {
        const div = document.createElement('div');
        div.textContent = text;
        return div.innerHTML;
    }

    formatTime(date) {
        const now = new Date();
        const diffMs = now - date;
        const diffMins = Math.floor(diffMs / (1000 * 60));
        const diffHours = Math.floor(diffMs / (1000 * 60 * 60));
        const diffDays = Math.floor(diffMs / (1000 * 60 * 60 * 24));

        if (diffMins < 1) return '刚刚';
        if (diffMins < 60) return `${diffMins}分钟前`;
        if (diffHours < 24) return `${diffHours}小时前`;
        if (diffDays < 7) return `${diffDays}天前`;

        return date.toLocaleDateString('zh-CN', {
            year: 'numeric',
            month: 'short',
            day: 'numeric'
        });
    }

    getDueDateInfo(dueDate) {
        if (!dueDate) return '';

        const due = new Date(dueDate);
        const now = new Date();
        const diffMs = due - now;
        const diffDays = Math.ceil(diffMs / (1000 * 60 * 60 * 24));

        let className = 'normal';
        let text = due.toLocaleDateString('zh-CN', {
            month: 'short',
            day: 'numeric'
        });

        if (diffDays < 0) {
            className = 'overdue';
            text = `过期 ${Math.abs(diffDays)} 天`;
        } else if (diffDays <= 1) {
            className = 'due-soon';
            text = diffDays === 0 ? '今天到期' : '明天到期';
        }

        return `
            <div class="task-due-date ${className}">
                <i class="fas fa-calendar"></i>
                ${text}
            </div>
        `;
    }

    getPriorityInfo(priority) {
        const priorityNames = {
            high: '高优先级',
            normal: '普通',
            low: '低优先级'
        };

        const priorityIcons = {
            high: 'fa-exclamation',
            normal: 'fa-minus',
            low: 'fa-angle-down'
        };

        return `
            <div class="task-priority ${priority}">
                <i class="fas ${priorityIcons[priority]}"></i>
                ${priorityNames[priority]}
            </div>
        `;
    }

    getCategoryInfo(category) {
        const categoryNames = {
            personal: '个人',
            work: '工作',
            study: '学习',
            life: '生活',
            other: '其他'
        };

        const categoryIcons = {
            personal: 'fa-user',
            work: 'fa-briefcase',
            study: 'fa-book',
            life: 'fa-home',
            other: 'fa-tag'
        };

        return `
            <div class="task-category ${category}">
                <i class="fas ${categoryIcons[category]}"></i>
                ${categoryNames[category]}
            </div>
        `;
    }

    updateStats() {
        const total = this.tasks.length;
        const completed = this.tasks.filter(task => task.completed).length;

        this.totalTasks.textContent = total;
        this.completedTasks.textContent = completed;
    }

    showEmptyState() {
        this.emptyState.classList.add('show');
    }

    hideEmptyState() {
        this.emptyState.classList.remove('show');
    }

    showSuccess(message) {
        this.showNotification(message, 'success');
    }

    showError(message) {
        this.showNotification(message, 'error');
    }

    showNotification(message, type) {
        const notification = document.createElement('div');
        notification.className = `notification ${type}`;
        notification.textContent = message;

        Object.assign(notification.style, {
            position: 'fixed',
            top: '20px',
            right: '20px',
            padding: '12px 20px',
            borderRadius: '8px',
            color: 'white',
            fontWeight: '500',
            zIndex: '1000',
            animation: 'slideInRight 0.3s ease',
            backgroundColor: type === 'success' ? '#10b981' : '#ef4444'
        });

        document.body.appendChild(notification);

        setTimeout(() => {
            notification.style.animation = 'slideOutRight 0.3s ease forwards';
            setTimeout(() => {
                document.body.removeChild(notification);
            }, 300);
        }, 3000);
    }

    saveTasks() {
        try {
            localStorage.setItem('todoTasks', JSON.stringify(this.tasks));
            localStorage.setItem('taskIdCounter', this.taskIdCounter.toString());
        } catch (error) {
            console.error('保存任务失败:', error);
            this.showError('保存失败，请检查浏览器存储');
        }
    }

    loadTasks() {
        try {
            const saved = localStorage.getItem('todoTasks');
            return saved ? JSON.parse(saved) : [];
        } catch (error) {
            console.error('加载任务失败:', error);
            return [];
        }
    }

    getNextId() {
        try {
            const saved = localStorage.getItem('taskIdCounter');
            return saved ? parseInt(saved) : 1;
        } catch (error) {
            console.error('获取ID失败:', error);
            return 1;
        }
    }

    clearCompleted() {
        this.tasks = this.tasks.filter(task => !task.completed);
        this.saveTasks();
        this.renderTasks();
        this.updateStats();
        this.showSuccess('已清除所有已完成任务');
    }

    clearAll() {
        if (confirm('确定要删除所有任务吗？此操作无法撤销。')) {
            this.tasks = [];
            this.saveTasks();
            this.renderTasks();
            this.updateStats();
            this.showSuccess('所有任务已清空');
        }
    }
}

// 添加动画样式
const style = document.createElement('style');
style.textContent = `
    @keyframes slideInRight {
        from { transform: translateX(100%); opacity: 0; }
        to { transform: translateX(0); opacity: 1; }
    }

    @keyframes slideOutRight {
        to { transform: translateX(100%); opacity: 0; }
    }
`;
document.head.appendChild(style);

// 初始化应用
const todoApp = new TodoApp();

// 键盘快捷键支持
document.addEventListener('keydown', (e) => {
    if (e.ctrlKey || e.metaKey) {
        switch (e.key) {
            case 'Enter':
                e.preventDefault();
                todoApp.taskInput.focus();
                break;
        }
    }
});

// 页面可见性变化时保存数据
document.addEventListener('visibilitychange', () => {
    if (document.hidden) {
        todoApp.saveTasks();
    }
});

// 页面卸载前保存数据
window.addEventListener('beforeunload', () => {
    todoApp.saveTasks();
});