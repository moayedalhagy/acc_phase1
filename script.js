// Global Variables
let accounts = [];
let journalEntries = [];
let generalLedger = [];
let currentJournalId = 1;
let currentAccountId = 1;
let currentLedgerId = 1;

// Currency symbols
const currencySymbols = {
    'TRY': '₺',
    'USD': '$',
    'EUR': '€',
    'SYP': '£'
};

// Initialize the application
document.addEventListener('DOMContentLoaded', function() {
    initializeDefaultAccounts();
    initializeNavigation();
    initializeEventListeners();
    loadAccountsTree();
    updateParentAccountOptions();
});

// Default Chart of Accounts
function initializeDefaultAccounts() {
    accounts = [
        { id: 1, code: '1000', name: 'الأصول', type: 'Asset', parentId: null, currency: 'All', status: 'Active' },
        { id: 2, code: '1100', name: 'الصندوق الرئيسي', type: 'Asset', parentId: 1, currency: 'TRY', status: 'Active' },
        { id: 3, code: '1200', name: 'البنك', type: 'Asset', parentId: 1, currency: 'USD', status: 'Active' },
        { id: 4, code: '2000', name: 'الالتزامات', type: 'Liability', parentId: null, currency: 'All', status: 'Active' },
        { id: 5, code: '3000', name: 'حقوق الملكية', type: 'Equity', parentId: null, currency: 'All', status: 'Active' },
        { id: 6, code: '4000', name: 'الإيرادات', type: 'Revenue', parentId: null, currency: 'All', status: 'Active' },
        { id: 7, code: '5000', name: 'المصاريف', type: 'Expense', parentId: null, currency: 'All', status: 'Active' },
        { id: 8, code: '5001', name: 'مصاريف الوقود', type: 'Expense', parentId: 7, currency: 'TRY', status: 'Active' }
    ];
    currentAccountId = 9;
}

// Navigation handling
function initializeNavigation() {
    const navItems = document.querySelectorAll('.nav-item');
    navItems.forEach(item => {
        item.addEventListener('click', function() {
            const sectionName = this.dataset.section;
            showSection(sectionName);
            
            // Update active nav item
            navItems.forEach(nav => nav.classList.remove('active'));
            this.classList.add('active');
        });
    });
}

function showSection(sectionName) {
    const sections = document.querySelectorAll('.content-section');
    sections.forEach(section => section.classList.remove('active'));
    
    const targetSection = document.getElementById(sectionName);
    if (targetSection) {
        targetSection.classList.add('active');
        
        // Load section-specific data
        switch(sectionName) {
            case 'accounts':
                loadAccountsTree();
                break;
            case 'journal':
                loadJournalEntries();
                break;
            case 'ledger':
                loadGeneralLedger();
                updateLedgerAccountFilter();
                break;
            case 'trial':
                generateTrialBalance();
                break;
        }
    }
}

// Event Listeners
function initializeEventListeners() {
    // Account modal events
    document.getElementById('addAccountBtn').addEventListener('click', openAccountModal);
    document.getElementById('closeAccountModal').addEventListener('click', closeAccountModal);
    document.getElementById('cancelAccountBtn').addEventListener('click', closeAccountModal);
    document.getElementById('accountForm').addEventListener('submit', handleAccountSubmit);
    
    // Journal events
    document.getElementById('addJournalBtn').addEventListener('click', toggleJournalForm);
    document.getElementById('cancelJournalBtn').addEventListener('click', hideJournalForm);
    document.getElementById('addDetailBtn').addEventListener('click', addJournalDetailRow);
    document.getElementById('journalEntryForm').addEventListener('submit', handleJournalSubmit);
    
    // Ledger events
    document.getElementById('filterLedgerBtn').addEventListener('click', filterGeneralLedger);
    
    // Trial balance events
    document.getElementById('generateTrialBtn').addEventListener('click', generateTrialBalance);
    
    // Modal overlay
    document.getElementById('modalOverlay').addEventListener('click', function(e) {
        if (e.target === this) {
            closeAccountModal();
        }
    });
}

