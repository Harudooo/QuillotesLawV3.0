document.addEventListener('DOMContentLoaded', () => {
    // Elements
    const loginTrigger = document.getElementById('login-trigger');
    const authModal = document.getElementById('auth-modal');
    const closeModal = document.getElementById('close-modal');

    const loginContainer = document.getElementById('login-container');
    const signupContainer = document.getElementById('signup-container');
    const toSignup = document.getElementById('to-signup');
    const toLogin = document.getElementById('to-login');

    const loginForm = document.getElementById('login-form');
    const signupForm = document.getElementById('signup-form');

    const loggedOutState = document.getElementById('logged-out-state');
    const loggedInState = document.getElementById('logged-in-state');
    const currentUserKey = 'quillotes_current_user';
    const usersKey = 'quillotes_users';
    const useLocalAccountsOnly = true;
    const profileTrigger = document.getElementById('profile-trigger');
    const profileDropdownMenu = document.getElementById('profile-dropdown-menu');
    const editProfileTrigger = document.getElementById('edit-profile-trigger');
    const logoutTrigger = document.getElementById('logout-trigger');

    // Login logic elements
    const loginEmail = document.getElementById('login-email');
    const loginPassword = document.getElementById('login-password');
    const loginError = document.getElementById('login-error');

    // Signup logic elements
    const signupUsername = document.getElementById('signup-username');
    const signupEmail = document.getElementById('signup-email');
    const signupPassword = document.getElementById('signup-password');
    const signupError = document.getElementById('signup-error');
    const usernameStatus = document.getElementById('username-status');
    let usernameIsAvailable = false;
    let usernameCheckTimer;

    const createApiUnavailableError = () => {
        const error = new Error('The online account server is unavailable, so this app is using local browser accounts.');
        error.code = 'API_UNAVAILABLE';
        return error;
    };

    const apiRequest = async (endpoint, payload) => {
        let response;

        try {
            response = await fetch(`api/${endpoint}`, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify(payload)
            });
        } catch (error) {
            throw createApiUnavailableError();
        }

        const contentType = response.headers.get('content-type') || '';
        if (!contentType.includes('application/json')) {
            throw createApiUnavailableError();
        }

        const data = await response.json().catch(() => ({
            success: false,
            message: 'Server response was not valid.'
        }));

        if (!response.ok || !data.success) {
            throw new Error(data.message || 'Request failed.');
        }

        return data;
    };

    const getCurrentUser = () => JSON.parse(localStorage.getItem(currentUserKey) || 'null');

    const getLocalUsers = () => JSON.parse(localStorage.getItem(usersKey) || '[]');

    const saveLocalUsers = (users) => {
        localStorage.setItem(usersKey, JSON.stringify(users));
    };

    const normalizeEmail = (email) => String(email || '').trim().toLowerCase();

    const toPublicUser = (user) => ({
        UserID: user.UserID,
        username: user.username,
        email: user.email
    });

    const localCheckUsername = (username) => {
        const cleanUsername = String(username || '').trim().toLowerCase();
        const users = getLocalUsers();
        const usernameExists = users.some(user => {
            return String(user.username || '').trim().toLowerCase() === cleanUsername;
        });

        return {
            success: true,
            available: Boolean(cleanUsername) && !usernameExists,
            message: cleanUsername
                ? (usernameExists ? 'This username is already registered.' : 'Username is available.')
                : ''
        };
    };

    const localSignup = ({ username, email, password }) => {
        const cleanUsername = String(username || '').trim();
        const cleanEmail = normalizeEmail(email);
        const cleanPassword = String(password || '');
        const users = getLocalUsers();

        if (!cleanUsername || !cleanEmail || !cleanPassword) {
            throw new Error('Please fill in all signup fields.');
        }

        if (users.some(user => user.email === cleanEmail)) {
            throw new Error('This email is already registered.');
        }

        if (users.some(user => String(user.username || '').trim().toLowerCase() === cleanUsername.toLowerCase())) {
            throw new Error('This username is already registered.');
        }

        const user = {
            UserID: `local-${Date.now()}`,
            username: cleanUsername,
            email: cleanEmail,
            password: cleanPassword
        };

        users.push(user);
        saveLocalUsers(users);

        return {
            success: true,
            user: toPublicUser(user)
        };
    };

    const localLogin = ({ email, password }) => {
        const cleanEmail = normalizeEmail(email);
        const cleanPassword = String(password || '');
        const user = getLocalUsers().find(localUser => {
            return localUser.email === cleanEmail && localUser.password === cleanPassword;
        });

        if (!user) {
            throw new Error('Wrong password or email.');
        }

        return {
            success: true,
            user: toPublicUser(user)
        };
    };

    const shouldUseLocalFallback = (error) => error && error.code === 'API_UNAVAILABLE';

    const setUsernameStatus = (message, statusClass) => {
        if (!usernameStatus) return;

        usernameStatus.textContent = message;
        usernameStatus.className = 'username-status';
        if (statusClass) usernameStatus.classList.add(statusClass);
    };

    const checkUsernameAvailability = async () => {
        const username = signupUsername.value.trim();
        usernameIsAvailable = false;

        if (!username) {
            setUsernameStatus('', '');
            return false;
        }

        if (useLocalAccountsOnly) {
            const result = localCheckUsername(username);
            usernameIsAvailable = result.available;
            setUsernameStatus(result.message, result.available ? 'available' : 'taken');
            return usernameIsAvailable;
        }

        try {
            const result = await apiRequest('check_username.php', { username });
            usernameIsAvailable = Boolean(result.available);
            setUsernameStatus(result.message, result.available ? 'available' : 'taken');
            return usernameIsAvailable;
        } catch (error) {
            if (!shouldUseLocalFallback(error)) {
                setUsernameStatus(error.message, 'taken');
                return false;
            }

            const result = localCheckUsername(username);
            usernameIsAvailable = result.available;
            setUsernameStatus(result.message, result.available ? 'available' : 'taken');
            return usernameIsAvailable;
        }
    };

    // Messages (now Appointment) Logic Elements
    const messagesTrigger = document.getElementById('messages-trigger');
    const mobileMessagesTrigger = document.getElementById('mobile-messages-trigger');
    const messagesPanel = document.getElementById('messages-panel');
    const closeMessagesBtn = document.getElementById('close-messages');
    const messagesList = document.getElementById('messages-list');
    const messagesEmptyState = document.getElementById('messages-empty-state');
    const appointmentAllFilter = document.getElementById('appointment-all-filter');
    const appointmentMonthFilter = document.getElementById('appointment-month-filter');
    const appointmentYearFilter = document.getElementById('appointment-year-filter');
    const appointmentsKey = 'quillotes_appointments';
    const appointmentDetailModal = document.getElementById('appointment-detail-modal');
    const closeAppointmentDetailModal = document.getElementById('close-appointment-detail-modal');
    const detailAppointmentId = document.getElementById('detail-appointment-id');
    const detailStatus = document.getElementById('detail-status');
    const detailDate = document.getElementById('detail-date');
    const detailTime = document.getElementById('detail-time');
    const detailLocation = document.getElementById('detail-location');
    const detailPurpose = document.getElementById('detail-purpose');

    // Page Switching Elements
    const navHome = document.getElementById('nav-home');
    const navServices = document.getElementById('nav-services');
    const homePage = document.getElementById('home-page');
    const servicesPage = document.getElementById('services-page');

    // Helper to reset warning highlights
    const resetLoginHighlight = () => {
        const loginPromptText = document.querySelector('#login-container .need-login-text');
        if (loginPromptText) {
            loginPromptText.style.color = '';
            loginPromptText.style.fontWeight = '';
            loginPromptText.style.opacity = '';
        }
    };

    // ---------------- MOBILE / TABLET HAMBURGER MENU ----------------
    const navCenter = document.querySelector('.nav-center');
    const hamburgerBtn = document.getElementById('hamburger-btn');
    const mobileDropdownMenu = document.getElementById('mobile-dropdown-menu');
    const mobileLoggedOutMenu = document.getElementById('mobile-logged-out-menu');
    const mobileLoggedInMenu = document.getElementById('mobile-logged-in-menu');
    const mobileLoginTrigger = document.getElementById('mobile-login-trigger');
    const mobileProfileTrigger = document.getElementById('mobile-profile-trigger');
    const mobileLogoutTrigger = document.getElementById('mobile-logout-trigger');
    const mobileNavHome = document.getElementById('mobile-nav-home');
    const mobileNavServices = document.getElementById('mobile-nav-services');
    const mobileNavHomeAuth = document.getElementById('mobile-nav-home-auth');
    const mobileNavServicesAuth = document.getElementById('mobile-nav-services-auth');

    const closeMobileMenu = () => {
        if (mobileDropdownMenu) mobileDropdownMenu.classList.remove('show');
    };

    const closeProfileMenu = () => {
        if (profileDropdownMenu) profileDropdownMenu.classList.remove('show');
        if (profileTrigger) profileTrigger.setAttribute('aria-expanded', 'false');
    };

    const syncMobileMenuState = () => {
        const isLoggedIn = loggedInState.style.display === 'flex';

        if (mobileLoggedOutMenu) mobileLoggedOutMenu.style.display = isLoggedIn ? 'none' : 'block';
        if (mobileLoggedInMenu) mobileLoggedInMenu.style.display = isLoggedIn ? 'block' : 'none';
        if (mobileMessagesTrigger) mobileMessagesTrigger.style.display = isLoggedIn ? 'inline-flex' : 'none';
    };

    const showLoggedInState = (user) => {
        localStorage.setItem(currentUserKey, JSON.stringify(user));
        loggedOutState.style.display = 'none';
        loggedInState.style.display = 'flex';
        syncMobileMenuState();
    };

    const showLoggedOutState = () => {
        localStorage.removeItem(currentUserKey);
        loggedInState.style.display = 'none';
        loggedOutState.style.display = 'flex';
        closeProfileMenu();
        syncMobileMenuState();
    };

    if (hamburgerBtn && mobileDropdownMenu) {
        hamburgerBtn.addEventListener('click', (e) => {
            e.stopPropagation();
            syncMobileMenuState();
            mobileDropdownMenu.classList.toggle('show');
        });
    }

    if (mobileLoginTrigger) {
        mobileLoginTrigger.addEventListener('click', () => {
            closeMobileMenu();
            resetLoginHighlight();
            authModal.style.display = 'flex';
            loginContainer.style.display = 'block';
            signupContainer.style.display = 'none';
        });
    }

    if (mobileLogoutTrigger) {
        mobileLogoutTrigger.addEventListener('click', () => {
            closeMobileMenu();
            showLoggedOutState();
            alert('Successfully Logged Out');
        });
    }

    if (mobileProfileTrigger) {
        mobileProfileTrigger.addEventListener('click', () => {
            closeMobileMenu();
        });
    }

    if (profileTrigger && profileDropdownMenu) {
        profileTrigger.addEventListener('click', (e) => {
            e.stopPropagation();
            closeMobileMenu();
            const willShow = !profileDropdownMenu.classList.contains('show');
            profileDropdownMenu.classList.toggle('show', willShow);
            profileTrigger.setAttribute('aria-expanded', String(willShow));
        });
    }

    if (editProfileTrigger) {
        editProfileTrigger.addEventListener('click', () => {
            closeProfileMenu();
        });
    }

    if (logoutTrigger) {
        logoutTrigger.addEventListener('click', () => {
            closeProfileMenu();
            showLoggedOutState();
            alert('Successfully Logged Out');
        });
    }

    [mobileNavHome, mobileNavHomeAuth].forEach(button => {
        if (button) button.addEventListener('click', () => {
            closeMobileMenu();
            if (navHome) navHome.click();
        });
    });

    [mobileNavServices, mobileNavServicesAuth].forEach(button => {
        if (button) button.addEventListener('click', () => {
            closeMobileMenu();
            if (navServices) navServices.click();
        });
    });

    const handleResponsiveNav = () => {
        if (window.innerWidth <= 850) {
            if (navCenter) navCenter.style.display = 'none';
            syncMobileMenuState();
        } else {
            closeMobileMenu();
            if (navCenter) navCenter.style.display = 'flex';
        }
    };

    window.addEventListener('resize', handleResponsiveNav);
    handleResponsiveNav();

    // Change Messages icon into Appointment icon
    if (messagesTrigger) {
        messagesTrigger.innerHTML = '<i class="fa-solid fa-calendar-check"></i>';
        messagesTrigger.title = 'Appointments';
    }

    // 2. Open/Close Modal
    loginTrigger.addEventListener('click', () => {
        resetLoginHighlight();
        authModal.style.display = 'flex';
    });

    closeModal.addEventListener('click', () => {
        authModal.style.display = 'none';
        loginError.style.display = 'none';
        signupError.style.display = 'none';
        resetLoginHighlight();
    });

    window.addEventListener('click', (e) => {
        if (e.target === authModal) {
            authModal.style.display = 'none';
            loginError.style.display = 'none';
            signupError.style.display = 'none';
            resetLoginHighlight();
        }
    });

    // 3. Switch between Login and Signup
    toSignup.addEventListener('click', (e) => {
        e.preventDefault();
        loginError.style.display = 'none';
        loginContainer.style.display = 'none';
        signupContainer.style.display = 'block';
    });

    toLogin.addEventListener('click', (e) => {
        e.preventDefault();
        signupError.style.display = 'none';
        signupContainer.style.display = 'none';
        loginContainer.style.display = 'block';
    });

    const storedUser = getCurrentUser();
    if (storedUser) {
        showLoggedInState(storedUser);
    }

    // 4. Handle Login/Signup
    const handleLogin = async (e) => {
        e.preventDefault();
        loginError.style.display = 'none';

        try {
            let result;

            if (useLocalAccountsOnly) {
                result = localLogin({
                    email: loginEmail.value,
                    password: loginPassword.value
                });
            } else {
                try {
                    result = await apiRequest('login.php', {
                        email: normalizeEmail(loginEmail.value),
                        password: loginPassword.value
                    });
                } catch (error) {
                    if (!shouldUseLocalFallback(error)) throw error;

                    result = localLogin({
                        email: loginEmail.value,
                        password: loginPassword.value
                    });
                }
            }

            loginError.style.display = 'none';
            authModal.style.display = 'none';
            showLoggedInState(result.user);
            loginForm.reset();
            renderAppointments();
            resetLoginHighlight();
            alert('Successfully Logged In');
        } catch (error) {
            loginError.textContent = error.message;
            loginError.style.display = 'block';
        }
    };

    const handleSignup = async (e) => {
        e.preventDefault();
        signupError.style.display = 'none';

        try {
            const usernameAvailable = await checkUsernameAvailability();
            if (!usernameAvailable) {
                signupError.textContent = 'Please choose an available username.';
                signupError.style.display = 'block';
                return;
            }

            let result;

            if (useLocalAccountsOnly) {
                result = localSignup({
                    username: signupUsername.value,
                    email: signupEmail.value,
                    password: signupPassword.value
                });
            } else {
                try {
                    result = await apiRequest('signup.php', {
                        username: signupUsername.value.trim(),
                        email: normalizeEmail(signupEmail.value),
                        password: signupPassword.value
                    });
                } catch (error) {
                    if (!shouldUseLocalFallback(error)) throw error;

                    result = localSignup({
                        username: signupUsername.value,
                        email: signupEmail.value,
                        password: signupPassword.value
                    });
                }
            }

            signupError.style.display = 'none';
            signupForm.reset();
            usernameIsAvailable = false;
            setUsernameStatus('', '');
            authModal.style.display = 'flex';
            signupContainer.style.display = 'none';
            loginContainer.style.display = 'block';
            resetLoginHighlight();
            alert('Successfully Signed Up');
        } catch (error) {
            signupError.textContent = error.message;
            signupError.style.display = 'block';
        }
    };

    loginForm.addEventListener('submit', handleLogin);
    signupForm.addEventListener('submit', handleSignup);

    if (signupUsername) {
        signupUsername.addEventListener('input', () => {
            clearTimeout(usernameCheckTimer);
            usernameIsAvailable = false;
            usernameCheckTimer = setTimeout(checkUsernameAvailability, 350);
        });
    }

    // 5. Navigation
    const navItems = document.querySelectorAll('.nav-item');
    navItems.forEach(item => {
        item.addEventListener('click', () => {
            navItems.forEach(i => i.classList.remove('active'));
            item.classList.add('active');
        });
    });

    if (navHome && navServices && homePage && servicesPage) {
        navHome.addEventListener('click', () => {
            homePage.style.display = 'flex';
            servicesPage.style.display = 'none';
        });

        navServices.addEventListener('click', () => {
            homePage.style.display = 'none';
            servicesPage.style.display = 'block';
        });
    }

    // 6. Accordion
    const accordionHeaders = document.querySelectorAll('.accordion-header');
    accordionHeaders.forEach(header => {
        header.addEventListener('click', () => {
            const item = header.parentElement;
            const content = header.nextElementSibling;

            const allItems = document.querySelectorAll('.accordion-item');
            allItems.forEach(otherItem => {
                if (otherItem !== item && otherItem.classList.contains('active')) {
                    otherItem.classList.remove('active');
                    otherItem.querySelector('.accordion-content').style.maxHeight = null;
                }
            });

            item.classList.toggle('active');
            if (item.classList.contains('active')) {
                content.style.maxHeight = content.scrollHeight + "px";
            } else {
                content.style.maxHeight = null;
            }
        });
    });

    const escapeHTML = (value) => String(value || '').replace(/[&<>"']/g, (char) => ({
        '&': '&amp;',
        '<': '&lt;',
        '>': '&gt;',
        '"': '&quot;',
        "'": '&#39;'
    }[char]));

    const formatDate = (dateStr) => {
        const date = new Date(dateStr);
        const months = ["Jan.", "Feb.", "Mar.", "Apr.", "May", "June", "July", "Aug.", "Sept.", "Oct.", "Nov.", "Dec."];
        const month = months[date.getMonth()];
        const day = String(date.getDate()).padStart(2, '0');
        const year = date.getFullYear();
        return `${month} ${day}-${year}`;
    };

    const formatTime = (timeStr) => {
        if (!timeStr) return '';
        const [hourValue, minute] = timeStr.split(':');
        let hour = Number(hourValue);
        const period = hour >= 12 ? 'PM' : 'AM';
        hour = hour % 12 || 12;
        return `${hour}:${minute} ${period}`;
    };

    const formatAppointmentId = (id) => {
        if (!id) return '';
        const value = String(id);
        return value.startsWith('APT-') ? value : `APT-${value}`;
    };

    const getAppointments = () => JSON.parse(localStorage.getItem(appointmentsKey) || '[]');

    const saveAppointments = (appointments) => {
        localStorage.setItem(appointmentsKey, JSON.stringify(appointments));
    };

    const renderYearFilter = () => {
        if (!appointmentYearFilter) return;

        const currentYear = new Date().getFullYear();
        const years = new Set([currentYear - 1, currentYear, currentYear + 1]);

        const currentUser = getCurrentUser();
        getAppointments().filter(appointment => {
            return currentUser && appointment.userId === currentUser.UserID;
        }).forEach(appointment => {
            (appointment.dates || []).forEach(date => {
                if (date) years.add(Number(date.slice(0, 4)));
            });
        });

        const selectedYear = appointmentYearFilter.value;
        appointmentYearFilter.innerHTML = '<option value="">Year</option>';
        [...years].sort((a, b) => a - b).forEach(year => {
            const option = document.createElement('option');
            option.value = String(year);
            option.textContent = String(year);
            appointmentYearFilter.appendChild(option);
        });
        appointmentYearFilter.value = selectedYear;
    };

    // 7. Messages/Appointment UI
    const updateMessagesUI = () => {
        if (messagesList.children.length === 0) {
            messagesEmptyState.style.display = 'flex';
            messagesList.style.display = 'none';
        } else {
            messagesEmptyState.style.display = 'none';
            messagesList.style.display = 'block';
        }
    };

    const renderAppointments = () => {
        renderYearFilter();

        const currentUser = getCurrentUser();
        const appointments = getAppointments().filter(appointment => {
            return currentUser && appointment.userId === currentUser.UserID;
        });
        const selectedMonth = appointmentMonthFilter ? appointmentMonthFilter.value : '';
        const selectedYear = appointmentYearFilter ? appointmentYearFilter.value : '';
        const hasDateFilter = selectedMonth || selectedYear;
        const visibleAppointments = hasDateFilter
            ? appointments.filter(appointment => (appointment.dates || []).some(date => {
                const [year, month] = date.split('-');
                return (!selectedYear || year === selectedYear) &&
                    (!selectedMonth || month === selectedMonth);
            }))
            : [...appointments].sort((a, b) => {
                const dateA = new Date(a.submittedAt || a.id || 0).getTime();
                const dateB = new Date(b.submittedAt || b.id || 0).getTime();
                return dateB - dateA;
            });

        if (appointments.length === 0) {
            messagesList.innerHTML = '';
            updateMessagesUI();
            return;
        }

        if (visibleAppointments.length === 0) {
            messagesList.innerHTML = `
                <div class="appointments-no-results">
                    No appointments found for the selected month and year.
                </div>
            `;
            updateMessagesUI();
            return;
        }

        const cards = visibleAppointments.map((appointment) => {
            const dates = (appointment.dates || []).map(formatDate);
            const status = appointment.status || 'Pending';
            const submittedDate = formatDate(appointment.submittedAt || appointment.id);

            return `
                <div
                    class="appointment-card"
                    role="button"
                    tabindex="0"
                    data-appointment-id="${escapeHTML(formatAppointmentId(appointment.id))}"
                    data-date="${escapeHTML(dates.join(', '))}"
                    data-time="${escapeHTML(formatTime(appointment.time))}"
                    data-location="${escapeHTML(appointment.location)}"
                    data-purpose="${escapeHTML(appointment.purpose)}"
                    data-status="${escapeHTML(status)}"
                >
                    <div class="appointment-date">
                        ${escapeHTML(submittedDate)}
                    </div>
                    <div class="appointment-preview">
                        <div class="appointment-main">
                            <h3>Atty. Balvin Quillotes</h3>
                            <p>${escapeHTML(appointment.purpose)}</p>
                        </div>
                        <div class="status ${status.toLowerCase()}">
                            ${escapeHTML(status)}
                        </div>
                    </div>
                </div>
            `;
        }).join('');

        messagesList.innerHTML = `
            <section class="appointment-section">
                <div class="appointment-grid">
                    ${cards}
                </div>
            </section>
        `;
        updateMessagesUI();
    };

    renderAppointments();

    if (appointmentAllFilter) {
        appointmentAllFilter.addEventListener('click', () => {
            if (appointmentMonthFilter) appointmentMonthFilter.value = '';
            if (appointmentYearFilter) appointmentYearFilter.value = '';
            renderAppointments();
        });
    }
    if (appointmentMonthFilter) {
        appointmentMonthFilter.addEventListener('change', () => {
            renderAppointments();
        });
    }
    if (appointmentYearFilter) {
        appointmentYearFilter.addEventListener('change', () => {
            renderAppointments();
        });
    }

    const openAppointmentDetail = (card) => {
        if (!appointmentDetailModal) return;

        detailAppointmentId.textContent = card.dataset.appointmentId || '';
        if (detailStatus) {
            const status = card.dataset.status || 'Pending';
            const statusClass = status.toLowerCase().replace(/\s+/g, '-');
            detailStatus.textContent = status;
            detailStatus.className = `appointment-status-badge ${statusClass}`;
        }
        detailDate.textContent = card.dataset.date || '';
        detailTime.textContent = card.dataset.time || '';
        detailLocation.textContent = card.dataset.location || '';
        detailPurpose.textContent = card.dataset.purpose || '';
        appointmentDetailModal.style.display = 'flex';
    };

    if (messagesList) {
        messagesList.addEventListener('click', (e) => {
            const card = e.target.closest('.appointment-card');
            if (!card) return;
            openAppointmentDetail(card);
        });

        messagesList.addEventListener('keydown', (e) => {
            const card = e.target.closest('.appointment-card');
            if (!card || (e.key !== 'Enter' && e.key !== ' ')) return;
            e.preventDefault();
            openAppointmentDetail(card);
        });
    }

    if (closeAppointmentDetailModal) {
        closeAppointmentDetailModal.addEventListener('click', () => {
            appointmentDetailModal.style.display = 'none';
        });
    }

    const toggleMessagesPanel = () => {
        updateMessagesUI();
        messagesPanel.classList.toggle('show');
    };

    if (messagesTrigger) {
        messagesTrigger.addEventListener('click', toggleMessagesPanel);
    }

    if (mobileMessagesTrigger) {
        mobileMessagesTrigger.addEventListener('click', (e) => {
            e.stopPropagation();
            closeMobileMenu();
            toggleMessagesPanel();
        });
    }

    if (closeMessagesBtn) {
        closeMessagesBtn.addEventListener('click', toggleMessagesPanel);
    }

    window.addEventListener('click', (e) => {
        if (profileDropdownMenu &&
            profileDropdownMenu.classList.contains('show') &&
            !profileDropdownMenu.contains(e.target) &&
            (!profileTrigger || !profileTrigger.contains(e.target))) {
            closeProfileMenu();
        }

        if (mobileDropdownMenu &&
            mobileDropdownMenu.classList.contains('show') &&
            !mobileDropdownMenu.contains(e.target) &&
            !hamburgerBtn.contains(e.target)) {
            closeMobileMenu();
        }

        if (messagesPanel.classList.contains('show') &&
            !messagesPanel.contains(e.target) &&
            !messagesTrigger.contains(e.target) &&
            (!mobileMessagesTrigger || !mobileMessagesTrigger.contains(e.target))) {
            toggleMessagesPanel();
        }
    });

    // Appointment form logic (unchanged core behavior)
    const appointmentModal = document.getElementById('appointment-modal');
    const closeAptModal = document.getElementById('close-appointment-modal');
    const aptForm = document.getElementById('appointment-form');
    const aptName = document.getElementById('apt-name');
    const aptPhone = document.getElementById('apt-phone');
    const aptAddress = document.getElementById('apt-address');
    const aptService = document.getElementById('apt-service');
    const aptTime = document.getElementById('apt-time');
    const aptOffice = document.getElementById('apt-office');
    const dateInput = document.getElementById('date-input');
    const addDateBtn = document.getElementById('add-date-btn');
    const dateContainer = document.getElementById('selected-dates-container');
    const aptIdFile = document.getElementById('apt-id-file');

    let selectedDates = [];

    const openAppointmentModal = (e) => {
        if (e) e.preventDefault();

        const isLoggedIn = loggedInState.style.display === 'flex';

        if (isLoggedIn) {
            appointmentModal.style.display = 'flex';
        } else {
            authModal.style.display = 'flex';
            loginContainer.style.display = 'block';
            signupContainer.style.display = 'none';

            const loginPromptText = document.querySelector('#login-container .need-login-text');
            if (loginPromptText) {
                loginPromptText.style.color = 'var(--error-red)';
                loginPromptText.style.fontWeight = '700';
                loginPromptText.style.opacity = '1';
            }
        }
    };

    const bookNowButtons = document.querySelectorAll('.appoint-btn, .accordion-inner .primary-btn, #book-now-msg-btn');
    bookNowButtons.forEach(button => {
        button.addEventListener('click', openAppointmentModal);
    });

    closeAptModal.addEventListener('click', () => {
        appointmentModal.style.display = 'none';
    });

    const updateDateUI = () => {
        dateContainer.innerHTML = '';
        selectedDates.forEach((date, index) => {
            const tag = document.createElement('div');
            tag.className = 'date-tag';
            tag.innerHTML = `${formatDate(date)} <span data-index="${index}">&times;</span>`;
            dateContainer.appendChild(tag);
        });
    };

    addDateBtn.addEventListener('click', () => {
        const val = dateInput.value;
        if (!val) return;
        if (selectedDates.length >= 3) {
            alert("Please select exactly 3 different dates only.");
            return;
        }
        if (selectedDates.includes(val)) {
            alert("This date is already selected.");
            return;
        }

        selectedDates.push(val);
        updateDateUI();
        dateInput.value = '';
    });

    dateContainer.addEventListener('click', (e) => {
        if (e.target.tagName === 'SPAN') {
            const index = e.target.getAttribute('data-index');
            selectedDates.splice(index, 1);
            updateDateUI();
        }
    });

    aptForm.addEventListener('submit', async (e) => {
        e.preventDefault();

        const currentUser = getCurrentUser();
        if (!currentUser || !currentUser.UserID) {
            alert("Please log in before submitting an appointment request.");
            appointmentModal.style.display = 'none';
            authModal.style.display = 'flex';
            loginContainer.style.display = 'block';
            signupContainer.style.display = 'none';
            return;
        }

        if (selectedDates.length !== 3) {
            alert("You must select exactly 3 different dates before submitting.");
            return;
        }

        if (!aptIdFile.files || aptIdFile.files.length === 0) {
            alert("Please upload your Proof of Identity before submitting the request.");
            return;
        }

        let savedAppointment;
        try {
            savedAppointment = await apiRequest('create_appointment.php', {
                userId: currentUser.UserID,
                fullName: aptName.value,
                contactNo: aptPhone.value,
                address: aptAddress.value,
                purpose: aptService.value,
                office: aptOffice.value
            });
        } catch (error) {
            if (!shouldUseLocalFallback(error)) {
                alert(error.message);
                return;
            }

            savedAppointment = {
                success: true,
                appointmentId: `APT-${Date.now()}`
            };
        }

        const formattedDates = selectedDates.map(formatDate);
        const appointment = {
            id: savedAppointment.appointmentId || Date.now(),
            userId: currentUser.UserID,
            name: aptName.value,
            dates: [...selectedDates],
            time: aptTime.value,
            location: aptOffice.value,
            purpose: aptService.value,
            request: `Preferred dates: ${formattedDates.join(', ')}`,
            submittedAt: new Date().toISOString(),
            status: 'Pending'
        };
        const appointments = getAppointments();
        appointments.unshift(appointment);
        saveAppointments(appointments);
        renderAppointments();

        alert("Appointment Request Submitted Successfully!");
        aptForm.reset();

        const idFileList = document.getElementById('id-file-list');
        if (idFileList) idFileList.innerHTML = '';

        selectedDates = [];
        updateDateUI();
        appointmentModal.style.display = 'none';
    });

    window.addEventListener('click', (e) => {
        if (e.target === appointmentModal) {
            appointmentModal.style.display = 'none';
        }

        if (e.target === appointmentDetailModal) {
            appointmentDetailModal.style.display = 'none';
        }
    });

    // upload setup
    const setupModernUpload = (boxId, inputId, listId) => {
        const box = document.getElementById(boxId);
        const input = document.getElementById(inputId);
        const list = document.getElementById(listId);

        if (!box || !input) return;

        box.addEventListener('click', () => input.click());

        ['dragover', 'dragleave', 'drop'].forEach(evt => {
            box.addEventListener(evt, (e) => {
                e.preventDefault();
                if (evt === 'dragover') box.classList.add('drag-over');
                else box.classList.remove('drag-over');
            });
        });

        const handleFiles = (files) => {
            list.innerHTML = '';
            Array.from(files).forEach(file => {
                const item = document.createElement('div');
                item.className = 'file-preview-item';
                item.innerHTML = `<span><i class="fa-solid fa-file"></i> ${file.name}</span><span class="remove-file-btn">&times;</span>`;
                list.appendChild(item);

                item.querySelector('.remove-file-btn').onclick = (e) => {
                    e.stopPropagation();
                    item.remove();
                };
            });
        };

        input.addEventListener('change', () => handleFiles(input.files));
        box.addEventListener('drop', (e) => {
            input.files = e.dataTransfer.files;
            handleFiles(e.dataTransfer.files);
        });
    };

    setupModernUpload('id-upload-box', 'apt-id-file', 'id-file-list');

    const aptIdType = document.getElementById('apt-id-type');
    const idUploadContainer = document.getElementById('id-upload-container');

    if (aptIdType) {
        aptIdType.addEventListener('change', () => {
            idUploadContainer.style.display = aptIdType.value ? 'block' : 'none';
        });
    }
});
