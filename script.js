/* ==========================================
   Expense Tracker - Script.js
   Vanilla JavaScript Implementation
   ========================================== */

// ==========================================
// State Management
// ==========================================

// Array to store all transactions
let transactions = [];

// Current filter state
let currentFilter = 'all';

// Current search term
let currentSearch = '';

// Chart instances
let expenseChart = null;
let monthlyChart = null;

// ==========================================
// DOM Element References
// ==========================================

const form = document.getElementById('transaction-form');
const transactionList = document.getElementById('transaction-list');
const totalBalance = document.getElementById('total-balance');
const totalIncome = document.getElementById('total-income');
const totalExpense = document.getElementById('total-expense');
const transactionCount = document.getElementById('transaction-count');
const searchInput = document.getElementById('search');
const filterButtons = document.querySelectorAll('.filter-btn');
const noTransactions = document.getElementById('no-transactions');

// Modal elements
const editModal = document.getElementById('edit-modal');
const editForm = document.getElementById('edit-form');
const closeModalBtn = document.getElementById('close-modal');
const cancelEditBtn = document.getElementById('cancel-edit');
const confirmModal = document.getElementById('confirm-modal');
const cancelDeleteBtn = document.getElementById('cancel-delete');
const confirmDeleteBtn = document.getElementById('confirm-delete');

// ==========================================
// Initialization
// ==========================================

/**
 * Initialize the application
 */
function init() {
    // Set default date to today
    document.getElementById('date').valueAsDate = new Date();
    
    // Load transactions from localStorage
    loadTransactions();
    
    // Initialize charts
    initCharts();
    
    // Update UI
    updateBalance();
    displayTransactions();
    
    // Set up event listeners
    setupEventListeners();
}

/**
 * Set up all event listeners
 */
function setupEventListeners() {
    // Form submission
    form.addEventListener('submit', handleAddTransaction);
    
    // Search input
    searchInput.addEventListener('input', handleSearch);
    
    // Filter buttons
    filterButtons.forEach(btn => {
        btn.addEventListener('click', handleFilter);
    });
    
    // Edit modal
    closeModalBtn.addEventListener('click', closeEditModal);
    cancelEditBtn.addEventListener('click', closeEditModal);
    editForm.addEventListener('submit', handleEditTransaction);
    
    // Confirm modal
    cancelDeleteBtn.addEventListener('click', closeConfirmModal);
    confirmDeleteBtn.addEventListener('click', confirmDeleteTransaction);
    
    // Close modals on outside click
    window.addEventListener('click', (e) => {
        if (e.target === editModal) closeEditModal();
        if (e.target === confirmModal) closeConfirmModal();
    });
    
    // Close modal on Escape key
    document.addEventListener('keydown', (e) => {
        if (e.key === 'Escape') {
            closeEditModal();
            closeConfirmModal();
        }
    });
}

// ==========================================
// Transaction Functions
// ==========================================

/**
 * Handle adding a new transaction
 * @param {Event} e - Form submission event
 */
function handleAddTransaction(e) {
    e.preventDefault();
    
    // Get form values
    const title = document.getElementById('title').value.trim();
    const amount = parseFloat(document.getElementById('amount').value);
    const type = document.getElementById('type').value;
    const category = document.getElementById('category').value;
    const date = document.getElementById('date').value;
    
    // Validation
    if (!title || isNaN(amount) || amount <= 0 || !date) {
        alert('Please fill in all fields correctly.');
        return;
    }
    
    // Create transaction object
    const transaction = {
        id: generateId(),
        title,
        amount,
        type,
        category,
        date
    };
    
    // Add to transactions array
    transactions.push(transaction);
    
    // Save to localStorage
    saveTransactions();
    
    // Update UI
    updateBalance();
    displayTransactions();
    updateCharts();
    
    // Reset form
    form.reset();
    document.getElementById('date').valueAsDate = new Date();
}

/**
 * Generate a unique ID for transactions
 * @returns {string} Unique ID
 */
function generateId() {
    return Date.now().toString(36) + Math.random().toString(36).substr(2);
}

/**
 * Delete a transaction
 * @param {string} id - Transaction ID to delete
 */
function deleteTransaction(id) {
    // Store the ID for confirmation
    window.transactionToDelete = id;
    openConfirmModal();
}

/**
 * Confirm and execute deletion
 */
