// Données de l'application
let currentUser = null;
let users = JSON.parse(localStorage.getItem('users')) || [];
let payments = JSON.parse(localStorage.getItem('payments')) || [];
let messages = JSON.parse(localStorage.getItem('messages')) || [];
let notifications = JSON.parse(localStorage.getItem('notifications')) || [];
let videos = JSON.parse(localStorage.getItem('videos')) || [
    {
        id: 1,
        title: "Leçon 1: Les bases de l'anglais",
        src: "#",
        description: "Introduction aux bases fondamentales de la langue anglaise"
    },
    {
        id: 2,
        title: "Leçon 2: La conjugaison",
        src: "#",
        description: "Maîtriser les temps et la conjugaison anglaise"
    },
    {
        id: 3,
        title: "Leçon 3: Le vocabulaire quotidien",
        src: "#",
        description: "Apprendre les mots essentiels pour la conversation"
    }
];

// Éléments DOM
const pages = {
    inscription: document.getElementById('inscription-page'),
    login: document.getElementById('login-page'),
    payment: document.getElementById('payment-page'),
    home: document.getElementById('home-page')
};

const sections = {
    pdf: document.getElementById('pdf-section'),
    formation: document.getElementById('formation-section'),
    chat: document.getElementById('chat-section'),
    notifications: document.getElementById('notifications-section')
};

// Initialisation
document.addEventListener('DOMContentLoaded', function() {
    initializeEventListeners();
    checkUserSession();
    loadInitialData();
});

function initializeEventListeners() {
    // Navigation entre pages
    document.getElementById('go-login').addEventListener('click', (e) => {
        e.preventDefault();
        showPage('login');
    });
    
    document.getElementById('go-inscription').addEventListener('click', (e) => {
        e.preventDefault();
        showPage('inscription');
    });

    // Formulaires
    document.getElementById('inscription-form').addEventListener('submit', handleInscription);
    document.getElementById('login-form').addEventListener('submit', handleLogin);
    document.getElementById('payment-form').addEventListener('submit', handlePayment);
    
    // Options de paiement
    document.querySelectorAll('input[name="formation"]').forEach(radio => {
        radio.addEventListener('change', updateMontant);
    });

    // Navigation horizontale des sections
    document.querySelectorAll('.section-tab').forEach(tab => {
        tab.addEventListener('click', (e) => {
            e.preventDefault();
            const section = e.target.closest('.section-tab').dataset.section;
            showSection(section);
            updateActiveTab(e.target.closest('.section-tab'));
        });
    });

    // PDF access
    document.getElementById('verifier-code').addEventListener('click', verifierCodeAcces);
    
    // Chat
    document.getElementById('send-message').addEventListener('click', sendMessage);
    document.getElementById('message-input').addEventListener('keypress', (e) => {
        if (e.key === 'Enter') {
            sendMessage();
        }
    });
    
    // Mot de passe oublié
    document.getElementById('forgot-password').addEventListener('click', (e) => {
        e.preventDefault();
        showPasswordModal();
    });

    // Déconnexion
    document.getElementById('logout-btn').addEventListener('click', handleLogout);

    // Modal
    document.querySelector('.close').addEventListener('click', hidePasswordModal);
    document.getElementById('recovery-form').addEventListener('submit', handlePasswordRecovery);

    // Clic en dehors du modal pour fermer
    window.addEventListener('click', (e) => {
        const modal = document.getElementById('password-modal');
        if (e.target === modal) {
            hidePasswordModal();
        }
    });
}

function loadInitialData() {
    // Charger les notifications système initiales
    if (notifications.length === 0) {
        notifications.push({
            message: "Bienvenue sur la plateforme de formation d'anglais!",
            timestamp: new Date().toISOString(),
            forAll: true,
            type: 'system'
        });
        localStorage.setItem('notifications', JSON.stringify(notifications));
    }
}

