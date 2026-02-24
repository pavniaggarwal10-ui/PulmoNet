// ===================================
// PULMONET - MAIN JAVASCRIPT
// Medical AI Diagnostic Interface
// ===================================

// Wait for DOM to be fully loaded
document.addEventListener('DOMContentLoaded', function() {
    initializeApp();
});

// ===================================
// APP INITIALIZATION
// ===================================
function initializeApp() {
    // Only run upload functionality on diagnostic page
    if (document.getElementById('dropZone')) {
        initializeUpload();
        initializeInsightsToggle();
    }
}

// ===================================
// FILE UPLOAD & DRAG-DROP
// ===================================
function initializeUpload() {
    const dropZone = document.getElementById('dropZone');
    const fileInput = document.getElementById('fileInput');
    const uploadPrompt = document.getElementById('uploadPrompt');
    const imagePreview = document.getElementById('imagePreview');
    const analyzingState = document.getElementById('analyzingState');
    const resultsSection = document.getElementById('resultsSection');
    const analyzeBtn = document.getElementById('analyzeBtn');
    const resetBtn = document.getElementById('resetBtn');
    
    let currentImageData = null;
    
    // Prevent default drag behaviors
    ['dragenter', 'dragover', 'dragleave', 'drop'].forEach(eventName => {
        dropZone.addEventListener(eventName, preventDefaults, false);
        document.body.addEventListener(eventName, preventDefaults, false);
    });
    
    function preventDefaults(e) {
        e.preventDefault();
        e.stopPropagation();
    }
    
    // Highlight drop zone when item is dragged over it
    ['dragenter', 'dragover'].forEach(eventName => {
        dropZone.addEventListener(eventName, highlight, false);
    });
    
    ['dragleave', 'drop'].forEach(eventName => {
        dropZone.addEventListener(eventName, unhighlight, false);
    });
    
    function highlight(e) {
        dropZone.classList.add('drag-active');
    }
    
    function unhighlight(e) {
        dropZone.classList.remove('drag-active');
    }
    
    // Handle dropped files
    dropZone.addEventListener('drop', handleDrop, false);
    
    function handleDrop(e) {
        const dt = e.dataTransfer;
        const files = dt.files;
        handleFiles(files);
    }
    
    // Handle file input change
    fileInput.addEventListener('change', function(e) {
        handleFiles(e.target.files);
    });
    
    // Click to upload
    dropZone.addEventListener('click', function(e) {
        if (!currentImageData && e.target === dropZone || e.target.closest('#uploadPrompt')) {
            fileInput.click();
        }
    });
    
    // Process uploaded files
    function handleFiles(files) {
        if (files.length === 0) return;
        
        const file = files[0];
        
        // Validate file type
        if (!file.type.startsWith('image/')) {
            alert('Please upload an image file (PNG, JPG, JPEG)');
            return;
        }
        
        const reader = new FileReader();
        
        reader.onload = function(e) {
            currentImageData = e.target.result;
            
            // Get image dimensions
            const img = new Image();
            img.onload = function() {
                displayImagePreview(currentImageData, file, img.width, img.height);
            };
            img.src = currentImageData;
        };
        
        reader.readAsDataURL(file);
    }
    
    // Display image preview
    function displayImagePreview(imageSrc, file, width, height) {
        const previewImage = document.getElementById('previewImage');
        const fileName = document.getElementById('fileName');
        const fileResolution = document.getElementById('fileResolution');
        const fileSize = document.getElementById('fileSize');
        
        previewImage.src = imageSrc;
        fileName.textContent = file.name;
        fileResolution.textContent = `${width} × ${height}`;
        fileSize.textContent = (file.size / 1024).toFixed(2) + ' KB';
        
        // Hide upload prompt, show preview
        uploadPrompt.style.display = 'none';
        imagePreview.style.display = 'flex';
        resultsSection.style.display = 'none';
    }
    
    // Analyze button click
    analyzeBtn.addEventListener('click', function() {
        if (!currentImageData) return;
        
        startAnalysis();
    });
    
    // Reset button click
    resetBtn.addEventListener('click', function() {
        resetUpload();
    });
    
    // Reset upload state
    function resetUpload() {
        currentImageData = null;
        fileInput.value = '';
        uploadPrompt.style.display = 'block';
        imagePreview.style.display = 'none';
        analyzingState.style.display = 'none';
        resultsSection.style.display = 'none';
    }
    
    // Start AI analysis
    async function startAnalysis() {
        // Hide preview, show analyzing state
        imagePreview.style.display = 'none';
        analyzingState.style.display = 'block';
        
        // Get the actual file from input
        const fileInput = document.getElementById('fileInput');
        const imageFile = fileInput.files[0];
        
        try {
            // REAL API CALL TO FASTAPI BACKEND
            const results = await analyzeXray(imageFile);
            
            // Check if confidence is too low (below 40%)
            if (results.maxConfidence < 0.40) {
                // Show error message for poor quality image
                analyzingState.style.display = 'none';
                imagePreview.style.display = 'flex';
                
                alert('⚠️ Image Quality Issue\n\nThe uploaded X-ray image quality is too low for accurate diagnosis. Please upload a clearer, high-quality chest X-ray image.\n\nConfidence: ' + (results.maxConfidence * 100).toFixed(1) + '%');
                return;
            }
            
            // Store results in sessionStorage
            sessionStorage.setItem('uploadedImage', currentImageData);
            sessionStorage.setItem('imageMetadata', JSON.stringify(imageMetadata));
            sessionStorage.setItem('predictionResults', JSON.stringify(results));
            
            // Redirect to output page
            window.location.href = 'output.html';
            
        } catch (error) {
            console.error('Analysis error:', error);
            analyzingState.style.display = 'none';
            imagePreview.style.display = 'flex';
            alert('❌ Analysis Failed\n\nUnable to analyze the image. Please check:\n• Your internet connection\n• The backend server is running\n• The image file is valid\n\nError: ' + error.message);
        }
    }
    
    // Real API call to FastAPI backend
    async function analyzeXray(imageFile) {
        const formData = new FormData();
        formData.append('file', imageFile);
        
        const response = await fetch('http://10.200.51.9:8000/predict', {
            method: 'POST',
            body: formData
        });
        
        if (!response.ok) {
            throw new Error(`Server returned ${response.status}: ${response.statusText}`);
        }
        
        const data = await response.json();
        
        // Process the response and find max confidence
        // Adjust this based on your actual API response format
        const scores = [];
        let maxConfidence = 0;
        let predictedDisease = '';
        
        // Parse the API response
        // ADJUST THIS SECTION based on your actual API response structure
        for (const [disease, confidence] of Object.entries(data)) {
            if (disease !== 'heatmap' && disease !== 'gradcam') {
                scores.push({
                    label: disease,
                    value: confidence,
                    color: getColorForDisease(disease)
                });
                
                if (confidence > maxConfidence) {
                    maxConfidence = confidence;
                    predictedDisease = disease;
                }
            }
        }
        
        return {
            disease: predictedDisease,
            maxConfidence: maxConfidence,
            scores: scores,
            heatmap: data.heatmap || data.gradcam || null
        };
    }
    
    // Get color based on disease type
    function getColorForDisease(disease) {
        const diseaseColors = {
            'COVID-19': '#dc2626',
            'covid': '#dc2626',
            'Pneumonia': '#f59e0b',
            'pneumonia': '#f59e0b',
            'Lung Opacity': '#eab308',
            'Lung_Opacity': '#eab308',
            'opacity': '#eab308',
            'Normal': '#16a34a',
            'normal': '#16a34a'
        };
        
        return diseaseColors[disease] || '#64748b';
    }
    
    // Debounce function for search/filter
    function debounce(func, wait) {
        let timeout;
        return function executedFunction(...args) {
            const later = () => {
                clearTimeout(timeout);
                func(...args);
            };
            clearTimeout(timeout);
            timeout = setTimeout(later, wait);
        };
    }
}

