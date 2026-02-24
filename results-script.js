// PULMONET - RESULTS PAGE SCRIPT
// Simple 3-Output Display

document.addEventListener('DOMContentLoaded', function() {
    // Set timestamp
    setTimestamp();
    
    // Load and display results
    loadResults();
});

// Set current timestamp
function setTimestamp() {
    const now = new Date();
    const options = { 
        year: 'numeric', 
        month: 'long', 
        day: 'numeric', 
        hour: '2-digit', 
        minute: '2-digit' 
    };
    document.getElementById('timestamp').textContent = now.toLocaleString('en-US', options);
}

// Load results from sessionStorage
function loadResults() {
    // Get stored data from upload page
    const imageData = sessionStorage.getItem('uploadedImage');
    const metadata = sessionStorage.getItem('imageMetadata');
    const predictionResults = sessionStorage.getItem('predictionResults');
    
    // If no data, show demo results
    if (!imageData || !predictionResults) {
        loadDemoResults();
        return;
    }
    
    // Parse stored data
    const imageMeta = metadata ? JSON.parse(metadata) : null;
    const results = JSON.parse(predictionResults);
    
    // Display the image (Output 1)
    displayImage(imageData, imageMeta);
    
    // Display prediction and scores from real API (Output 2 & 3)
    displayPrediction(results.disease);
    displayConfidenceScores(results.scores);
}

// Load demo results if no data in sessionStorage
function loadDemoResults() {
    console.log('Loading demo results...');
    
    // Demo image placeholder
    document.getElementById('resultImage').src = 'data:image/svg+xml,%3Csvg xmlns="http://www.w3.org/2000/svg" width="400" height="400"%3E%3Crect width="400" height="400" fill="%23f1f5f9"/%3E%3Ctext x="50%25" y="50%25" font-family="Arial" font-size="18" fill="%2364748b" text-anchor="middle" dy=".3em"%3EChest X-ray Image%3C/text%3E%3C/svg%3E';
    
    document.getElementById('imageMeta').innerHTML = '<span>Demo Mode - No Image Uploaded</span>';
    
    // Demo prediction
    const demoResults = {
        disease: 'Pneumonia',
        scores: [
            { label: 'COVID-19', value: 0.12, color: '#dc2626' },
            { label: 'Pneumonia', value: 0.90, color: '#f59e0b' },
            { label: 'Lung Opacity', value: 0.31, color: '#eab308' },
            { label: 'Normal', value: 0.07, color: '#16a34a' }
        ]
    };
    
    displayPrediction(demoResults.disease);
    displayConfidenceScores(demoResults.scores);
}

// Display uploaded image (Output 1)
function displayImage(imageData, metadata) {
    const imageElement = document.getElementById('resultImage');
    const metaElement = document.getElementById('imageMeta');
    
    imageElement.src = imageData;
    
    if (metadata && metadata.resolution && metadata.size) {
        metaElement.innerHTML = `
            <span>${metadata.resolution}</span>
            <span>•</span>
            <span>${metadata.size}</span>
        `;
    }
}

// Display AI prediction (Output 2)
function displayPrediction(disease) {
    document.getElementById('predictedDisease').textContent = disease;
}

// Display confidence scores (Output 3)
function displayConfidenceScores(scores) {
    const scoresList = document.getElementById('scoresList');
    scoresList.innerHTML = '';
    
    scores.forEach(score => {
        const scoreItem = document.createElement('div');
        scoreItem.className = 'score-item';
        
        scoreItem.innerHTML = `
            <div class="score-header">
                <span class="score-label">${score.label}</span>
                <span class="score-value" style="color: ${score.color};">${(score.value * 100).toFixed(1)}%</span>
            </div>
            <div class="score-bar-container">
                <div class="score-bar" style="width: ${score.value * 100}%; background: ${score.color};"></div>
            </div>
        `;
        
        scoresList.appendChild(scoreItem);
    });
}

// Console message
console.log('%c🫁 PulmoNet Results', 'color: #2563eb; font-size: 16px; font-weight: bold;');
console.log('%cAnalysis Complete - Real AI Results', 'color: #64748b; font-size: 12px;');