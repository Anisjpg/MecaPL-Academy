// ================================
// GESTION DES DONNÉES
// ================================

// Charger les cours depuis le localStorage
let courses = JSON.parse(localStorage.getItem('mecapl_courses')) || [];
let editingCourseId = null;
let currentClassFilter = 'all';
let currentSubjectFilter = 'all';

// ================================
// INITIALISATION
// ================================

document.addEventListener('DOMContentLoaded', function() {
    initializeApp();
});

function initializeApp() {
    renderCourses();
    setupEventListeners();
    updateEmptyState();
}

// ================================
// EVENT LISTENERS
// ================================

function setupEventListeners() {
    // Bouton ajouter cours
    document.getElementById('addCourseBtn').addEventListener('click', openModal);
    
    // Fermer modal
    document.getElementById('closeModal').addEventListener('click', closeModal);
    document.getElementById('cancelBtn').addEventListener('click', closeModal);
    
    // Cliquer en dehors du modal
    document.getElementById('courseModal').addEventListener('click', function(e) {
        if (e.target === this) {
            closeModal();
        }
    });
    
    // Soumettre formulaire
    document.getElementById('courseForm').addEventListener('submit', handleFormSubmit);
    
    // Filtres de classe
    document.querySelectorAll('.filter-btn').forEach(btn => {
        btn.addEventListener('click', handleFilterClick);
    });
    
    // Filtres de matière
    document.querySelectorAll('.subject-filter-btn').forEach(btn => {
        btn.addEventListener('click', handleSubjectFilterClick);
    });
    
    // Recherche
    document.getElementById('searchInput').addEventListener('input', handleSearch);
    
    // Échapper pour fermer le modal
    document.addEventListener('keydown', function(e) {
        if (e.key === 'Escape' && document.getElementById('courseModal').classList.contains('show')) {
            closeModal();
        }
    });
}

// ================================
// MODAL
// ================================

function openModal(courseId = null) {
    const modal = document.getElementById('courseModal');
    const modalTitle = document.getElementById('modalTitle');
    const form = document.getElementById('courseForm');
    
    form.reset();
    editingCourseId = courseId;
    
    if (courseId) {
        // Mode édition
        const course = courses.find(c => c.id === courseId);
        if (course) {
            modalTitle.textContent = 'Modifier le cours';
            document.getElementById('courseTitle').value = course.title;
            document.getElementById('courseClass').value = course.class;
            document.getElementById('courseSubject').value = course.subject;
            document.getElementById('courseDescription').value = course.description || '';
            document.getElementById('courseLink').value = course.link || '';
        }
    } else {
        // Mode ajout
        modalTitle.textContent = 'Ajouter un cours';
    }
    
    modal.classList.add('show');
    document.body.style.overflow = 'hidden';
}

function closeModal() {
    const modal = document.getElementById('courseModal');
    modal.classList.remove('show');
    document.body.style.overflow = 'auto';
    editingCourseId = null;
}

// ================================
// GESTION DU FORMULAIRE
// ================================

function handleFormSubmit(e) {
    e.preventDefault();
    
    const title = document.getElementById('courseTitle').value.trim();
    const courseClass = document.getElementById('courseClass').value;
    const subject = document.getElementById('courseSubject').value;
    const description = document.getElementById('courseDescription').value.trim();
    const fileInput = document.getElementById('courseFile');
    const link = document.getElementById('courseLink').value.trim();
    
    if (editingCourseId) {
        // Mise à jour d'un cours existant
        const courseIndex = courses.findIndex(c => c.id === editingCourseId);
        if (courseIndex !== -1) {
            courses[courseIndex] = {
                ...courses[courseIndex],
                title,
                class: courseClass,
                subject,
                description,
                link,
                updatedAt: new Date().toISOString()
            };
            
            // Gérer le fichier si un nouveau est uploadé
            if (fileInput.files.length > 0) {
                handleFileUpload(fileInput.files[0], editingCourseId);
            }
        }
    } else {
        // Création d'un nouveau cours
        const newCourse = {
            id: generateId(),
            title,
            class: courseClass,
            subject,
            description,
            link,
            file: null,
            createdAt: new Date().toISOString(),
            updatedAt: new Date().toISOString()
        };
        
        courses.push(newCourse);
        
        // Gérer l'upload de fichier
        if (fileInput.files.length > 0) {
            handleFileUpload(fileInput.files[0], newCourse.id);
        }
    }
    
    saveCourses();
    applyFilters();
    closeModal();
    
    // Animation de confirmation
    showNotification(editingCourseId ? 'Cours modifié avec succès !' : 'Cours ajouté avec succès !');
}

