/**
 * ============================================
 * IELTS AI PLATFORM - Ultra-Modern Design
 * Backend API Integration
 * ============================================
 */

const CONFIG = {
    APP_NAME: 'IELTS AI Platform',
    VERSION: '3.0.0',
    API_BASE: window.location.origin + '/api',
    OWNER_EMAIL: 'islamettiboev@gmail.com',
    
    ROLES: {
        OWNER: 'owner',
        ADMIN: 'admin',
        MODERATOR: 'moderator',
        USER: 'user'
    },
    
    STORAGE: {
        user: 'ielts_user_v3',
        token: 'ielts_token_v3',
        results: 'ielts_results_v3'
    }
};

const state = {
    user: null,
    token: null,
    currentPage: 'home',
    pageHistory: [],
    currentTest: null,
    answers: {},
    timer: null,
    timeLeft: 0,
    isRecording: false,
    recognition: null,
    transcript: '',
    jitsiApi: null,
    results: [],
    aiChatHistory: []
};

// ==================== INITIALIZATION ====================
document.addEventListener('DOMContentLoaded', () => {
    console.log('🚀 IELTS AI Platform initializing...');
    
    try {
        loadUser();
        loadToken();
        loadResults();
        initSpeechRecognition();
        setupEventListeners();
        updateAuthUI();
        updateResultsUI();
        
        console.log('✅ Platform initialized!');
    } catch (error) {
        console.error('❌ Initialization error:', error);
    } finally {
        setTimeout(() => {
            const loader = document.getElementById('loading-screen');
            if (loader) loader.classList.add('hidden');
        }, 800);
    }
});

function setupEventListeners() {
    const aiInput = document.getElementById('ai-input');
    if (aiInput) {
        aiInput.addEventListener('keypress', (e) => {
            if (e.key === 'Enter' && !e.shiftKey) {
                e.preventDefault();
                sendAiMessage();
            }
        });
    }
    
    const writingAnswer = document.getElementById('writing-answer');
    if (writingAnswer) {
        writingAnswer.addEventListener('input', updateWordCount);
    }
}

// ==================== BACKEND API CALLS ====================

async function callAPI(endpoint, method = 'GET', body = null, requiresAuth = false) {
    const headers = {
        'Content-Type': 'application/json'
    };
    
    if (requiresAuth && state.token) {
        headers['Authorization'] = `Bearer ${state.token}`;
    }
    
    try {
        const options = {
            method: method,
            headers: headers
        };
        
        if (body && method !== 'GET') {
            options.body = JSON.stringify(body);
        }
        
        const response = await fetch(`${CONFIG.API_BASE}${endpoint}`, options);
        const data = await response.json();
        
        if (!response.ok) {
            throw new Error(data.error || 'API request failed');
        }
        
        return data;
    } catch (error) {
        console.error('API call error:', error);
        throw error;
    }
}

// ==================== AI ASSISTANT ====================

async function AI_Assistant(prompt, history = []) {
    try {
        const response = await callAPI('/chat', 'POST', {
            message: prompt,
            history: history,
            model: 'gemini'
        }, true);
        
        return response.response;
    } catch (error) {
        console.error('AI Assistant error:', error);
        return 'AI javob bermadi. API key tekshiring.';
    }
}

// ==================== AUTHENTICATION ====================

async function loginWithGoogle() {
    try {
        // Simple Google OAuth (for demo - in production use proper OAuth flow)
        showToast('Google login ishlab chiqilmoqda...', 'info');
        
        // For now, use email login
        const email = prompt('Email kiriting:');
        if (email) {
            const name = prompt('Ismingiz:') || 'Google User';
            await loginWithEmail({ preventDefault: () => {} }, email, name);
        }
    } catch (error) {
        console.error('Google login error:', error);
        showToast('Google login xatolik: ' + error.message, 'error');
    }
}

async function loginWithTelegram() {
    try {
        // Telegram WebApp auth
        if (window.Telegram?.WebApp) {
            const authData = window.Telegram.WebApp.initData;
            
            const result = await callAPI('/auth/telegram', 'POST', {
                ...authData
            });
            
            if (result.success) {
                state.token = result.token;
                state.user = result.user;
                saveToken(result.token);
                saveUser(result.user);
                updateAuthUI();
                closeModal('settings');
                showToast(`Xush kelibsiz, ${result.user.name}! 🎉`, 'success');
            }
        } else {
            // Demo mode
            const name = prompt('Ismingiz:') || 'Telegram User';
            const email = `${name.toLowerCase().replace(' ', '')}@telegram.local`;
            await loginWithEmail({ preventDefault: () => {} }, email, name);
        }
    } catch (error) {
        console.error('Telegram login error:', error);
        showToast('Telegram login xatolik: ' + error.message, 'error');
    }
}

async function loginWithEmail(event, emailParam = null, nameParam = null) {
    if (event && event.preventDefault) event.preventDefault();
    
    const name = nameParam || document.getElementById('login-name')?.value?.trim();
    const email = emailParam || document.getElementById('login-email')?.value?.trim();
    
    if (!name || !email) {
        showToast('Ism va email kiriting!', 'error');
        return;
    }
    
    try {
        const result = await callAPI('/auth/email', 'POST', {
            email: email,
            name: name,
            action: 'login'
        });
        
        if (result.success) {
            state.token = result.token;
            state.user = result.user;
            saveToken(result.token);
            saveUser(result.user);
            updateAuthUI();
            closeModal('settings');
            showToast(`Xush kelibsiz, ${result.user.name}! 🎉`, 'success');
        }
    } catch (error) {
        console.error('Email login error:', error);
        showToast('Login xatolik: ' + error.message, 'error');
    }
}

function logout() {
    state.user = null;
    state.token = null;
    localStorage.removeItem(CONFIG.STORAGE.user);
    localStorage.removeItem(CONFIG.STORAGE.token);
    updateAuthUI();
    showToast('Tizimdan chiqdingiz', 'info');
    showPage('home');
}

// ==================== AI CHAT ====================

async function sendAiMessage() {
    const input = document.getElementById('ai-input');
    const message = input?.value.trim();
    
    if (!message) return;
    
    addAiMessage(message, 'user');
    input.value = '';
    
    const loadingId = addAiMessage('Javob yozilmoqda... ⏳', 'bot', true);
    
    try {
        const response = await AI_Assistant(message, state.aiChatHistory);
        
        state.aiChatHistory.push(
            { role: 'user', content: message },
            { role: 'assistant', content: response }
        );
        
        document.getElementById(loadingId)?.remove();
        addAiMessage(response, 'bot');
    } catch (error) {
        document.getElementById(loadingId)?.remove();
        addAiMessage('Xatolik: ' + error.message, 'bot');
    }
}

function addAiMessage(text, role, isLoading = false) {
    const container = document.getElementById('ai-messages');
    const id = 'msg-' + Date.now();
    
    const msgHtml = `
        <div class="ai-msg ${role}" id="${id}" ${isLoading ? 'style="opacity: 0.7;"' : ''}>
            <div class="msg-avatar">
                ${role === 'bot' ? '<i class="fas fa-robot"></i>' : '<i class="fas fa-user"></i>'}
            </div>
            <div class="msg-bubble">${text}</div>
        </div>
    `;
    
    container.insertAdjacentHTML('beforeend', msgHtml);
    container.scrollTop = container.scrollHeight;
    
    return id;
}

