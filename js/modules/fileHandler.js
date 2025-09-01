/**
 * OneShot AI - File Handler Module
 * Handles file upload, validation, and processing
 */

import { APP_CONFIG, FILE_EXTENSIONS, ERROR_MESSAGES, SUCCESS_MESSAGES } from '../utils/constants.js';
import { validateFile, formatFileSize, getFileExtension, debounce } from '../utils/helpers.js';

/**
 * FileHandler class for managing file operations
 */
class FileHandler {
  constructor() {
    this.currentFile = null;
    this.uploadArea = null;
    this.fileInput = null;
    this.callbacks = {
      onFileSelected: null,
      onFileProcessed: null,
      onError: null,
      onProgress: null
    };
    
    this.init();
  }

  /**
   * Initialize file handler
   */
  init() {
    this.setupElements();
    this.setupEventListeners();
  }

  /**
   * Setup DOM elements
   */
  setupElements() {
    this.uploadArea = document.getElementById('upload-area');
    this.fileInput = document.getElementById('file-input');
    this.browseBtn = document.getElementById('browse-btn');
  }

  /**
   * Setup event listeners
   */
  setupEventListeners() {
    if (!this.uploadArea || !this.fileInput || !this.browseBtn) {
      console.error('Required file handler elements not found');
      return;
    }

    // File input change
    this.fileInput.addEventListener('change', (e) => {
      this.handleFileSelect(e.target.files[0]);
    });

    // Browse button click
    this.browseBtn.addEventListener('click', () => {
      this.fileInput.click();
    });

    // Upload area click
    this.uploadArea.addEventListener('click', (e) => {
      if (e.target === this.uploadArea || e.target.closest('.upload-content')) {
        this.fileInput.click();
      }
    });

    // Drag and drop events
    this.uploadArea.addEventListener('dragover', this.handleDragOver.bind(this));
    this.uploadArea.addEventListener('dragleave', this.handleDragLeave.bind(this));
    this.uploadArea.addEventListener('drop', this.handleDrop.bind(this));

    // Prevent default drag behaviors on document
    document.addEventListener('dragover', (e) => e.preventDefault());
    document.addEventListener('drop', (e) => e.preventDefault());
  }

  /**
   * Handle drag over event
   * @param {DragEvent} e - Drag event
   */
  handleDragOver(e) {
    e.preventDefault();
    e.stopPropagation();
    this.uploadArea.classList.add('drag-over');
  }

  /**
   * Handle drag leave event
   * @param {DragEvent} e - Drag event
   */
  handleDragLeave(e) {
    e.preventDefault();
    e.stopPropagation();
    
    // Only remove drag-over class if leaving the upload area entirely
    if (!this.uploadArea.contains(e.relatedTarget)) {
      this.uploadArea.classList.remove('drag-over');
    }
  }

  /**
   * Handle drop event
   * @param {DragEvent} e - Drop event
   */
  handleDrop(e) {
    e.preventDefault();
    e.stopPropagation();
    this.uploadArea.classList.remove('drag-over');

    const files = Array.from(e.dataTransfer.files);
    if (files.length > 0) {
      this.handleFileSelect(files[0]);
    }
  }

  /**
   * Handle file selection
   * @param {File} file - Selected file
   */
  async handleFileSelect(file) {
    if (!file) return;

    try {
      // Validate file
      const validation = validateFile(
        file, 
        APP_CONFIG.supportedFileTypes, 
        APP_CONFIG.maxFileSize
      );

      if (!validation.valid) {
        this.handleError(validation.errors.join(', '));
        return;
      }

      // Update UI to show loading
      this.showProgress('Uploading file...', 0);

      // Process file
      await this.processFile(file);

    } catch (error) {
      console.error('File selection error:', error);
      this.handleError(ERROR_MESSAGES.UPLOAD_FAILED);
    }
  }

  /**
   * Process uploaded file
   * @param {File} file - File to process
   */
  async processFile(file) {
    try {
      this.currentFile = file;
      
      // Show progress
      this.showProgress('Reading file...', 25);

      // Read file content
      const content = await this.readFileContent(file);
      
      this.showProgress('Processing content...', 75);

      // Get file metadata
      const fileData = {
        name: file.name,
        size: file.size,
        type: file.type,
        lastModified: file.lastModified,
        extension: getFileExtension(file.name),
        content: content,
        processedAt: new Date().toISOString()
      };

      this.showProgress('Complete!', 100);

      // Notify callbacks
      if (this.callbacks.onFileSelected) {
        this.callbacks.onFileSelected(fileData);
      }

      if (this.callbacks.onFileProcessed) {
        this.callbacks.onFileProcessed(fileData);
      }

      // Show success message
      this.showSuccess(SUCCESS_MESSAGES.FILE_UPLOADED);

    } catch (error) {
      console.error('File processing error:', error);
      this.handleError(ERROR_MESSAGES.PARSING_FAILED);
    }
  }