function confirmDeleteTransaction() {
    const id = window.transactionToDelete;
    
    // Remove from array
    transactions = transactions.filter(t => t.id !== id);
    
    // Save to localStorage
    saveTransactions();
    
    // Update UI
    updateBalance();
    displayTransactions();
    updateCharts();
    
    // Close modal
    closeConfirmModal();
}

/**
 * Open edit modal and populate form
 * @param {string} id - Transaction ID to edit
 */
function editTransaction(id) {
    const transaction = transactions.find(t => t.id === id);
    
    if (!transaction) return;
    
    // Populate edit form
    document.getElementById('edit-id').value = transaction.id;
    document.getElementById('edit-title').value = transaction.title;
    document.getElementById('edit-amount').value = transaction.amount;
    document.getElementById('edit-type').value = transaction.type;
    document.getElementById('edit-category').value = transaction.category;
    document.getElementById('edit-date').value = transaction.date;
    
    // Open modal
    openEditModal();
}

/**
 * Handle editing a transaction
 * @param {Event} e - Form submission event
 */
function handleEditTransaction(e) {
    e.preventDefault();
    
    const id = document.getElementById('edit-id').value;
    const title = document.getElementById('edit-title').value.trim();
    const amount = parseFloat(document.getElementById('edit-amount').value);
    const type = document.getElementById('edit-type').value;
    const category = document.getElementById('edit-category').value;
    const date = document.getElementById('edit-date').value;
    
    // Validation
    if (!title || isNaN(amount) || amount <= 0 || !date) {
        alert('Please fill in all fields correctly.');
        return;
    }
    
    // Find and update transaction
    const index = transactions.findIndex(t => t.id === id);
    if (index !== -1) {
        transactions[index] = {
            ...transactions[index],
            title,
            amount,
            type,
            category,
            date
        };
        
        // Save to localStorage
        saveTransactions();
        
        // Update UI
        updateBalance();
        displayTransactions();
        updateCharts();
    }
    
    // Close modal
    closeEditModal();
}

// ==========================================
// Display Functions
// ==========================================

/**
 * Display transactions in the list
 */
function displayTransactions() {
    // Filter transactions
    let filteredTransactions = transactions.filter(t => {
        // Apply type filter
        if (currentFilter !== 'all' && t.type !== currentFilter) {
            return false;
        }
        
        // Apply search filter
        if (currentSearch && !t.title.toLowerCase().includes(currentSearch.toLowerCase())) {
            return false;
        }
        
        return true;
    });
    
    // Sort by date (newest first)
    filteredTransactions.sort((a, b) => new Date(b.date) - new Date(a.date));
    
    // Clear current list
    transactionList.innerHTML = '';
    
    // Show/hide no transactions message
    if (filteredTransactions.length === 0) {
        noTransactions.style.display = 'block';
        transactionList.style.display = 'none';
    } else {
        noTransactions.style.display = 'none';
        transactionList.style.display = 'flex';
        
        // Create and append transaction items
        filteredTransactions.forEach(transaction => {
            const item = createTransactionItem(transaction);
            transactionList.appendChild(item);
        });
    }
    
    // Update transaction counter
    transactionCount.textContent = transactions.length;
}

/**
 * Create a transaction list item element
 * @param {Object} transaction - Transaction object
 * @returns {HTMLElement} Transaction item element
 */
function createTransactionItem(transaction) {
    const item = document.createElement('div');
    item.className = `transaction-item ${transaction.type}`;
    item.dataset.id = transaction.id;
    
    // Format amount with sign
    const amountSign = transaction.type === 'income' ? '+' : '-';
    const formattedAmount = formatCurrency(transaction.amount);
    
    item.innerHTML = `
        <div class="transaction-info">
            <span class="transaction-title">${escapeHtml(transaction.title)}</span>
            <div class="transaction-meta">
                <span class="transaction-category">${transaction.category}</span>
                <span class="transaction-date">${formatDate(transaction.date)}</span>
            </div>
        </div>
        <div class="transaction-amount ${transaction.type}">
            ${amountSign}${formattedAmount}
        </div>
        <div class="transaction-actions">
            <button class="btn-edit" aria-label="Edit ${transaction.title}" title="Edit">
                ✏️
            </button>
            <button class="btn-delete" aria-label="Delete ${transaction.title}" title="Delete">
                🗑️
            </button>
        </div>
    `;
    
    // Add event listeners
    const editBtn = item.querySelector('.btn-edit');
    const deleteBtn = item.querySelector('.btn-delete');
    
    editBtn.addEventListener('click', () => editTransaction(transaction.id));
    deleteBtn.addEventListener('click', () => deleteTransaction(transaction.id));
    
    return item;
}