function toggleAiChat() {
    document.getElementById('ai-chat')?.classList.toggle('active');
}

// ==================== INVITE SYSTEM ====================

async function generateInviteCode(roomName) {
    if (!state.user || !['owner', 'admin'].includes(state.user.role)) {
        showToast('Faqat owner/admin invite code yarata oladi!', 'error');
        return;
    }
    
    try {
        const result = await callAPI('/invite/generate', 'POST', {
            roomName: roomName || 'default'
        }, true);
        
        if (result.success) {
            const inviteDisplay = document.getElementById('invite-display');
            const generatedInvite = document.getElementById('generated-invite');
            
            if (inviteDisplay) inviteDisplay.style.display = 'block';
            if (generatedInvite) generatedInvite.textContent = result.inviteCode;
            
            showToast(`Invite code yaratildi: ${result.inviteCode}`, 'success');
            return result.inviteCode;
        }
    } catch (error) {
        showToast('Invite code yaratishda xatolik: ' + error.message, 'error');
    }
}

async function validateInviteCode(inviteCode) {
    try {
        const result = await callAPI('/invite/validate', 'POST', {
            inviteCode: inviteCode
        });
        
        if (result.success) {
            return result.roomName;
        }
    } catch (error) {
        showToast('Noto\'g\'ri invite code: ' + error.message, 'error');
        return null;
    }
}

async function joinWithInvite() {
    const inviteCode = document.getElementById('invite-code-input')?.value?.trim().toUpperCase();
    
    if (!inviteCode) {
        showToast('Invite code kiriting!', 'error');
        return;
    }
    
    const roomName = await validateInviteCode(inviteCode);
    if (roomName) {
        startJitsiSession('student', roomName);
    }
}

async function joinLivestream(inviteCode) {
    const roomName = await validateInviteCode(inviteCode);
    if (roomName) {
        startJitsiSession('student', roomName);
    }
}

// ==================== VIDEO/AUDIO UPLOAD ====================

async function uploadVideo(file, category = 'general') {
    if (!state.user || state.user.role !== CONFIG.ROLES.OWNER) {
        showToast('Faqat owner video yuklashi mumkin!', 'error');
        return;
    }
    
    try {
        showToast('Video yuklanmoqda... ⏳', 'info');
        
        // Convert file to base64
        const reader = new FileReader();
        const base64 = await new Promise((resolve, reject) => {
            reader.onload = () => resolve(reader.result.split(',')[1]);
            reader.onerror = reject;
            reader.readAsDataURL(file);
        });
        
        const result = await callAPI('/video/upload', 'POST', {
            fileData: base64,
            fileName: file.name,
            fileType: file.type,
            category: category
        }, true);
        
        if (result.success) {
            showToast('Video yuklandi! ✅', 'success');
            document.getElementById('video-status').textContent = `✅ ${file.name} yuklandi`;
            return result.fileUrl;
        }
    } catch (error) {
        showToast('Video yuklashda xatolik: ' + error.message, 'error');
        document.getElementById('video-status').textContent = `❌ Xatolik: ${error.message}`;
    }
}

async function handleVideoUpload(event) {
    const file = event.target.files[0];
    if (file) {
        await uploadVideo(file, 'video');
    }
}

async function handleAudioUploadOwner(event) {
    const file = event.target.files[0];
    if (file) {
        if (!state.user || state.user.role !== CONFIG.ROLES.OWNER) {
            showToast('Faqat owner audio yuklashi mumkin!', 'error');
            return;
        }
        
        try {
            showToast('Audio yuklanmoqda... ⏳', 'info');
            
            const reader = new FileReader();
            const base64 = await new Promise((resolve, reject) => {
                reader.onload = () => resolve(reader.result.split(',')[1]);
                reader.onerror = reject;
                reader.readAsDataURL(file);
            });
            
            const result = await callAPI('/video/upload', 'POST', {
                fileData: base64,
                fileName: file.name,
                fileType: file.type,
                category: 'audio'
            }, true);
            
            if (result.success) {
                showToast('Audio yuklandi! ✅', 'success');
                document.getElementById('audio-status').textContent = `✅ ${file.name} yuklandi`;
            }
        } catch (error) {
            showToast('Audio yuklashda xatolik: ' + error.message, 'error');
            document.getElementById('audio-status').textContent = `❌ Xatolik: ${error.message}`;
        }
    }
}

async function handleReadingUpload(event) {
    const file = event.target.files[0];
    if (file) {
        if (!state.user || state.user.role !== CONFIG.ROLES.OWNER) {
            showToast('Faqat owner material yuklashi mumkin!', 'error');
            return;
        }
        
        try {
            showToast('Material yuklanmoqda... ⏳', 'info');
            
            const reader = new FileReader();
            const base64 = await new Promise((resolve, reject) => {
                reader.onload = () => resolve(reader.result.split(',')[1]);
                reader.onerror = reject;
                reader.readAsDataURL(file);
            });
            
            const result = await callAPI('/video/upload', 'POST', {
                fileData: base64,
                fileName: file.name,
                fileType: file.type,
                category: 'reading'
            }, true);
            
            if (result.success) {
                showToast('Material yuklandi! ✅', 'success');
                document.getElementById('reading-status').textContent = `✅ ${file.name} yuklandi`;
            }
        } catch (error) {
            showToast('Material yuklashda xatolik: ' + error.message, 'error');
            document.getElementById('reading-status').textContent = `❌ Xatolik: ${error.message}`;
        }
    }
}

// ==================== NAVIGATION ====================

function showPage(pageId) {
    if (state.currentPage !== pageId) {
        state.pageHistory.push(state.currentPage);
    }
    
    state.currentPage = pageId;
    
    document.querySelectorAll('.page').forEach(p => p.classList.remove('active'));
    document.getElementById(pageId)?.classList.add('active');
    
    document.querySelectorAll('.nav-link').forEach(l => {
        l.classList.toggle('active', l.dataset.page === pageId);
    });
    
    const backBtn = document.getElementById('back-btn');
    if (backBtn) {
        backBtn.style.display = pageId === 'home' ? 'none' : 'flex';
    }
    
    document.getElementById('nav-links')?.classList.remove('active');
    window.scrollTo(0, 0);
    
    if (pageId === 'results') updateResultsUI();
}

function goBack() {
    if (state.pageHistory.length > 0) {
        const prevPage = state.pageHistory.pop();
        showPage(prevPage);
        state.pageHistory.pop();
    } else {
        showPage('home');
    }
}

function toggleMobileMenu() {
    document.getElementById('nav-links')?.classList.toggle('active');
}

// ==================== MODALS ====================

function openModal(name) {
    document.getElementById(`${name}-modal`)?.classList.add('active');
}

function closeModal(name) {
    document.getElementById(`${name}-modal`)?.classList.remove('active');
}

function showSettingsTab(tab) {
    document.querySelectorAll('.settings-tab').forEach(t => {
        t.classList.remove('active');
        if (t.textContent.toLowerCase().includes(tab.toLowerCase())) {
            t.classList.add('active');
        }
    });
    
    document.getElementById('settings-api').style.display = tab === 'api' ? 'block' : 'none';
    document.getElementById('settings-account').style.display = tab === 'account' ? 'block' : 'none';
}