function showPage(pageName) {
    Object.values(pages).forEach(page => {
        page.classList.remove('active');
        page.style.display = 'none';
    });
    pages[pageName].classList.add('active');
    pages[pageName].style.display = 'flex';
    
    if (pageName === 'home' && currentUser) {
        document.getElementById('user-name').textContent = `${currentUser.prenom} ${currentUser.nom}`;
    }
}

function showSection(sectionName) {
    Object.values(sections).forEach(section => {
        section.classList.remove('active');
        section.style.display = 'none';
    });
    sections[sectionName].classList.add('active');
    sections[sectionName].style.display = 'block';
    
    // Charger les données spécifiques à la section
    switch(sectionName) {
        case 'chat':
            loadChatMessages();
            break;
        case 'notifications':
            loadNotifications();
            break;
        case 'formation':
            loadVideos();
            break;
        case 'pdf':
            resetPDFAccess();
            break;
    }
}

function updateActiveTab(activeTab) {
    document.querySelectorAll('.section-tab').forEach(tab => {
        tab.classList.remove('active');
    });
    activeTab.classList.add('active');
}

// Gestion inscription
function handleInscription(e) {
    e.preventDefault();
    
    const formData = {
        id: Date.now(),
        nom: document.getElementById('nom').value,
        prenom: document.getElementById('prenom').value,
        email: document.getElementById('email').value,
        dateNaissance: document.getElementById('date-naissance').value,
        lieuNaissance: document.getElementById('lieu-naissance').value,
        password: document.getElementById('password').value,
        sexe: document.getElementById('sexe').value,
        age: document.getElementById('age').value,
        niveauAnglais: document.getElementById('niveau-anglais').value,
        telephone: document.getElementById('telephone').value,
        dateInscription: new Date().toISOString()
    };

    // Validation
    if (!validateInscription(formData)) {
        return;
    }

    // Vérification si l'utilisateur existe déjà
    if (users.find(user => user.email === formData.email)) {
        showNotification('Un compte avec cet email existe déjà', 'error');
        return;
    }

    // Ajout de l'utilisateur
    users.push(formData);
    localStorage.setItem('users', JSON.stringify(users));
    
    showNotification('Inscription réussie! Veuillez vous connecter.', 'success');
    showPage('login');
}

function validateInscription(formData) {
    if (formData.password !== document.getElementById('confirm-password').value) {
        showNotification('Les mots de passe ne correspondent pas', 'error');
        return false;
    }

    if (formData.password.length < 6) {
        showNotification('Le mot de passe doit contenir au moins 6 caractères', 'error');
        return false;
    }

    if (formData.age < 13) {
        showNotification('Vous devez avoir au moins 13 ans pour vous inscrire', 'error');
        return false;
    }

    return true;
}

// Gestion connexion
function handleLogin(e) {
    e.preventDefault();
    
    const identifiant = document.getElementById('login-identifiant').value;
    const password = document.getElementById('login-password').value;

    const user = users.find(u => 
        (u.email === identifiant || u.telephone === identifiant) && 
        u.password === password
    );

    if (user) {
        currentUser = user;
        localStorage.setItem('currentUser', JSON.stringify(user));
        
        // Ajouter notification de connexion
        addNotification(`Connexion réussie - ${new Date().toLocaleString()}`, false);
        
        // Vérifier si l'utilisateur a payé
        const payment = payments.find(p => 
            p.email === user.email && p.statut === 'confirmé' && isPaymentValid(p.date)
        );
        
        if (payment) {
            showPage('home');
            showSection('formation');
            updateActiveTab(document.querySelector('[data-section="formation"]'));
            updateNotificationBadge();
        } else {
            showPage('payment');
        }
    } else {
        showNotification('Identifiants incorrects', 'error');
    }
}

function isPaymentValid(paymentDate) {
    const paymentTime = new Date(paymentDate).getTime();
    const currentTime = new Date().getTime();
    const oneMonth = 30 * 24 * 60 * 60 * 1000; // 30 jours en millisecondes
    
    return (currentTime - paymentTime) < oneMonth;
}

