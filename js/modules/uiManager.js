/**
 * OneShot AI - UI Manager Module
 * Handles UI state management, modals, toasts, and user interactions
 */

import { UI_STATES, TOAST_TYPES, ANIMATION_DURATIONS } from '../utils/constants.js';
import { generateId, animateElement } from '../utils/helpers.js';

/**
 * UIManager class for managing user interface
 */
class UIManager {
  constructor() {
    this.currentState = UI_STATES.INITIAL;
    this.activeModals = new Set();
    this.toasts = new Map();
    this.isInitialized = false;
    
    this.init();
  }

  /**
   * Initialize UI manager
   */
  init() {
    this.setupEventListeners();
    this.initializeToastContainer();
    this.isInitialized = true;
  }

  /**
   * Setup global event listeners
   */
  setupEventListeners() {
    // Modal backdrop clicks
    document.addEventListener('click', (e) => {
      if (e.target.classList.contains('modal')) {
        this.closeModal(e.target);
      }
    });

    // Escape key to close modals
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') {
        this.closeTopModal();
      }
    });

    // Navigation toggle for mobile
    const navToggle = document.querySelector('.nav-toggle');
    const navMenu = document.querySelector('.nav-menu');

    if (navToggle && navMenu) {
      navToggle.addEventListener('click', () => {
        const isActive = navMenu.classList.contains('active');
        navMenu.classList.toggle('active');
        navToggle.setAttribute('aria-expanded', (!isActive).toString());
      });
    }

    // Features and How It Works modal links
    this.setupModalLinks();

    // Modal close buttons
    this.setupModalCloseButtons();
  }

  /**
   * Initialize toast container
   */
  initializeToastContainer() {
    let container = document.getElementById('toast-container');
    if (!container) {
      container = document.createElement('div');
      container.id = 'toast-container';
      container.className = 'toast-container';
      container.setAttribute('aria-live', 'polite');
      container.setAttribute('aria-atomic', 'true');
      document.body.appendChild(container);
    }
  }

  /**
   * Set application state
   * @param {string} state - New state
   */
  setState(state) {
    if (!Object.values(UI_STATES).includes(state)) {
      console.error('Invalid UI state:', state);
      return;
    }

    const previousState = this.currentState;
    this.currentState = state;
    
    // Update body data attribute
    document.body.setAttribute('data-state', state);
    
    // Trigger state change handlers
    this.onStateChange(state, previousState);
  }

  /**
   * Handle state changes
   * @param {string} newState - New state
   * @param {string} previousState - Previous state
   */
  onStateChange(newState, previousState) {
    console.log(`State changed: ${previousState} -> ${newState}`);
    
    // State-specific UI updates
    switch (newState) {
      case UI_STATES.INITIAL:
        this.showInitialState();
        break;
      case UI_STATES.UPLOADING:
        this.showUploadingState();
        break;
      case UI_STATES.PARSING:
        this.showParsingState();
        break;
      case UI_STATES.READY:
        this.showReadyState();
        break;
      case UI_STATES.GENERATING:
        this.showGeneratingState();
        break;
      case UI_STATES.PREVIEW:
        this.showPreviewState();
        break;
      case UI_STATES.ERROR:
        this.showErrorState();
        break;
    }
  }

  /**
   * Show initial state UI
   */
  showInitialState() {
    const heroSection = document.querySelector('.hero');
    const appInterface = document.getElementById('app-interface');
    
    if (heroSection) heroSection.style.display = 'block';
    if (appInterface) appInterface.style.display = 'none';
  }

  /**
   * Show uploading state UI
   */
  showUploadingState() {
    this.showLoading('Uploading file...');
  }

  /**
   * Show parsing state UI
   */
  showParsingState() {
    this.showLoading('Parsing document...');
  }

  /**
   * Show ready state UI
   */
  showReadyState() {
    this.hideLoading();
    const generateBtn = document.getElementById('generate-btn');
    if (generateBtn) {
      generateBtn.disabled = false;
    }
  }

  /**
   * Show generating state UI
   */
  showGeneratingState() {
    const generateBtn = document.getElementById('generate-btn');
    if (generateBtn) {
      generateBtn.disabled = true;
      generateBtn.textContent = 'Generating...';
    }
  }

  /**
   * Show preview state UI
   */
  showPreviewState() {
    const generateBtn = document.getElementById('generate-btn');
    if (generateBtn) {
      generateBtn.disabled = false;
      generateBtn.textContent = 'Regenerate';
    }
    
    const previewPanel = document.getElementById('preview-panel');
    if (previewPanel) {
      previewPanel.style.display = 'flex';
    }
  }

  /**
   * Show error state UI
   */
  showErrorState() {
    this.hideLoading();
    const generateBtn = document.getElementById('generate-btn');
    if (generateBtn) {
      generateBtn.disabled = false;
      generateBtn.textContent = 'Try Again';
    }
  }

  /**
   * Show loading overlay
   * @param {string} message - Loading message
   */
  showLoading(message = 'Loading...') {
    let overlay = document.getElementById('loading-overlay');
    if (!overlay) {
      overlay = this.createLoadingOverlay();
    }
    
    const messageElement = overlay.querySelector('#loading-message');
    if (messageElement) {
      messageElement.textContent = message;
    }
    
    overlay.style.display = 'flex';
  }

  /**
   * Hide loading overlay
   */
  hideLoading() {
    const overlay = document.getElementById('loading-overlay');
    if (overlay) {
      overlay.style.display = 'none';
    }
  }

  /**
   * Create loading overlay
   * @returns {HTMLElement} Loading overlay element
   */
  createLoadingOverlay() {
    const overlay = document.createElement('div');
    overlay.id = 'loading-overlay';
    overlay.className = 'loading-overlay';
    overlay.innerHTML = `
      <div class="loading-content">
        <div class="spinner"></div>
        <p id="loading-message">Loading...</p>
      </div>
    `;
    document.body.appendChild(overlay);
    return overlay;
  }

  /**
   * Show toast notification
   * @param {string} message - Toast message
   * @param {string} type - Toast type
   * @param {number} duration - Duration in milliseconds
   * @returns {string} Toast ID
   */
  showToast(message, type = TOAST_TYPES.INFO, duration = 5000) {
    const toastId = generateId('toast');
    const container = document.getElementById('toast-container');
    
    if (!container) {
      console.error('Toast container not found');
      return toastId;
    }

    const toast = this.createToastElement(toastId, message, type);
    container.appendChild(toast);
    
    // Store toast reference
    this.toasts.set(toastId, {
      element: toast,
      type,
      message,
      createdAt: Date.now()
    });

    // Animate in
    setTimeout(() => {
      toast.classList.add('show');
    }, 10);

    // Auto-remove after duration
    if (duration > 0) {
      setTimeout(() => {
        this.removeToast(toastId);
      }, duration);
    }

    return toastId;
  }

  /**
   * Create toast element
   * @param {string} id - Toast ID
   * @param {string} message - Toast message
   * @param {string} type - Toast type
   * @returns {HTMLElement} Toast element
   */
  createToastElement(id, message, type) {
    const toast = document.createElement('div');
    toast.id = id;
    toast.className = `toast toast-${type}`;
    toast.setAttribute('role', 'alert');
    
    const iconMap = {
      [TOAST_TYPES.SUCCESS]: '✓',
      [TOAST_TYPES.ERROR]: '✕',
      [TOAST_TYPES.WARNING]: '⚠',
      [TOAST_TYPES.INFO]: 'ℹ'
    };

    toast.innerHTML = `
      <div class="toast-icon">${iconMap[type] || 'ℹ'}</div>
      <div class="toast-content">
        <div class="toast-message">${message}</div>
      </div>
      <button class="toast-close" aria-label="Close notification">
        <span aria-hidden="true">×</span>
      </button>
    `;

    // Add close button listener
    const closeBtn = toast.querySelector('.toast-close');
    closeBtn.addEventListener('click', () => {
      this.removeToast(id);
    });

    return toast;
  }

  /**
   * Remove toast notification
   * @param {string} toastId - Toast ID
   */
  removeToast(toastId) {
    const toastData = this.toasts.get(toastId);
    if (!toastData) return;

    const toast = toastData.element;
    toast.classList.remove('show');

    setTimeout(() => {
      if (toast.parentNode) {
        toast.parentNode.removeChild(toast);
      }
      this.toasts.delete(toastId);
    }, ANIMATION_DURATIONS.NORMAL);
  }

  /**
   * Clear all toasts
   */
  clearToasts() {
    this.toasts.forEach((_, toastId) => {
      this.removeToast(toastId);
    });
  }

  /**
   * Show modal
   * @param {string|HTMLElement} modal - Modal selector or element
   */
  showModal(modal) {
    const modalElement = typeof modal === 'string' 
      ? document.querySelector(modal) 
      : modal;
    
    if (!modalElement) {
      console.error('Modal not found:', modal);
      return;
    }

    modalElement.classList.add('active');
    modalElement.setAttribute('aria-hidden', 'false');
    this.activeModals.add(modalElement);

    // Focus management - prioritize close button for better UX
    setTimeout(() => {
      const closeButton = modalElement.querySelector('.modal-close');
      const firstFocusable = modalElement.querySelector(
        'button, [href], input, select, textarea, [tabindex]:not([tabindex="-1"])'
      );

      if (closeButton) {
        closeButton.focus();
      } else if (firstFocusable) {
        firstFocusable.focus();
      }
    }, 100);

    // Prevent body scroll
    document.body.style.overflow = 'hidden';

    // Initialize Lucide icons in the modal if available
    if (window.lucide) {
      window.lucide.createIcons();
    }
  }

  /**
   * Close modal
   * @param {string|HTMLElement} modal - Modal selector or element
   */
  closeModal(modal) {
    const modalElement = typeof modal === 'string' 
      ? document.querySelector(modal) 
      : modal;
    
    if (!modalElement) {
      console.error('Modal not found:', modal);
      return;
    }

    modalElement.classList.remove('active');
    modalElement.setAttribute('aria-hidden', 'true');
    this.activeModals.delete(modalElement);

    // Restore body scroll if no modals are open
    if (this.activeModals.size === 0) {
      document.body.style.overflow = '';
    }
  }

  /**
   * Close the topmost modal
   */
  closeTopModal() {
    if (this.activeModals.size > 0) {
      const modals = Array.from(this.activeModals);
      const topModal = modals[modals.length - 1];
      this.closeModal(topModal);
    }
  }

  /**
   * Show confirmation dialog
   * @param {string} message - Confirmation message
   * @param {string} title - Dialog title
   * @returns {Promise<boolean>} User confirmation
   */
  showConfirmation(message, title = 'Confirm') {
    return new Promise((resolve) => {
      const modalId = generateId('confirm-modal');
      const modal = document.createElement('div');
      modal.id = modalId;
      modal.className = 'modal';
      modal.setAttribute('role', 'dialog');
      modal.setAttribute('aria-labelledby', `${modalId}-title`);
      modal.setAttribute('aria-hidden', 'true');

      modal.innerHTML = `
        <div class="modal-content">
          <div class="modal-header">
            <h2 id="${modalId}-title">${title}</h2>
          </div>
          <div class="modal-body">
            <p>${message}</p>
          </div>
          <div class="modal-footer">
            <button class="btn btn-outline" data-action="cancel">Cancel</button>
            <button class="btn btn-primary" data-action="confirm">Confirm</button>
          </div>
        </div>
      `;

      document.body.appendChild(modal);

      // Event listeners
      modal.addEventListener('click', (e) => {
        const action = e.target.dataset.action;
        if (action === 'confirm') {
          this.closeModal(modal);
          document.body.removeChild(modal);
          resolve(true);
        } else if (action === 'cancel') {
          this.closeModal(modal);
          document.body.removeChild(modal);
          resolve(false);
        }
      });

      this.showModal(modal);
    });
  }

  /**
   * Show progress indicator
   * @param {string} message - Progress message
   * @param {number} percent - Progress percentage (0-100)
   */
  showProgress(message, percent = 0) {
    let progressModal = document.getElementById('progress-modal');
    
    if (!progressModal) {
      progressModal = this.createProgressModal();
    }

    const messageElement = progressModal.querySelector('.progress-message');
    const progressBar = progressModal.querySelector('.progress-bar');
    const percentText = progressModal.querySelector('.progress-percent');

    if (messageElement) messageElement.textContent = message;
    if (progressBar) progressBar.style.width = `${Math.max(0, Math.min(100, percent))}%`;
    if (percentText) percentText.textContent = `${Math.round(percent)}%`;

    if (!progressModal.classList.contains('active')) {
      this.showModal(progressModal);
    }
  }

  /**
   * Hide progress indicator
   */
  hideProgress() {
    const progressModal = document.getElementById('progress-modal');
    if (progressModal) {
      this.closeModal(progressModal);
    }
  }

  /**
   * Create progress modal
   * @returns {HTMLElement} Progress modal element
   */
  createProgressModal() {
    const modal = document.createElement('div');
    modal.id = 'progress-modal';
    modal.className = 'modal';
    modal.setAttribute('role', 'dialog');
    modal.setAttribute('aria-labelledby', 'progress-title');
    modal.setAttribute('aria-hidden', 'true');

    modal.innerHTML = `
      <div class="modal-content">
        <div class="modal-header">
          <h2 id="progress-title">Processing...</h2>
        </div>
        <div class="modal-body">
          <div class="progress-message">Please wait...</div>
          <div class="progress">
            <div class="progress-bar"></div>
          </div>
          <div class="progress-percent">0%</div>
        </div>
      </div>
    `;

    document.body.appendChild(modal);
    return modal;
  }

  /**
   * Update page title
   * @param {string} title - New page title
   */
  updateTitle(title) {
    document.title = title;
  }

  /**
   * Show/hide element with animation
   * @param {HTMLElement} element - Element to animate
   * @param {boolean} show - Whether to show or hide
   * @param {number} duration - Animation duration
   */
  async toggleElement(element, show, duration = ANIMATION_DURATIONS.NORMAL) {
    if (!element) return;

    if (show) {
      element.style.display = 'block';
      await animateElement(element, { opacity: 1 }, duration);
    } else {
      await animateElement(element, { opacity: 0 }, duration);
      element.style.display = 'none';
    }
  }

  /**
   * Get current state
   * @returns {string} Current UI state
   */
  getCurrentState() {
    return this.currentState;
  }

  /**
   * Check if modal is open
   * @param {string|HTMLElement} modal - Modal to check
   * @returns {boolean} True if modal is open
   */
  isModalOpen(modal) {
    const modalElement = typeof modal === 'string' 
      ? document.querySelector(modal) 
      : modal;
    
    return modalElement && this.activeModals.has(modalElement);
  }

  /**
   * Get active toasts count
   * @returns {number} Number of active toasts
   */
  getActiveToastsCount() {
    return this.toasts.size;
  }

  /**
   * Setup modal navigation links
   */
  setupModalLinks() {
    // Features modal link
    const featuresLink = document.getElementById('features-link');
    if (featuresLink) {
      featuresLink.addEventListener('click', (e) => {
        e.preventDefault();
        this.showModal('#features-modal');

        // Close mobile menu if open
        const navMenu = document.querySelector('.nav-menu');
        if (navMenu && navMenu.classList.contains('active')) {
          navMenu.classList.remove('active');
          const navToggle = document.querySelector('.nav-toggle');
          if (navToggle) {
            navToggle.setAttribute('aria-expanded', 'false');
          }
        }
      });
    }

    // How It Works modal link
    const howItWorksLink = document.getElementById('how-it-works-link');
    if (howItWorksLink) {
      howItWorksLink.addEventListener('click', (e) => {
        e.preventDefault();
        this.showModal('#how-it-works-modal');

        // Close mobile menu if open
        const navMenu = document.querySelector('.nav-menu');
        if (navMenu && navMenu.classList.contains('active')) {
          navMenu.classList.remove('active');
          const navToggle = document.querySelector('.nav-toggle');
          if (navToggle) {
            navToggle.setAttribute('aria-expanded', 'false');
          }
        }
      });
    }
  }

  /**
   * Setup modal close buttons
   */
  setupModalCloseButtons() {
    // Handle all modal close buttons
    document.addEventListener('click', (e) => {
      if (e.target.classList.contains('modal-close') ||
          e.target.closest('.modal-close')) {
        const modal = e.target.closest('.modal');
        if (modal) {
          this.closeModal(modal);
        }
      }
    });
  }

  /**
   * Destroy UI manager
   */
  destroy() {
    this.clearToasts();
    this.activeModals.forEach(modal => this.closeModal(modal));
    this.activeModals.clear();
    this.isInitialized = false;
  }
}

// Create and export singleton instance
const uiManager = new UIManager();

// Make it globally available for other modules
window.uiManager = uiManager;

export default uiManager;