function testApiConnection() {
    showToast('API tekshirilmoqda...', 'info');
    
    AI_Assistant('Say "API is working!" in one line.', []).then(response => {
        if (response && response.includes('API')) {
            showToast('✅ API ishlayapti!', 'success');
        } else {
            showToast('❌ API javob bermadi', 'error');
        }
    }).catch(error => {
        showToast('❌ API xatolik: ' + error.message, 'error');
    });
}

function saveSettings() {
    showToast('Sozlamalar backend\'da saqlanadi', 'info');
    closeModal('settings');
}

// ==================== STORAGE ====================

function loadUser() {
    try {
        state.user = JSON.parse(localStorage.getItem(CONFIG.STORAGE.user));
    } catch (e) {
        state.user = null;
    }
}

function saveUser(user) {
    state.user = user;
    localStorage.setItem(CONFIG.STORAGE.user, JSON.stringify(user));
}

function loadToken() {
    state.token = localStorage.getItem(CONFIG.STORAGE.token);
}

function saveToken(token) {
    state.token = token;
    localStorage.setItem(CONFIG.STORAGE.token, token);
}

function loadResults() {
    try {
        state.results = JSON.parse(localStorage.getItem(CONFIG.STORAGE.results) || '[]');
    } catch (e) {
        state.results = [];
    }
}

function saveResult(type, bandScore, details = {}) {
    const result = {
        id: Date.now(),
        type,
        band_score: bandScore,
        details,
        date: new Date().toISOString(),
        user_id: state.user?.id || 'guest'
    };
    
    state.results.unshift(result);
    if (state.results.length > 100) state.results.pop();
    
    localStorage.setItem(CONFIG.STORAGE.results, JSON.stringify(state.results));
    updateResultsUI();
    
    return result;
}

// ==================== AUTH UI ====================

function updateAuthUI() {
    const userArea = document.getElementById('user-area');
    const ownerSection = document.getElementById('owner-section');
    
    if (state.user) {
        const roleLabel = getRoleLabel(state.user.role);
        const roleColor = getRoleColor(state.user.role);
        const isOwnerOrAdmin = ['owner', 'admin'].includes(state.user.role);
        
        if (userArea) {
            userArea.innerHTML = `
                <div class="user-info">
                    <div class="user-avatar-wrapper">
                        <img src="${state.user.photoURL || `https://ui-avatars.com/api/?name=${encodeURIComponent(state.user.name)}&background=7C4DFF&color=fff`}" 
                             alt="${state.user.name}" class="user-avatar">
                        <span class="user-role-badge" style="background: ${roleColor}">${roleLabel}</span>
                    </div>
                    <span class="user-name">${state.user.name}</span>
                    <button class="btn-icon" onclick="logout()" title="Chiqish">
                        <i class="fas fa-sign-out-alt"></i>
                    </button>
                </div>
            `;
        }
        
        // Show/hide owner section in live page
        if (ownerSection) {
            ownerSection.style.display = isOwnerOrAdmin ? 'block' : 'none';
        }
        
        // Show/hide owner upload section
        const ownerUploadSection = document.getElementById('owner-upload-section');
        if (ownerUploadSection) {
            ownerUploadSection.style.display = isOwnerOrAdmin ? 'block' : 'none';
        }
    } else {
        if (userArea) {
            userArea.innerHTML = `
                <button class="btn btn-primary btn-sm" onclick="openModal('auth')">
                    <i class="fas fa-sign-in-alt"></i> Kirish
                </button>
            `;
        }
        
        if (ownerSection) {
            ownerSection.style.display = 'none';
        }
    }
}

function getRoleLabel(role) {
    const labels = {
        [CONFIG.ROLES.OWNER]: '👑 Owner',
        [CONFIG.ROLES.ADMIN]: '⭐ Admin',
        [CONFIG.ROLES.MODERATOR]: '🛡️ Mod',
        [CONFIG.ROLES.USER]: '👤 User'
    };
    return labels[role] || 'User';
}

function getRoleColor(role) {
    const colors = {
        [CONFIG.ROLES.OWNER]: 'linear-gradient(135deg, #FFD700, #FFA500)',
        [CONFIG.ROLES.ADMIN]: 'linear-gradient(135deg, #7C4DFF, #4FC3F7)',
        [CONFIG.ROLES.MODERATOR]: 'linear-gradient(135deg, #10B981, #059669)',
        [CONFIG.ROLES.USER]: 'linear-gradient(135deg, #6B7280, #4B5563)'
    };
    return colors[role] || colors[CONFIG.ROLES.USER];
}

// ==================== JITSI LIVE CLASS ====================

function startJitsiSession(role, roomName = null) {
    const room = roomName || document.getElementById('room-name')?.value || 'IELTS-AI-Live';
    const startWithVideo = document.getElementById('start-with-video')?.checked ?? true;
    const startWithAudio = document.getElementById('start-with-audio')?.checked ?? true;
    
    const container = document.getElementById('jitsi-container');
    const startScreen = document.getElementById('live-start');
    
    if (startScreen) startScreen.style.display = 'none';
    if (container) {
        container.style.display = 'block';
        container.innerHTML = ''; // Clear previous
    }
    
    const displayName = state.user?.name || (role === 'tutor' ? 'O\'qituvchi' : 'Talaba');
    
    const options = {
        roomName: room.replace(/\s+/g, '-'),
        width: '100%',
        height: 600,
        parentNode: container,
        configOverwrite: {
            startWithAudioMuted: !startWithAudio,
            startWithVideoMuted: !startWithVideo,
            prejoinPageEnabled: false,
            disableDeepLinking: true
        },
        interfaceConfigOverwrite: {
            TOOLBAR_BUTTONS: [
                'microphone', 'camera', 'desktop', 'fullscreen',
                'fodeviceselection', 'hangup', 'chat', 'recording',
                'settings', 'raisehand', 'videoquality', 'filmstrip',
                'participants-pane', 'tileview', 'select-background',
                'mute-everyone', 'security'
            ],
            SHOW_JITSI_WATERMARK: false,
            SHOW_WATERMARK_FOR_GUESTS: false,
            DEFAULT_BACKGROUND: '#000000',
            TOOLBAR_ALWAYS_VISIBLE: true
        },
        userInfo: {
            displayName: displayName,
            email: state.user?.email || ''
        }
    };
    
    try {
        state.jitsiApi = new JitsiMeetExternalAPI('meet.jit.si', options);
        
        state.jitsiApi.addListener('participantJoined', (p) => {
            updateParticipantsList();
            showToast(`${p.displayName || 'Kimdir'} qo'shildi`, 'info');
        });
        
        state.jitsiApi.addListener('participantLeft', () => {
            updateParticipantsList();
        });
        
        state.jitsiApi.addListener('videoConferenceLeft', () => {
            endJitsiSession();
        });
        
        showToast('Darsga qo\'shildingiz! 🎉', 'success');
    } catch (error) {
        console.error('Jitsi error:', error);
        showToast('Jitsi xatolik: ' + error.message, 'error');
    }
}

function updateParticipantsList() {
    if (!state.jitsiApi) return;
    
    const participants = state.jitsiApi.getParticipantsInfo();
    const listEl = document.getElementById('participants-list');
    
    if (listEl) {
        if (participants.length > 0) {
            listEl.innerHTML = participants.map(p => `
                <div class="participant-item">
                    <span class="participant-avatar">${(p.displayName || 'U')[0].toUpperCase()}</span>
                    <span>${p.displayName || 'Noma\'lum'}</span>
                </div>
            `).join('');
        } else {
            listEl.innerHTML = '<p class="empty-text">Hali hech kim yo\'q</p>';
        }
    }
}

