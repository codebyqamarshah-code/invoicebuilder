// Global state
let currentUser = null;
let currentInvoiceId = null;
let currentInvoiceData = null;
let currencySymbols = {
    'USD': '$',
    'PKR': '₨',
    'EUR': '€',
    'GBP': '£'
};
let exchangeRates = {
    'USD': 1,
    'PKR': 278.50,
    'EUR': 0.92,
    'GBP': 0.79
};

document.addEventListener('DOMContentLoaded', function () {
    initApp();
});

function initApp() {
    console.log('🔄 App initializing...');

    // Check if user is already logged in
    const userData = localStorage.getItem('userData');

    if (userData) {
        try {
            currentUser = JSON.parse(userData);
            console.log('✅ User found in localStorage:', currentUser.email);
            showDashboard();
            loadUserInvoices();
        } catch (error) {
            console.error('❌ Error parsing user data:', error);
            showAuth();
        }
    } else {
        console.log('👤 No user data found, showing auth form');
        showAuth();
    }

    setupEventListeners();
}

function setupEventListeners() {
    console.log('🔧 Setting up event listeners...');

    // Auth event listeners
    document.getElementById('showSignup')?.addEventListener('click', (e) => {
        e.preventDefault();
        document.getElementById('loginPage').classList.add('hidden');
        document.getElementById('signupPage').classList.remove('hidden');
        console.log('🔄 Switching to signup page');
    });

    document.getElementById('showLogin')?.addEventListener('click', (e) => {
        e.preventDefault();
        document.getElementById('signupPage').classList.add('hidden');
        document.getElementById('loginPage').classList.remove('hidden');
        console.log('🔄 Switching to login page');
    });

    document.getElementById('loginBtn')?.addEventListener('click', handleLogin);
    document.getElementById('signupBtn')?.addEventListener('click', handleSignup);
    document.getElementById('guestBtn')?.addEventListener('click', handleGuestAccess);
    document.getElementById('guestBtnSignup')?.addEventListener('click', handleGuestAccess);
    document.getElementById('logoutBtn')?.addEventListener('click', handleLogout);
    document.getElementById('newInvoiceBtn')?.addEventListener('click', showInvoiceBuilder);
    document.getElementById('backToDashboard')?.addEventListener('click', showDashboard);

    // User type selection
    document.querySelectorAll('.user-type-btn').forEach(btn => {
        btn.addEventListener('click', function () {
            document.querySelectorAll('.user-type-btn').forEach(b => b.classList.remove('active'));
            this.classList.add('active');
            console.log('👤 User type selected:', this.dataset.type);
        });
    });

    // Business type selection
    document.querySelectorAll('.business-type-btn').forEach(btn => {
        btn.addEventListener('click', function () {
            document.querySelectorAll('.business-type-btn').forEach(b => b.classList.remove('active'));
            this.classList.add('active');
            console.log('🏢 Business type selected:', this.textContent);
        });
    });

    console.log('✅ All event listeners set up successfully');
}

function validateEmail(email) {
    const re = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    return re.test(email);
}

function validatePassword(password) {
    return password.length >= 6;
}

function showError(elementId, message) {
    const errorElement = document.getElementById(elementId);
    errorElement.textContent = message;
    errorElement.classList.remove('hidden');
}

function hideError(elementId) {
    const errorElement = document.getElementById(elementId);
    errorElement.classList.add('hidden');
}

function showLoading(button) {
    button.classList.add('loading');
    button.disabled = true;
    button.innerHTML = '<i class="fas fa-spinner fa-spin"></i> Processing...';
}

function hideLoading(button, originalText) {
    button.classList.remove('loading');
    button.disabled = false;
    button.innerHTML = originalText;
}

// FIXED: Login function using localStorage
async function handleLogin() {
    const email = document.getElementById('email').value;
    const password = document.getElementById('password').value;
    const loginBtn = document.getElementById('loginBtn');
    const originalText = loginBtn.innerHTML;

    // Reset errors
    hideError('emailError');
    hideError('passwordError');

    let hasError = false;

    if (!email) {
        showError('emailError', 'Email is required');
        hasError = true;
    } else if (!validateEmail(email)) {
        showError('emailError', 'Please enter a valid email');
        hasError = true;
    }

    if (!password) {
        showError('passwordError', 'Password is required');
        hasError = true;
    }

    if (hasError) return;

    console.log('🔐 Login attempt for:', email);
    showLoading(loginBtn);

    // Simulate API call delay
    setTimeout(() => {
        try {
            // Check if user exists in localStorage
            const users = JSON.parse(localStorage.getItem('users') || '[]');
            const user = users.find(u => u.email === email && u.password === password);

            if (user) {
                // Login successful
                currentUser = {
                    id: user.id,
                    fullName: user.fullName,
                    email: user.email,
                    userType: user.userType
                };

                localStorage.setItem('userData', JSON.stringify(currentUser));
                console.log('✅ Login successful, user saved to localStorage');

                // Load user invoices
                loadUserInvoices();
                showDashboard();
            } else {
                showError('passwordError', 'Invalid email or password');
            }
        } catch (error) {
            console.error('Login error:', error);
            showError('passwordError', 'Login failed. Please try again.');
        } finally {
            hideLoading(loginBtn, originalText);
        }
    }, 1000);
}