// Account Management
function openAccountModal(accountId = null) {
    const modal = document.getElementById('modalOverlay');
    const form = document.getElementById('accountForm');
    const title = document.getElementById('accountModalTitle');
    
    if (accountId) {
        const account = accounts.find(acc => acc.id === accountId);
        if (account) {
            title.textContent = 'تعديل الحساب';
            document.getElementById('accountCode').value = account.code;
            document.getElementById('accountName').value = account.name;
            document.getElementById('accountType').value = account.type;
            document.getElementById('parentAccount').value = account.parentId || '';
            document.getElementById('accountCurrency').value = account.currency;
            form.dataset.editId = accountId;
        }
    } else {
        title.textContent = 'إضافة حساب جديد';
        form.reset();
        delete form.dataset.editId;
    }
    
    updateParentAccountOptions();
    modal.classList.add('show');
}

function closeAccountModal() {
    const modal = document.getElementById('modalOverlay');
    modal.classList.remove('show');
}

function handleAccountSubmit(e) {
    e.preventDefault();
    
    const form = e.target;
    const editId = form.dataset.editId;
    
    const accountData = {
        code: document.getElementById('accountCode').value,
        name: document.getElementById('accountName').value,
        type: document.getElementById('accountType').value,
        parentId: document.getElementById('parentAccount').value || null,
        currency: document.getElementById('accountCurrency').value,
        status: 'Active'
    };
    
    if (editId) {
        // Edit existing account
        const accountIndex = accounts.findIndex(acc => acc.id === parseInt(editId));
        if (accountIndex !== -1) {
            accounts[accountIndex] = { ...accounts[accountIndex], ...accountData };
        }
    } else {
        // Add new account
        accounts.push({
            id: currentAccountId++,
            ...accountData
        });
    }
    
    closeAccountModal();
    loadAccountsTree();
    updateParentAccountOptions();
    updateLedgerAccountFilter();
}

function updateParentAccountOptions() {
    const parentSelect = document.getElementById('parentAccount');
    const ledgerSelect = document.getElementById('ledgerAccount');
    
    parentSelect.innerHTML = '<option value="">حساب رئيسي</option>';
    ledgerSelect.innerHTML = '<option value="">جميع الحسابات</option>';
    
    accounts.forEach(account => {
        const option = document.createElement('option');
        option.value = account.id;
        option.textContent = `${account.code} - ${account.name}`;
        parentSelect.appendChild(option);
        
        const ledgerOption = option.cloneNode(true);
        ledgerSelect.appendChild(ledgerOption);
    });
}

function loadAccountsTree() {
    const container = document.getElementById('accountsTree');
    container.innerHTML = '';
    
    if (accounts.length === 0) {
        container.innerHTML = '<div class="empty-state"><h3>لا توجد حسابات</h3><p>ابدأ بإضافة حساب جديد</p></div>';
        return;
    }
    
    const rootAccounts = accounts.filter(acc => !acc.parentId);
    rootAccounts.forEach(account => {
        renderAccount(container, account);
    });
}

function renderAccount(container, account, level = 0) {
    const accountDiv = document.createElement('div');
    accountDiv.className = `account-item ${level > 0 ? 'child' : ''}`;
    accountDiv.style.marginRight = `${level * 1.5}rem`;
    
    accountDiv.innerHTML = `
        <div class="account-info">
            <h4>${account.code} - ${account.name}</h4>
            <p>${getTypeInArabic(account.type)} • ${account.currency} • <span class="status-${account.status.toLowerCase()}">${account.status === 'Active' ? 'نشط' : 'غير نشط'}</span></p>
        </div>
        <div class="account-actions">
            <button class="btn-small btn-edit" onclick="openAccountModal(${account.id})">تعديل</button>
        </div>
    `;
    
    container.appendChild(accountDiv);
    
    // Add child accounts
    const childAccounts = accounts.filter(acc => acc.parentId === account.id);
    childAccounts.forEach(childAccount => {
        renderAccount(container, childAccount, level + 1);
    });
}

function getTypeInArabic(type) {
    const types = {
        'Asset': 'أصول',
        'Liability': 'التزامات',
        'Revenue': 'إيرادات',
        'Expense': 'مصاريف',
        'Equity': 'حقوق الملكية'
    };
    return types[type] || type;
}