function endJitsiSession() {
    if (state.jitsiApi) {
        state.jitsiApi.dispose();
        state.jitsiApi = null;
    }
    
    const container = document.getElementById('jitsi-container');
    if (container) {
        container.innerHTML = '';
        container.style.display = 'none';
    }
    
    const startScreen = document.getElementById('live-start');
    if (startScreen) startScreen.style.display = 'flex';
}

// ==================== SPEECH RECOGNITION ====================

function initSpeechRecognition() {
    if ('webkitSpeechRecognition' in window || 'SpeechRecognition' in window) {
        const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
        state.recognition = new SpeechRecognition();
        state.recognition.continuous = true;
        state.recognition.interimResults = true;
        state.recognition.lang = 'en-US';
        
        state.recognition.onresult = (event) => {
            let transcript = '';
            for (let i = 0; i < event.results.length; i++) {
                transcript += event.results[i][0].transcript;
            }
            state.transcript = transcript;
            document.getElementById('transcript-text').textContent = transcript;
        };
        
        state.recognition.onerror = (event) => {
            console.error('Speech recognition error:', event.error);
            stopRecording();
        };
    }
}

function toggleRecording() {
    if (state.isRecording) {
        stopRecording();
    } else {
        startRecording();
    }
}

function startRecording() {
    if (!state.recognition) {
        showToast('Brauzeringiz ovoz yozishni qo\'llab-quvvatlamaydi', 'error');
        return;
    }
    
    state.isRecording = true;
    state.transcript = '';
    document.getElementById('mic-button')?.classList.add('recording');
    document.getElementById('mic-status').textContent = '🔴 Yozilmoqda...';
    document.getElementById('transcript-box')?.classList.add('active');
    state.recognition.start();
}

function stopRecording() {
    state.isRecording = false;
    document.getElementById('mic-button')?.classList.remove('recording');
    document.getElementById('mic-status').textContent = 'Bosing va gapiring';
    if (state.recognition) {
        state.recognition.stop();
    }
}

// ==================== RESULTS ====================

function updateResultsUI() {
    const byType = { reading: [], listening: [], writing: [], speaking: [] };
    
    state.results.forEach(r => {
        if (byType[r.type]) {
            byType[r.type].push(r.band_score);
        }
    });
    
    const avg = (arr) => arr.length ? (arr.reduce((a, b) => a + b, 0) / arr.length).toFixed(1) : '-';
    
    ['reading', 'listening', 'writing', 'speaking'].forEach(type => {
        const scoreEl = document.getElementById(`${type}-score`);
        const barEl = document.getElementById(`${type}-bar`);
        const score = avg(byType[type]);
        
        if (scoreEl) scoreEl.textContent = score;
        if (barEl && score !== '-') {
            barEl.style.width = `${(parseFloat(score) / 9) * 100}%`;
        }
    });
    
    const allScores = [...byType.reading, ...byType.listening, ...byType.writing, ...byType.speaking];
    const overallEl = document.getElementById('overall-band');
    if (overallEl) {
        overallEl.textContent = avg(allScores);
    }
}

// ==================== UTILITIES ====================

function calculateBandScore(correct, total) {
    const percentage = (correct / total) * 100;
    if (percentage >= 90) return 9.0;
    if (percentage >= 85) return 8.5;
    if (percentage >= 80) return 8.0;
    if (percentage >= 75) return 7.5;
    if (percentage >= 70) return 7.0;
    if (percentage >= 65) return 6.5;
    if (percentage >= 60) return 6.0;
    if (percentage >= 55) return 5.5;
    if (percentage >= 50) return 5.0;
    if (percentage >= 45) return 4.5;
    if (percentage >= 40) return 4.0;
    return 3.5;
}

function showToast(message, type = 'info') {
    const toast = document.getElementById('toast');
    if (!toast) return;
    
    toast.textContent = message;
    toast.className = `toast active ${type}`;
    
    setTimeout(() => {
        toast.classList.remove('active');
    }, 4000);
}

function updateWordCount() {
    const text = document.getElementById('writing-answer')?.value || '';
    const words = text.trim() ? text.trim().split(/\s+/).length : 0;
    const countEl = document.getElementById('word-count');
    if (countEl) {
        countEl.textContent = words;
        countEl.className = words >= 250 ? 'count success' : 'count';
    }
}

// ==================== READING TEST ====================
const READING_TESTS = [
    {
        id: 'reading_1',
        title: 'The Impact of Climate Change on Global Agriculture',
        passage: `<p><strong>The Impact of Climate Change on Global Agriculture</strong></p>
        
<p>Climate change represents one of the most significant challenges facing global agriculture in the 21st century. Rising temperatures, shifting precipitation patterns, and an increase in extreme weather events are already affecting crop yields and food security worldwide.</p>

<p>According to the Intergovernmental Panel on Climate Change (IPCC), global temperatures have risen by approximately 1.1°C since the pre-industrial era. This warming trend is expected to continue, with projections suggesting an increase of 1.5°C to 4.5°C by the end of the century, depending on emission scenarios.</p>

<p>The agricultural sector is particularly vulnerable to these changes. Crops have optimal temperature ranges for growth, and even small deviations can significantly impact yields. For example, wheat yields decline by approximately 6% for every 1°C increase in temperature. Similarly, rice and maize show reduced productivity under heat stress conditions.</p>

<p>Water availability is another critical concern. Changes in precipitation patterns are leading to more frequent droughts in some regions and flooding in others. The World Bank estimates that by 2050, water scarcity could reduce agricultural GDP by up to 6% in some countries.</p>

<p>However, the impacts of climate change on agriculture are not uniform across the globe. While tropical and subtropical regions are expected to experience declining crop yields, some temperate regions may actually benefit from longer growing seasons and the ability to cultivate crops that were previously unsuitable for their climate.</p>

<p>Adaptation strategies are being developed and implemented worldwide. These include developing drought-resistant crop varieties, improving irrigation efficiency, adjusting planting dates, and diversifying crop portfolios. Some farmers are also exploring vertical farming and controlled environment agriculture as ways to reduce climate vulnerability.</p>

<p>Despite these efforts, experts warn that without significant reductions in greenhouse gas emissions, the agricultural sector will face increasingly severe challenges. The Food and Agriculture Organization (FAO) estimates that global food production needs to increase by 60% by 2050 to meet the demands of a growing population, making climate adaptation in agriculture more critical than ever.</p>`,
        questions: [
            { id: 1, type: 'multiple_choice', question: 'According to the passage, by how much have global temperatures risen since the pre-industrial era?', options: ['0.5°C', '1.1°C', '1.5°C', '2.0°C'], correct: 1 },
            { id: 2, type: 'multiple_choice', question: 'What happens to wheat yields for every 1°C increase in temperature?', options: ['They increase by 6%', 'They decline by 6%', 'They remain stable', 'They decline by 10%'], correct: 1 },
            { id: 3, type: 'true_false_ng', question: 'All regions of the world will experience negative effects from climate change on agriculture.', correct: 'FALSE' },
            { id: 4, type: 'true_false_ng', question: 'The World Bank has made predictions about water scarcity affecting agricultural GDP.', correct: 'TRUE' },
            { id: 5, type: 'true_false_ng', question: 'Vertical farming is mentioned as a traditional farming method.', correct: 'FALSE' },
            { id: 6, type: 'fill_blank', question: 'Global food production needs to increase by _______% by 2050.', correct: '60' },
            { id: 7, type: 'multiple_choice', question: 'Which organization estimates future food production needs?', options: ['IPCC', 'World Bank', 'FAO', 'United Nations'], correct: 2 },
            { id: 8, type: 'true_false_ng', question: 'Temperate regions will only experience negative effects from climate change.', correct: 'FALSE' },
            { id: 9, type: 'multiple_choice', question: 'Which is NOT mentioned as an adaptation strategy?', options: ['Drought-resistant crops', 'Improved irrigation', 'Genetic modification', 'Diversifying crops'], correct: 2 },
            { id: 10, type: 'fill_blank', question: 'The IPCC stands for Intergovernmental Panel on Climate _______.', correct: 'Change' }
        ]
    }
];