// FIXED: Signup function using localStorage
async function handleSignup() {
    const firstName = document.getElementById('firstName').value;
    const lastName = document.getElementById('lastName').value;
    const email = document.getElementById('signup-email').value;
    const password = document.getElementById('signup-password').value;
    const confirmPassword = document.getElementById('confirm-password').value;
    const businessLine = document.getElementById('businessLine').value;
    const signupBtn = document.getElementById('signupBtn');
    const originalText = signupBtn.innerHTML;

    // Reset errors
    hideError('firstNameError');
    hideError('lastNameError');
    hideError('signupEmailError');
    hideError('signupPasswordError');
    hideError('confirmPasswordError');
    hideError('businessLineError');

    let hasError = false;

    if (!firstName) {
        showError('firstNameError', 'First name is required');
        hasError = true;
    }

    if (!lastName) {
        showError('lastNameError', 'Last name is required');
        hasError = true;
    }

    if (!email) {
        showError('signupEmailError', 'Email is required');
        hasError = true;
    } else if (!validateEmail(email)) {
        showError('signupEmailError', 'Please enter a valid email');
        hasError = true;
    }

    if (!password) {
        showError('signupPasswordError', 'Password is required');
        hasError = true;
    } else if (!validatePassword(password)) {
        showError('signupPasswordError', 'Password must be at least 6 characters');
        hasError = true;
    }

    if (!confirmPassword) {
        showError('confirmPasswordError', 'Please confirm your password');
        hasError = true;
    } else if (password !== confirmPassword) {
        showError('confirmPasswordError', 'Passwords do not match');
        hasError = true;
    }

    if (!businessLine) {
        showError('businessLineError', 'Business line is required');
        hasError = true;
    }

    if (hasError) return;

    console.log('📝 Signup attempt for:', email);
    showLoading(signupBtn);

    // Simulate API call delay
    setTimeout(() => {
        try {
            // Check if user already exists
            const users = JSON.parse(localStorage.getItem('users') || '[]');
            const existingUser = users.find(u => u.email === email);

            if (existingUser) {
                showError('signupEmailError', 'User already exists with this email');
                hideLoading(signupBtn, originalText);
                return;
            }

            const userType = document.querySelector('.user-type-btn.active')?.dataset.type || 'individual';
            const businessType = document.querySelector('.business-type-btn.active')?.textContent || 'online';

            // Create new user
            const newUser = {
                id: 'user_' + Date.now(),
                firstName,
                lastName,
                fullName: `${firstName} ${lastName}`,
                email,
                password, // Note: In real app, encrypt password
                userType,
                businessType,
                businessLine,
                createdAt: new Date().toISOString()
            };

            // Save to users list
            users.push(newUser);
            localStorage.setItem('users', JSON.stringify(users));

            // Set as current user
            currentUser = {
                id: newUser.id,
                fullName: newUser.fullName,
                email: newUser.email,
                userType: newUser.userType
            };

            localStorage.setItem('userData', JSON.stringify(currentUser));
            console.log('✅ Signup successful, user saved to localStorage');

            alert('Account created successfully! You are now logged in.');
            showDashboard();
        } catch (error) {
            console.error('Signup error:', error);
            showError('signupEmailError', 'Signup failed. Please try again.');
        } finally {
            hideLoading(signupBtn, originalText);
        }
    }, 1000);
}

function handleGuestAccess() {
    console.log('👤 Guest access requested');

    currentUser = {
        id: 'guest_' + Date.now(),
        fullName: 'Guest User',
        email: 'guest@example.com',
        userType: 'guest'
    };

    localStorage.setItem('userData', JSON.stringify(currentUser));
    console.log(' Guest session started');
    showInvoiceBuilder(); // Guest goes directly to invoice builder
}

function handleLogout() {
    console.log(' Logout requested');

    localStorage.removeItem('userData');
    currentUser = null;
    console.log(' User logged out, localStorage cleared');

    // Reload the page to reset the application state
    location.reload();
}