// Journal Entry Management
function toggleJournalForm() {
    const form = document.getElementById('journalForm');
    if (form.style.display === 'none') {
        form.style.display = 'block';
        document.getElementById('journalDate').value = new Date().toISOString().split('T')[0];
        addJournalDetailRow();
        addJournalDetailRow();
    } else {
        hideJournalForm();
    }
}

function hideJournalForm() {
    document.getElementById('journalForm').style.display = 'none';
    document.getElementById('journalEntryForm').reset();
    document.getElementById('journalDetailsContainer').innerHTML = '';
    updateJournalBalance();
}

function addJournalDetailRow() {
    const container = document.getElementById('journalDetailsContainer');
    const rowDiv = document.createElement('div');
    rowDiv.className = 'detail-row';
    
    rowDiv.innerHTML = `
        <select class="detail-account" onchange="updateJournalBalance()" required>
            <option value="">اختر الحساب</option>
            ${accounts.map(acc => `<option value="${acc.id}">${acc.code} - ${acc.name}</option>`).join('')}
        </select>
        <input type="number" class="detail-debit" placeholder="المدين" step="0.01" min="0" onchange="updateJournalBalance()">
        <input type="number" class="detail-credit" placeholder="الدائن" step="0.01" min="0" onchange="updateJournalBalance()">
        <select class="detail-currency" onchange="updateJournalBalance()">
            <option value="TRY">₺</option>
            <option value="USD">$</option>
            <option value="EUR">€</option>
            <option value="SYP">£</option>
        </select>
        <button type="button" class="btn-remove" onclick="removeJournalDetailRow(this)">×</button>
    `;
    
    container.appendChild(rowDiv);
}

function removeJournalDetailRow(button) {
    button.parentElement.remove();
    updateJournalBalance();
}

function updateJournalBalance() {
    const debitInputs = document.querySelectorAll('.detail-debit');
    const creditInputs = document.querySelectorAll('.detail-credit');
    
    let totalDebit = 0;
    let totalCredit = 0;
    
    debitInputs.forEach(input => {
        totalDebit += parseFloat(input.value) || 0;
    });
    
    creditInputs.forEach(input => {
        totalCredit += parseFloat(input.value) || 0;
    });
    
    document.getElementById('totalDebit').textContent = formatCurrency(totalDebit);
    document.getElementById('totalCredit').textContent = formatCurrency(totalCredit);
    
    const difference = Math.abs(totalDebit - totalCredit);
    const differenceElement = document.getElementById('balanceDifference');
    const differenceSpan = document.getElementById('difference');
    
    differenceSpan.textContent = formatCurrency(difference);
    
    if (difference === 0 && totalDebit > 0) {
        differenceElement.classList.remove('unbalanced');
        differenceElement.classList.add('balanced');
        document.getElementById('saveJournalBtn').disabled = false;
    } else {
        differenceElement.classList.remove('balanced');
        differenceElement.classList.add('unbalanced');
        document.getElementById('saveJournalBtn').disabled = true;
    }
}

function handleJournalSubmit(e) {
    e.preventDefault();
    
    const date = document.getElementById('journalDate').value;
    const description = document.getElementById('description').value;
    const referenceNo = document.getElementById('referenceNo').value;
    
    const details = [];
    const detailRows = document.querySelectorAll('.detail-row');
    
    detailRows.forEach(row => {
        const accountId = parseInt(row.querySelector('.detail-account').value);
        const debit = parseFloat(row.querySelector('.detail-debit').value) || 0;
        const credit = parseFloat(row.querySelector('.detail-credit').value) || 0;
        const currency = row.querySelector('.detail-currency').value;
        
        if (accountId && (debit > 0 || credit > 0)) {
            details.push({
                accountId,
                debit,
                credit,
                currency
            });
        }
    });
    
    if (details.length < 2) {
        alert('يجب أن يحتوي القيد على حسابين على الأقل');
        return;
    }
    
    const totalDebit = details.reduce((sum, detail) => sum + detail.debit, 0);
    const totalCredit = details.reduce((sum, detail) => sum + detail.credit, 0);
    
    if (Math.abs(totalDebit - totalCredit) > 0.01) {
        alert('القيد غير متوازن، يجب أن يكون إجمالي المدين مساوياً لإجمالي الدائن');
        return;
    }
    
    // Create journal entry
    const journalEntry = {
        id: currentJournalId++,
        date,
        description,
        referenceNo,
        createdBy: 'المستخدم الحالي',
        details
    };
    
    journalEntries.push(journalEntry);
    
    // Post to General Ledger
    postToGeneralLedger(journalEntry);
    
    hideJournalForm();
    loadJournalEntries();
    
    alert('تم حفظ القيد بنجاح');
}