function handleFileUpload(file, courseId) {
    const reader = new FileReader();
    
    reader.onload = function(e) {
        const courseIndex = courses.findIndex(c => c.id === courseId);
        if (courseIndex !== -1) {
            courses[courseIndex].file = {
                name: file.name,
                type: file.type,
                data: e.target.result
            };
            saveCourses();
            renderCourses();
        }
    };
    
    reader.readAsDataURL(file);
}

// ================================
// AFFICHAGE DES COURS
// ================================

function renderCourses(filteredCourses = null) {
    const coursesGrid = document.getElementById('coursesGrid');
    const coursesToRender = filteredCourses || courses;
    
    coursesGrid.innerHTML = '';
    
    if (coursesToRender.length === 0) {
        updateEmptyState(true);
        return;
    }
    
    updateEmptyState(false);
    
    // Trier par date de mise à jour (plus récent en premier)
    const sortedCourses = [...coursesToRender].sort((a, b) => 
        new Date(b.updatedAt) - new Date(a.updatedAt)
    );
    
    sortedCourses.forEach((course, index) => {
        const courseCard = createCourseCard(course, index);
        coursesGrid.appendChild(courseCard);
    });
}

function createCourseCard(course, index) {
    const card = document.createElement('div');
    card.className = 'course-card';
    card.style.animationDelay = `${index * 0.05}s`;
    
    const classLabel = getClassLabel(course.class);
    
    card.innerHTML = `
        <div class="course-header">
            <span class="course-class-badge">${classLabel}</span>
            <div class="course-actions">
                <button class="icon-btn edit-btn" data-id="${course.id}" title="Modifier">✏️</button>
                <button class="icon-btn delete-btn" data-id="${course.id}" title="Supprimer">🗑️</button>
            </div>
        </div>
        <h3 class="course-title">${escapeHtml(course.title)}</h3>
        <p class="course-subject">📚 ${escapeHtml(course.subject)}</p>
        ${course.description ? `<p class="course-description">${escapeHtml(course.description)}</p>` : ''}
        <div class="course-footer">
            ${course.file ? `<a href="${course.file.data}" download="${course.file.name}" class="course-link">📄 Télécharger</a>` : ''}
            ${course.link ? `<a href="${course.link}" target="_blank" class="course-link">🔗 Ouvrir</a>` : ''}
            ${!course.file && !course.link ? '<span class="course-link" style="opacity: 0.5;">Aucun fichier</span>' : ''}
        </div>
    `;
    
    // Event listeners pour les boutons
    card.querySelector('.edit-btn').addEventListener('click', () => openModal(course.id));
    card.querySelector('.delete-btn').addEventListener('click', () => deleteCourse(course.id));
    
    return card;
}

function getClassLabel(classValue) {
    const labels = {
        '2nd-pro': '2nde Pro',
        '1ere-pro': '1ère Pro',
        'term-pro': 'Term Pro',
        'bts-1': 'BTS 1',
        'bts-2': 'BTS 2'
    };
    return labels[classValue] || classValue;
}

// ================================
// FILTRAGE ET RECHERCHE
// ================================

function handleFilterClick(e) {
    const filterBtns = document.querySelectorAll('.filter-btn');
    filterBtns.forEach(btn => btn.classList.remove('active'));
    e.target.classList.add('active');
    
    currentClassFilter = e.target.dataset.class;
    applyFilters();
    
    // Réinitialiser la recherche
    document.getElementById('searchInput').value = '';
}

function handleSubjectFilterClick(e) {
    const filterBtns = document.querySelectorAll('.subject-filter-btn');
    filterBtns.forEach(btn => btn.classList.remove('active'));
    e.target.classList.add('active');
    
    currentSubjectFilter = e.target.dataset.subject;
    applyFilters();
    
    // Réinitialiser la recherche
    document.getElementById('searchInput').value = '';
}