function showAuth() {
    console.log(' Showing authentication form');

    document.getElementById('authContainer').classList.remove('hidden');
    document.getElementById('dashboardContainer').classList.add('hidden');
    document.getElementById('invoiceBuilderContainer').classList.add('hidden');

    // Reset forms
    document.getElementById('email').value = '';
    document.getElementById('password').value = '';
    document.getElementById('firstName').value = '';
    document.getElementById('lastName').value = '';
    document.getElementById('signup-email').value = '';
    document.getElementById('signup-password').value = '';
    document.getElementById('confirm-password').value = '';
    document.getElementById('businessLine').value = '';

    // Reset errors
    hideError('emailError');
    hideError('passwordError');
    hideError('firstNameError');
    hideError('lastNameError');
    hideError('signupEmailError');
    hideError('signupPasswordError');
    hideError('confirmPasswordError');
    hideError('businessLineError');

    // Show login page by default
    document.getElementById('loginPage').classList.remove('hidden');
    document.getElementById('signupPage').classList.add('hidden');
}

async function showDashboard() {
    console.log(' Showing dashboard for user:', currentUser?.email);

    document.getElementById('authContainer').classList.add('hidden');
    document.getElementById('dashboardContainer').classList.remove('hidden');
    document.getElementById('invoiceBuilderContainer').classList.add('hidden');

    // Load user invoices if not guest
    if (currentUser && currentUser.userType !== 'guest') {
        await loadUserInvoices();
    }
}

function showInvoiceBuilder(invoiceId = null) {
    console.log(' Opening invoice builder', invoiceId ? 'for editing invoice: ' + invoiceId : 'for new invoice');

    document.getElementById('authContainer').classList.add('hidden');
    document.getElementById('dashboardContainer').classList.add('hidden');
    document.getElementById('invoiceBuilderContainer').classList.remove('hidden');
    initInvoiceBuilder(invoiceId);
}

// FIXED: Load invoices from localStorage
async function loadUserInvoices() {
    if (!currentUser || currentUser.userType === 'guest') return;

    try {
        console.log(' Loading invoices for user:', currentUser.id);

        // Load from localStorage
        const invoices = JSON.parse(localStorage.getItem('invoices') || '[]');
        const userInvoices = invoices.filter(inv => inv.userId === currentUser.id);

        displayInvoices(userInvoices);
    } catch (error) {
        console.error('Error loading invoices:', error);
    }
}

function displayInvoices(invoices) {
    const invoicesTableBody = document.getElementById('invoicesTableBody');

    if (!invoices || invoices.length === 0) {
        invoicesTableBody.innerHTML = '<tr><td colspan="7" class="px-6 py-4 text-center text-sm text-gray-500">No invoices found</td></tr>';
        return;
    }

    invoicesTableBody.innerHTML = invoices.map(invoice => `
                <tr>
                    <td class="px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-900">${invoice.invoiceNumber}</td>
                    <td class="px-6 py-4 whitespace-nowrap text-sm text-gray-500">${invoice.template}</td>
                    <td class="px-6 py-4 whitespace-nowrap text-sm text-gray-500">${invoice.receiver?.companyName || 'N/A'}</td>
                    <td class="px-6 py-4 whitespace-nowrap text-sm text-gray-500">${new Date(invoice.issueDate).toLocaleDateString()}</td>
                    <td class="px-6 py-4 whitespace-nowrap text-sm text-gray-500">${new Date(invoice.dueDate).toLocaleDateString()}</td>
                    <td class="px-6 py-4 whitespace-nowrap text-sm text-gray-500">${invoice.total}</td>
                    <td class="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                        <button class="action-btn edit-btn" data-id="${invoice.id}">
                            <i class="fas fa-edit"></i> Edit
                        </button>
                        <button class="action-btn delete-btn" data-id="${invoice.id}">
                            <i class="fas fa-trash"></i> Delete
                        </button>
                    </td>
                </tr>
            `).join('');

    // Add event listeners for edit and delete buttons
    document.querySelectorAll('.edit-btn').forEach(btn => {
        btn.addEventListener('click', function () {
            const invoiceId = this.getAttribute('data-id');
            editInvoice(invoiceId);
        });
    });

    document.querySelectorAll('.delete-btn').forEach(btn => {
        btn.addEventListener('click', function () {
            const invoiceId = this.getAttribute('data-id');
            deleteInvoice(invoiceId);
        });
    });
}

function editInvoice(invoiceId) {
    console.log(' Editing invoice:', invoiceId);

    // Load invoice data from localStorage
    const invoices = JSON.parse(localStorage.getItem('invoices') || '[]');
    const invoice = invoices.find(inv => inv.id === invoiceId);

    if (invoice) {
        // Set current invoice data for editing
        currentInvoiceData = invoice;
        currentInvoiceId = invoiceId;

        // Open invoice builder with the invoice data
        showInvoiceBuilder(invoiceId);
    } else {
        alert('Invoice not found!');
    }
}