function postToGeneralLedger(journalEntry) {
    journalEntry.details.forEach(detail => {
        const account = accounts.find(acc => acc.id === detail.accountId);
        if (!account) return;
        
        // Calculate running balance
        const accountLedger = generalLedger.filter(entry => entry.accountId === detail.accountId);
        let currentBalance = accountLedger.reduce((balance, entry) => {
            if (account.type === 'Asset' || account.type === 'Expense') {
                return balance + entry.debit - entry.credit;
            } else {
                return balance + entry.credit - entry.debit;
            }
        }, 0);
        
        // Add new balance
        if (account.type === 'Asset' || account.type === 'Expense') {
            currentBalance += detail.debit - detail.credit;
        } else {
            currentBalance += detail.credit - detail.debit;
        }
        
        const ledgerEntry = {
            id: currentLedgerId++,
            date: journalEntry.date,
            accountId: detail.accountId,
            debit: detail.debit,
            credit: detail.credit,
            balance: currentBalance,
            currency: detail.currency,
            journalId: journalEntry.id,
            description: journalEntry.description
        };
        
        generalLedger.push(ledgerEntry);
    });
}

function loadJournalEntries() {
    const container = document.getElementById('journalList');
    container.innerHTML = '';
    
    if (journalEntries.length === 0) {
        container.innerHTML = '<div class="empty-state"><h3>لا توجد قيود يومية</h3><p>ابدأ بإضافة قيد جديد</p></div>';
        return;
    }
    
    journalEntries.slice().reverse().forEach(entry => {
        const entryDiv = document.createElement('div');
        entryDiv.className = 'journal-entry';
        
        const detailsHtml = entry.details.map(detail => {
            const account = accounts.find(acc => acc.id === detail.accountId);
            const accountName = account ? account.name : 'حساب محذوف';
            
            return `
                <div class="journal-detail">
                    <span>${accountName}</span>
                    <span>
                        ${detail.debit > 0 ? `${formatCurrency(detail.debit, detail.currency)} مدين` : ''}
                        ${detail.credit > 0 ? `${formatCurrency(detail.credit, detail.currency)} دائن` : ''}
                    </span>
                </div>
            `;
        }).join('');
        
        entryDiv.innerHTML = `
            <div class="journal-header">
                <div class="journal-title">${entry.description}</div>
                <div class="journal-date">${formatDate(entry.date)}</div>
            </div>
            <div class="journal-details-list">
                ${detailsHtml}
            </div>
            <div class="journal-footer">
                <small>رقم المرجع: ${entry.referenceNo || 'غير محدد'}</small>
            </div>
        `;
        
        container.appendChild(entryDiv);
    });
}

// General Ledger
function updateLedgerAccountFilter() {
    const select = document.getElementById('ledgerAccount');
    select.innerHTML = '<option value="">جميع الحسابات</option>';
    
    accounts.forEach(account => {
        const option = document.createElement('option');
        option.value = account.id;
        option.textContent = `${account.code} - ${account.name}`;
        select.appendChild(option);
    });
}

function loadGeneralLedger() {
    filterGeneralLedger();
}

function filterGeneralLedger() {
    const accountId = document.getElementById('ledgerAccount').value;
    const fromDate = document.getElementById('ledgerFromDate').value;
    const toDate = document.getElementById('ledgerToDate').value;
    
    let filteredLedger = [...generalLedger];
    
    if (accountId) {
        filteredLedger = filteredLedger.filter(entry => entry.accountId === parseInt(accountId));
    }
    
    if (fromDate) {
        filteredLedger = filteredLedger.filter(entry => entry.date >= fromDate);
    }
    
    if (toDate) {
        filteredLedger = filteredLedger.filter(entry => entry.date <= toDate);
    }
    
    renderLedgerTable(filteredLedger);
}