function applyFilters() {
    let filtered = courses;
    
    // Filtre par classe
    if (currentClassFilter !== 'all') {
        filtered = filtered.filter(course => course.class === currentClassFilter);
    }
    
    // Filtre par matière
    if (currentSubjectFilter !== 'all') {
        filtered = filtered.filter(course => course.subject === currentSubjectFilter);
    }
    
    renderCourses(filtered);
}

function handleSearch(e) {
    const searchTerm = e.target.value.toLowerCase().trim();
    
    if (searchTerm === '') {
        applyFilters();
        return;
    }
    
    let filtered = courses;
    
    // Appliquer les filtres actifs
    if (currentClassFilter !== 'all') {
        filtered = filtered.filter(course => course.class === currentClassFilter);
    }
    if (currentSubjectFilter !== 'all') {
        filtered = filtered.filter(course => course.subject === currentSubjectFilter);
    }
    
    // Appliquer la recherche
    filtered = filtered.filter(course => {
        return (
            course.title.toLowerCase().includes(searchTerm) ||
            course.subject.toLowerCase().includes(searchTerm) ||
            (course.description && course.description.toLowerCase().includes(searchTerm))
        );
    });
    
    renderCourses(filtered);
}

// ================================
// SUPPRESSION
// ================================

function deleteCourse(courseId) {
    const course = courses.find(c => c.id === courseId);
    
    if (confirm(`Êtes-vous sûr de vouloir supprimer le cours "${course.title}" ?`)) {
        courses = courses.filter(c => c.id !== courseId);
        saveCourses();
        applyFilters();
        showNotification('Cours supprimé avec succès');
    }
}

// ================================
// UTILITAIRES
// ================================

function generateId() {
    return 'course_' + Date.now() + '_' + Math.random().toString(36).substr(2, 9);
}

function saveCourses() {
    localStorage.setItem('mecapl_courses', JSON.stringify(courses));
}

function updateEmptyState(show = null) {
    const emptyState = document.getElementById('emptyState');
    const coursesGrid = document.getElementById('coursesGrid');
    
    if (show === null) {
        show = courses.length === 0;
    }
    
    if (show) {
        emptyState.classList.add('show');
        coursesGrid.style.display = 'none';
    } else {
        emptyState.classList.remove('show');
        coursesGrid.style.display = 'grid';
    }
}

function escapeHtml(text) {
    const div = document.createElement('div');
    div.textContent = text;
    return div.innerHTML;
}

function showNotification(message) {
    // Créer une notification simple
    const notification = document.createElement('div');
    notification.style.cssText = `
        position: fixed;
        top: 100px;
        right: 20px;
        background: linear-gradient(135deg, #ff6b35, #e63946);
        color: white;
        padding: 1rem 1.5rem;
        border-radius: 10px;
        font-family: 'Rajdhani', sans-serif;
        font-size: 1.1rem;
        font-weight: 600;
        box-shadow: 0 10px 30px rgba(255, 107, 53, 0.4);
        z-index: 3000;
        animation: slideInRight 0.4s ease, fadeOut 0.4s ease 2.6s;
    `;
    notification.textContent = message;
    
    // Ajouter les animations CSS
    const style = document.createElement('style');
    style.textContent = `
        @keyframes slideInRight {
            from {
                transform: translateX(400px);
                opacity: 0;
            }
            to {
                transform: translateX(0);
                opacity: 1;
            }
        }
        @keyframes fadeOut {
            to {
                opacity: 0;
                transform: translateX(400px);
            }
        }
    `;
    
    if (!document.querySelector('style[data-notification]')) {
        style.setAttribute('data-notification', 'true');
        document.head.appendChild(style);
    }
    
    document.body.appendChild(notification);
    
    setTimeout(() => {
        notification.remove();
    }, 3000);
}

// ================================
// DONNÉES DE DÉMONSTRATION
// ================================