function deleteInvoice(invoiceId) {
    console.log(' Deleting invoice:', invoiceId);

    if (confirm('Are you sure you want to delete this invoice?')) {
        // Remove invoice from localStorage
        const invoices = JSON.parse(localStorage.getItem('invoices') || '[]');
        const updatedInvoices = invoices.filter(inv => inv.id !== invoiceId);
        localStorage.setItem('invoices', JSON.stringify(updatedInvoices));

        // Reload the invoices table
        loadUserInvoices();
        alert('Invoice deleted successfully!');
    }
}

function initInvoiceBuilder(invoiceId = null) {
    console.log(' Initializing invoice builder...');

    // If editing an existing invoice, load its data
    if (invoiceId) {
        loadInvoiceData(invoiceId);
    } else {
        // Reset form for new invoice
        resetInvoiceForm();
    }

    // Logo Upload Functionality
    const logoUpload = document.getElementById('logoUpload');
    const logoInput = document.getElementById('logoInput');
    const logoPreview = document.getElementById('logoPreview');
    const logoText = document.getElementById('logoText');

    if (logoUpload) {
        logoUpload.addEventListener('click', function () {
            logoInput.click();
        });

        logoInput.addEventListener('change', function (e) {
            if (this.files.length > 0) {
                handleLogoFile(this.files[0]);
            }
        });
    }

    function handleLogoFile(file) {
        if (file && file.type.startsWith('image/')) {
            const reader = new FileReader();
            reader.onload = function (e) {
                logoPreview.src = e.target.result;
                logoPreview.classList.remove('hidden');
                logoText.textContent = 'Logo uploaded';
                console.log(' Logo uploaded successfully');
            };
            reader.readAsDataURL(file);
        }
    }

    // Modal Functionality
    const formModal = document.getElementById('formModal');
    const openSenderModal = document.getElementById('openSenderModal');
    const openReceiverModal = document.getElementById('openReceiverModal');
    const closeModal = document.getElementById('closeModal');
    const cancelBtn = document.getElementById('cancelBtn');
    const saveBtn = document.getElementById('saveBtn');
    const formTitle = document.getElementById('formTitle');

    let currentModalType = 'sender';

    if (openSenderModal) {
        openSenderModal.addEventListener('click', function (e) {
            e.stopPropagation();
            currentModalType = 'sender';
            formTitle.textContent = 'Set Sender Data';
            formModal.classList.remove('hidden');
            console.log(' Opening sender modal');
        });
    }

    if (openReceiverModal) {
        openReceiverModal.addEventListener('click', function (e) {
            e.stopPropagation();
            currentModalType = 'receiver';
            formTitle.textContent = 'Set Receiver Data';
            formModal.classList.remove('hidden');
            console.log(' Opening receiver modal');
        });
    }

    function closeModalFunc() {
        formModal.classList.add('hidden');
        console.log('❌ Modal closed');
    }

    if (closeModal) {
        closeModal.addEventListener('click', closeModalFunc);
    }
    if (cancelBtn) {
        cancelBtn.addEventListener('click', closeModalFunc);
    }

    if (saveBtn) {
        saveBtn.addEventListener('click', function () {
            const companyName = document.getElementById('companyName').value;
            const firstName = document.getElementById('firstNameModal').value;
            const lastName = document.getElementById('lastNameModal').value;
            const email = document.getElementById('emailModal').value;
            const phone = document.getElementById('phone').value;
            const address1 = document.getElementById('address1').value;
            const city = document.getElementById('city').value;
            const country = document.getElementById('country').value;

            if (currentModalType === 'sender') {
                document.getElementById('senderName').textContent = companyName || 'Sender name';
                document.getElementById('senderDetails').textContent =
                    [email, phone, address1, city, country].filter(Boolean).join(', ') || 'Sender contact details';
                console.log(' Sender information updated');
            } else {
                document.getElementById('receiverName').textContent = companyName || 'Recipient name';
                document.getElementById('receiverDetails').textContent =
                    [email, phone, address1, city, country].filter(Boolean).join(', ') || 'Recipient contact details';
                console.log(' Receiver information updated');
            }

            closeModalFunc();
        });
    }

    // Add Item Button
    const addItemBtn = document.getElementById('addItem');
    if (addItemBtn) {
        addItemBtn.addEventListener('click', addNewItem);
    }

    // Invoice Table Functionality
    const invoiceTable = document.getElementById('invoiceTable')?.getElementsByTagName('tbody')[0];

    if (invoiceTable && invoiceTable.rows.length === 0 && !invoiceId) {
        addNewItem();
    }

    // Currency Select
    const currencySelect = document.getElementById('currencySelect');
    if (currencySelect) {
        currencySelect.addEventListener('change', updateCurrency);
    }

    // Payment Button
    const addPaymentBtn = document.getElementById('addPaymentBtn');
    if (addPaymentBtn) {
        addPaymentBtn.addEventListener('click', function () {
            const paymentSection = document.getElementById('paymentDetailsSection');
            if (paymentSection.classList.contains('hidden')) {
                paymentSection.classList.remove('hidden');
                addPaymentBtn.textContent = 'Hide Payment';
            } else {
                paymentSection.classList.add('hidden');
                addPaymentBtn.textContent = 'Add Payment';
            }
        });
    }

    // Additional button functionalities
    const downloadPdfBtn = document.getElementById('downloadPdfBtn');
    const deleteInvoiceBtn = document.getElementById('deleteInvoiceBtn');
    const saveInvoiceBtn = document.getElementById('saveInvoiceBtn');

    if (downloadPdfBtn) {
        downloadPdfBtn.addEventListener('click', function () {
            const element = document.getElementById('invoice-content');
            html2pdf().from(element).save('invoice.pdf');
            console.log('PDF downloaded');
        });
    }

    if (deleteInvoiceBtn) {
        deleteInvoiceBtn.addEventListener('click', function () {
            if (confirm('Are you sure you want to delete this invoice?')) {
                if (currentInvoiceId) {
                    // Delete existing invoice
                    deleteInvoice(currentInvoiceId);
                }
                alert('Invoice deleted successfully!');
                console.log(' Invoice deleted');
                showDashboard();
            }
        });
    }

    if (saveInvoiceBtn) {
        saveInvoiceBtn.addEventListener('click', async function () {
            await saveInvoiceToStorage();
        });
    }

    // Custom Field Functionality
    const addCustomFieldBtn = document.getElementById('addCustomFieldBtn');
    const customFieldModal = document.getElementById('customFieldModal');
    const closeCustomFieldModal = document.getElementById('closeCustomFieldModal');
    const cancelCustomField = document.getElementById('cancelCustomField');
    const customFieldForm = document.getElementById('customFieldForm');

    if (addCustomFieldBtn) {
        addCustomFieldBtn.addEventListener('click', function () {
            customFieldModal.classList.remove('hidden');
        });
    }

    if (closeCustomFieldModal) {
        closeCustomFieldModal.addEventListener('click', function () {
            customFieldModal.classList.add('hidden');
        });
    }

    if (cancelCustomField) {
        cancelCustomField.addEventListener('click', function () {
            customFieldModal.classList.add('hidden');
        });
    }

    if (customFieldForm) {
        customFieldForm.addEventListener('submit', function (e) {
            e.preventDefault();
            const label = document.getElementById('customFieldLabel').value;
            const value = document.getElementById('customFieldValue').value;

            addCustomField(label, value);
            customFieldModal.classList.add('hidden');
            customFieldForm.reset();
        });
    }

    // Company Info Functionality
    const addCompanyInfoBtn = document.getElementById('addCompanyInfoBtn');
    if (addCompanyInfoBtn) {
        addCompanyInfoBtn.addEventListener('click', function () {
            addCompanyInfo();
        });
    }

    console.log(' Invoice builder initialized successfully');
}

