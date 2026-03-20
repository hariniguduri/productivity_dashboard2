class ProductivityDashboard {
    constructor() {
        this.tasks = JSON.parse(localStorage.getItem('tasks')) || [];
        this.expenses = JSON.parse(localStorage.getItem('expenses')) || [];
        this.timer = {
            isRunning: false,
            startTime: 0,
            elapsed: 0,
            interval: null,
            countdownTime: 0
        };
        this.currentFilter = 'all';
        this.init();
    }

    init() {
        this.bindEvents();
        this.updateDashboard();
        this.updateClock();
        this.renderTasks();
        this.renderExpenses();
        this.loadTimerState();
        this.toggleTheme();
    }

    bindEvents() {
        // Navigation
        document.querySelectorAll('.nav-item').forEach(item => {
            item.addEventListener('click', (e) => this.switchSection(e.currentTarget.dataset.section));
        });

        // Tasks
        document.getElementById('addTaskBtn').addEventListener('click', () => this.addTask());
        document.getElementById('taskInput').addEventListener('keypress', (e) => {
            if (e.key === 'Enter') this.addTask();
        });
        document.querySelectorAll('.filter-btn').forEach(btn => {
            btn.addEventListener('click', (e) => this.filterTasks(e.currentTarget.dataset.filter));
        });

        // Expenses
        document.getElementById('addExpenseBtn').addEventListener('click', () => this.addExpense());
        document.getElementById('amountInput').addEventListener('keypress', (e) => {
            if (e.key === 'Enter') this.addExpense();
        });

        // Timer
        document.getElementById('startTimer').addEventListener('click', () => this.startTimer());
        document.getElementById('pauseTimer').addEventListener('click', () => this.pauseTimer());
        document.getElementById('resetTimer').addEventListener('click', () => this.resetTimer());
        document.getElementById('setCountdown').addEventListener('click', () => this.setCountdown());

        // Theme toggle
        document.getElementById('themeToggle').addEventListener('click', () => this.toggleTheme());
    }

    // Navigation
    switchSection(sectionName) {
        document.querySelectorAll('.section').forEach(section => section.classList.remove('active'));
        document.querySelectorAll('.nav-item').forEach(item => item.classList.remove('active'));
        
        document.getElementById(sectionName).classList.add('active');
        document.querySelector(`[data-section="${sectionName}"]`).classList.add('active');
        
        if (sectionName === 'timer') this.updateTimerDisplay();
    }

    // Tasks Management
    addTask() {
        const input = document.getElementById('taskInput');
        const text = input.value.trim();
        
        if (!text) return;

        const task = {
            id: Date.now(),
            text: text,
            completed: false,
            createdAt: new Date().toISOString()
        };

        this.tasks.unshift(task);
        this.saveTasks();
        this.renderTasks();
        this.updateDashboard();
        input.value = '';
    }

    toggleTask(id) {
        const task = this.tasks.find(t => t.id === id);
        if (task) {
            task.completed = !task.completed;
            this.saveTasks();
            this.renderTasks();
            this.updateDashboard();
        }
    }

    deleteTask(id) {
        this.tasks = this.tasks.filter(t => t.id !== id);
        this.saveTasks();
        this.renderTasks();
        this.updateDashboard();
    }

    editTask(id, newText) {
        const task = this.tasks.find(t => t.id === id);
        if (task && newText.trim()) {
            task.text = newText.trim();
            this.saveTasks();
            this.renderTasks();
        }
    }

    filterTasks(filter) {
        this.currentFilter = filter;
        document.querySelectorAll('.filter-btn').forEach(btn => btn.classList.remove('active'));
        document.querySelector(`[data-filter="${filter}"]`).classList.add('active');
        this.renderTasks();
    }

    renderTasks() {
        const taskList = document.getElementById('taskList');
        const filteredTasks = this.tasks.filter(task => {
            if (this.currentFilter === 'pending') return !task.completed;
            if (this.currentFilter === 'completed') return task.completed;
            return true;
        });

        taskList.innerHTML = filteredTasks.map(task => `
            <li class="task-item ${task.completed ? 'completed' : ''}">
                <input type="checkbox" class="task-checkbox" ${task.completed ? 'checked' : ''} 
                       onchange="dashboard.toggleTask(${task.id})">
                <span class="task-text">${task.text}</span>
                <div class="task-actions">
                    <button class="edit-btn" onclick="dashboard.editTask(${task.id}, prompt('Edit task:', '${task.text.replace(/'/g, "\\'")}'))">
                        <i class="fas fa-edit"></i>
                    </button>
                    <button class="delete-btn" onclick="dashboard.deleteTask(${task.id})">
                        <i class="fas fa-trash"></i>
                    </button>
                </div>
            </li>
        `).join('');
    }

    saveTasks() {
        localStorage.setItem('tasks', JSON.stringify(this.tasks));
    }

    // Expenses Management
    addExpense() {
        const amount = parseFloat(document.getElementById('amountInput').value);
        const desc = document.getElementById('descInput').value.trim();
        const category = document.getElementById('categorySelect').value;

        if (!amount || !desc) return;

        const expense = {
            id: Date.now(),
            amount: Math.abs(amount),
            description: desc,
            category: category,
            type: category === 'income' ? 'income' : 'expense',
            date: new Date().toISOString()
        };

        this.expenses.unshift(expense);
        this.saveExpenses();
        this.renderExpenses();
        this.updateDashboard();
        
        // Reset form
        document.getElementById('amountInput').value = '';
        document.getElementById('descInput').value = '';
    }

    deleteExpense(id) {
        this.expenses = this.expenses.filter(e => e.id !== id);
        this.saveExpenses();
        this.renderExpenses();
        this.updateDashboard();
    }

    renderExpenses() {
        const expenseList = document.getElementById('expenseList');
        expenseList.innerHTML = this.expenses.map(expense => `
            <li class="expense-item">
                <div>
                    <div class="expense-desc">${expense.description}</div>
                    <div class="expense-meta">
                        <span class="expense-category">${this.getCategoryIcon(expense.category)}</span>
                        <span>${new Date(expense.date).toLocaleDateString()}</span>
                    </div>
                </div>
                <div>
                    <span class="expense-amount ${expense.type}">${expense.type === 'income' ? '+' : '-'}$${expense.amount.toFixed(2)}</span>
                    <button class="delete-btn" style="padding: 5px 10px; font-size: 12px;" onclick="dashboard.deleteExpense(${expense.id})">
                        <i class="fas fa-trash"></i>
                    </button>
                </div>
            </li>
        `).join('');

        this.updateExpenseSummary();
    }

    updateExpenseSummary() {
        const totalIncome = this.expenses
            .filter(e => e.type === 'income')
            .reduce((sum, e) => sum + e.amount, 0);
        
        const totalExpenses = this.expenses
            .filter(e => e.type === 'expense')
            .reduce((sum, e) => sum + e.amount, 0);
        
        const balance = totalIncome - totalExpenses;

        document.getElementById('totalIncome').textContent = `$${totalIncome.toFixed(2)}`;
        document.getElementById('totalExpenses').textContent = `$${totalExpenses.toFixed(2)}`;
        document.getElementById('expenseBalance').textContent = `$${balance.toFixed(2)}`;
        document.getElementById('expenseBalance').style.color = balance >= 0 ? 'var(--success-color)' : 'var(--danger-color)';
    }

    getCategoryIcon(category) {
        const icons = {
            income: '💰',
            food: '🍔',
            travel: '🚗',
            shopping: '🛒',
            entertainment: '🎮',
            other: '📋'
        };
        return icons[category] || '📋';
    }

    saveExpenses() {
        localStorage.setItem('expenses', JSON.stringify(this.expenses));
    }

    // Timer Management
    updateClock() {
        this.updateRealClock();
        setInterval(() => this.updateRealClock(), 1000);
    }

    updateRealClock() {
        const now = new Date();
        document.getElementById('realClock').textContent = now.toLocaleTimeString('en-US', {
            hour12: false,
            hour: '2-digit',
            minute: '2-digit',
            second: '2-digit'
        });
    }

    formatTime(seconds) {
        const hrs = Math.floor(seconds / 3600);
        const mins = Math.floor((seconds % 3600) / 60);
        const secs = seconds % 60;
        return `${hrs.toString().padStart(2, '0')}:${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
    }

    updateTimerDisplay() {
        const display = document.getElementById('timerDisplayMain');
        const dashboardDisplay = document.getElementById('timerDisplay');
        
        if (this.timer.countdownTime > 0) {
            display.textContent = this.formatTime(this.timer.countdownTime);
            dashboardDisplay.textContent = this.formatTime(this.timer.countdownTime);
        } else {
            display.textContent = this.formatTime(this.timer.elapsed);
            dashboardDisplay.textContent = this.formatTime(this.timer.elapsed);
        }
    }

    startTimer() {
        if (this.timer.isRunning) return;

        this.timer.isRunning = true;
        this.timer.startTime = Date.now();
        
        this.timer.interval = setInterval(() => {
            if (this.timer.countdownTime > 0) {
                this.timer.countdownTime--;
                if (this.timer.countdownTime <= 0) {
                    this.timerComplete();
                    return;
                }
            } else {
                this.timer.elapsed++;
            }
            this.updateTimerDisplay();
            this.saveTimerState();
        }, 1000);

        document.getElementById('startTimer').classList.add('hidden');
        document.getElementById('pauseTimer').classList.remove('hidden');
    }

    pauseTimer() {
        this.timer.isRunning = false;
        clearInterval(this.timer.interval);
        
        if (this.timer.countdownTime > 0) {
            this.timer.countdownTime--;
        } else {
            this.timer.elapsed++;
        }
        
        this.updateTimerDisplay();
        this.saveTimerState();

        document.getElementById('startTimer').classList.remove('hidden');
        document.getElementById('pauseTimer').classList.add('hidden');
    }

    resetTimer() {
        this.timer.isRunning = false;
        clearInterval(this.timer.interval);
        this.timer.elapsed = 0;
        this.timer.countdownTime = 0;
        this.updateTimerDisplay();
        this.saveTimerState();

        document.getElementById('startTimer').classList.remove('hidden');
        document.getElementById('pauseTimer').classList.add('hidden');
    }

    setCountdown() {
        const minutes = parseInt(document.getElementById('minutesInput').value) || 0;
        const seconds = parseInt(document.getElementById('secondsInput').value) || 0;
        this.timer.countdownTime = minutes * 60 + seconds;
        this.resetTimer(); // Reset first, then set new countdown
        this.updateTimerDisplay();
    }

    timerComplete() {
        this.resetTimer();
        // Simple notification
        if (Notification.permission === 'granted') {
            new Notification('Timer Complete!', {
                body: 'Your timer has finished!',
                icon: 'data:image/svg+xml,<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100"><circle cx="50" cy="50" r="40" fill="%2310b981"/></svg>'
            });
        } else {
            alert('⏰ Timer Complete!');
        }
    }

    saveTimerState() {
        localStorage.setItem('timerState', JSON.stringify(this.timer));
    }

    loadTimerState() {
        const saved = localStorage.getItem('timerState');
        if (saved) {
            this.timer = { ...this.timer, ...JSON.parse(saved) };
            this.updateTimerDisplay();
            
            if (this.timer.isRunning) {
                document.getElementById('pauseTimer').classList.remove('hidden');
                document.getElementById('startTimer').classList.add('hidden');
                this.startTimer(); // Resume timer
            }
        }
    }

    // Dashboard Updates
    updateDashboard() {
        const pendingTasks = this.tasks.filter(t => !t.completed).length;
        const completedTasks = this.tasks.filter(t => t.completed).length;
        
        const totalIncome = this.expenses
            .filter(e => e.type === 'income')
            .reduce((sum, e) => sum + e.amount, 0);
        const totalExpenses = this.expenses
            .filter(e => e.type === 'expense')
            .reduce((sum, e) => sum + e.amount, 0);
        const balance = totalIncome - totalExpenses;

        document.getElementById('pendingTasks').textContent = pendingTasks;
        document.getElementById('completedTasks').textContent = completedTasks;
        document.getElementById('balance').textContent = `$${balance.toFixed(2)}`;
    }

    // Theme Management
    toggleTheme() {
        document.body.classList.toggle('dark');
        const isDark = document.body.classList.contains('dark');
        document.getElementById('themeToggle').innerHTML = isDark 
            ? '<i class="fas fa-sun"></i>' 
            : '<i class="fas fa-moon"></i>';
        localStorage.setItem('theme', isDark ? 'dark' : 'light');
    }
}

// Request notification permission
if (Notification.permission === 'default') {
    Notification.requestPermission();
}

// Initialize app when DOM is loaded
document.addEventListener('DOMContentLoaded', () => {
    window.dashboard = new ProductivityDashboard();
    
    // Load saved theme
    const savedTheme = localStorage.getItem('theme');
    if (savedTheme === 'dark') {
        document.body.classList.add('dark');
        document.getElementById('themeToggle').innerHTML = '<i class="fas fa-sun"></i>';
    }
});