function startReadingTest() {
    const test = READING_TESTS[0];
    state.currentTest = test;
    state.answers = {};
    
    const content = document.getElementById('reading-content');
    content.innerHTML = `
        <div class="reading-container">
            <div class="passage-area">
                <h3><i class="fas fa-book"></i> ${test.title}</h3>
                <div class="passage-text">${test.passage}</div>
            </div>
            <div class="questions-area">
                <h3><i class="fas fa-question-circle"></i> Savollar (${test.questions.length} ta)</h3>
                ${test.questions.map((q, i) => renderQuestion(q, i + 1)).join('')}
                <div class="submit-area">
                    <button class="btn btn-primary btn-lg" onclick="submitReadingTest()">
                        <i class="fas fa-check-circle"></i> Testni Yakunlash
                    </button>
                </div>
            </div>
        </div>
    `;
    
    startTimer(60, 'reading-timer');
}

function renderQuestion(q, num) {
    let answerHtml = '';
    
    if (q.type === 'multiple_choice') {
        answerHtml = `
            <div class="options-list">
                ${q.options.map((opt, i) => `
                    <label class="option-item" onclick="selectOption(${q.id}, ${i})">
                        <input type="radio" name="q${q.id}" value="${i}">
                        <span class="option-radio"></span>
                        <span>${String.fromCharCode(65 + i)}. ${opt}</span>
                    </label>
                `).join('')}
            </div>
        `;
    } else if (q.type === 'true_false_ng') {
        answerHtml = `
            <div class="tf-options">
                <button class="tf-btn" onclick="selectTF(${q.id}, 'TRUE')">TRUE</button>
                <button class="tf-btn" onclick="selectTF(${q.id}, 'FALSE')">FALSE</button>
                <button class="tf-btn" onclick="selectTF(${q.id}, 'NOT GIVEN')">NOT GIVEN</button>
            </div>
        `;
    } else if (q.type === 'fill_blank') {
        answerHtml = `
            <input type="text" class="fill-input" placeholder="Javobingizni yozing..." 
                   oninput="state.answers['${q.id}'] = this.value" id="answer-${q.id}">
        `;
    }
    
    return `
        <div class="question-item" id="question-${q.id}">
            <div class="question-header-row">
                <span class="question-num">${num}</span>
                <span class="question-type">${q.type.replace(/_/g, ' ').toUpperCase()}</span>
            </div>
            <p class="question-text">${q.question}</p>
            ${answerHtml}
        </div>
    `;
}

function selectOption(qId, optIndex) {
    state.answers[qId] = optIndex;
    document.querySelectorAll(`#question-${qId} .option-item`).forEach((el, i) => {
        el.classList.toggle('selected', i === optIndex);
    });
}

function selectTF(qId, value) {
    state.answers[qId] = value;
    document.querySelectorAll(`#question-${qId} .tf-btn`).forEach(el => {
        el.classList.toggle('selected', el.textContent.trim().includes(value));
    });
}

async function submitReadingTest() {
    stopTimer();
    
    const test = state.currentTest;
    let correct = 0;
    const details = [];
    
    test.questions.forEach(q => {
        const userAnswer = state.answers[q.id];
        let isCorrect = false;
        
        if (q.type === 'multiple_choice') {
            isCorrect = userAnswer === q.correct;
        } else if (q.type === 'true_false_ng') {
            isCorrect = userAnswer === q.correct;
        } else if (q.type === 'fill_blank') {
            isCorrect = (userAnswer || '').toLowerCase().trim() === q.correct.toLowerCase().trim();
        }
        
        if (isCorrect) correct++;
        details.push({ 
            question: q.question,
            userAnswer: userAnswer ?? 'Javob berilmadi', 
            correctAnswer: q.type === 'multiple_choice' ? q.options[q.correct] : q.correct, 
            isCorrect 
        });
    });
    
    const bandScore = calculateBandScore(correct, test.questions.length);
    saveResult('reading', bandScore, { correct, total: test.questions.length, details });
    
    const analysis = await getAIAnalysis('reading', bandScore, details);
    showTestFeedback('Reading', bandScore, correct, test.questions.length, details, analysis);
}

// ==================== LISTENING TEST ====================
const LISTENING_TESTS = [
    {
        id: 'listening_1',
        title: 'University Library Tour',
        audio_url: 'https://www.soundhelix.com/examples/mp3/SoundHelix-Song-1.mp3',
        questions: [
            { id: 1, type: 'fill_blank', question: 'The library is open from _______ am to 10 pm on weekdays.', correct: '8' },
            { id: 2, type: 'multiple_choice', question: 'How many books can students borrow at one time?', options: ['5', '10', '15', '20'], correct: 1 },
            { id: 3, type: 'fill_blank', question: 'The computer lab is located on the _______ floor.', correct: 'second' },
            { id: 4, type: 'multiple_choice', question: 'What is the fine for late returns?', options: ['$0.50 per day', '$1 per day', '$2 per day', '$5 per day'], correct: 1 },
            { id: 5, type: 'true_false_ng', question: 'Students can reserve study rooms online.', correct: 'TRUE' },
            { id: 6, type: 'fill_blank', question: 'The library has _______ group study rooms.', correct: '12' },
            { id: 7, type: 'multiple_choice', question: 'When is the library closed?', options: ['Sundays', 'Public holidays', 'Never', 'Weekends'], correct: 1 },
            { id: 8, type: 'true_false_ng', question: 'Food and drinks are allowed in all areas of the library.', correct: 'FALSE' }
        ]
    }
];

let uploadedAudio = null;

function handleAudioUpload(event) {
    const file = event.target.files[0];
    if (file) {
        uploadedAudio = URL.createObjectURL(file);
        showToast('Audio fayl yuklandi! ✅', 'success');
        
        const uploadArea = document.getElementById('audio-upload-area');
        if (uploadArea) {
            uploadArea.innerHTML = `
                <i class="fas fa-check-circle" style="color: var(--success);"></i>
                <p>${file.name}</p>
                <audio controls src="${uploadedAudio}" style="margin-top: 10px; width: 100%;"></audio>
            `;
        }
    }
}

