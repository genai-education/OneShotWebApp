/**
 * OneShot AI - Preview Manager Module
 * Handles live preview functionality and device emulation
 */

import { DEVICE_TYPES, DEVICE_DIMENSIONS } from '../utils/constants.js';

/**
 * PreviewManager class for managing live preview
 */
class PreviewManager {
  constructor() {
    this.previewIframe = null;
    this.currentDevice = DEVICE_TYPES.DESKTOP;
    this.currentContent = '';
    this.isInitialized = false;
    
    this.init();
  }

  /**
   * Initialize preview manager
   */
  init() {
    this.setupElements();
    this.setupEventListeners();
    this.initializeAccessibility();
    this.isInitialized = true;
  }

  /**
   * Setup DOM elements
   */
  setupElements() {
    this.previewIframe = document.getElementById('preview-iframe');
    this.previewContainer = document.getElementById('preview-container');
    this.previewPanel = document.getElementById('preview-panel');
    this.deviceButtons = document.querySelectorAll('.device-btn');
    this.refreshButton = document.getElementById('refresh-preview-btn');
    this.fullscreenToggleBtn = document.getElementById('fullscreen-toggle-btn');
    this.fullscreenExitBtn = document.getElementById('fullscreen-exit-btn');
    this.retryButton = document.getElementById('retry-preview-btn');
    this.previewLoading = document.getElementById('preview-loading');
    this.previewError = document.getElementById('preview-error');
    this.previewIframeWrapper = document.querySelector('.preview-iframe-wrapper');
  }

  /**
   * Setup event listeners
   */
  setupEventListeners() {
    // Device toggle buttons
    this.deviceButtons.forEach(button => {
      button.addEventListener('click', (e) => {
        const device = e.target.closest('.device-btn').dataset.device;
        this.setDevice(device);
      });
    });

    // Refresh button
    if (this.refreshButton) {
      this.refreshButton.addEventListener('click', () => {
        this.refresh();
      });
    }

    // Retry button
    if (this.retryButton) {
      this.retryButton.addEventListener('click', () => {
        this.hideError();
        this.refresh();
      });
    }

    // Fullscreen toggle button
    if (this.fullscreenToggleBtn) {
      this.fullscreenToggleBtn.addEventListener('click', () => {
        this.toggleFullscreen();
      });
    }

    // Fullscreen exit button
    if (this.fullscreenExitBtn) {
      this.fullscreenExitBtn.addEventListener('click', () => {
        this.exitFullscreen();
      });
    }

    // Fullscreen change events
    document.addEventListener('fullscreenchange', () => {
      this.handleFullscreenChange();
    });

    document.addEventListener('webkitfullscreenchange', () => {
      this.handleFullscreenChange();
    });

    document.addEventListener('mozfullscreenchange', () => {
      this.handleFullscreenChange();
    });

    document.addEventListener('MSFullscreenChange', () => {
      this.handleFullscreenChange();
    });

    // Keyboard shortcuts and navigation
    document.addEventListener('keydown', (e) => {
      // Handle keyboard navigation for device buttons
      this.handleKeyboardNavigation(e);

      if (e.ctrlKey || e.metaKey) {
        switch (e.key) {
          case 'r':
            e.preventDefault();
            this.refresh();
            this.announceToScreenReader('Preview refreshed');
            break;
          case '1':
            e.preventDefault();
            this.setDevice(DEVICE_TYPES.DESKTOP);
            break;
          case '2':
            e.preventDefault();
            this.setDevice(DEVICE_TYPES.TABLET);
            break;
          case '3':
            e.preventDefault();
            this.setDevice(DEVICE_TYPES.MOBILE);
            break;
          case 'f':
            if (e.shiftKey) {
              e.preventDefault();
              this.toggleFullscreen();
            }
            break;
        }
      }

      // Escape key to exit fullscreen
      if (e.key === 'Escape' && this.isFullscreen()) {
        this.exitFullscreen();
        this.announceToScreenReader('Exited fullscreen mode');
      }
    });

    // Handle iframe load events
    if (this.previewIframe) {
      this.previewIframe.addEventListener('load', () => {
        this.onIframeLoad();
        this.hideLoading();
        this.hideError();
      });

      this.previewIframe.addEventListener('error', () => {
        this.hideLoading();
        this.showError('Failed to load preview content');
      });
    }
  }

