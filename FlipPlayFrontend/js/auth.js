import {
    apiRequest,
    clearAuthSession,
    clearFieldErrors,
    displayFieldErrors,
    escapeHtml,
    getStoredUser,
    getToken,
    setAuthSession,
} from './api.js';

/**
 * Verifies the stored JWT token via GET /api/auth/me and returns the user.
 * Clears local session if the token is missing or invalid/expired.
 */
export async function syncCurrentUser() {
    const token = getToken();
    if (!token) {
        return null;
    }

    try {
        const res = await apiRequest('/auth/me', { method: 'GET', requireAuth: true });
        if (res?.user) {
            setAuthSession(token, res.user);
            return res.user;
        }
        return getStoredUser();
    } catch (err) {
        if (err.status === 401) {
            clearAuthSession();
            return null;
        }
        // Fallback to stored user if backend is temporarily unreachable
        return getStoredUser();
    }
}

export async function logoutUser(buttonEl = null) {
    if (buttonEl) {
        buttonEl.disabled = true;
        buttonEl.textContent = 'Logging out...';
    }

    try {
        if (getToken()) {
            await apiRequest('/auth/logout', { method: 'POST', requireAuth: true });
        }
    } catch {
        // Always clear client session even if token already expired
    } finally {
        clearAuthSession();
        window.location.href = 'login.html';
    }
}

/**
 * Renders the navigation bar and adapts Creator Studio visibility to the user's role.
 */
export function renderNavbar(user, activePage = '') {
    const nav = document.getElementById('navbar');
    if (!nav) return;

    const isCreator = user && user.role === 'creator';

    nav.innerHTML = `
        <a href="index.html" class="brand">Flip<span>Play</span></a>
        <div class="nav-links">
            <a href="index.html" class="${activePage === 'catalog' ? 'active' : ''}">Catalog</a>
            <a href="quiz.html" class="${activePage === 'quiz' ? 'active' : ''}">Quiz</a>
            ${isCreator ? `<a href="creator-studio.html" class="${activePage === 'studio' ? 'active' : ''}">Creator Studio</a>` : ''}
            ${
                user
                    ? `
                        <span class="user-badge">
                            <span>${escapeHtml(user.name)}</span>
                            <span class="role-pill ${isCreator ? 'creator' : ''}">${escapeHtml(user.role)}</span>
                        </span>
                        <button type="button" id="logout-btn" class="btn btn-secondary btn-sm">Logout</button>
                    `
                    : `
                        <a href="login.html" class="${activePage === 'login' ? 'active' : ''}">Login</a>
                        <a href="register.html" class="${activePage === 'register' ? 'active' : ''}">Register</a>
                    `
            }
        </div>
    `;

    const logoutBtn = document.getElementById('logout-btn');
    if (logoutBtn) {
        logoutBtn.addEventListener('click', () => logoutUser(logoutBtn));
    }
}

export function initLoginPage() {
    const form = document.getElementById('login-form');
    if (!form) return;

    if (getToken()) {
        window.location.href = 'index.html';
        return;
    }

    const alertBox = document.getElementById('login-alert');
    const submitBtn = document.getElementById('login-submit');

    form.addEventListener('submit', async (event) => {
        event.preventDefault();
        clearFieldErrors(form);
        alertBox.className = 'alert hidden';
        alertBox.textContent = '';

        const formData = new FormData(form);
        const body = {
            email: formData.get('email'),
            password: formData.get('password'),
        };

        submitBtn.disabled = true;
        submitBtn.textContent = 'Logging in...';

        try {
            const result = await apiRequest('/auth/login', { method: 'POST', body });
            setAuthSession(result.token, result.user);
            window.location.href = 'index.html';
        } catch (err) {
            if (err.status === 422 && err.errors) {
                displayFieldErrors(form, err.errors);
            } else {
                alertBox.className = 'alert alert-error';
                alertBox.textContent = err.message || 'Login failed. Please try again.';
            }
        } finally {
            submitBtn.disabled = false;
            submitBtn.textContent = 'Login';
        }
    });
}

export function initRegisterPage() {
    const form = document.getElementById('register-form');
    if (!form) return;

    if (getToken()) {
        window.location.href = 'index.html';
        return;
    }

    const alertBox = document.getElementById('register-alert');
    const submitBtn = document.getElementById('register-submit');

    form.addEventListener('submit', async (event) => {
        event.preventDefault();
        clearFieldErrors(form);
        alertBox.className = 'alert hidden';
        alertBox.textContent = '';

        const formData = new FormData(form);
        const body = {
            name: formData.get('name'),
            email: formData.get('email'),
            password: formData.get('password'),
            role: formData.get('role'),
        };

        submitBtn.disabled = true;
        submitBtn.textContent = 'Creating account...';

        try {
            await apiRequest('/auth/register', { method: 'POST', body });
            alertBox.className = 'alert alert-success';
            alertBox.textContent = 'Registration successful! Redirecting to login...';
            form.reset();
            setTimeout(() => {
                window.location.href = 'login.html';
            }, 900);
        } catch (err) {
            if (err.status === 422 && err.errors) {
                displayFieldErrors(form, err.errors);
            } else {
                alertBox.className = 'alert alert-error';
                alertBox.textContent = err.message || 'Registration failed.';
            }
        } finally {
            submitBtn.disabled = false;
            submitBtn.textContent = 'Register';
        }
    });
}