function renderLedgerTable(ledgerData) {
    const tbody = document.getElementById('ledgerTableBody');
    tbody.innerHTML = '';
    
    if (ledgerData.length === 0) {
        tbody.innerHTML = '<tr><td colspan="7" class="text-center">لا توجد حركات في دفتر الأستاذ</td></tr>';
        return;
    }
    
    ledgerData.forEach(entry => {
        const account = accounts.find(acc => acc.id === entry.accountId);
        const accountName = account ? account.name : 'حساب محذوف';
        
        const row = document.createElement('tr');
        row.innerHTML = `
            <td>${formatDate(entry.date)}</td>
            <td>${accountName}</td>
            <td>${entry.description}</td>
            <td class="currency-amount">${entry.debit > 0 ? formatCurrency(entry.debit, entry.currency) : '-'}</td>
            <td class="currency-amount">${entry.credit > 0 ? formatCurrency(entry.credit, entry.currency) : '-'}</td>
            <td class="currency-amount">${formatCurrency(entry.balance, entry.currency)}</td>
            <td>${entry.currency}</td>
        `;
        
        tbody.appendChild(row);
    });
}

// Trial Balance
function generateTrialBalance() {
    const currency = document.getElementById('trialCurrency').value;
    const trialData = {};
    
    // Calculate balances for each account
    accounts.forEach(account => {
        const accountLedger = generalLedger.filter(entry => {
            return entry.accountId === account.id && 
                   (!currency || entry.currency === currency);
        });
        
        if (accountLedger.length === 0) return;
        
        const totals = accountLedger.reduce((acc, entry) => {
            acc.debit += entry.debit;
            acc.credit += entry.credit;
            return acc;
        }, { debit: 0, credit: 0 });
        
        let balance = 0;
        if (account.type === 'Asset' || account.type === 'Expense') {
            balance = totals.debit - totals.credit;
        } else {
            balance = totals.credit - totals.debit;
        }
        
        if (totals.debit > 0 || totals.credit > 0) {
            trialData[account.id] = {
                code: account.code,
                name: account.name,
                debitTotal: totals.debit,
                creditTotal: totals.credit,
                balance: balance,
                currency: currency || 'متعدد'
            };
        }
    });
    
    renderTrialBalanceTable(Object.values(trialData));
}

function renderTrialBalanceTable(trialData) {
    const tbody = document.getElementById('trialTableBody');
    tbody.innerHTML = '';
    
    if (trialData.length === 0) {
        tbody.innerHTML = '<tr><td colspan="6" class="text-center">لا توجد بيانات لعرضها</td></tr>';
        return;
    }
    
    let totalDebit = 0;
    let totalCredit = 0;
    
    trialData.forEach(item => {
        totalDebit += item.debitTotal;
        totalCredit += item.creditTotal;
        
        const row = document.createElement('tr');
        row.innerHTML = `
            <td>${item.code}</td>
            <td>${item.name}</td>
            <td class="currency-amount">${formatCurrency(item.debitTotal)}</td>
            <td class="currency-amount">${formatCurrency(item.creditTotal)}</td>
            <td class="currency-amount">${formatCurrency(Math.abs(item.balance))}</td>
            <td>${item.currency}</td>
        `;
        
        tbody.appendChild(row);
    });
    
    // Add total row
    const totalRow = document.createElement('tr');
    totalRow.style.fontWeight = 'bold';
    totalRow.style.backgroundColor = 'var(--neutral-light)';
    totalRow.innerHTML = `
        <td colspan="2">الإجمالي</td>
        <td class="currency-amount">${formatCurrency(totalDebit)}</td>
        <td class="currency-amount">${formatCurrency(totalCredit)}</td>
        <td class="currency-amount">-</td>
        <td>-</td>
    `;
    
    tbody.appendChild(totalRow);
}

// Utility Functions
function formatCurrency(amount, currency = null) {
    const symbol = currency ? currencySymbols[currency] || currency : '';
    return `${amount.toFixed(2)} ${symbol}`.trim();
}

function formatDate(dateString) {
    const date = new Date(dateString);
    const options = { 
        year: 'numeric', 
        month: 'long', 
        day: 'numeric',
        calendar: 'arabic'
    };
    return date.toLocaleDateString('ar-SA', options);
}