  /**
   * Update preview with new content
   * @param {string} html - HTML content to preview
   */
  updatePreview(html) {
    if (!this.previewIframe) {
      console.error('Preview iframe not found');
      this.showError('Preview iframe not available');
      return;
    }

    this.currentContent = html;

    // Show loading state
    this.showLoading();
    this.hideError();

    try {
      // Create blob URL for the HTML content
      const blob = new Blob([html], { type: 'text/html' });
      const url = URL.createObjectURL(blob);

      // Set iframe source
      this.previewIframe.src = url;

      // Clean up previous URL after load
      this.previewIframe.addEventListener('load', () => {
        URL.revokeObjectURL(url);
      }, { once: true });

    } catch (error) {
      console.error('Failed to update preview:', error);
      this.hideLoading();
      this.showError('Failed to load preview content');
    }
  }

  /**
   * Set device type for preview
   * @param {string} device - Device type
   */
  setDevice(device) {
    if (!Object.values(DEVICE_TYPES).includes(device)) {
      console.error('Invalid device type:', device);
      return;
    }

    this.currentDevice = device;
    
    // Update button states with accessibility
    this.deviceButtons.forEach(button => {
      const isActive = button.dataset.device === device;
      button.classList.toggle('active', isActive);
      button.setAttribute('aria-pressed', isActive.toString());

      // Update button title for screen readers
      const deviceName = device.charAt(0).toUpperCase() + device.slice(1);
      button.setAttribute('title', `Switch to ${deviceName} view${isActive ? ' (current)' : ''}`);
    });

    // Update iframe dimensions
    this.updateIframeDimensions();

    // Announce device change to screen readers
    this.announceToScreenReader(`Switched to ${device} preview mode`);
  }

  /**
   * Update iframe dimensions based on current device
   */
  updateIframeDimensions() {
    if (!this.previewIframe) return;

    const dimensions = DEVICE_DIMENSIONS[this.currentDevice];
    
    // Remove existing device classes
    Object.values(DEVICE_TYPES).forEach(deviceType => {
      this.previewIframe.classList.remove(deviceType);
    });
    
    // Add current device class
    this.previewIframe.classList.add(this.currentDevice);
    
    // Set dimensions
    if (this.currentDevice === DEVICE_TYPES.DESKTOP) {
      this.previewIframe.style.width = '100%';
      this.previewIframe.style.height = '100%';
      this.previewIframe.style.maxWidth = 'none';
      this.previewIframe.style.maxHeight = 'none';
    } else {
      this.previewIframe.style.width = dimensions.width;
      this.previewIframe.style.height = dimensions.height;
      this.previewIframe.style.maxWidth = '100%';
      this.previewIframe.style.maxHeight = '100%';
    }
  }

  /**
   * Refresh preview
   */
  refresh() {
    if (this.currentContent) {
      this.updatePreview(this.currentContent);
    }
  }

  /**
   * Clear preview
   */
  clear() {
    if (this.previewIframe) {
      this.previewIframe.src = 'about:blank';
    }
    this.currentContent = '';
  }

  /**
   * Show preview error
   * @param {string} message - Error message
   */
  showPreviewError(message) {
    const errorHtml = `
      <!DOCTYPE html>
      <html lang="en">
      <head>
        <meta charset="UTF-8">
        <meta name="viewport" content="width=device-width, initial-scale=1.0">
        <title>Preview Error</title>
        <style>
          body {
            font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
            display: flex;
            align-items: center;
            justify-content: center;
            min-height: 100vh;
            margin: 0;
            background: #f9fafb;
            color: #374151;
          }
          .error-container {
            text-align: center;
            padding: 2rem;
            background: white;
            border-radius: 8px;
            box-shadow: 0 1px 3px rgba(0, 0, 0, 0.1);
            max-width: 400px;
          }
          .error-icon {
            font-size: 3rem;
            margin-bottom: 1rem;
            color: #ef4444;
          }
          .error-title {
            font-size: 1.25rem;
            font-weight: 600;
            margin-bottom: 0.5rem;
            color: #1f2937;
          }
          .error-message {
            color: #6b7280;
            margin-bottom: 1.5rem;
          }
          .retry-button {
            background: #3b82f6;
            color: white;
            border: none;
            padding: 0.5rem 1rem;
            border-radius: 6px;
            cursor: pointer;
            font-size: 0.875rem;
            font-weight: 500;
          }
          .retry-button:hover {
            background: #2563eb;
          }
        </style>
      </head>
      <body>
        <div class="error-container">
          <div class="error-icon">⚠️</div>
          <h2 class="error-title">Preview Error</h2>
          <p class="error-message">${message}</p>
          <button class="retry-button" onclick="parent.postMessage('retry-preview', '*')">
            Try Again
          </button>
        </div>
      </body>
      </html>
    `;
    
    this.updatePreview(errorHtml);
  }

