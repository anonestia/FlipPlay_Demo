import { apiRequest, clearAuthSession, escapeHtml } from './api.js';
import { renderNavbar, syncCurrentUser } from './auth.js';

let currentUser = null;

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

function createMediaCard(media, actionButtonConfig = null) {
    const card = document.createElement('article');
    card.className = 'media-card';

    const coverHtml = media.file_url
        ? `<img class="media-cover" src="${escapeHtml(media.file_url)}" alt="${escapeHtml(media.title)}">`
        : `<div class="media-cover">No Cover Image</div>`;

    const metaParts = [
        media.type ? escapeHtml(media.type) : null,
        media.genre ? escapeHtml(media.genre) : null,
        media.rating !== null && media.rating !== undefined ? `★ ${escapeHtml(media.rating)}` : null,
    ].filter(Boolean);

    card.innerHTML = `
        ${coverHtml}
        <div class="media-body">
            <div class="media-title">${escapeHtml(media.title)}</div>
            <div class="media-meta">${metaParts.join(' • ') || 'Uncategorized'}</div>
            ${media.director ? `<div class="media-meta">Director: ${escapeHtml(media.director)}</div>` : ''}
            ${media.platform ? `<div class="media-meta">Platform: ${escapeHtml(media.platform)}</div>` : ''}
            <div class="media-actions"></div>
        </div>
    `;

    if (actionButtonConfig) {
        const actionsEl = card.querySelector('.media-actions');
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = actionButtonConfig.className;
        btn.textContent = actionButtonConfig.label;
        btn.addEventListener('click', () => actionButtonConfig.onClick(btn));
        actionsEl.appendChild(btn);
    }

    return card;
}

async function loadCatalog(titleQuery = '') {
    const loadingEl = document.getElementById('catalog-loading');
    const gridEl = document.getElementById('catalog-grid');
    hideAlert('catalog-alert');
    loadingEl.classList.remove('hidden');
    gridEl.innerHTML = '';

    try {
        const query = titleQuery ? `?title=${encodeURIComponent(titleQuery)}` : '';
        const res = await apiRequest(`/media${query}`, { method: 'GET' });
        const items = res?.data || [];

        if (items.length === 0) {
            gridEl.innerHTML = '<p class="subtitle">No media items found.</p>';
            return;
        }

        items.forEach((media) => {
            const action = currentUser
                ? {
                      label: '+ Add to Collection',
                      className: 'btn btn-primary btn-sm',
                      onClick: (btn) => addToCollection(media.id, btn),
                  }
                : null;
            gridEl.appendChild(createMediaCard(media, action));
        });
    } catch (err) {
        showAlert('catalog-alert', err.message || 'Failed to load catalog. Check API connection or CORS.');
    } finally {
        loadingEl.classList.add('hidden');
    }
}

async function loadCollection() {
    const section = document.getElementById('collection-section');
    if (!currentUser) {
        section.classList.add('hidden');
        return;
    }

    section.classList.remove('hidden');
    const loadingEl = document.getElementById('collection-loading');
    const gridEl = document.getElementById('collection-grid');
    hideAlert('collection-alert');
    loadingEl.classList.remove('hidden');
    gridEl.innerHTML = '';

    try {
        const res = await apiRequest(`/users/${currentUser.id}/collection`, {
            method: 'GET',
            requireAuth: true,
        });
        const items = res?.data?.media || [];

        if (items.length === 0) {
            gridEl.innerHTML = '<p class="subtitle">Your collection is empty.</p>';
            return;
        }

        items.forEach((media) => {
            gridEl.appendChild(
                createMediaCard(media, {
                    label: 'Remove',
                    className: 'btn btn-danger btn-sm',
                    onClick: (btn) => removeFromCollection(media.id, btn),
                })
            );
        });
    } catch (err) {
        if (err.status === 401) {
            clearAuthSession();
            window.location.href = 'login.html';
            return;
        }
        showAlert('collection-alert', err.message || 'Failed to load collection.');
    } finally {
        loadingEl.classList.add('hidden');
    }
}

async function addToCollection(mediaId, btn) {
    hideAlert('collection-alert');
    const originalText = btn.textContent;
    btn.disabled = true;
    btn.textContent = 'Adding...';

    try {
        await apiRequest(`/users/${currentUser.id}/collection`, {
            method: 'POST',
            requireAuth: true,
            body: { media_id: mediaId },
        });
        showAlert('collection-alert', 'Added to your collection!', 'success');
        await loadCollection();
    } catch (err) {
        if (err.status === 401) {
            clearAuthSession();
            window.location.href = 'login.html';
            return;
        }
        showAlert('collection-alert', err.message || 'Could not add media to collection.');
    } finally {
        btn.disabled = false;
        btn.textContent = originalText;
    }
}

async function removeFromCollection(mediaId, btn) {
    hideAlert('collection-alert');
    btn.disabled = true;
    btn.textContent = 'Removing...';

    try {
        await apiRequest(`/users/${currentUser.id}/collection/${mediaId}`, {
            method: 'DELETE',
            requireAuth: true,
        });
        showAlert('collection-alert', 'Removed from your collection.', 'success');
        await loadCollection();
    } catch (err) {
        if (err.status === 401) {
            clearAuthSession();
            window.location.href = 'login.html';
            return;
        }
        showAlert('collection-alert', err.message || 'Could not remove media from collection.');
        btn.disabled = false;
        btn.textContent = 'Remove';
    }
}

async function init() {
    currentUser = await syncCurrentUser();
    renderNavbar(currentUser, 'catalog');

    const searchForm = document.getElementById('search-form');
    const searchInput = document.getElementById('search-input');
    const resetBtn = document.getElementById('reset-search');

    searchForm.addEventListener('submit', (e) => {
        e.preventDefault();
        loadCatalog(searchInput.value.trim());
    });

    resetBtn.addEventListener('click', () => {
        searchInput.value = '';
        loadCatalog();
    });

    await Promise.all([loadCatalog(), loadCollection()]);
}

init();
