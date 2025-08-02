// Global variables
let tasks = [];
let categories = [];
let currentEditingTask = null;

// DOM Content Loaded
document.addEventListener('DOMContentLoaded', function() {
    initializeApp();
});

// Initialize Application
function initializeApp() {
    // Check if we're on the dashboard page
    if (document.getElementById('tasksList')) {
        loadTasks();
        setupEventListeners();
    }
    
    // Setup form validation for auth pages
    setupFormValidation();
}

// Setup Event Listeners
function setupEventListeners() {
    // Search functionality
    const searchInput = document.getElementById('searchTasks');
    if (searchInput) {
        searchInput.addEventListener('input', debounce(filterTasks, 300));
    }
    
    // Filter functionality
    const categoryFilter = document.getElementById('filterCategory');
    const statusFilter = document.getElementById('filterStatus');
    
    if (categoryFilter) {
        categoryFilter.addEventListener('change', filterTasks);
    }
    
    if (statusFilter) {
        statusFilter.addEventListener('change', filterTasks);
    }
    
    // Task form submission
    const taskForm = document.getElementById('taskForm');
    if (taskForm) {
        taskForm.addEventListener('submit', handleTaskSubmit);
    }
    
    // Modal close on outside click
    const modal = document.getElementById('taskModal');
    if (modal) {
        modal.addEventListener('click', function(e) {
            if (e.target === modal) {
                closeTaskModal();
            }
        });
    }
    
    // Keyboard shortcuts
    document.addEventListener('keydown', handleKeyboardShortcuts);
}

// Keyboard Shortcuts
function handleKeyboardShortcuts(e) {
    // Ctrl + N for new task
    if (e.ctrlKey && e.key === 'n') {
        e.preventDefault();
        openTaskModal();
    }
    
    // Escape to close modal
    if (e.key === 'Escape') {
        closeTaskModal();
    }
}

// Form Validation
function setupFormValidation() {
    const forms = document.querySelectorAll('form');
    
    forms.forEach(form => {
        form.addEventListener('submit', function(e) {
            if (!validateForm(form)) {
                e.preventDefault();
            }
        });
        
        // Real-time validation
        const inputs = form.querySelectorAll('input, textarea, select');
        inputs.forEach(input => {
            input.addEventListener('blur', () => validateField(input));
            input.addEventListener('input', () => clearFieldError(input));
        });
    });
}

// Validate Form
function validateForm(form) {
    let isValid = true;
    const inputs = form.querySelectorAll('input[required], textarea[required], select[required]');
    
    inputs.forEach(input => {
        if (!validateField(input)) {
            isValid = false;
        }
    });
    
    // Password confirmation check
    const password = form.querySelector('input[name="password"]');
    const confirmPassword = form.querySelector('input[name="confirm_password"]');
    
    if (password && confirmPassword) {
        if (password.value !== confirmPassword.value) {
            showFieldError(confirmPassword, 'Passwords do not match');
            isValid = false;
        }
    }
    
    return isValid;
}

// Validate Field
function validateField(field) {
    const value = field.value.trim();
    const type = field.type;
    const name = field.name;
    
    // Clear previous errors
    clearFieldError(field);
    
    // Required field check
    if (field.hasAttribute('required') && !value) {
        showFieldError(field, 'This field is required');
        return false;
    }
    
    // Email validation
    if (type === 'email' && value && !isValidEmail(value)) {
        showFieldError(field, 'Please enter a valid email address');
        return false;
    }
    
    // Password validation
    if (name === 'password' && value && value.length < 6) {
        showFieldError(field, 'Password must be at least 6 characters long');
        return false;
    }
    
    return true;
}

// Show Field Error
function showFieldError(field, message) {
    clearFieldError(field);
    
    field.classList.add('error');
    const errorDiv = document.createElement('div');
    errorDiv.className = 'field-error';
    errorDiv.textContent = message;
    
    field.parentNode.appendChild(errorDiv);
}

// Clear Field Error
function clearFieldError(field) {
    field.classList.remove('error');
    const errorDiv = field.parentNode.querySelector('.field-error');
    if (errorDiv) {
        errorDiv.remove();
    }
}

// Utility Functions
function isValidEmail(email) {
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    return emailRegex.test(email);
}

function debounce(func, wait) {
    let timeout;
    return function executedFunction(...args) {
        const later = () => {
            clearTimeout(timeout);
            func(...args);
        };
        clearTimeout(timeout);
        timeout = setTimeout(later, wait);
    };
}