/**
 * Update balance display
 */
function updateBalance() {
    // Calculate totals
    const income = transactions
        .filter(t => t.type === 'income')
        .reduce((sum, t) => sum + t.amount, 0);
    
    const expense = transactions
        .filter(t => t.type === 'expense')
        .reduce((sum, t) => sum + t.amount, 0);
    
    const balance = income - expense;
    
    // Update display
    totalBalance.textContent = formatCurrency(Math.abs(balance));
    totalIncome.textContent = '+' + formatCurrency(income);
    totalExpense.textContent = '-' + formatCurrency(expense);
    
    // Add sign to balance
    if (balance >= 0) {
        totalBalance.style.color = 'var(--income-color)';
    } else {
        totalBalance.style.color = 'var(--expense-color)';
    }
}

// ==========================================
// Chart Functions
// ==========================================

/**
 * Initialize Chart.js charts
 */
function initCharts() {
    // Expense Pie Chart
    const expenseCtx = document.getElementById('expenseChart').getContext('2d');
    expenseChart = new Chart(expenseCtx, {
        type: 'doughnut',
        data: {
            labels: ['Income', 'Expenses'],
            datasets: [{
                data: [0, 0],
                backgroundColor: ['#10b981', '#ef4444'],
                borderWidth: 0,
                hoverOffset: 4
            }]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            plugins: {
                legend: {
                    position: 'bottom',
                    labels: {
                        color: '#94a3b8',
                        padding: 15,
                        usePointStyle: true,
                        pointStyle: 'circle'
                    }
                }
            },
            cutout: '60%'
        }
    });
    
    // Monthly Bar Chart
    const monthlyCtx = document.getElementById('monthlyChart').getContext('2d');
    monthlyChart = new Chart(monthlyCtx, {
        type: 'bar',
        data: {
            labels: getLast6Months(),
            datasets: [
                {
                    label: 'Income',
                    data: [0, 0, 0, 0, 0, 0],
                    backgroundColor: '#10b981',
                    borderRadius: 4
                },
                {
                    label: 'Expenses',
                    data: [0, 0, 0, 0, 0, 0],
                    backgroundColor: '#ef4444',
                    borderRadius: 4
                }
            ]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            plugins: {
                legend: {
                    position: 'bottom',
                    labels: {
                        color: '#94a3b8',
                        padding: 15,
                        usePointStyle: true,
                        pointStyle: 'circle'
                    }
                }
            },
            scales: {
                x: {
                    ticks: {
                        color: '#94a3b8'
                    },
                    grid: {
                        display: false
                    }
                },
                y: {
                    ticks: {
                        color: '#94a3b8',
                        callback: function(value) {
                            return '$' + value;
                        }
                    },
                    grid: {
                        color: '#334155'
                    }
                }
            }
        }
    });
    
    // Initial chart update
    updateCharts();
}

/**
 * Update charts with current data
 */
function updateCharts() {
    updateExpenseChart();
    updateMonthlyChart();
}

/**
 * Update the expense/income pie chart
 */
function updateExpenseChart() {
    const income = transactions
        .filter(t => t.type === 'income')
        .reduce((sum, t) => sum + t.amount, 0);
    
    const expense = transactions
        .filter(t => t.type === 'expense')
        .reduce((sum, t) => sum + t.amount, 0);
    
    expenseChart.data.datasets[0].data = [income, expense];
    expenseChart.update();
}

/**
 * Update the monthly bar chart
 */
function updateMonthlyChart() {
    const months = getLast6Months();
    const monthNames = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
    
    const incomeData = months.map(monthStr => {
        const [year, month] = monthStr.split('-');
        return transactions
            .filter(t => {
                const tDate = new Date(t.date);
                return t.type === 'income' && 
                       tDate.getMonth() === parseInt(month) - 1 && 
                       tDate.getFullYear() === parseInt(year);
            })
            .reduce((sum, t) => sum + t.amount, 0);
    });
    
    const expenseData = months.map(monthStr => {
        const [year, month] = monthStr.split('-');
        return transactions
            .filter(t => {
                const tDate = new Date(t.date);
                return t.type === 'expense' && 
                       tDate.getMonth() === parseInt(month) - 1 && 
                       tDate.getFullYear() === parseInt(year);
            })
            .reduce((sum, t) => sum + t.amount, 0);
    });
    
    monthlyChart.data.labels = months.map(m => {
        const [year, month] = m.split('-');
        return monthNames[parseInt(month) - 1];
    });
    monthlyChart.data.datasets[0].data = incomeData;
    monthlyChart.data.datasets[1].data = expenseData;
    monthlyChart.update();
}