function startListeningTest() {
    const test = LISTENING_TESTS[0];
    state.currentTest = test;
    state.answers = {};
    
    const audioSrc = uploadedAudio || test.audio_url;
    
    const content = document.getElementById('listening-content');
    content.innerHTML = `
        <div class="listening-layout">
            <div class="audio-player-card">
                <div class="audio-header">
                    <i class="fas fa-headphones"></i>
                    <h3>Audio Player</h3>
                </div>
                <div class="audio-warning">
                    <i class="fas fa-exclamation-triangle"></i>
                    Diqqat: Audio faqat bir marta ijro etiladi!
                </div>
                <audio id="listening-audio" controls controlsList="nodownload" class="audio-element">
                    <source src="${audioSrc}" type="audio/mpeg">
                    Brauzeringiz audio qo'llab-quvvatlamaydi
                </audio>
            </div>
            
            <div class="questions-panel">
                <div class="panel-header-bar">
                    <i class="fas fa-question-circle"></i> Savollar (${test.questions.length})
                </div>
                <div class="questions-list">
                    ${test.questions.map((q, i) => renderQuestion(q, i + 1)).join('')}
                </div>
                <div class="submit-section">
                    <button class="btn btn-primary btn-lg" onclick="submitListeningTest()">
                        <i class="fas fa-check-circle"></i> Testni Yakunlash
                    </button>
                </div>
            </div>
        </div>
    `;
    
    startTimer(30, 'listening-timer');
}

async function submitListeningTest() {
    stopTimer();
    
    const test = state.currentTest;
    let correct = 0;
    const details = [];
    
    test.questions.forEach(q => {
        const userAnswer = state.answers[q.id];
        let isCorrect = false;
        
        if (q.type === 'multiple_choice') {
            isCorrect = userAnswer === q.correct;
        } else if (q.type === 'true_false_ng') {
            isCorrect = userAnswer === q.correct;
        } else if (q.type === 'fill_blank') {
            isCorrect = (userAnswer || '').toLowerCase().trim() === q.correct.toLowerCase().trim();
        }
        
        if (isCorrect) correct++;
        details.push({ 
            question: q.question,
            userAnswer: userAnswer ?? 'Javob berilmadi', 
            correctAnswer: q.type === 'multiple_choice' ? q.options[q.correct] : q.correct, 
            isCorrect 
        });
    });
    
    const bandScore = calculateBandScore(correct, test.questions.length);
    saveResult('listening', bandScore, { correct, total: test.questions.length, details });
    
    const analysis = await getAIAnalysis('listening', bandScore, details);
    showTestFeedback('Listening', bandScore, correct, test.questions.length, details, analysis);
}

// ==================== WRITING TEST ====================
const WRITING_TASKS = {
    task1: {
        title: 'Task 1 - Report/Letter',
        question: 'The chart below shows the percentage of households with access to the internet in three different countries between 2005 and 2020. Summarize the information by selecting and reporting the main features, and make comparisons where relevant.',
        minWords: 150,
        time: 20
    },
    task2: {
        title: 'Task 2 - Essay',
        question: 'Some people believe that universities should focus on providing academic skills, while others think they should prepare students for employment. Discuss both views and give your own opinion.',
        minWords: 250,
        time: 40
    }
};

let currentWritingTask = 'task2';

function selectWritingTask(task) {
    currentWritingTask = task;
    
    document.querySelectorAll('.task-tab').forEach(btn => {
        btn.classList.toggle('active', btn.dataset.task === task);
    });
    
    const taskData = WRITING_TASKS[task];
    document.getElementById('writing-question').innerHTML = `
        <div class="task-header">
            <h3>${taskData.title}</h3>
            <span class="time-badge"><i class="fas fa-clock"></i> ${taskData.time} daqiqa</span>
        </div>
        <p class="task-description">${taskData.question}</p>
        <div class="word-requirement">
            <i class="fas fa-info-circle"></i> Kamida ${taskData.minWords} so'z yozing
        </div>
    `;
    
    const target = document.querySelector('.word-counter .target');
    if (target) target.textContent = `/ ${taskData.minWords}`;
}

function clearWriting() {
    const textarea = document.getElementById('writing-answer');
    if (textarea) {
        textarea.value = '';
        updateWordCount();
    }
}

async function submitWriting() {
    const answer = document.getElementById('writing-answer')?.value || '';
    const wordCount = answer.trim() ? answer.trim().split(/\s+/).length : 0;
    const minWords = WRITING_TASKS[currentWritingTask].minWords;
    
    if (wordCount < 50) {
        showToast('Kamida 50 so\'z yozing!', 'error');
        return;
    }
    
    showToast('AI tahlil qilmoqda... 🤖', 'info');
    
    const feedback = await analyzeWritingWithAI(answer, currentWritingTask, wordCount, minWords);
    saveResult('writing', feedback.band_score, { task: currentWritingTask, wordCount, minWords, criteria: feedback.criteria });
    showWritingFeedback(feedback);
}

async function analyzeWritingWithAI(text, taskType, wordCount, minWords) {
    try {
        const prompt = `You are an expert IELTS Writing examiner. Analyze this ${taskType.toUpperCase()} response.

Task: ${WRITING_TASKS[taskType].question}

Student's Answer (${wordCount} words):
${text}

Provide your response in this exact JSON format (respond ONLY with JSON):
{
    "band_score": 6.5,
    "criteria": {
        "task_achievement": 6.5,
        "coherence_cohesion": 6.5,
        "lexical_resource": 6.5,
        "grammatical_range": 6.5
    },
    "feedback": {
        "strengths": ["strength 1", "strength 2"],
        "weaknesses": ["weakness 1", "weakness 2"],
        "suggestions": ["suggestion 1", "suggestion 2"]
    },
    "summary": "Overall summary in Uzbek language"
}`;

        const response = await AI_Assistant(prompt, []);
        
        if (response) {
            const jsonMatch = response.match(/\{[\s\S]*\}/);
            if (jsonMatch) {
                return JSON.parse(jsonMatch[0]);
            }
        }
    } catch (e) {
        console.error('AI analysis error:', e);
    }
    
    // Fallback
    return {
        band_score: 6.0,
        criteria: {
            task_achievement: 6.0,
            coherence_cohesion: 6.0,
            lexical_resource: 6.0,
            grammatical_range: 6.0
        },
        feedback: {
            strengths: ['Mavzuga mos yozilgan'],
            weaknesses: ['Ko\'proq linking words ishlatish kerak'],
            suggestions: ['Har bir paragrafda bitta asosiy fikr bo\'lsin']
        },
        summary: `So'zlar soni: ${wordCount}/${minWords}.`
    };
}