  /**
   * Handle iframe load event
   */
  onIframeLoad() {
    // Add any post-load processing here
    console.log('Preview loaded successfully');
  }

  /**
   * Get current device
   * @returns {string} Current device type
   */
  getCurrentDevice() {
    return this.currentDevice;
  }

  /**
   * Get current content
   * @returns {string} Current preview content
   */
  getCurrentContent() {
    return this.currentContent;
  }

  /**
   * Check if preview is empty
   * @returns {boolean} True if preview is empty
   */
  isEmpty() {
    return !this.currentContent || this.currentContent.trim() === '';
  }

  /**
   * Take screenshot of preview (if supported)
   * @returns {Promise<Blob>} Screenshot blob
   */
  async takeScreenshot() {
    if (!this.previewIframe || !this.previewIframe.contentWindow) {
      throw new Error('Preview not available for screenshot');
    }

    try {
      // This is a simplified implementation
      // In a real application, you might use html2canvas or similar
      const canvas = document.createElement('canvas');
      const ctx = canvas.getContext('2d');
      
      // Set canvas dimensions based on iframe
      const rect = this.previewIframe.getBoundingClientRect();
      canvas.width = rect.width;
      canvas.height = rect.height;
      
      // Draw a placeholder (actual screenshot would require more complex implementation)
      ctx.fillStyle = '#f3f4f6';
      ctx.fillRect(0, 0, canvas.width, canvas.height);
      ctx.fillStyle = '#6b7280';
      ctx.font = '16px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('Screenshot not available', canvas.width / 2, canvas.height / 2);
      
      return new Promise(resolve => {
        canvas.toBlob(resolve, 'image/png');
      });
      
    } catch (error) {
      console.error('Failed to take screenshot:', error);
      throw error;
    }
  }

  /**
   * Export preview as HTML file
   * @returns {Blob} HTML blob
   */
  exportAsHtml() {
    if (!this.currentContent) {
      throw new Error('No content to export');
    }
    
    return new Blob([this.currentContent], { type: 'text/html' });
  }

  /**
   * Get preview dimensions
   * @returns {Object} Width and height
   */
  getPreviewDimensions() {
    if (!this.previewIframe) {
      return { width: 0, height: 0 };
    }
    
    const rect = this.previewIframe.getBoundingClientRect();
    return {
      width: rect.width,
      height: rect.height
    };
  }

  /**
   * Set preview zoom level
   * @param {number} zoom - Zoom level (0.5 to 2.0)
   */
  setZoom(zoom) {
    if (!this.previewIframe) return;
    
    zoom = Math.max(0.5, Math.min(2.0, zoom));
    this.previewIframe.style.transform = `scale(${zoom})`;
    this.previewIframe.style.transformOrigin = 'top left';
  }

  /**
   * Reset zoom to 100%
   */
  resetZoom() {
    if (this.previewIframe) {
      this.previewIframe.style.transform = '';
      this.previewIframe.style.transformOrigin = '';
    }
  }

  /**
   * Toggle fullscreen preview
   */
  toggleFullscreen() {
    if (this.isFullscreen()) {
      this.exitFullscreen();
    } else {
      this.enterFullscreen();
    }
  }

  /**
   * Enter fullscreen mode
   */
  enterFullscreen() {
    if (!this.previewPanel) return;

    this.previewPanel.classList.add('fullscreen');

    // Show fullscreen exit button
    if (this.fullscreenExitBtn) {
      this.fullscreenExitBtn.style.display = 'flex';
    }

    // Update fullscreen toggle button icon
    if (this.fullscreenToggleBtn) {
      const icon = this.fullscreenToggleBtn.querySelector('i');
      if (icon) {
        icon.setAttribute('data-lucide', 'minimize-2');
        // Re-initialize lucide icons if available
        if (window.lucide) {
          window.lucide.createIcons();
        }
      }
    }

    // Request browser fullscreen
    const requestFullscreen = this.previewPanel.requestFullscreen ||
                             this.previewPanel.webkitRequestFullscreen ||
                             this.previewPanel.mozRequestFullScreen ||
                             this.previewPanel.msRequestFullscreen;

    if (requestFullscreen) {
      requestFullscreen.call(this.previewPanel).catch(err => {
        console.warn('Could not enter fullscreen mode:', err);
      });
    }

    // Manage focus and announce to screen readers
    this.manageFocus();
    this.announceToScreenReader('Entered fullscreen preview mode');
  }