  /**
   * Read file content as text
   * @param {File} file - File to read
   * @returns {Promise<string>} File content
   */
  readFileContent(file) {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      
      reader.onload = (e) => {
        resolve(e.target.result);
      };
      
      reader.onerror = () => {
        reject(new Error('Failed to read file'));
      };
      
      reader.readAsText(file);
    });
  }

  /**
   * Show upload progress
   * @param {string} message - Progress message
   * @param {number} percent - Progress percentage
   */
  showProgress(message, percent) {
    if (this.callbacks.onProgress) {
      this.callbacks.onProgress(message, percent);
    }

    // Update upload area UI
    const uploadContent = this.uploadArea.querySelector('.upload-content');
    if (uploadContent) {
      const existingProgress = uploadContent.querySelector('.upload-progress');
      
      if (existingProgress) {
        existingProgress.querySelector('.progress-message').textContent = message;
        existingProgress.querySelector('.progress-bar').style.width = `${percent}%`;
      } else {
        const progressHTML = `
          <div class="upload-progress">
            <div class="progress-message">${message}</div>
            <div class="progress">
              <div class="progress-bar" style="width: ${percent}%"></div>
            </div>
          </div>
        `;
        uploadContent.innerHTML = progressHTML;
      }
    }

    // Remove progress after completion
    if (percent >= 100) {
      setTimeout(() => {
        const progressElement = this.uploadArea.querySelector('.upload-progress');
        if (progressElement) {
          progressElement.remove();
        }
      }, 1000);
    }
  }

  /**
   * Show success message
   * @param {string} message - Success message
   */
  showSuccess(message) {
    // This will be handled by the toast system
    if (window.uiManager) {
      window.uiManager.showToast(message, 'success');
    }
  }

  /**
   * Handle error
   * @param {string} error - Error message
   */
  handleError(error) {
    console.error('FileHandler error:', error);
    
    if (this.callbacks.onError) {
      this.callbacks.onError(error);
    }

    // Show error toast
    if (window.uiManager) {
      window.uiManager.showToast(error, 'error');
    }

    // Reset upload area
    this.resetUploadArea();
  }

  /**
   * Reset upload area to initial state
   */
  resetUploadArea() {
    const uploadContent = this.uploadArea.querySelector('.upload-content');
    if (uploadContent) {
      uploadContent.innerHTML = `
        <i data-lucide="file-text"></i>
        <h3>Upload Your PRD</h3>
        <p>Drag and drop your Markdown (.md) or text (.txt) file here, or click to browse</p>
        <button class="btn btn-primary" id="browse-btn">
          <i data-lucide="folder-open"></i>
          Browse Files
        </button>
      `;
      
      // Re-initialize Lucide icons
      if (window.lucide) {
        window.lucide.createIcons();
      }
      
      // Re-setup browse button
      const newBrowseBtn = uploadContent.querySelector('#browse-btn');
      if (newBrowseBtn) {
        newBrowseBtn.addEventListener('click', () => {
          this.fileInput.click();
        });
      }
    }

    // Remove drag-over class
    this.uploadArea.classList.remove('drag-over');
  }

  /**
   * Set callback functions
   * @param {Object} callbacks - Callback functions
   */
  setCallbacks(callbacks) {
    this.callbacks = { ...this.callbacks, ...callbacks };
  }

  /**
   * Get current file
   * @returns {File|null} Current file
   */
  getCurrentFile() {
    return this.currentFile;
  }

  /**
   * Clear current file
   */
  clearCurrentFile() {
    this.currentFile = null;
    this.fileInput.value = '';
    this.resetUploadArea();
  }

  /**
   * Get file info
   * @param {File} file - File to get info for
   * @returns {Object} File information
   */
  getFileInfo(file) {
    return {
      name: file.name,
      size: formatFileSize(file.size),
      type: file.type,
      extension: getFileExtension(file.name),
      lastModified: new Date(file.lastModified).toLocaleString()
    };
  }

  /**
   * Validate file type
   * @param {File} file - File to validate
   * @returns {boolean} True if valid file type
   */
  isValidFileType(file) {
    const extension = getFileExtension(file.name);
    return APP_CONFIG.supportedFileTypes.includes(extension);
  }

  /**
   * Check if file size is valid
   * @param {File} file - File to check
   * @returns {boolean} True if valid file size
   */
  isValidFileSize(file) {
    return file.size <= APP_CONFIG.maxFileSize;
  }

  /**
   * Create file preview
   * @param {string} content - File content
   * @param {string} filename - File name
   * @returns {string} HTML preview
   */
  createFilePreview(content, filename) {
    const extension = getFileExtension(filename);
    const maxPreviewLength = 500;
    const truncatedContent = content.length > maxPreviewLength 
      ? content.substring(0, maxPreviewLength) + '...'
      : content;

    return `
      <div class="file-preview">
        <div class="file-preview-header">
          <h4>${filename}</h4>
          <span class="file-type">${extension.toUpperCase()}</span>
        </div>
        <div class="file-preview-content">
          <pre><code>${this.escapeHtml(truncatedContent)}</code></pre>
        </div>
      </div>
    `;
  }

  /**
   * Escape HTML characters
   * @param {string} text - Text to escape
   * @returns {string} Escaped text
   */
  escapeHtml(text) {
    const div = document.createElement('div');
    div.textContent = text;
    return div.innerHTML;
  }
}

// Create and export singleton instance
const fileHandler = new FileHandler();
export default fileHandler;
