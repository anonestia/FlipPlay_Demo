// Centralized API Base URL configuration.
// Override window.__ENV__.API_BASE_URL in env.js for production deployment (e.g., Railway).
export const API_BASE_URL =
    (typeof window !== 'undefined' && window.__ENV__?.API_BASE_URL) ||
    'http://127.0.0.1:8000/api';