function loadInvoiceData(invoiceId) {
    console.log(' Loading invoice data for:', invoiceId);

    // Load invoice from localStorage
    const invoices = JSON.parse(localStorage.getItem('invoices') || '[]');
    const invoice = invoices.find(inv => inv.id === invoiceId);

    if (invoice) {
        // Populate form fields with invoice data
        document.getElementById('invoiceNumber').value = invoice.invoiceNumber || '0001';
        document.getElementById('issueDate').value = invoice.issueDate || new Date().toISOString().split('T')[0];
        document.getElementById('dueDate').value = invoice.dueDate || new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString().split('T')[0];
        document.getElementById('templateSelect').value = invoice.template || 'Blank Template';

        // Set logo if available
        if (invoice.logo) {
            document.getElementById('logoPreview').src = invoice.logo;
            document.getElementById('logoPreview').classList.remove('hidden');
            document.getElementById('logoText').textContent = 'Logo uploaded';
        }

        // Set sender and receiver data
        if (invoice.sender) {
            document.getElementById('senderName').textContent = invoice.sender.companyName || 'Sender name';
            document.getElementById('senderDetails').textContent =
                [invoice.sender.email, invoice.sender.phone, invoice.sender.address1,
                invoice.sender.city, invoice.sender.country].filter(Boolean).join(', ') || 'Sender contact details';
        }

        if (invoice.receiver) {
            document.getElementById('receiverName').textContent = invoice.receiver.companyName || 'Recipient name';
            document.getElementById('receiverDetails').textContent =
                [invoice.receiver.email, invoice.receiver.phone, invoice.receiver.address1,
                invoice.receiver.city, invoice.receiver.country].filter(Boolean).join(', ') || 'Recipient contact details';
        }

        // Load invoice items
        const tbody = document.getElementById('invoiceTable').getElementsByTagName('tbody')[0];
        tbody.innerHTML = '';

        if (invoice.items && invoice.items.length > 0) {
            invoice.items.forEach(item => {
                addItemToTable(item.description, item.quantity, item.price);
            });
        } else {
            addNewItem();
        }

        // Set currency
        document.getElementById('currencySelect').value = invoice.currency || 'USD';

        // Set terms
        document.getElementById('invoiceTerms').value = invoice.terms || '';

        // Set payment details if available
        if (invoice.payment) {
            document.getElementById('paymentDetailsSection').classList.remove('hidden');
            document.getElementById('paymentMethod').value = invoice.payment.method || 'bank';
            document.getElementById('paymentDueDate').value = invoice.payment.dueDate || '';
            document.getElementById('paymentInstructions').value = invoice.payment.instructions || '';
            document.getElementById('addPaymentBtn').textContent = 'Hide Payment';
        }

        // Update totals
        updateTotals();

        console.log(' Invoice data loaded successfully');
    } else {
        console.error(' Invoice not found:', invoiceId);
    }
}