// ===================================
// CLINICAL INSIGHTS TOGGLE
// ===================================
function initializeInsightsToggle() {
    const insightsToggle = document.getElementById('insightsToggle');
    const insightsContent = document.getElementById('insightsContent');
    
    if (insightsToggle && insightsContent) {
        insightsToggle.addEventListener('click', function() {
            this.classList.toggle('active');
            insightsContent.classList.toggle('active');
        });
    }
}

// ===================================
// SMOOTH SCROLL FOR ANCHOR LINKS
// ===================================
document.querySelectorAll('a[href^="#"]').forEach(anchor => {
    anchor.addEventListener('click', function (e) {
        e.preventDefault();
        const target = document.querySelector(this.getAttribute('href'));
        if (target) {
            target.scrollIntoView({
                behavior: 'smooth',
                block: 'start'
            });
        }
    });
});

// ===================================
// INTERSECTION OBSERVER FOR ANIMATIONS
// ===================================
const observerOptions = {
    threshold: 0.1,
    rootMargin: '0px 0px -100px 0px'
};

const observer = new IntersectionObserver(function(entries) {
    entries.forEach(entry => {
        if (entry.isIntersecting) {
            entry.target.style.opacity = '1';
            entry.target.style.transform = 'translateY(0)';
        }
    });
}, observerOptions);

// Observe all cards on page load
window.addEventListener('load', function() {
    document.querySelectorAll('.feature-card, .tech-card, .use-case-card, .performance-card').forEach(card => {
        card.style.opacity = '0';
        card.style.transform = 'translateY(20px)';
        card.style.transition = 'opacity 0.6s ease, transform 0.6s ease';
        observer.observe(card);
    });
});

// ===================================
// MOBILE MENU TOGGLE (Future Enhancement)
// ===================================
function initializeMobileMenu() {
    // Add mobile menu functionality here if needed
    // This would include hamburger menu for smaller screens
}

// ===================================
// UTILITY FUNCTIONS
// ===================================

// Format file size
function formatFileSize(bytes) {
    if (bytes === 0) return '0 Bytes';
    const k = 1024;
    const sizes = ['Bytes', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return Math.round(bytes / Math.pow(k, i) * 100) / 100 + ' ' + sizes[i];
}

// Get confidence color
function getConfidenceColor(confidence) {
    if (confidence >= 0.85) return '#22c55e';
    if (confidence >= 0.70) return '#eab308';
    return '#f97316';
}

// Debounce function
function debounce(func, wait) {
    let timeout;
    return function executedFunction(...args) {
        const later = () => {
            clearTimeout(timeout);
            func(...args);
        };
        clearTimeout(timeout);
        timeout = setTimeout(later, wait);
    };
}

// ===================================
// CONSOLE WELCOME MESSAGE
// ===================================
console.log('%c🫁 PulmoNet - Explainable AI for Chest X-ray Diagnosis', 'color: #0ea5e9; font-size: 16px; font-weight: bold;');
console.log('%cTransparency • Trust • Social Impact', 'color: #94a3b8; font-size: 12px;');