function showWritingFeedback(data) {
    const content = document.getElementById('feedback-content');
    
    content.innerHTML = `
        <div class="feedback-score-hero">
            <div class="score-ring">${data.band_score}</div>
            <h3>Writing Band Score</h3>
        </div>
        
        <div class="criteria-cards">
            <div class="criteria-card">
                <span class="criteria-label">Task Achievement</span>
                <span class="criteria-value">${data.criteria?.task_achievement || '-'}</span>
            </div>
            <div class="criteria-card">
                <span class="criteria-label">Coherence & Cohesion</span>
                <span class="criteria-value">${data.criteria?.coherence_cohesion || '-'}</span>
            </div>
            <div class="criteria-card">
                <span class="criteria-label">Lexical Resource</span>
                <span class="criteria-value">${data.criteria?.lexical_resource || '-'}</span>
            </div>
            <div class="criteria-card">
                <span class="criteria-label">Grammatical Range</span>
                <span class="criteria-value">${data.criteria?.grammatical_range || '-'}</span>
            </div>
        </div>
        
        ${data.feedback ? `
            <div class="feedback-sections">
                <div class="feedback-box success">
                    <h4><i class="fas fa-check-circle"></i> Kuchli tomonlar</h4>
                    <ul>${(data.feedback.strengths || []).map(s => `<li>${s}</li>`).join('')}</ul>
                </div>
                <div class="feedback-box warning">
                    <h4><i class="fas fa-exclamation-circle"></i> Yaxshilash kerak</h4>
                    <ul>${(data.feedback.weaknesses || []).map(w => `<li>${w}</li>`).join('')}</ul>
                </div>
            </div>
        ` : ''}
        
        <div class="feedback-summary-box">
            <p>${data.summary || ''}</p>
        </div>
    `;
    
    openModal('feedback');
    updateResultsUI();
}

// ==================== SPEAKING TEST ====================
const SPEAKING_QUESTIONS = {
    part1: [
        "What is your full name?",
        "Where are you from?",
        "Do you work or study?",
        "What do you like about your hometown?",
        "How do you usually spend your weekends?"
    ],
    part2: [
        "Describe a book that you have read recently. You should say: what the book was about, why you decided to read it, how long it took you to read, and explain what you liked or disliked about the book."
    ],
    part3: [
        "How has technology changed the way people read books?",
        "Do you think traditional books will disappear in the future?",
        "What are the advantages and disadvantages of e-books?"
    ]
};

let currentSpeakingPart = 'part1';
let currentQuestionIndex = 0;

function selectSpeakingPart(part) {
    currentSpeakingPart = part;
    currentQuestionIndex = 0;
    
    document.querySelectorAll('.part-tab').forEach(btn => {
        btn.classList.toggle('active', btn.dataset.part === part);
    });
    
    updateSpeakingQuestion();
}

function updateSpeakingQuestion() {
    const questions = SPEAKING_QUESTIONS[currentSpeakingPart];
    const q = questions[currentQuestionIndex % questions.length];
    
    const partNames = { 
        part1: 'Part 1: Introduction', 
        part2: 'Part 2: Long Turn', 
        part3: 'Part 3: Discussion' 
    };
    
    document.getElementById('speaking-question').innerHTML = `
        <div class="speaking-part-badge">${partNames[currentSpeakingPart]}</div>
        <p class="speaking-q-text">${q}</p>
    `;
    
    document.getElementById('transcript-box')?.classList.remove('active');
    state.transcript = '';
    const transcriptText = document.getElementById('transcript-text');
    if (transcriptText) transcriptText.textContent = '';
}

function handleSpeakingUpload(event) {
    const file = event.target.files[0];
    if (file) {
        showToast('Audio fayl yuklandi!', 'info');
    }
}

async function submitSpeaking() {
    if (!state.transcript.trim()) {
        showToast('Avval gapiring!', 'error');
        return;
    }
    
    showToast('AI tahlil qilmoqda... 🤖', 'info');
    
    const feedback = await analyzeSpeakingWithAI(state.transcript, currentSpeakingPart);
    saveResult('speaking', feedback.band_score, { part: currentSpeakingPart, transcript: state.transcript });
    showSpeakingFeedback(feedback);
    
    currentQuestionIndex++;
    setTimeout(updateSpeakingQuestion, 500);
}

async function analyzeSpeakingWithAI(transcript, part) {
    try {
        const prompt = `You are an expert IELTS Speaking examiner. Analyze this ${part.toUpperCase()} response.

Question: ${SPEAKING_QUESTIONS[part][currentQuestionIndex % SPEAKING_QUESTIONS[part].length]}

Student's Response:
${transcript}

Provide your response in this exact JSON format (respond ONLY with JSON):
{
    "band_score": 6.0,
    "criteria": {
        "fluency_coherence": 6.0,
        "lexical_resource": 6.0,
        "grammatical_range": 6.0,
        "pronunciation": 6.0
    },
    "feedback": {
        "strengths": ["strength 1", "strength 2"],
        "weaknesses": ["weakness 1", "weakness 2"],
        "suggestions": ["suggestion 1", "suggestion 2"]
    },
    "summary": "Overall summary in Uzbek language"
}`;

        const response = await AI_Assistant(prompt, []);
        
        if (response) {
            const jsonMatch = response.match(/\{[\s\S]*\}/);
            if (jsonMatch) {
                return JSON.parse(jsonMatch[0]);
            }
        }
    } catch (e) {
        console.error('AI analysis error:', e);
    }
    
    // Fallback
    return {
        band_score: 6.0,
        criteria: {
            fluency_coherence: 6.0,
            lexical_resource: 6.0,
            grammatical_range: 6.0,
            pronunciation: 6.0
        },
        feedback: {
            strengths: ['Savolga javob berildi'],
            weaknesses: ['Ko\'proq gapirish kerak'],
            suggestions: ['Natural pauzalar qiling']
        },
        summary: `So'zlar soni: ${state.transcript.split(' ').length}.`
    };
}

function showSpeakingFeedback(data) {
    const content = document.getElementById('feedback-content');
    
    content.innerHTML = `
        <div class="feedback-score-hero">
            <div class="score-ring">${data.band_score}</div>
            <h3>Speaking Band Score</h3>
        </div>
        
        <div class="criteria-cards">
            <div class="criteria-card">
                <span class="criteria-label">Fluency & Coherence</span>
                <span class="criteria-value">${data.criteria?.fluency_coherence || '-'}</span>
            </div>
            <div class="criteria-card">
                <span class="criteria-label">Lexical Resource</span>
                <span class="criteria-value">${data.criteria?.lexical_resource || '-'}</span>
            </div>
            <div class="criteria-card">
                <span class="criteria-label">Grammatical Range</span>
                <span class="criteria-value">${data.criteria?.grammatical_range || '-'}</span>
            </div>
            <div class="criteria-card">
                <span class="criteria-label">Pronunciation</span>
                <span class="criteria-value">${data.criteria?.pronunciation || '-'}</span>
            </div>
        </div>
        
        ${data.feedback ? `
            <div class="feedback-sections">
                <div class="feedback-box success">
                    <h4><i class="fas fa-check-circle"></i> Kuchli tomonlar</h4>
                    <ul>${(data.feedback.strengths || []).map(s => `<li>${s}</li>`).join('')}</ul>
                </div>
                <div class="feedback-box warning">
                    <h4><i class="fas fa-exclamation-circle"></i> Yaxshilash kerak</h4>
                    <ul>${(data.feedback.weaknesses || []).map(w => `<li>${w}</li>`).join('')}</ul>
                </div>
            </div>
        ` : ''}
        
        <div class="feedback-summary-box">
            <p>${data.summary || ''}</p>
        </div>
    `;
    
    openModal('feedback');
    updateResultsUI();
}

// ==================== AI ANALYTICS ====================