// Export functionality
document.getElementById('exportBtn').addEventListener('click', function() {
    const activeSection = document.querySelector('.content-section.active').id;
    
    switch(activeSection) {
        case 'accounts':
            exportAccounts();
            break;
        case 'journal':
            exportJournalEntries();
            break;
        case 'ledger':
            exportGeneralLedger();
            break;
        case 'trial':
            exportTrialBalance();
            break;
    }
});

function exportAccounts() {
    const csvContent = [
        ['رمز الحساب', 'اسم الحساب', 'النوع', 'الحساب الأب', 'العملة', 'الحالة'],
        ...accounts.map(acc => [
            acc.code,
            acc.name,
            getTypeInArabic(acc.type),
            acc.parentId ? accounts.find(parent => parent.id === acc.parentId)?.name || '' : '',
            acc.currency,
            acc.status === 'Active' ? 'نشط' : 'غير نشط'
        ])
    ];
    
    downloadCSV(csvContent, 'شجرة_الحسابات.csv');
}

function exportJournalEntries() {
    const csvContent = [
        ['التاريخ', 'الوصف', 'رقم المرجع', 'الحساب', 'المدين', 'الدائن', 'العملة']
    ];
    
    journalEntries.forEach(entry => {
        entry.details.forEach(detail => {
            const account = accounts.find(acc => acc.id === detail.accountId);
            csvContent.push([
                formatDate(entry.date),
                entry.description,
                entry.referenceNo || '',
                account ? account.name : 'حساب محذوف',
                detail.debit || '',
                detail.credit || '',
                detail.currency
            ]);
        });
    });
    
    downloadCSV(csvContent, 'القيود_اليومية.csv');
}

function exportGeneralLedger() {
    const csvContent = [
        ['التاريخ', 'اسم الحساب', 'الوصف', 'المدين', 'الدائن', 'الرصيد', 'العملة'],
        ...generalLedger.map(entry => {
            const account = accounts.find(acc => acc.id === entry.accountId);
            return [
                formatDate(entry.date),
                account ? account.name : 'حساب محذوف',
                entry.description,
                entry.debit || '',
                entry.credit || '',
                entry.balance,
                entry.currency
            ];
        })
    ];
    
    downloadCSV(csvContent, 'دفتر_الأستاذ_العام.csv');
}

function exportTrialBalance() {
    // Generate current trial balance data
    const trialData = {};
    
    accounts.forEach(account => {
        const accountLedger = generalLedger.filter(entry => entry.accountId === account.id);
        
        if (accountLedger.length === 0) return;
        
        const totals = accountLedger.reduce((acc, entry) => {
            acc.debit += entry.debit;
            acc.credit += entry.credit;
            return acc;
        }, { debit: 0, credit: 0 });
        
        let balance = 0;
        if (account.type === 'Asset' || account.type === 'Expense') {
            balance = totals.debit - totals.credit;
        } else {
            balance = totals.credit - totals.debit;
        }
        
        if (totals.debit > 0 || totals.credit > 0) {
            trialData[account.id] = {
                code: account.code,
                name: account.name,
                debitTotal: totals.debit,
                creditTotal: totals.credit,
                balance: Math.abs(balance)
            };
        }
    });
    
    const csvContent = [
        ['رمز الحساب', 'اسم الحساب', 'إجمالي المدين', 'إجمالي الدائن', 'الرصيد'],
        ...Object.values(trialData).map(item => [
            item.code,
            item.name,
            item.debitTotal,
            item.creditTotal,
            item.balance
        ])
    ];
    
    downloadCSV(csvContent, 'ميزان_المراجعة.csv');
}

function downloadCSV(data, filename) {
    const csvContent = data.map(row => row.join(',')).join('\n');
    const blob = new Blob(['\uFEFF' + csvContent], { type: 'text/csv;charset=utf-8;' });
    const link = document.createElement('a');
    link.href = URL.createObjectURL(blob);
    link.download = filename;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
}

// Initialize journal detail balance tracking
document.addEventListener('input', function(e) {
    if (e.target.classList.contains('detail-debit') || e.target.classList.contains('detail-credit')) {
        updateJournalBalance();
    }
});