  /**
   * Exit fullscreen mode
   */
  exitFullscreen() {
    if (!this.previewPanel) return;

    this.previewPanel.classList.remove('fullscreen');

    // Hide fullscreen exit button
    if (this.fullscreenExitBtn) {
      this.fullscreenExitBtn.style.display = 'none';
    }

    // Update fullscreen toggle button icon
    if (this.fullscreenToggleBtn) {
      const icon = this.fullscreenToggleBtn.querySelector('i');
      if (icon) {
        icon.setAttribute('data-lucide', 'maximize-2');
        // Re-initialize lucide icons if available
        if (window.lucide) {
          window.lucide.createIcons();
        }
      }
    }

    // Exit browser fullscreen
    const exitFullscreen = document.exitFullscreen ||
                          document.webkitExitFullscreen ||
                          document.mozCancelFullScreen ||
                          document.msExitFullscreen;

    if (exitFullscreen) {
      exitFullscreen.call(document).catch(err => {
        console.warn('Could not exit fullscreen mode:', err);
      });
    }

    // Manage focus and announce to screen readers
    this.manageFocus();
    this.announceToScreenReader('Exited fullscreen preview mode');
  }

  /**
   * Check if preview is in fullscreen mode
   * @returns {boolean}
   */
  isFullscreen() {
    return this.previewPanel && this.previewPanel.classList.contains('fullscreen');
  }

  /**
   * Handle fullscreen change events
   */
  handleFullscreenChange() {
    const isFullscreenActive = !!(document.fullscreenElement ||
                                 document.webkitFullscreenElement ||
                                 document.mozFullScreenElement ||
                                 document.msFullscreenElement);

    if (!isFullscreenActive && this.isFullscreen()) {
      // Browser exited fullscreen but our UI is still in fullscreen mode
      this.exitFullscreen();
    }
  }

  /**
   * Show loading state
   */
  showLoading() {
    if (this.previewLoading) {
      this.previewLoading.style.display = 'flex';
    }
    if (this.previewIframeWrapper) {
      this.previewIframeWrapper.style.opacity = '0.5';
    }
  }

  /**
   * Hide loading state
   */
  hideLoading() {
    if (this.previewLoading) {
      this.previewLoading.style.display = 'none';
    }
    if (this.previewIframeWrapper) {
      this.previewIframeWrapper.style.opacity = '1';
    }
  }

  /**
   * Show error state
   * @param {string} message - Error message to display
   */
  showError(message = 'An error occurred while loading the preview') {
    if (this.previewError) {
      const errorMessage = this.previewError.querySelector('.error-message');
      if (errorMessage) {
        errorMessage.textContent = message;
      }
      this.previewError.style.display = 'flex';
    }
    if (this.previewIframeWrapper) {
      this.previewIframeWrapper.style.opacity = '0.3';
    }
  }

  /**
   * Hide error state
   */
  hideError() {
    if (this.previewError) {
      this.previewError.style.display = 'none';
    }
    if (this.previewIframeWrapper) {
      this.previewIframeWrapper.style.opacity = '1';
    }
  }

  /**
   * Add custom CSS to preview
   * @param {string} css - CSS to inject
   */
  injectCSS(css) {
    if (!this.previewIframe || !this.previewIframe.contentDocument) {
      console.error('Cannot inject CSS: iframe not ready');
      return;
    }
    
    try {
      const doc = this.previewIframe.contentDocument;
      const style = doc.createElement('style');
      style.textContent = css;
      doc.head.appendChild(style);
    } catch (error) {
      console.error('Failed to inject CSS:', error);
    }
  }

  /**
   * Execute JavaScript in preview
   * @param {string} js - JavaScript to execute
   */
  executeJS(js) {
    if (!this.previewIframe || !this.previewIframe.contentWindow) {
      console.error('Cannot execute JS: iframe not ready');
      return;
    }
    
    try {
      this.previewIframe.contentWindow.eval(js);
    } catch (error) {
      console.error('Failed to execute JS:', error);
    }
  }