function resetInvoiceForm() {
    console.log(' Resetting invoice form for new invoice');

    // Reset form fields
    document.getElementById('invoiceNumber').value = '0004';
    document.getElementById('issueDate').value = '2025-10-06';
    document.getElementById('dueDate').value = '2025-11-06';
    document.getElementById('templateSelect').value = 'Blank Template';

    // Reset logo
    document.getElementById('logoPreview').src = '';
    document.getElementById('logoPreview').classList.add('hidden');
    document.getElementById('logoText').textContent = 'Choose logo or drop it here';

    // Reset sender and receiver
    document.getElementById('senderName').textContent = 'Sender name';
    document.getElementById('senderDetails').textContent = 'Sender contact details';
    document.getElementById('receiverName').textContent = 'Recipient name';
    document.getElementById('receiverDetails').textContent = 'Recipient contact details';

    // Reset items
    const tbody = document.getElementById('invoiceTable').getElementsByTagName('tbody')[0];
    tbody.innerHTML = '';
    addNewItem();

    // Reset currency and terms
    document.getElementById('currencySelect').value = 'USD';
    document.getElementById('invoiceTerms').value = '';

    // Reset payment details
    document.getElementById('paymentDetailsSection').classList.add('hidden');
    document.getElementById('paymentMethod').value = 'bank';
    document.getElementById('paymentDueDate').value = '';
    document.getElementById('paymentInstructions').value = '';
    document.getElementById('addPaymentBtn').textContent = 'Add Payment';

    // Reset custom fields and company info
    document.getElementById('customFieldsSection').innerHTML = '';
    document.getElementById('companyInfoSection').innerHTML = '';

    // Update totals
    updateTotals();

    // Reset current invoice data
    currentInvoiceData = null;
    currentInvoiceId = null;
}

// FIXED: Save invoice to localStorage with better error handling
async function saveInvoiceToStorage() {
    if (!currentUser) {
        alert('Please login to save invoices.');
        return;
    }

    const saveBtn = document.getElementById('saveInvoiceBtn');
    const originalText = saveBtn.innerHTML;
    showLoading(saveBtn);

    try {
        // Safely collect all invoice data with null checks
        const invoiceNumber = document.getElementById('invoiceNumber');
        const issueDate = document.getElementById('issueDate');
        const dueDate = document.getElementById('dueDate');
        const templateSelect = document.getElementById('templateSelect');
        const logoPreview = document.getElementById('logoPreview');
        const senderName = document.getElementById('senderName');
        const receiverName = document.getElementById('receiverName');
        const subtotal = document.getElementById('subtotal');
        const tax = document.getElementById('tax');
        const total = document.getElementById('total');
        const currencySelect = document.getElementById('currencySelect');
        const invoiceTerms = document.getElementById('invoiceTerms');
        const paymentDetailsSection = document.getElementById('paymentDetailsSection');
        const paymentMethod = document.getElementById('paymentMethod');
        const paymentDueDate = document.getElementById('paymentDueDate');
        const paymentInstructions = document.getElementById('paymentInstructions');

        // Validate required elements exist
        if (!invoiceNumber || !issueDate || !dueDate) {
            throw new Error('Required invoice fields are missing');
        }

        const invoiceData = {
            id: currentInvoiceId || 'inv_' + Date.now(),
            userId: currentUser.id,
            invoiceNumber: invoiceNumber.value || '0001',
            issueDate: issueDate.value || new Date().toISOString().split('T')[0],
            dueDate: dueDate.value || new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString().split('T')[0],
            template: templateSelect?.value || 'Blank Template',
            logo: logoPreview?.src || '',
            sender: {
                companyName: senderName?.textContent || 'Sender name',
            },
            receiver: {
                companyName: receiverName?.textContent || 'Recipient name',
            },
            items: getInvoiceItems(),
            subtotal: parseFloat(subtotal?.textContent.replace(/[^\d.-]/g, '') || 0),
            tax: parseFloat(tax?.textContent.replace(/[^\d.-]/g, '') || 0),
            total: parseFloat(total?.textContent.replace(/[^\d.-]/g, '') || 0),
            currency: currencySelect?.value || 'USD',
            terms: invoiceTerms?.value || '',
            payment: paymentDetailsSection?.classList.contains('hidden') ? null : {
                method: paymentMethod?.value || 'bank',
                dueDate: paymentDueDate?.value || '',
                instructions: paymentInstructions?.value || ''
            },
            createdAt: currentInvoiceData?.createdAt || new Date().toISOString(),
            updatedAt: new Date().toISOString()
        };

        console.log(' Saving invoice data:', invoiceData);

        // Save to localStorage
        const invoices = JSON.parse(localStorage.getItem('invoices') || '[]');

        if (currentInvoiceId) {
            // Update existing invoice
            const index = invoices.findIndex(inv => inv.id === currentInvoiceId);
            if (index !== -1) {
                invoices[index] = invoiceData;
            }
        } else {
            // Add new invoice
            invoices.push(invoiceData);
        }

        localStorage.setItem('invoices', JSON.stringify(invoices));

        alert(' Invoice saved successfully!');
        console.log(' Invoice saved to localStorage:', invoiceData);

        // Reload invoices in dashboard
        await loadUserInvoices();

        // Optionally go back to dashboard
        showDashboard();
    } catch (error) {
        console.error(' Error saving invoice:', error);
        alert(' Error saving invoice: ' + error.message);
    } finally {
        hideLoading(saveBtn, originalText);
    }
}