// Task Management Functions
async function loadTasks() {
    try {
        showLoading();
        const response = await fetch('api/tasks.php');
        const data = await response.json();
        
        if (data.success) {
            tasks = data.tasks;
            renderTasks(tasks);
        } else {
            showNotification('Error loading tasks', 'error');
        }
    } catch (error) {
        console.error('Error loading tasks:', error);
        showNotification('Error loading tasks', 'error');
    } finally {
        hideLoading();
    }
}

// Render Tasks
function renderTasks(tasksToRender) {
    const container = document.getElementById('tasksList');
    
    if (!tasksToRender.length) {
        container.innerHTML = `
            <div class="empty-state">
                <h3>No tasks found</h3>
                <p>Create your first task to get started!</p>
                <button class="btn btn-primary" onclick="openTaskModal()">Add Task</button>
            </div>
        `;
        return;
    }
    
    container.innerHTML = tasksToRender.map(task => createTaskCard(task)).join('');
}

// Create Task Card HTML
function createTaskCard(task) {
    const dueDate = task.due_date ? new Date(task.due_date).toLocaleDateString() : 'No due date';
    const isOverdue = task.due_date && new Date(task.due_date) < new Date() && task.status !== 'completed';
    
    return `
        <div class="task-card ${task.status}" data-task-id="${task.id}">
            <div class="task-header">
                <h3 class="task-title">${escapeHtml(task.title)}</h3>
                <div class="task-actions">
                    <button class="btn btn-sm btn-primary" onclick="editTask(${task.id})">Edit</button>
                    <button class="btn btn-sm btn-success" onclick="toggleTaskStatus(${task.id}, '${task.status}')">
                        ${task.status === 'completed' ? 'Reopen' : 'Complete'}
                    </button>
                    <button class="btn btn-sm btn-danger" onclick="deleteTask(${task.id})">Delete</button>
                </div>
            </div>
            
            <div class="task-meta">
                <span class="badge badge-${getPriorityClass(task.priority)}">${task.priority}</span>
                <span class="badge badge-${getStatusClass(task.status)}">${task.status.replace('_', ' ')}</span>
                ${task.category_name ? `
                    <span class="category-tag" style="background-color: ${task.category_color}20; color: ${task.category_color}">
                        <span class="category-dot" style="background-color: ${task.category_color}"></span>
                        ${task.category_name}
                    </span>
                ` : ''}
                ${isOverdue ? '<span class="badge badge-danger">Overdue</span>' : ''}
            </div>
            
            ${task.description ? `<div class="task-description">${escapeHtml(task.description)}</div>` : ''}
            
            <div class="task-footer">
                <span>Due: ${dueDate}</span>
                <span>Created: ${new Date(task.created_at).toLocaleDateString()}</span>
            </div>
        </div>
    `;
}

// Task Modal Functions
function openTaskModal(task = null) {
    const modal = document.getElementById('taskModal');
    const modalTitle = document.getElementById('modalTitle');
    const form = document.getElementById('taskForm');
    
    currentEditingTask = task;
    
    if (task) {
        modalTitle.textContent = 'Edit Task';
        populateTaskForm(task);
    } else {
        modalTitle.textContent = 'Add New Task';
        form.reset();
        document.getElementById('taskId').value = '';
    }
    
    modal.classList.add('active');
    document.getElementById('taskTitle').focus();
}

function closeTaskModal() {
    const modal = document.getElementById('taskModal');
    modal.classList.remove('active');
    currentEditingTask = null;
}

function populateTaskForm(task) {
    document.getElementById('taskId').value = task.id;
    document.getElementById('taskTitle').value = task.title;
    document.getElementById('taskDescription').value = task.description || '';
    document.getElementById('taskPriority').value = task.priority;
    document.getElementById('taskStatus').value = task.status;
    document.getElementById('taskCategory').value = task.category_id || '';
    document.getElementById('taskDueDate').value = task.due_date || '';
}