// Gestion paiement
function updateMontant() {
    const selectedOption = document.querySelector('input[name="formation"]:checked');
    document.getElementById('montant').value = selectedOption.value;
}

function handlePayment(e) {
    e.preventDefault();
    
    const paymentData = {
        id: Date.now(),
        montant: document.getElementById('montant').value,
        numeroCompte: document.getElementById('numero-compte').value,
        nomCompte: document.getElementById('nom-compte').value,
        numeroUtilisateur: document.getElementById('numero-utilisateur').value,
        nomUtilisateur: document.getElementById('nom-utilisateur').value,
        email: currentUser.email,
        date: new Date().toISOString(),
        statut: 'en attente',
        type: document.querySelector('input[name="formation"]:checked').value === '20000' ? 'formation+pdf' : 'formation'
    };

    payments.push(paymentData);
    localStorage.setItem('payments', JSON.stringify(payments));
    
    showNotification('Paiement soumis! En attente de confirmation par l\'administrateur.', 'success');
    
    // Redirection vers page de connexion
    setTimeout(() => {
        showPage('login');
    }, 2000);
}

// Vérification code accès PDF
function verifierCodeAcces() {
    const codeInput = document.getElementById('code-acces');
    const code = codeInput.value;
    
    if (code === '1450Tr') {
        document.getElementById('pdf-list').style.display = 'block';
        showNotification('Code correct! Accès aux PDF autorisé.', 'success');
        codeInput.style.borderColor = '#27ae60';
    } else {
        showNotification('Code incorrect', 'error');
        codeInput.style.borderColor = '#e74c3c';
        // Effet de secousse
        codeInput.style.animation = 'shake 0.5s';
        setTimeout(() => codeInput.style.animation = '', 500);
    }
}

function resetPDFAccess() {
    document.getElementById('pdf-list').style.display = 'none';
    document.getElementById('code-acces').value = '';
    document.getElementById('code-acces').style.borderColor = '#e1e8ed';
}

// Gestion des vidéos
function loadVideos() {
    const videoList = document.querySelector('.video-list');
    videoList.innerHTML = '';

    videos.forEach(video => {
        const videoItem = document.createElement('div');
        videoItem.className = 'video-item';
        videoItem.innerHTML = `
            <h3>${video.title}</h3>
            <p style="color: var(--light-text); margin-bottom: 15px;">${video.description}</p>
            <div class="video-placeholder" style="background: linear-gradient(135deg, #667eea 0%, #764ba2 100%); height: 200px; border-radius: 8px; display: flex; align-items: center; justify-content: center; color: white; margin-bottom: 15px;">
                <i class="fas fa-play-circle" style="font-size: 3rem;"></i>
            </div>
            <div style="display: flex; gap: 10px;">
                <button class="btn-primary" onclick="playVideo(${video.id})">
                    <i class="fas fa-play"></i> Regarder
                </button>
                <button class="btn-download" onclick="downloadVideo(${video.id})">
                    <i class="fas fa-download"></i> Télécharger
                </button>
            </div>
        `;
        videoList.appendChild(videoItem);
    });
}

function playVideo(videoId) {
    const video = videos.find(v => v.id === videoId);
    if (video) {
        showNotification(`Lecture de "${video.title}"`, 'info');
    }
}

function downloadVideo(videoId) {
    const video = videos.find(v => v.id === videoId);
    if (video) {
        showNotification(`Téléchargement de "${video.title}" démarré`, 'success');
        // Simulation de téléchargement
        setTimeout(() => {
            showNotification(`"${video.title}" téléchargé avec succès`, 'success');
        }, 2000);
    }
}

