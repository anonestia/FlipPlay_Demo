import { apiRequest, clearAuthSession, getToken } from './api.js';
import { renderNavbar, syncCurrentUser } from './auth.js';

let currentQuestion = null;
let isAnswered = false;
let isSubmitting = false;

function showAlert(message, type = 'error') {
    const el = document.getElementById('quiz-alert');
    if (!el) return;
    el.className = `alert alert-${type}`;
    el.textContent = message;
}

function hideAlert() {
    const el = document.getElementById('quiz-alert');
    if (!el) return;
    el.className = 'alert hidden';
    el.textContent = '';
}

function updateScoreDisplay(score) {
    const scoreEl = document.getElementById('quiz-score');
    if (scoreEl) {
        scoreEl.textContent = String(score ?? 0);
    }
}

async function loadScore() {
    try {
        const res = await apiRequest('/quiz/score', {
            method: 'GET',
            requireAuth: true,
        });
        updateScoreDisplay(res?.data?.score ?? 0);
    } catch (err) {
        if (err.status === 401) {
            clearAuthSession();
            window.location.href = 'login.html';
        }
    }
}
// tombol dimatikan ketika sudah dijawab
function setOptionButtonsDisabled(disabled) {
    const buttons = document.querySelectorAll('#quiz-options .quiz-option-btn');
    buttons.forEach((btn) => {
        btn.disabled = disabled;
    });
}

function renderQuestion(question) {
    currentQuestion = question;
    isAnswered = false;

    const questionBox = document.getElementById('quiz-question-box');
    const synopsisEl = document.getElementById('quiz-synopsis');
    const optionsEl = document.getElementById('quiz-options');

    synopsisEl.textContent = question.synopsis;
    optionsEl.innerHTML = '';

    (question.options || []).forEach((option) => {
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'btn quiz-option-btn';
        btn.dataset.mediaId = String(option.id);
        btn.textContent = option.title;
        btn.addEventListener('click', () => submitAnswer(option.id, btn));
        optionsEl.appendChild(btn);
    });

    questionBox.classList.remove('hidden');
}

async function fetchNewQuestion() {
    const loadingEl = document.getElementById('quiz-loading');
    const questionBox = document.getElementById('quiz-question-box');
    const newQuestionBtn = document.getElementById('new-question-btn');

    hideAlert();
    loadingEl.classList.remove('hidden');
    questionBox.classList.add('hidden');
    newQuestionBtn.disabled = true;

    try {
        const res = await apiRequest('/quiz/questions', {
            method: 'POST',
            requireAuth: true,
        });
        renderQuestion(res.data);
    } catch (err) {
        if (err.status === 401) {
            clearAuthSession();
            window.location.href = 'login.html';
            return;
        }
        showAlert(err.message || 'Failed to load quiz question.');
    } finally {
        loadingEl.classList.add('hidden');
        newQuestionBtn.disabled = false;
    }
}

async function submitAnswer(mediaId, clickedBtn) {
    if (!currentQuestion || isAnswered || isSubmitting) {
        return;
    }

    isSubmitting = true;
    setOptionButtonsDisabled(true);
    hideAlert();

    try {
        const res = await apiRequest(`/quiz/questions/${currentQuestion.id}/answer`, {
            method: 'POST',
            requireAuth: true,
            body: { media_id: mediaId },
        });

        isAnswered = true;
        const data = res.data;
        updateScoreDisplay(data.score);

        const buttons = document.querySelectorAll('#quiz-options .quiz-option-btn');
        buttons.forEach((btn) => {
            const btnMediaId = Number(btn.dataset.mediaId);
            if (btnMediaId === Number(data.correct_media_id)) {
                btn.classList.add('correct');
            } else if (btn === clickedBtn && !data.is_correct) {
                btn.classList.add('incorrect');
            }
        });

        if (data.is_correct) {
            showAlert(`Correct! The title is "${data.correct_title}".`, 'success');
        } else {
            showAlert(`Incorrect! The correct title is "${data.correct_title}".`, 'error');
        }
    } catch (err) {
        if (err.status === 401) {
            clearAuthSession();
            window.location.href = 'login.html';
            return;
        }
        if (err.status === 409) {
            isAnswered = true;
            setOptionButtonsDisabled(true);
            showAlert(err.message || 'This question has already been answered.');
            return;
        }
        setOptionButtonsDisabled(false);
        showAlert(err.message || 'Failed to submit answer.');
    } finally {
        isSubmitting = false;
    }
}

async function init() {
    const authLoading = document.getElementById('quiz-auth-loading');
    const quizContent = document.getElementById('quiz-content');

    if (!getToken()) {
        window.location.href = 'login.html';
        return;
    }

    const user = await syncCurrentUser();
    authLoading.classList.add('hidden');

    if (!user) {
        window.location.href = 'login.html';
        return;
    }

    renderNavbar(user, 'quiz');
    quizContent.classList.remove('hidden');

    document.getElementById('new-question-btn').addEventListener('click', fetchNewQuestion);

    await Promise.all([loadScore(), fetchNewQuestion()]);
}

init();
