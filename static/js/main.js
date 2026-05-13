/**
 * ============================================
 * FAKE NEWS DETECTION - Main JavaScript
 * ============================================
 * This file contains handlers for the upload page
 * including: image upload, character counter, form validation
 */

// ============================================
// GLOBAL VARIABLES
// ============================================

/** @type {HTMLElement} Image upload area */
const uploadArea = document.getElementById('uploadArea');

/** @type {HTMLInputElement} Hidden file input */
const imageInput = document.getElementById('imageInput');

/** @type {HTMLElement} Image preview container */
const imagePreview = document.getElementById('imagePreview');

/** @type {HTMLImageElement} Preview image element */
const previewImg = document.getElementById('previewImg');

/** @type {HTMLElement} File name display */
const fileName = document.getElementById('fileName');

/** @type {HTMLButtonElement} Remove file button */
const removeFileBtn = document.getElementById('removeFile');

/** @type {HTMLTextAreaElement} Text input area */
const textInput = document.getElementById('textInput');

/** @type {HTMLElement} Character counter */
const charCounter = document.getElementById('charCounter');

/** @type {HTMLFormElement} Main form */
const detectionForm = document.getElementById('detectionForm');

/** @type {number} Maximum character limit */
const MAX_CHARS = 1000;


// ============================================
// IMAGE UPLOAD HANDLERS
// ============================================

/**
 * Initialize event listeners for image upload area
 * Includes: click, drag & drop functionality
 * 
 * @returns {void}
 */
function initImageUpload() {
    if (!uploadArea || !imageInput) return;

    // Click upload area to open file dialog
    uploadArea.addEventListener('click', (e) => {
        // Don't trigger if clicking remove button
        if (e.target.id !== 'removeFile') {
            imageInput.click();
        }
    });

    // Handle file selection
    imageInput.addEventListener('change', handleFileSelect);

    // Handle drag & drop
    uploadArea.addEventListener('dragover', handleDragOver);
    uploadArea.addEventListener('dragleave', handleDragLeave);
    uploadArea.addEventListener('drop', handleDrop);

    // Remove file button
    if (removeFileBtn) {
        removeFileBtn.addEventListener('click', (e) => {
            e.stopPropagation();
            clearImagePreview();
        });
    }
}


/**
 * Handle file selection from dialog
 * Validates and displays image preview
 * 
 * @param {Event} e - Input file event
 * @returns {void}
 */
function handleFileSelect(e) {
    const file = e.target.files[0];
    if (file) {
        displayImagePreview(file);
    }
}


/**
 * Handle dragover event
 * Adds highlight class to drop zone
 * 
 * @param {DragEvent} e - Drag event
 * @returns {void}
 */
function handleDragOver(e) {
    e.preventDefault();
    e.stopPropagation();
    uploadArea.classList.add('dragover');
}


/**
 * Handle dragleave event
 * Removes highlight class from drop zone
 * 
 * @param {DragEvent} e - Drag event
 * @returns {void}
 */
function handleDragLeave(e) {
    e.preventDefault();
    e.stopPropagation();
    uploadArea.classList.remove('dragover');
}


/**
 * Handle drop event
 * Receives dropped file and displays preview
 * 
 * @param {DragEvent} e - Drop event
 * @returns {void}
 */
function handleDrop(e) {
    e.preventDefault();
    e.stopPropagation();
    uploadArea.classList.remove('dragover');

    const files = e.dataTransfer.files;
    if (files.length > 0) {
        const file = files[0];
        
        // Validate file type
        if (isValidImageType(file)) {
            // Assign file to input for form submission
            const dataTransfer = new DataTransfer();
            dataTransfer.items.add(file);
            imageInput.files = dataTransfer.files;
            
            displayImagePreview(file);
        } else {
            alert('Only PNG, JPG, JPEG images are supported');
        }
    }
}


/**
 * Check if file is a valid image type
 * 
 * @param {File} file - File to validate
 * @returns {boolean} True if valid image
 */
function isValidImageType(file) {
    const validTypes = ['image/png', 'image/jpeg', 'image/jpg'];
    return validTypes.includes(file.type);
}


/**
 * Display preview of selected image
 * 
 * @param {File} file - Image file to preview
 * @returns {void}
 */
function displayImagePreview(file) {
    const reader = new FileReader();
    
    reader.onload = (e) => {
        previewImg.src = e.target.result;
        fileName.textContent = truncateFileName(file.name, 30);
        imagePreview.classList.add('show');
        uploadArea.classList.add('has-file');
    };
    
    reader.readAsDataURL(file);
}


/**
 * Truncate filename if too long
 * 
 * @param {string} name - Original filename
 * @param {number} maxLength - Maximum length
 * @returns {string} Truncated filename
 */
function truncateFileName(name, maxLength) {
    if (name.length <= maxLength) return name;
    
    const extension = name.split('.').pop();
    const baseName = name.substring(0, name.lastIndexOf('.'));
    const truncatedBase = baseName.substring(0, maxLength - extension.length - 4);
    
    return `${truncatedBase}...${extension}`;
}


/**
 * Clear image preview and reset input
 * 
 * @returns {void}
 */
function clearImagePreview() {
    imageInput.value = '';
    previewImg.src = '';
    fileName.textContent = '';
    imagePreview.classList.remove('show');
    uploadArea.classList.remove('has-file');
}


// ============================================
// TEXT INPUT HANDLERS
// ============================================

/**
 * Initialize character counter for textarea
 * Updates in real-time as user types
 * 
 * @returns {void}
 */
function initCharCounter() {
    if (!textInput || !charCounter) return;

    textInput.addEventListener('input', updateCharCounter);
    
    // Update on initial load if has value
    updateCharCounter();
}


/**
 * Update character count display
 * Changes color when approaching limit
 * 
 * @returns {void}
 */
function updateCharCounter() {
    const currentLength = textInput.value.length;
    charCounter.textContent = `${currentLength} / ${MAX_CHARS}`;
    
    // Remove all previous classes
    charCounter.classList.remove('warning', 'limit');
    
    // Add class based on character count
    if (currentLength >= MAX_CHARS) {
        charCounter.classList.add('limit');
    } else if (currentLength >= MAX_CHARS * 0.9) {
        // Warning at 90%
        charCounter.classList.add('warning');
    }
}


// ============================================
// FORM VALIDATION
// ============================================

/**
 * Initialize form validation
 * Validates before submission
 * 
 * @returns {void}
 */
function initFormValidation() {
    if (!detectionForm) return;

    detectionForm.addEventListener('submit', (e) => {
        if (!validateForm()) {
            e.preventDefault();
        }
    });
}


/**
 * Validate form before submission
 * Requires at least an image or text
 * 
 * @returns {boolean} True if form is valid
 */
function validateForm() {
    const hasImage = imageInput && imageInput.files.length > 0;
    const hasText = textInput && textInput.value.trim().length > 0;
    
    if (!hasImage && !hasText) {
        alert('Please upload an image or enter text to analyze');
        return false;
    }
    
    return true;
}


// ============================================
// INITIALIZATION
// ============================================

/**
 * Main initialization function
 * Called when DOM is ready
 */
document.addEventListener('DOMContentLoaded', () => {
    initImageUpload();
    initCharCounter();
    initFormValidation();
});