// Chat
function loadChatMessages() {
    const chatMessages = document.getElementById('chat-messages');
    chatMessages.innerHTML = '';
    
    if (messages.length === 0) {
        chatMessages.innerHTML = `
            <div style="text-align: center; color: var(--light-text); padding: 40px;">
                <i class="fas fa-comments" style="font-size: 3rem; margin-bottom: 15px;"></i>
                <p>Aucun message. Soyez le premier à envoyer un message!</p>
            </div>
        `;
        return;
    }
    
    messages.forEach(msg => {
        const messageDiv = document.createElement('div');
        messageDiv.className = `message ${msg.sender === currentUser.email ? 'own-message' : 'other-message'}`;
        messageDiv.innerHTML = `
            <strong>${msg.sender === currentUser.email ? 'Vous' : msg.senderName}</strong>
            <div style="margin: 8px 0;">${msg.text}</div>
            <small>${new Date(msg.timestamp).toLocaleString()}</small>
        `;
        chatMessages.appendChild(messageDiv);
    });
    
    chatMessages.scrollTop = chatMessages.scrollHeight;
}

function sendMessage() {
    const input = document.getElementById('message-input');
    const text = input.value.trim();
    
    if (text) {
        const message = {
            id: Date.now(),
            sender: currentUser.email,
            senderName: `${currentUser.prenom} ${currentUser.nom}`,
            text: text,
            timestamp: new Date().toISOString()
        };
        
        messages.push(message);
        localStorage.setItem('messages', JSON.stringify(messages));
        
        input.value = '';
        loadChatMessages();
        
        // Ajouter notification
        addNotification(`Nouveau message de ${currentUser.prenom} ${currentUser.nom}`);
        
        // Simulation de réponse automatique après 2 secondes
        setTimeout(() => {
            const autoReply = {
                id: Date.now() + 1,
                sender: 'admin@formation.com',
                senderName: 'Administrateur',
                text: 'Merci pour votre message. Nous vous répondrons dans les plus brefs délais.',
                timestamp: new Date().toISOString()
            };
            messages.push(autoReply);
            localStorage.setItem('messages', JSON.stringify(messages));
            if (sections.chat.classList.contains('active')) {
                loadChatMessages();
            }
            addNotification('Nouveau message de l\'administrateur');
        }, 2000);
    }
}

// Notifications
function loadNotifications() {
    const notificationsList = document.getElementById('notifications-list');
    notificationsList.innerHTML = '';
    
    const userNotifications = notifications.filter(n => 
        n.forAll || n.user === currentUser.email
    ).sort((a, b) => new Date(b.timestamp) - new Date(a.timestamp));
    
    if (userNotifications.length === 0) {
        notificationsList.innerHTML = `
            <div style="text-align: center; color: var(--light-text); padding: 40px;">
                <i class="fas fa-bell" style="font-size: 3rem; margin-bottom: 15px;"></i>
                <p>Aucune notification</p>
            </div>
        `;
        return;
    }
    
    userNotifications.forEach(notification => {
        const notifDiv = document.createElement('div');
        notifDiv.className = 'notification';
        notifDiv.innerHTML = `
            <p>${notification.message}</p>
            <small>${new Date(notification.timestamp).toLocaleString()}</small>
        `;
        notificationsList.appendChild(notifDiv);
    });
}

function addNotification(message, forAll = false) {
    const notification = {
        id: Date.now(),
        message: message,
        timestamp: new Date().toISOString(),
        forAll: forAll,
        user: currentUser.email
    };
    
    notifications.push(notification);
    localStorage.setItem('notifications', JSON.stringify(notifications));
    
    // Mettre à jour le badge de notification
    updateNotificationBadge();
}

function updateNotificationBadge() {
    const notificationTab = document.querySelector('[data-section="notifications"]');
    const userNotifications = notifications.filter(n => 
        n.forAll || n.user === currentUser.email
    );
    
    const unreadCount = userNotifications.length;
    
    let badge = notificationTab.querySelector('.notification-badge');
    if (!badge) {
        badge = document.createElement('span');
        badge.className = 'notification-badge';
        notificationTab.appendChild(badge);
    }
    
    if (unreadCount > 0) {
        badge.textContent = unreadCount > 9 ? '9+' : unreadCount;
        badge.style.display = 'flex';
    } else {
        badge.style.display = 'none';
    }
}