// FIXED: Get invoice items with better error handling
function getInvoiceItems() {
    const items = [];
    try {
        const invoiceTable = document.getElementById('invoiceTable');
        if (!invoiceTable) return items;

        const tbody = invoiceTable.getElementsByTagName('tbody')[0];
        if (!tbody) return items;

        const rows = tbody.querySelectorAll('tr');

        rows.forEach(row => {
            try {
                // Safely get input elements
                const descriptionInput = row.querySelector('input[type="text"]');
                const numberInputs = row.querySelectorAll('input[type="number"]');

                const description = descriptionInput?.value || '';
                const quantity = parseFloat(numberInputs[0]?.value) || 0;
                const price = parseFloat(numberInputs[1]?.value) || 0;
                const total = quantity * price;

                if (description.trim()) {
                    items.push({
                        description: description.trim(),
                        quantity,
                        price,
                        total
                    });
                }
            } catch (rowError) {
                console.warn('Error processing row:', rowError);
            }
        });
    } catch (error) {
        console.error('Error getting invoice items:', error);
    }

    return items;
}

function updateCurrency() {
    const currencySelect = document.getElementById('currencySelect');
    const selectedCurrency = currencySelect.value;
    const symbol = currencySymbols[selectedCurrency] || '$';

    console.log('💱 Currency changed to:', selectedCurrency);

    // Update all currency displays
    updateTotals();
}

function addNewItem() {
    const invoiceTable = document.getElementById('invoiceTable');
    if (!invoiceTable) return;

    const tbody = invoiceTable.getElementsByTagName('tbody')[0];
    if (!tbody) return;

    addItemToTable('', 1, 0);
    updateTotals();
    console.log(' New item added to invoice');
}

function addItemToTable(description = '', quantity = 1, price = 0) {
    const invoiceTable = document.getElementById('invoiceTable');
    if (!invoiceTable) return;

    const tbody = invoiceTable.getElementsByTagName('tbody')[0];
    if (!tbody) return;

    const newRow = tbody.insertRow();

    const currencySelect = document.getElementById('currencySelect');
    const selectedCurrency = currencySelect?.value || 'USD';
    const symbol = currencySymbols[selectedCurrency] || '$';

    newRow.innerHTML = `
                <td class="p-2 border-b">
                    <input type="text" class="w-full border-none focus:outline-none bg-transparent focus:ring-1 focus:ring-blue-500 rounded px-1" 
                           value="${description}" placeholder="Item description">
                </td>
                <td class="p-2 border-b">
                    <input type="number" class="w-full border-none focus:outline-none bg-transparent text-right focus:ring-1 focus:ring-blue-500 rounded px-1" 
                           value="${quantity}" min="0">
                </td>
                <td class="p-2 border-b">
                    <input type="number" class="w-full border-none focus:outline-none bg-transparent text-right focus:ring-1 focus:ring-blue-500 rounded px-1" 
                           value="${price.toFixed(2)}" min="0" step="0.01">
                </td>
                <td class="p-2 border-b text-right">${symbol}${(quantity * price).toFixed(2)}</td>
                <td class="p-2 border-b text-center">
                    <button class="text-red-500 delete-item">×</button>
                </td>
            `;

    // Add event listeners
    const inputs = newRow.querySelectorAll('input');
    inputs.forEach(input => {
        input.addEventListener('input', updateTotals);
    });

    newRow.querySelector('.delete-item').addEventListener('click', function () {
        newRow.remove();
        updateTotals();
        console.log('➖ Item removed from invoice');
    });
}