// Ajouter des cours de démonstration si c'est la première visite
if (courses.length === 0) {
    const demoCourses = [
        {
            id: generateId(),
            title: 'Les Équations du Second Degré',
            class: '2nd-pro',
            subject: 'Mathématiques',
            description: 'Résolution d\'équations du second degré et étude de fonctions polynômes.',
            link: '',
            file: null,
            createdAt: new Date().toISOString(),
            updatedAt: new Date().toISOString()
        },
        {
            id: generateId(),
            title: 'Le Romantisme en Littérature',
            class: '2nd-pro',
            subject: 'Français',
            description: 'Étude des grands auteurs romantiques du XIXe siècle.',
            link: '',
            file: null,
            createdAt: new Date().toISOString(),
            updatedAt: new Date().toISOString()
        },
        {
            id: generateId(),
            title: 'Introduction aux Moteurs Diesel',
            class: '2nd-pro',
            subject: 'Technologie',
            description: 'Découvrez les principes fondamentaux des moteurs diesel utilisés dans les poids lourds.',
            link: '',
            file: null,
            createdAt: new Date().toISOString(),
            updatedAt: new Date().toISOString()
        },
        {
            id: generateId(),
            title: 'Les Réactions Chimiques',
            class: '1ere-pro',
            subject: 'Physique-Chimie',
            description: 'Équilibrer les équations chimiques et comprendre les réactions d\'oxydo-réduction.',
            link: '',
            file: null,
            createdAt: new Date().toISOString(),
            updatedAt: new Date().toISOString()
        },
        {
            id: generateId(),
            title: 'Système de Freinage ABS',
            class: '1ere-pro',
            subject: 'Maintenance',
            description: 'Étude complète du système de freinage antiblocage pour véhicules lourds.',
            link: '',
            file: null,
            createdAt: new Date().toISOString(),
            updatedAt: new Date().toISOString()
        },
        {
            id: generateId(),
            title: 'La Seconde Guerre Mondiale',
            class: 'term-pro',
            subject: 'Histoire-Géo',
            description: 'Causes, déroulement et conséquences de la Seconde Guerre mondiale.',
            link: '',
            file: null,
            createdAt: new Date().toISOString(),
            updatedAt: new Date().toISOString()
        },
        {
            id: generateId(),
            title: 'English Grammar - Present Perfect',
            class: 'term-pro',
            subject: 'Anglais',
            description: 'Utilisation et conjugaison du present perfect en anglais.',
            link: '',
            file: null,
            createdAt: new Date().toISOString(),
            updatedAt: new Date().toISOString()
        },
        {
            id: generateId(),
            title: 'Diagnostic Électronique',
            class: 'term-pro',
            subject: 'Technologie',
            description: 'Utilisation des outils de diagnostic pour les systèmes embarqués modernes.',
            link: '',
            file: null,
            createdAt: new Date().toISOString(),
            updatedAt: new Date().toISOString()
        },
        {
            id: generateId(),
            title: 'Les Risques Professionnels',
            class: 'bts-1',
            subject: 'PSE',
            description: 'Identifier et prévenir les risques en milieu professionnel automobile.',
            link: '',
            file: null,
            createdAt: new Date().toISOString(),
            updatedAt: new Date().toISOString()
        },
        {
            id: generateId(),
            title: 'Analyse Fonctionnelle d\'un Système',
            class: 'bts-1',
            subject: 'AFS',
            description: 'Méthodologie d\'analyse fonctionnelle appliquée aux véhicules industriels.',
            link: '',
            file: null,
            createdAt: new Date().toISOString(),
            updatedAt: new Date().toISOString()
        },
        {
            id: generateId(),
            title: 'Transmission et Boîte de Vitesses',
            class: 'bts-1',
            subject: 'Maintenance',
            description: 'Analyse approfondie des systèmes de transmission pour poids lourds.',
            link: '',
            file: null,
            createdAt: new Date().toISOString(),
            updatedAt: new Date().toISOString()
        },
        {
            id: generateId(),
            title: 'Gestion Économique de l\'Entreprise',
            class: 'bts-2',
            subject: 'ENS.PRO Éco',
            description: 'Principes de gestion et d\'économie appliqués au secteur automobile.',
            link: '',
            file: null,
            createdAt: new Date().toISOString(),
            updatedAt: new Date().toISOString()
        },
        {
            id: generateId(),
            title: 'Design et Ergonomie Véhicule',
            class: 'bts-2',
            subject: 'Arts Appliqués',
            description: 'Étude du design industriel et de l\'ergonomie dans l\'automobile.',
            link: '',
            file: null,
            createdAt: new Date().toISOString(),
            updatedAt: new Date().toISOString()
        }
    ];
    
    courses = demoCourses;
    saveCourses();
}