// Handle Task Form Submit
async function handleTaskSubmit(e) {
    e.preventDefault();
    
    const formData = new FormData(e.target);
    const taskData = {
        title: formData.get('title'),
        description: formData.get('description'),
        priority: formData.get('priority'),
        status: formData.get('status'),
        due_date: formData.get('due_date') || null,
        category_id: formData.get('category_id') || null
    };
    
    const taskId = document.getElementById('taskId').value;
    
    try {
        const url = 'api/tasks.php';
        const method = taskId ? 'PUT' : 'POST';
        
        if (taskId) {
            taskData.id = taskId;
        }
        
        const response = await fetch(url, {
            method: method,
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify(taskData)
        });
        
        const data = await response.json();
        
        if (data.success) {
            showNotification(data.message, 'success');
            closeTaskModal();
            loadTasks();
        } else {
            showNotification(data.error, 'error');
        }
    } catch (error) {
        console.error('Error saving task:', error);
        showNotification('Error saving task', 'error');
    }
}

// Edit Task
function editTask(taskId) {
    const task = tasks.find(t => t.id == taskId);
    if (task) {
        openTaskModal(task);
    }
}

// Toggle Task Status
async function toggleTaskStatus(taskId, currentStatus) {
    const newStatus = currentStatus === 'completed' ? 'pending' : 'completed';
    const task = tasks.find(t => t.id == taskId);
    
    if (!task) return;
    
    try {
        const response = await fetch('api/tasks.php', {
            method: 'PUT',
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify({
                id: taskId,
                title: task.title,
                description: task.description,
                priority: task.priority,
                status: newStatus,
                due_date: task.due_date,
                category_id: task.category_id
            })
        });
        
        const data = await response.json();
        
        if (data.success) {
            showNotification(`Task marked as ${newStatus}`, 'success');
            loadTasks();
        } else {
            showNotification(data.error, 'error');
        }
    } catch (error) {
        console.error('Error updating task:', error);
        showNotification('Error updating task', 'error');
    }
}

// Delete Task
async function deleteTask(taskId) {
    if (!confirm('Are you sure you want to delete this task?')) {
        return;
    }
    
    try {
        const response = await fetch('api/tasks.php', {
            method: 'DELETE',
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify({ id: taskId })
        });
        
        const data = await response.json();
        
        if (data.success) {
            showNotification(data.message, 'success');
            loadTasks();
        } else {
            showNotification(data.error, 'error');
        }
    } catch (error) {
        console.error('Error deleting task:', error);
        showNotification('Error deleting task', 'error');
    }
}

// Filter Tasks
async function filterTasks() {
    const search = document.getElementById('searchTasks').value.trim();
    const category = document.getElementById('filterCategory').value;
    const status = document.getElementById('filterStatus').value;
    
    try {
        const params = new URLSearchParams();
        if (search) params.append('search', search);
        if (category) params.append('category', category);
        if (status) params.append('status', status);
        
        const response = await fetch(`api/tasks.php?${params.toString()}`);
        const data = await response.json();
        
        if (data.success) {
            renderTasks(data.tasks);
        }
    } catch (error) {
        console.error('Error filtering tasks:', error);
    }
}

// Utility Functions
function escapeHtml(text) {
    const map = {
        '&': '&amp;',
        '<': '&lt;',
        '>': '&gt;',
        '"': '&quot;',
        "'": '&#039;'
    };
    return text.replace(/[&<>"']/g, m => map[m]);
}

function getPriorityClass(priority) {
    const classes = {
        'high': 'danger',
        'medium': 'warning',
        'low': 'success'
    };
    return classes[priority] || 'secondary';
}

function getStatusClass(status) {
    const classes = {
        'completed': 'success',
        'in_progress': 'primary',
        'pending': 'secondary'
    };
    return classes[status] || 'secondary';
}

// Notification System
function showNotification(message, type = 'info') {
    // Remove existing notifications
    const existing = document.querySelector('.notification');
    if (existing) {
        existing.remove();
    }
    
    const notification = document.createElement('div');
    notification.className = `notification notification-${type}`;
    notification.innerHTML = `
        <span>${message}</span>
        <button onclick="this.parentElement.remove()">&times;</button>
    `;
    
    document.body.appendChild(notification);
    
    // Auto remove after 5 seconds
    setTimeout(() => {
        if (notification.parentElement) {
            notification.remove();
        }
    }, 5000);
}

// Loading Functions
function showLoading() {
    const existing = document.querySelector('.loading-overlay');
    if (existing) return;
    
    const overlay = document.createElement('div');
    overlay.className = 'loading-overlay';
    overlay.innerHTML = '<div class="loading"></div>';
    document.body.appendChild(overlay);
}

function hideLoading() {
    const overlay = document.querySelector('.loading-overlay');
    if (overlay) {
        overlay.remove();
    }
}