function updateTotals() {
    let subtotal = 0;
    const invoiceTable = document.getElementById('invoiceTable');
    if (!invoiceTable) return;

    const currencySelect = document.getElementById('currencySelect');
    const selectedCurrency = currencySelect?.value || 'USD';
    const symbol = currencySymbols[selectedCurrency] || '$';

    const tbody = invoiceTable.getElementsByTagName('tbody')[0];
    if (!tbody) return;

    const rows = tbody.querySelectorAll('tr');

    rows.forEach(row => {
        const numberInputs = row.querySelectorAll('input[type="number"]');
        const totalCell = row.cells[3];

        if (numberInputs.length >= 2 && totalCell) {
            const qty = parseFloat(numberInputs[0]?.value) || 0;
            const price = parseFloat(numberInputs[1]?.value) || 0;
            const total = qty * price;

            totalCell.textContent = `${symbol}${total.toFixed(2)}`;
            subtotal += total;
        }
    });

    const subtotalElement = document.getElementById('subtotal');
    const taxElement = document.getElementById('tax');
    const totalElement = document.getElementById('total');

    const tax = subtotal * 0.1; // 10% tax for example
    const total = subtotal + tax;

    if (subtotalElement) subtotalElement.textContent = `${symbol}${subtotal.toFixed(2)}`;
    if (taxElement) taxElement.textContent = `${symbol}${tax.toFixed(2)}`;
    if (totalElement) totalElement.textContent = `${symbol}${total.toFixed(2)}`;

    console.log('Totals updated - Subtotal:', subtotal, 'Tax:', tax, 'Total:', total);
}

// Custom Field Functions
function addCustomField(label, value) {
    const customFieldsSection = document.getElementById('customFieldsSection');
    if (!customFieldsSection) return;

    const fieldId = 'custom-field-' + Date.now();

    const fieldHTML = `
                <div class="custom-field" id="${fieldId}">
                    <div class="custom-field-header">
                        <span class="custom-field-label">${label}</span>
                        <span class="delete-custom-field" onclick="deleteCustomField('${fieldId}')">×</span>
                    </div>
                    <div class="custom-field-value">${value}</div>
                </div>
            `;

    customFieldsSection.innerHTML += fieldHTML;
    console.log('Custom field added:', label, value);
}

function deleteCustomField(fieldId) {
    const field = document.getElementById(fieldId);
    if (field) {
        field.remove();
        console.log(' Custom field deleted:', fieldId);
    }
}

// Company Info Functions
function addCompanyInfo() {
    const companyInfoSection = document.getElementById('companyInfoSection');
    if (!companyInfoSection) return;

    const infoId = 'company-info-' + Date.now();

    const infoHTML = `
                <div class="custom-field" id="${infoId}">
                    <div class="custom-field-header">
                        <span class="custom-field-label">Company Information</span>
                        <span class="delete-custom-field" onclick="deleteCustomField('${infoId}')">×</span>
                    </div>
                    <div class="grid grid-cols-1 md:grid-cols-2 gap-2 mt-2">
                        <div>
                            <label class="text-xs text-gray-600">Company Name</label>
                            <input type="text" class="w-full border border-gray-300 rounded-md px-2 py-1 text-sm focus:ring-1 focus:ring-blue-500" placeholder="Enter company name">
                        </div>
                        <div>
                            <label class="text-xs text-gray-600">Tax ID</label>
                            <input type="text" class="w-full border border-gray-300 rounded-md px-2 py-1 text-sm focus:ring-1 focus:ring-blue-500" placeholder="Enter tax ID">
                        </div>
                        <div class="md:col-span-2">
                            <label class="text-xs text-gray-600">Address</label>
                            <input type="text" class="w-full border border-gray-300 rounded-md px-2 py-1 text-sm focus:ring-1 focus:ring-blue-500" placeholder="Enter company address">
                        </div>
                    </div>
                </div>
            `;

    companyInfoSection.innerHTML += infoHTML;
    console.log(' Company info section added');
}

// Page reload handler
window.addEventListener('beforeunload', function () {
    console.log(' Page is about to reload...');
});

window.addEventListener('load', function () {
    console.log(' Page fully loaded');
    console.log(' Current user:', currentUser ? currentUser.email : 'No user');
});