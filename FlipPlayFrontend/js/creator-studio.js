import {
    apiRequest,
    clearAuthSession,
    clearFieldErrors,
    displayFieldErrors,
    escapeHtml,
    getToken,
} from './api.js';
import { renderNavbar, syncCurrentUser } from './auth.js';

let studioItems = [];

function showAlert(id, message, type = 'error') {
    const el = document.getElementById(id);
    if (!el) return;
    el.className = `alert alert-${type}`;
    el.textContent = message;
}

function hideAlert(id) {
    const el = document.getElementById(id);
    if (!el) return;
    el.className = 'alert hidden';
    el.textContent = '';
}

function resetForm() {
    const form = document.getElementById('media-form');
    form.reset();
    document.getElementById('media-id').value = '';
    document.getElementById('form-heading').textContent = 'Add New Media';
    document.getElementById('studio-submit').textContent = 'Save Media';
    document.getElementById('cancel-edit').classList.add('hidden');
    clearFieldErrors(form);
}

function startEdit(media) {
    const form = document.getElementById('media-form');
    clearFieldErrors(form);
    hideAlert('studio-form-alert');

    document.getElementById('media-id').value = media.id;
    document.getElementById('title').value = media.title ?? '';
    document.getElementById('synopsis').value = media.synopsis ?? '';
    document.getElementById('genre').value = media.genre ?? '';
    document.getElementById('type').value = media.type ?? '';
    document.getElementById('rating').value = media.rating ?? '';
    document.getElementById('duration_minutes').value = media.duration_minutes ?? '';
    document.getElementById('director').value = media.director ?? '';
    document.getElementById('platform').value = media.platform ?? '';
    document.getElementById('developer').value = media.developer ?? '';
    document.getElementById('file').value = '';

    document.getElementById('form-heading').textContent = `Edit Media: ${media.title}`;
    document.getElementById('studio-submit').textContent = 'Update Media';
    document.getElementById('cancel-edit').classList.remove('hidden');
    window.scrollTo({ top: 0, behavior: 'smooth' });
}

async function loadStudioMedia() {
    const loadingEl = document.getElementById('studio-list-loading');
    const tbody = document.getElementById('studio-table-body');
    hideAlert('studio-list-alert');
    loadingEl.classList.remove('hidden');
    tbody.innerHTML = '';

    try {
        const res = await apiRequest('/creator-studio/media', {
            method: 'GET',
            requireAuth: true,
        });
        studioItems = res?.data || [];

        if (studioItems.length === 0) {
            tbody.innerHTML = '<tr><td colspan="6" class="subtitle">No media items yet.</td></tr>';
            return;
        }

        studioItems.forEach((media) => {
            const tr = document.createElement('tr');
            const coverCell = media.file_url
                ? `<img class="thumb" src="${escapeHtml(media.file_url)}" alt="${escapeHtml(media.title)}">`
                : '<span class="subtitle">—</span>';

            tr.innerHTML = `
                <td>${coverCell}</td>
                <td><strong>${escapeHtml(media.title)}</strong></td>
                <td>${escapeHtml(media.genre)}</td>
                <td>${escapeHtml(media.type || '—')}</td>
                <td>${media.rating !== null && media.rating !== undefined ? escapeHtml(media.rating) : '—'}</td>
                <td>
                    <div style="display: flex; gap: 0.45rem;">
                        <button type="button" class="btn btn-secondary btn-sm edit-btn">Edit</button>
                        <button type="button" class="btn btn-danger btn-sm delete-btn">Delete</button>
                    </div>
                </td>
            `;

            tr.querySelector('.edit-btn').addEventListener('click', () => startEdit(media));
            tr.querySelector('.delete-btn').addEventListener('click', (e) => deleteMedia(media.id, e.target));
            tbody.appendChild(tr);
        });
    } catch (err) {
        if (err.status === 401) {
            clearAuthSession();
            window.location.href = 'login.html';
            return;
        }
        showAlert('studio-list-alert', err.message || 'Failed to load Creator Studio media.');
    } finally {
        loadingEl.classList.add('hidden');
    }
}

async function deleteMedia(id, btn) {
    hideAlert('studio-list-alert');
    btn.disabled = true;
    btn.textContent = 'Deleting...';

    try {
        await apiRequest(`/creator-studio/media/${id}`, {
            method: 'DELETE',
            requireAuth: true,
        });
        showAlert('studio-list-alert', 'Media deleted successfully.', 'success');
        await loadStudioMedia();
    } catch (err) {
        showAlert('studio-list-alert', err.message || 'Failed to delete media.');
        btn.disabled = false;
        btn.textContent = 'Delete';
    }
}

function initForm() {
    const form = document.getElementById('media-form');
    const submitBtn = document.getElementById('studio-submit');
    const cancelBtn = document.getElementById('cancel-edit');

    cancelBtn.addEventListener('click', resetForm);

    form.addEventListener('submit', async (event) => {
        event.preventDefault();
        clearFieldErrors(form);
        hideAlert('studio-form-alert');

        const mediaId = document.getElementById('media-id').value;
        const isEdit = Boolean(mediaId);

        const formData = new FormData();
        const textFields = [
            'title',
            'synopsis',
            'genre',
            'type',
            'rating',
            'duration_minutes',
            'director',
            'platform',
            'developer',
        ];

        textFields.forEach((field) => {
            const val = document.getElementById(field).value.trim();
            if (val !== '') {
                formData.append(field, val);
            }
        });

        const fileInput = document.getElementById('file');
        if (fileInput.files && fileInput.files.length > 0) {
            formData.append('file', fileInput.files[0]);
        }

        if (isEdit) {
            // Method spoofing so PHP parses multipart/form-data on PATCH
            formData.append('_method', 'PATCH');
        }

        submitBtn.disabled = true;
        submitBtn.textContent = isEdit ? 'Updating...' : 'Uploading...';

        try {
            const endpoint = isEdit ? `/creator-studio/media/${mediaId}` : '/creator-studio/media';
            await apiRequest(endpoint, {
                method: 'POST',
                body: formData,
                isFormData: true,
                requireAuth: true,
            });

            showAlert(
                'studio-form-alert',
                isEdit ? 'Media updated successfully!' : 'Media created successfully!',
                'success'
            );
            resetForm();
            await loadStudioMedia();
        } catch (err) {
            if (err.status === 401) {
                clearAuthSession();
                window.location.href = 'login.html';
                return;
            }
            if (err.status === 422 && err.errors) {
                displayFieldErrors(form, err.errors);
                showAlert('studio-form-alert', 'Please fix the validation errors below.');
            } else {
                showAlert('studio-form-alert', err.message || 'Failed to save media.');
            }
        } finally {
            submitBtn.disabled = false;
            submitBtn.textContent = isEdit ? 'Update Media' : 'Save Media';
        }
    });
}

async function init() {
    const guardLoading = document.getElementById('studio-guard-loading');
    const forbiddenBox = document.getElementById('studio-forbidden');
    const studioContent = document.getElementById('studio-content');

    if (!getToken()) {
        window.location.href = 'login.html';
        return;
    }

    const user = await syncCurrentUser();
    guardLoading.classList.add('hidden');

    if (!user) {
        window.location.href = 'login.html';
        return;
    }

    renderNavbar(user, 'studio');

    if (user.role !== 'creator') {
        forbiddenBox.classList.remove('hidden');
        return;
    }

    studioContent.classList.remove('hidden');
    initForm();
    await loadStudioMedia();
}

init();