async function getAIAnalysis(type, bandScore, details) {
    try {
        const prompt = `Analyze this IELTS ${type} test result. Band Score: ${bandScore}. Details: ${JSON.stringify(details)}

Provide analysis in JSON format:
{
    "strong": ["strong point 1", "strong point 2"],
    "weak": ["weak point 1", "weak point 2"],
    "recommendations": "Specific recommendations in Uzbek",
    "summary": "Brief summary in Uzbek"
}`;

        const response = await AI_Assistant(prompt, []);
        
        if (response) {
            const jsonMatch = response.match(/\{[\s\S]*\}/);
            if (jsonMatch) {
                return JSON.parse(jsonMatch[0]);
            }
        }
    } catch (e) {
        console.error('AI analysis error:', e);
    }
    
    return null;
}

function showTestFeedback(type, bandScore, correct, total, details, analysis) {
    const content = document.getElementById('feedback-content');
    
    content.innerHTML = `
        <div class="feedback-score-hero">
            <div class="score-ring">${bandScore}</div>
            <h3>${type} Band Score</h3>
        </div>
        
        <div class="result-stats-row">
            <div class="stat-card success">
                <div class="stat-num">${correct}</div>
                <div class="stat-label">To'g'ri</div>
            </div>
            <div class="stat-card danger">
                <div class="stat-num">${total - correct}</div>
                <div class="stat-label">Noto'g'ri</div>
            </div>
            <div class="stat-card info">
                <div class="stat-num">${Math.round((correct/total)*100)}%</div>
                <div class="stat-label">Foiz</div>
            </div>
        </div>
        
        ${analysis ? `
            <div class="ai-analysis-box">
                <h4><i class="fas fa-robot"></i> AI Tahlil</h4>
                ${analysis.strong?.length ? `<p><strong>Kuchli:</strong> ${analysis.strong.join(', ')}</p>` : ''}
                ${analysis.weak?.length ? `<p><strong>Yaxshilash:</strong> ${analysis.weak.join(', ')}</p>` : ''}
                ${analysis.recommendations ? `<p><strong>Tavsiya:</strong> ${analysis.recommendations}</p>` : ''}
            </div>
        ` : ''}
        
        <div class="details-accordion">
            <h4><i class="fas fa-list"></i> Batafsil Natijalar</h4>
            <div class="details-list">
                ${details.map((d, i) => `
                    <div class="detail-row ${d.isCorrect ? 'correct' : 'incorrect'}">
                        <span class="detail-num">${i + 1}</span>
                        <div class="detail-content">
                            <p class="detail-q">${d.question}</p>
                            <p class="detail-a">Sizning: <strong>${d.userAnswer}</strong> ${!d.isCorrect ? `| To'g'ri: <strong>${d.correctAnswer}</strong>` : ''}</p>
                        </div>
                        <i class="fas fa-${d.isCorrect ? 'check-circle' : 'times-circle'}"></i>
                    </div>
                `).join('')}
            </div>
        </div>
    `;
    
    openModal('feedback');
}

// ==================== 7-DAY LEARNING PLAN ====================

async function generateLearningPlan() {
    showToast('O\'quv reja tuzilmoqda... 🤖', 'info');
    
    const byType = { reading: [], listening: [], writing: [], speaking: [] };
    state.results.forEach(r => {
        if (byType[r.type]) byType[r.type].push(r.band_score);
    });
    
    const averages = {};
    Object.keys(byType).forEach(type => {
        averages[type] = byType[type].length > 0 
            ? (byType[type].reduce((a, b) => a + b, 0) / byType[type].length).toFixed(1)
            : '5.0';
    });
    
    try {
        const prompt = `Create a 7-day IELTS study plan based on these scores:
Reading: ${averages.reading}, Listening: ${averages.listening}, Writing: ${averages.writing}, Speaking: ${averages.speaking}

Target: 7.0 overall. Provide the plan in JSON format:
{
    "days": [
        {"day": 1, "focus": "Main focus", "tasks": [{"time": "30 min", "activity": "Activity"}]}
    ],
    "tips": ["tip 1", "tip 2"],
    "goal": "Weekly goal in Uzbek"
}

Keep tasks light and manageable. Write in Uzbek.`;

        const response = await AI_Assistant(prompt, []);
        
        if (response) {
            const jsonMatch = response.match(/\{[\s\S]*\}/);
            if (jsonMatch) {
                const plan = JSON.parse(jsonMatch[0]);
                showLearningPlan(plan);
                return;
            }
        }
    } catch (e) {
        console.error('Learning plan error:', e);
    }
    
    // Fallback
    const weakest = Object.entries(averages).sort((a, b) => a[1] - b[1])[0][0];
    const plan = {
        days: [1, 2, 3, 4, 5, 6, 7].map(day => ({
            day,
            focus: day % 2 === 0 ? weakest : Object.keys(averages)[day % 4],
            tasks: [
                { time: '30 min', activity: 'IELTS mashq' },
                { time: '15 min', activity: 'Vocabulary' }
            ]
        })),
        tips: ['Har kuni bir xil vaqtda o\'qing', 'Qiyin so\'zlarni flashcard qiling'],
        goal: `Hafta oxirigacha ${weakest} bo'yicha 0.5 ball oshirish`
    };
    
    showLearningPlan(plan);
}

function showLearningPlan(plan) {
    const content = document.getElementById('plan-content');
    
    content.innerHTML = `
        <div class="plan-goal-card">
            <i class="fas fa-bullseye"></i>
            <div>
                <h4>Haftalik Maqsad</h4>
                <p>${plan.goal}</p>
            </div>
        </div>
        
        <div class="plan-days-grid">
            ${plan.days.map(day => `
                <div class="plan-day-card">
                    <div class="day-header">
                        <span class="day-num">${day.day}-kun</span>
                        <span class="day-focus">${day.focus.charAt(0).toUpperCase() + day.focus.slice(1)}</span>
                    </div>
                    <div class="day-tasks">
                        ${day.tasks.map(task => `
                            <div class="task-row">
                                <span class="task-time">${task.time}</span>
                                <span class="task-name">${task.activity}</span>
                            </div>
                        `).join('')}
                    </div>
                </div>
            `).join('')}
        </div>
        
        <div class="plan-tips-card">
            <h4><i class="fas fa-lightbulb"></i> Maslahatlar</h4>
            <ul>${plan.tips.map(tip => `<li>${tip}</li>`).join('')}</ul>
        </div>
    `;
    
    openModal('plan');
}

function refreshAnalysis() {
    updateResultsUI();
    showToast('Tahlil yangilandi! ✅', 'success');
}

// Timer functions
function startTimer(minutes, elementId) {
    state.timeLeft = minutes * 60;
    const timerEl = document.getElementById(elementId);
    
    updateTimerDisplay(timerEl);
    
    state.timer = setInterval(() => {
        state.timeLeft--;
        updateTimerDisplay(timerEl);
        
        if (state.timeLeft <= 300) timerEl.classList.add('warning');
        if (state.timeLeft <= 60) timerEl.classList.add('danger');
        
        if (state.timeLeft <= 0) {
            stopTimer();
            showToast('⏰ Vaqt tugadi!', 'warning');
        }
    }, 1000);
}

function updateTimerDisplay(el) {
    if (!el) return;
    const mins = Math.floor(state.timeLeft / 60);
    const secs = state.timeLeft % 60;
    el.textContent = `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
}

function stopTimer() {
    if (state.timer) {
        clearInterval(state.timer);
        state.timer = null;
    }
}

console.log('🎓 IELTS AI Platform v3.0 loaded!');