// Mot de passe oublié
function showPasswordModal() {
    document.getElementById('password-modal').style.display = 'block';
}

function hidePasswordModal() {
    document.getElementById('password-modal').style.display = 'none';
}

function handlePasswordRecovery(e) {
    e.preventDefault();
    const email = document.getElementById('recovery-email').value;
    
    if (users.find(u => u.email === email)) {
        showNotification('Un lien de récupération a été envoyé à votre email', 'success');
        hidePasswordModal();
    } else {
        showNotification('Email non trouvé', 'error');
    }
}

// Déconnexion
function handleLogout() {
    currentUser = null;
    localStorage.removeItem('currentUser');
    showPage('login');
    showNotification('Déconnexion réussie', 'info');
}

// Vérification session utilisateur
function checkUserSession() {
    const savedUser = localStorage.getItem('currentUser');
    if (savedUser) {
        currentUser = JSON.parse(savedUser);
        const payment = payments.find(p => 
            p.email === currentUser.email && p.statut === 'confirmé' && isPaymentValid(p.date)
        );
        
        if (payment) {
            showPage('home');
            showSection('formation');
            updateActiveTab(document.querySelector('[data-section="formation"]'));
            updateNotificationBadge();
            document.getElementById('user-name').textContent = `${currentUser.prenom} ${currentUser.nom}`;
        } else {
            showPage('payment');
        }
    }
}

// Fonction de notification améliorée
function showNotification(message, type = 'info') {
    // Créer l'élément de notification
    const notification = document.createElement('div');
    notification.className = `notification-toast notification-${type}`;
    notification.innerHTML = `
        <div class="notification-content">
            <i class="fas fa-${type === 'success' ? 'check-circle' : type === 'error' ? 'exclamation-circle' : 'info-circle'}"></i>
            <span>${message}</span>
        </div>
        <button class="notification-close">&times;</button>
    `;
    
    // Styles pour la notification toast
    notification.style.cssText = `
        position: fixed;
        top: 20px;
        right: 20px;
        background: ${type === 'success' ? '#27ae60' : type === 'error' ? '#e74c3c' : '#3498db'};
        color: white;
        padding: 15px 20px;
        border-radius: 8px;
        box-shadow: 0 5px 15px rgba(0,0,0,0.2);
        z-index: 3000;
        display: flex;
        align-items: center;
        gap: 10px;
        max-width: 400px;
        animation: slideInRight 0.3s ease;
    `;
    
    document.body.appendChild(notification);
    
    // Fermer la notification
    const closeBtn = notification.querySelector('.notification-close');
    closeBtn.onclick = () => {
        notification.style.animation = 'slideOutRight 0.3s ease';
        setTimeout(() => notification.remove(), 300);
    };
    
    // Fermer automatiquement après 5 secondes
    setTimeout(() => {
        if (notification.parentNode) {
            notification.style.animation = 'slideOutRight 0.3s ease';
            setTimeout(() => notification.remove(), 300);
        }
    }, 5000);
}

// Initialiser le montant de paiement
updateMontant();

// Ajouter les styles CSS manquants pour le bouton de déconnexion
const style = document.createElement('style');
style.textContent = `
    .user-info {
        display: flex;
        align-items: center;
        gap: 15px;
    }
    
    .btn-logout {
        background: transparent;
        border: 1px solid var(--accent-color);
        color: var(--accent-color);
        padding: 8px 15px;
        border-radius: 6px;
        cursor: pointer;
        transition: var(--transition);
        font-size: 0.9rem;
    }
    
    .btn-logout:hover {
        background: var(--accent-color);
        color: white;
    }
    
    .section-description {
        text-align: center;
        color: var(--light-text);
        margin-bottom: 30px;
        font-size: 1.1rem;
    }
`;
document.head.appendChild(style);







































          