  /**
   * Get preview console logs (if available)
   * @returns {Array} Array of console messages
   */
  getConsoleLogs() {
    // This would require more complex implementation to capture console logs
    // from the iframe. For now, return empty array.
    return [];
  }

  /**
   * Announce message to screen readers
   * @param {string} message - Message to announce
   */
  announceToScreenReader(message) {
    // Create or get existing live region
    let liveRegion = document.getElementById('preview-live-region');
    if (!liveRegion) {
      liveRegion = document.createElement('div');
      liveRegion.id = 'preview-live-region';
      liveRegion.setAttribute('aria-live', 'polite');
      liveRegion.setAttribute('aria-atomic', 'true');
      liveRegion.style.position = 'absolute';
      liveRegion.style.left = '-10000px';
      liveRegion.style.width = '1px';
      liveRegion.style.height = '1px';
      liveRegion.style.overflow = 'hidden';
      document.body.appendChild(liveRegion);
    }

    // Clear and set new message
    liveRegion.textContent = '';
    setTimeout(() => {
      liveRegion.textContent = message;
    }, 100);
  }

  /**
   * Initialize accessibility features
   */
  initializeAccessibility() {
    // Set up ARIA labels and roles
    if (this.previewPanel) {
      this.previewPanel.setAttribute('role', 'region');
      this.previewPanel.setAttribute('aria-label', 'Live preview of generated application');
    }

    if (this.previewIframe) {
      this.previewIframe.setAttribute('role', 'application');
      this.previewIframe.setAttribute('aria-label', 'Generated application preview');
    }

    // Set up device toggle group
    const deviceToggle = document.querySelector('.device-toggle');
    if (deviceToggle) {
      deviceToggle.setAttribute('role', 'group');
      deviceToggle.setAttribute('aria-label', 'Device preview options');
    }

    // Set up fullscreen buttons
    if (this.fullscreenToggleBtn) {
      this.fullscreenToggleBtn.setAttribute('aria-label', 'Toggle fullscreen preview');
    }

    if (this.fullscreenExitBtn) {
      this.fullscreenExitBtn.setAttribute('aria-label', 'Exit fullscreen preview');
    }

    // Set up loading and error states
    if (this.previewLoading) {
      this.previewLoading.setAttribute('role', 'status');
      this.previewLoading.setAttribute('aria-label', 'Loading preview');
    }

    if (this.previewError) {
      this.previewError.setAttribute('role', 'alert');
      this.previewError.setAttribute('aria-label', 'Preview error');
    }
  }

  /**
   * Handle focus management for fullscreen mode
   */
  manageFocus() {
    if (this.isFullscreen()) {
      // Focus the fullscreen exit button when entering fullscreen
      if (this.fullscreenExitBtn) {
        this.fullscreenExitBtn.focus();
      }
    } else {
      // Return focus to fullscreen toggle button when exiting
      if (this.fullscreenToggleBtn) {
        this.fullscreenToggleBtn.focus();
      }
    }
  }

  /**
   * Enhanced keyboard navigation
   * @param {KeyboardEvent} event - Keyboard event
   */
  handleKeyboardNavigation(event) {
    // Handle arrow keys for device switching
    if (event.target.classList.contains('device-btn')) {
      const buttons = Array.from(this.deviceButtons);
      const currentIndex = buttons.indexOf(event.target);

      switch (event.key) {
        case 'ArrowLeft':
        case 'ArrowUp':
          event.preventDefault();
          const prevIndex = currentIndex > 0 ? currentIndex - 1 : buttons.length - 1;
          buttons[prevIndex].focus();
          break;

        case 'ArrowRight':
        case 'ArrowDown':
          event.preventDefault();
          const nextIndex = currentIndex < buttons.length - 1 ? currentIndex + 1 : 0;
          buttons[nextIndex].focus();
          break;

        case 'Home':
          event.preventDefault();
          buttons[0].focus();
          break;

        case 'End':
          event.preventDefault();
          buttons[buttons.length - 1].focus();
          break;
      }
    }
  }

  /**
   * Destroy preview manager
   */
  destroy() {
    if (this.previewIframe) {
      this.previewIframe.src = 'about:blank';
    }

    // Clean up live region
    const liveRegion = document.getElementById('preview-live-region');
    if (liveRegion) {
      liveRegion.remove();
    }

    this.currentContent = '';
    this.isInitialized = false;
  }
}

// Create and export singleton instance
const previewManager = new PreviewManager();
export default previewManager;
