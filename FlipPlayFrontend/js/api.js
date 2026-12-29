import { API_BASE_URL } from './config.js';

const TOKEN_KEY = 'flipplay_token';
const USER_KEY = 'flipplay_user';

export function getToken() {
    return localStorage.getItem(TOKEN_KEY);
}

export function setAuthSession(token, user) {
    if (token) {
        localStorage.setItem(TOKEN_KEY, token);
    }
    if (user) {
        localStorage.setItem(USER_KEY, JSON.stringify(user));
    }
}

export function getStoredUser() {
    const raw = localStorage.getItem(USER_KEY);
    if (!raw) return null;
    try {
        return JSON.parse(raw);
    } catch {
        return null;
    }
}

export function clearAuthSession() {
    localStorage.removeItem(TOKEN_KEY);
    localStorage.removeItem(USER_KEY);
}

export function escapeHtml(value) {
    if (value === null || value === undefined) return '';
    return String(value)
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;')
        .replace(/'/g, '&#39;');
}

/**
 * Wrapper around fetch() that uses centralized API_BASE_URL,
 * attaches JWT Bearer token when available, and parses JSON responses.
 */
export async function apiRequest(endpoint, options = {}) {
    const {
        method = 'GET',
        body = null,
        isFormData = false,
        requireAuth = false,
    } = options;

    const headers = {
        Accept: 'application/json',
    };

    const token = getToken();
    if (token) {
        headers.Authorization = `Bearer ${token}`;
    } else if (requireAuth) {
        throw { status: 401, message: 'Please log in to continue.' };
    }

    if (body && !isFormData) {
        headers['Content-Type'] = 'application/json';
    }

    const response = await fetch(`${API_BASE_URL}${endpoint}`, {
        method,
        headers,
        body: body ? (isFormData ? body : JSON.stringify(body)) : undefined,
    });

    let payload = null;
    try {
        payload = await response.json();
    } catch {
        payload = null;
    }

    if (!response.ok) {
        throw {
            status: response.status,
            message: payload?.message || `Request failed with status ${response.status}.`,
            errors: payload?.errors || null,
        };
    }

    return payload;
}

export function clearFieldErrors(formElement) {
    if (!formElement) return;
    formElement.querySelectorAll('[data-error-for]').forEach((el) => {
        el.textContent = '';
    });
}

export function displayFieldErrors(formElement, errors) {
    if (!formElement || !errors) return;
    Object.entries(errors).forEach(([field, messages]) => {
        const target = formElement.querySelector(`[data-error-for="${field}"]`);
        if (target && Array.isArray(messages) && messages.length > 0) {
            target.textContent = messages[0];
        }
    });
}