/**
 * Get array of last 6 months in YYYY-MM format
 * @returns {string[]} Array of month strings
 */
function getLast6Months() {
    const months = [];
    const now = new Date();
    
    for (let i = 5; i >= 0; i--) {
        const date = new Date(now.getFullYear(), now.getMonth() - i, 1);
        const year = date.getFullYear();
        const month = String(date.getMonth() + 1).padStart(2, '0');
        months.push(`${year}-${month}`);
    }
    
    return months;
}

// ==========================================
// Filter and Search Functions
// ==========================================

/**
 * Handle search input
 * @param {Event} e - Input event
 */
function handleSearch(e) {
    currentSearch = e.target.value;
    displayTransactions();
}

/**
 * Handle filter button click
 * @param {Event} e - Click event
 */
function handleFilter(e) {
    const filter = e.target.dataset.filter;
    currentFilter = filter;
    
    // Update active button
    filterButtons.forEach(btn => {
        btn.classList.remove('active');
        btn.setAttribute('aria-pressed', 'false');
    });
    e.target.classList.add('active');
    e.target.setAttribute('aria-pressed', 'true');
    
    // Update display
    displayTransactions();
}

// ==========================================
// Modal Functions
// ==========================================

/**
 * Open edit modal
 */
function openEditModal() {
    editModal.classList.add('active');
    editModal.setAttribute('aria-hidden', 'false');
    document.getElementById('edit-title').focus();
}

/**
 * Close edit modal
 */
function closeEditModal() {
    editModal.classList.remove('active');
    editModal.setAttribute('aria-hidden', 'true');
    editForm.reset();
}

/**
 * Open confirmation modal
 */
function openConfirmModal() {
    confirmModal.classList.add('active');
    confirmModal.setAttribute('aria-hidden', 'false');
}

/**
 * Close confirmation modal
 */
function closeConfirmModal() {
    confirmModal.classList.remove('active');
    confirmModal.setAttribute('aria-hidden', 'true');
    window.transactionToDelete = null;
}

// ==========================================
// localStorage Functions
// ==========================================

/**
 * Save transactions to localStorage
 */
function saveTransactions() {
    try {
        localStorage.setItem('expense-tracker-transactions', JSON.stringify(transactions));
    } catch (e) {
        console.error('Error saving transactions:', e);
    }
}

/**
 * Load transactions from localStorage
 */
function loadTransactions() {
    try {
        const stored = localStorage.getItem('expense-tracker-transactions');
        if (stored) {
            transactions = JSON.parse(stored);
        }
    } catch (e) {
        console.error('Error loading transactions:', e);
        transactions = [];
    }
}

// ==========================================
// Utility Functions
// ==========================================

/**
 * Format currency amount
 * @param {number} amount - Amount to format
 * @returns {string} Formatted currency string
 */
function formatCurrency(amount) {
    return new Intl.NumberFormat('en-US', {
        style: 'currency',
        currency: 'USD',
        minimumFractionDigits: 2,
        maximumFractionDigits: 2
    }).format(amount);
}

/**
 * Format date for display
 * @param {string} dateStr - Date string in YYYY-MM-DD format
 * @returns {string} Formatted date string
 */
function formatDate(dateStr) {
    const date = new Date(dateStr);
    const options = { 
        year: 'numeric', 
        month: 'short', 
        day: 'numeric' 
    };
    return date.toLocaleDateString('en-US', options);
}

/**
 * Escape HTML to prevent XSS
 * @param {string} text - Text to escape
 * @returns {string} Escaped text
 */
function escapeHtml(text) {
    const div = document.createElement('div');
    div.textContent = text;
    return div.innerHTML;
}

// ==========================================
// Initialize Application
// ==========================================

// Initialize when DOM is ready
document.addEventListener('DOMContentLoaded', init);

