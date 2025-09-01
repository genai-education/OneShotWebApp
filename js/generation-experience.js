/**
 * Generation Experience Manager
 * Creates a spectacular visual experience for the generation process
 */

class GenerationExperience {
  constructor() {
    this.overlay = null;
    this.filesContainer = null;
    this.stepsContainer = null;
    this.progressFill = null;
    this.progressText = null;
    this.previewIframe = null;
    this.previewLoading = null;
    this.successElement = null;

    this.currentStep = 0;
    this.totalSteps = 0;
    this.generatedFiles = {};
    this.isActive = false;
    this.steps = [];

    this.init();
  }

  init() {
    this.overlay = document.getElementById('generation-overlay');
    this.filesContainer = document.getElementById('generation-files');
    this.stepsContainer = document.getElementById('generation-steps');
    this.progressFill = document.getElementById('progress-fill');
    this.progressText = document.getElementById('progress-text');
    this.previewIframe = document.getElementById('generation-preview-iframe');
    this.previewLoading = document.getElementById('preview-loading');
    this.successElement = document.getElementById('generation-success');

    this.setupEventListeners();
    this.initializeSteps();
  }

  setupEventListeners() {
    // Success action buttons
    const viewAppBtn = document.getElementById('view-application-btn');
    const downloadBtn = document.getElementById('download-project-btn-success');
    
    if (viewAppBtn) {
      viewAppBtn.addEventListener('click', () => {
        this.hide();
        // Trigger the main app to show the preview
        if (window.app) {
          window.app.setState('PREVIEW');
        }
      });
    }
    
    if (downloadBtn) {
      downloadBtn.addEventListener('click', () => {
        if (window.app) {
          window.app.downloadProject();
        }
      });
    }
  }

  /**
   * Initialize the V2 enhanced 6-stage generation steps timeline
   */
  initializeSteps() {
    this.steps = [
      {
        id: 1,
        title: 'Enhanced JavaScript Functionality',
        description: 'Generating professional interactive features with UX patterns',
        status: 'pending'
      },
      {
        id: 2,
        title: 'Production-Ready HTML Structure',
        description: 'Building semantic HTML with SEO and accessibility optimization',
        status: 'pending'
      },
      {
        id: 3,
        title: 'Professional CSS Design System',
        description: 'Creating comprehensive design system with glass morphism',
        status: 'pending'
      },
      {
        id: 4,
        title: 'Enhanced Quality Validation',
        description: 'Comprehensive validation and quality assurance',
        status: 'pending'
      },
      {
        id: 5,
        title: 'Quality Enhancement',
        description: 'Applying professional polish and advanced features',
        status: 'pending'
      },
      {
        id: 6,
        title: 'Production Optimization',
        description: 'Final optimizations and comprehensive documentation',
        status: 'pending'
      }
    ];

    this.renderSteps();
  }

  /**
   * Render the steps timeline in the DOM
   */
  renderSteps() {
    if (!this.stepsContainer) return;

    this.stepsContainer.innerHTML = this.steps.map((step, index) => `
      <div class="generation-step-item" data-step-id="${step.id}">
        <div class="generation-step-icon">${step.id}</div>
        <div class="generation-step-content">
          <div class="generation-step-title">${step.title}</div>
          <div class="generation-step-description">${step.description}</div>
        </div>
      </div>
    `).join('');
  }

  /**
   * Update step status
   */
  updateStepStatus(stepId, status) {
    const step = this.steps.find(s => s.id === stepId);
    if (step) {
      step.status = status;
    }

    const stepElement = this.stepsContainer?.querySelector(`[data-step-id="${stepId}"]`);
    if (stepElement) {
      stepElement.classList.remove('pending', 'active', 'completed');
      stepElement.classList.add(status);

      // Update icon for completed steps
      if (status === 'completed') {
        const icon = stepElement.querySelector('.generation-step-icon');
        if (icon) {
          icon.innerHTML = '<i data-lucide="check" style="width: 12px; height: 12px;"></i>';
          // Re-initialize Lucide icons
          if (typeof lucide !== 'undefined') {
            lucide.createIcons();
          }
        }
      }
    }
  }

  /**
   * Start the generation experience
   * @param {Object} options - Generation options
   */
  async start(options = {}) {
    if (this.isActive) return;

    console.log('🔧 GenerationExperience: Starting new generation - clearing previous files');

    // Clear files from previous generation before setting active
    if (this.filesContainer) {
      this.filesContainer.innerHTML = '';
    }

    this.isActive = true;
    this.currentStep = 0;
    this.generatedFiles = {};

    // Reset UI elements (but preserve files since we're now active)
    this.resetUI();

    // Show overlay with animation
    this.show();
    
    // Initialize Lucide icons for the overlay
    setTimeout(() => {
      if (typeof lucide !== 'undefined') {
        lucide.createIcons();
      }
    }, 100);
    
    // Start the generation process
    await this.runGenerationSequence(options);
  }

  /**
   * Show the generation overlay
   */
  show() {
    if (this.overlay) {
      this.overlay.classList.add('active');
      document.body.style.overflow = 'hidden';
    }
  }

  /**
   * Hide the generation overlay
   */
  hide() {
    if (this.overlay) {
      this.overlay.classList.remove('active');
      document.body.style.overflow = '';
      
      setTimeout(() => {
        this.isActive = false;
        this.resetUI();
      }, 600);
    }
  }

  /**
   * Reset UI elements to initial state
   */
  resetUI() {
    console.log('🔧 GenerationExperience: resetUI called');

    // Only clear files container if we're not in the middle of generation
    if (this.filesContainer && !this.isActive) {
      console.log('🔧 GenerationExperience: Clearing files container (not active)');
      console.log('🔧 GenerationExperience: Files container had', this.filesContainer.children.length, 'files before clearing');
      this.filesContainer.innerHTML = '';
    } else if (this.filesContainer && this.isActive) {
      console.log('🔧 GenerationExperience: Preserving files container (generation active)');
    }

    if (this.progressFill) {
      this.progressFill.style.width = '0%';
    }

    if (this.progressText) {
      this.progressText.textContent = 'Initializing generation process...';
    }

    if (this.previewIframe) {
      this.previewIframe.src = 'about:blank';
    }

    if (this.previewLoading) {
      this.previewLoading.style.display = 'block';
    }

    if (this.successElement) {
      this.successElement.classList.remove('show');
    }

    // Reset all steps to pending state
    this.steps.forEach(step => {
      step.status = 'pending';
    });
    this.renderSteps();
  }

  /**
   * Run the complete generation sequence
   * This now acts as a visual companion to the actual sequential generation
   */
  async runGenerationSequence(options) {
    // Don't run the old hardcoded sequence - let the actual generator drive the experience
    // This method is now controlled by external callbacks from the sequential generator

    // Initialize the visual state
    this.totalSteps = 4; // 4 main stages
    this.currentStep = 0;

    // Set up initial state
    this.updateProgress('Initializing generation process...', 0);

    // The actual generation will be driven by callbacks from sequentialGenerator
    // This method now just sets up the initial state and waits for external control
  }

  /**
   * Handle stage start from sequential generator
   */
  onStageStart(stageName, stageIndex, totalStages) {
    this.currentStep = stageIndex;
    this.totalSteps = totalStages;

    const progressPercent = ((stageIndex - 1) / totalStages) * 100;
    this.updateProgress(`${stageName}...`, progressPercent);

    // Update step status to active
    this.updateStepStatus(stageIndex, 'active');

    // Create file visual when stage starts - V2 Enhanced 6-Stage: JS → HTML → CSS → Validation → Enhancement → Optimization
    const fileMapping = {
      1: { name: 'script.js', icon: 'code', stage: 'Stage 1' },
      2: { name: 'index.html', icon: 'file-text', stage: 'Stage 2' },
      3: { name: 'styles.css', icon: 'palette', stage: 'Stage 3' },
      4: { name: 'integration-report.md', icon: 'file-check', stage: 'Stage 4' },
      5: { name: 'enhancement-report.md', icon: 'sparkles', stage: 'Stage 5' },
      6: { name: 'README.md', icon: 'book-open', stage: 'Stage 6' }
    };

    const fileInfo = fileMapping[stageIndex];
    if (fileInfo) {
      this.createFileVisual(fileInfo.name, fileInfo.icon, fileInfo.stage);
    }

    // Add evaluation.md for stage 4
    if (stageIndex === 4) {
      setTimeout(() => {
        this.createFileVisual('evaluation.md', 'clipboard-check', 'Stage 4');
      }, 1000);
    }
  }

  /**
   * Handle stage completion from sequential generator
   */
  onStageComplete(stageName, stageIndex, totalStages) {
    console.log('🔧 GenerationExperience: Stage', stageIndex, 'completed:', stageName);
    const progressPercent = (stageIndex / totalStages) * 100;
    this.updateProgress(`${stageName} complete`, progressPercent);

    // Update step status to completed
    this.updateStepStatus(stageIndex, 'completed');

    // Mark file as complete
    console.log('🔧 GenerationExperience: Marking files complete for stage', stageIndex);
    this.markFileComplete(stageIndex);

    // Ensure file visual persists by adding a completion delay
    setTimeout(() => {
      console.log('🔧 GenerationExperience: Double-checking file completion for stage', stageIndex);
      this.ensureFileCompletion(stageIndex);
    }, 500);

    // Update preview at certain milestones - V2 Enhanced 6-Stage: JS → HTML → CSS → Validation → Enhancement → Optimization
    if (stageIndex === 1) {
      this.updatePreview('javascript');
    } else if (stageIndex === 2) {
      this.updatePreview('html');
    } else if (stageIndex === 3) {
      this.updatePreview('css');
    } else if (stageIndex === 4) {
      this.updatePreview('validation');
    } else if (stageIndex === 5) {
      this.updatePreview('enhancement');
    } else if (stageIndex === 6) {
      this.updatePreview('complete');
    }
  }

  /**
   * Handle generation completion from sequential generator
   */
  onGenerationComplete(files) {
    this.generatedFiles = files;
    this.updateProgress('Generation complete!', 100);

    // Mark all files as complete
    this.markAllFilesComplete();

    // Ensure all visual elements are complete before showing success
    setTimeout(() => {
      // Final check - make sure we're really done
      if (this.currentStep >= this.totalSteps) {
        this.showSuccess();
      }
    }, 1200); // Increased delay to ensure everything is finished
  }

  /**
   * Mark a file as complete based on stage
   */
  markFileComplete(stageIndex) {
    console.log('🔧 GenerationExperience: markFileComplete called for stage', stageIndex);
    const fileMapping = {
      1: 'script.js',
      2: 'index.html',
      3: 'styles.css',
      4: ['integration-report.md', 'evaluation.md'],
      5: 'enhancement-report.md',
      6: 'README.md'
    };

    const filenames = Array.isArray(fileMapping[stageIndex])
      ? fileMapping[stageIndex]
      : [fileMapping[stageIndex]];

    console.log('🔧 GenerationExperience: Looking for files to mark complete:', filenames);

    filenames.forEach(filename => {
      const fileElement = this.filesContainer?.querySelector(`[data-filename="${filename}"]`);
      if (fileElement) {
        console.log('🔧 GenerationExperience: Found file element for', filename, '- marking as complete');
        const statusElement = fileElement.querySelector('.generation-file-status');
        if (statusElement) {
          statusElement.textContent = 'Complete';
          statusElement.classList.add('complete');
        }
        fileElement.classList.add('complete');
      } else {
        console.warn('🔧 GenerationExperience: File element not found for', filename);
        console.log('🔧 GenerationExperience: Available files in container:',
          Array.from(this.filesContainer?.querySelectorAll('[data-filename]') || [])
            .map(el => el.getAttribute('data-filename')));
      }
    });
  }

  /**
   * Ensure file completion for a specific stage (creates file if missing)
   */
  ensureFileCompletion(stageIndex) {
    const fileMapping = {
      1: { name: 'script.js', icon: 'code', stage: 'Stage 1' },
      2: { name: 'index.html', icon: 'file-text', stage: 'Stage 2' },
      3: { name: 'styles.css', icon: 'palette', stage: 'Stage 3' },
      4: [
        { name: 'integration-report.md', icon: 'file-check', stage: 'Stage 4' },
        { name: 'evaluation.md', icon: 'clipboard-check', stage: 'Stage 4' }
      ],
      5: { name: 'enhancement-report.md', icon: 'sparkles', stage: 'Stage 5' },
      6: { name: 'README.md', icon: 'book-open', stage: 'Stage 6' }
    };

    const files = Array.isArray(fileMapping[stageIndex])
      ? fileMapping[stageIndex]
      : [fileMapping[stageIndex]];

    files.forEach(fileInfo => {
      if (!fileInfo) return;

      let fileElement = this.filesContainer?.querySelector(`[data-filename="${fileInfo.name}"]`);

      // Create file if it doesn't exist
      if (!fileElement) {
        console.log('🔧 GenerationExperience: File missing, creating:', fileInfo.name);
        this.createFileVisual(fileInfo.name, fileInfo.icon, fileInfo.stage);
        fileElement = this.filesContainer?.querySelector(`[data-filename="${fileInfo.name}"]`);
      }

      // Mark as complete
      if (fileElement) {
        console.log('🔧 GenerationExperience: Ensuring completion for:', fileInfo.name);
        fileElement.classList.remove('creating');
        fileElement.classList.add('complete');

        const statusElement = fileElement.querySelector('.generation-file-status');
        if (statusElement) {
          statusElement.textContent = 'Complete';
          statusElement.classList.add('complete');
        }
      }
    });
  }

  /**
   * Mark all files as complete
   */
  markAllFilesComplete() {
    console.log('🔧 GenerationExperience: Marking all files as complete');
    const fileElements = this.filesContainer?.querySelectorAll('.generation-file-item');
    console.log('🔧 GenerationExperience: Found', fileElements?.length || 0, 'files to mark complete');

    fileElements?.forEach(fileElement => {
      const filename = fileElement.getAttribute('data-filename');
      console.log('🔧 GenerationExperience: Marking complete:', filename);

      const statusElement = fileElement.querySelector('.generation-file-status');
      if (statusElement && !statusElement.classList.contains('complete')) {
        statusElement.textContent = 'Complete';
        statusElement.classList.add('complete');
      }
      fileElement.classList.remove('creating');
      fileElement.classList.add('complete');
    });
  }

  /**
   * Create visual representation of a file being created
   */
  createFileVisual(filename, icon = 'file', stage = '') {
    console.log('🔧 GenerationExperience: Creating file visual for', filename);
    if (!this.filesContainer) {
      console.error('🔧 GenerationExperience: Files container not found!');
      return;
    }

    // Check if file already exists
    const existingFile = this.filesContainer.querySelector(`[data-filename="${filename}"]`);
    if (existingFile) {
      console.log('🔧 GenerationExperience: File', filename, 'already exists, skipping');
      return;
    }

    const fileElement = document.createElement('div');
    fileElement.className = 'generation-file-item';
    fileElement.setAttribute('data-filename', filename);
    fileElement.innerHTML = `
      <i data-lucide="${icon}"></i>
      <div class="generation-file-info">
        <span class="generation-file-name">${filename}</span>
        ${stage ? `<span class="generation-file-stage">${stage}</span>` : ''}
      </div>
      <span class="generation-file-status">Creating...</span>
    `;

    this.filesContainer.appendChild(fileElement);
    console.log('🔧 GenerationExperience: File', filename, 'added to container. Total files:', this.filesContainer.children.length);

    // Initialize the icon
    if (typeof lucide !== 'undefined') {
      lucide.createIcons();
    }

    // Animate file creation
    setTimeout(() => {
      console.log('🔧 GenerationExperience: Starting creation animation for', filename);
      fileElement.classList.add('creating');
    }, 100);

    console.log('🔧 GenerationExperience: File', filename, 'visual created and will be managed by stage completion');
  }

  /**
   * Update progress bar and text
   */
  updateProgress(text, percentage) {
    if (this.progressText) {
      this.progressText.textContent = text;
    }
    
    if (this.progressFill) {
      this.progressFill.style.width = `${Math.min(percentage, 100)}%`;
    }
  }

  /**
   * Update the live preview
   */
  updatePreview(stage) {
    if (!this.previewIframe) return;

    let content = '';

    switch (stage) {
      case 'javascript':
        content = this.generatePreviewHTML('javascript');
        break;
      case 'css':
        content = this.generatePreviewHTML('styled');
        break;
      case 'html':
        content = this.generatePreviewHTML('complete');
        break;
      case 'complete':
        content = this.generatePreviewHTML('final');
        if (this.previewLoading) {
          this.previewLoading.style.display = 'none';
        }
        break;
    }

    if (content) {
      const blob = new Blob([content], { type: 'text/html' });
      const url = URL.createObjectURL(blob);
      this.previewIframe.src = url;

      // Clean up the blob URL after a delay
      setTimeout(() => URL.revokeObjectURL(url), 5000);
    }
  }

  /**
   * Generate preview HTML for different stages
   */
  generatePreviewHTML(stage) {
    switch (stage) {
      case 'javascript':
        return this.generateJavaScriptPreview();
      case 'styled':
        return this.generateStyledPreview();
      case 'complete':
        return this.generateCompletePreview();
      case 'final':
        return this.generateFinalPreview();
      default:
        return this.generateInitialPreview();
    }
  }

  /**
   * Generate initial preview
   */
  generateInitialPreview() {
    return `
      <!DOCTYPE html>
      <html lang="en">
      <head>
        <meta charset="UTF-8">
        <meta name="viewport" content="width=device-width, initial-scale=1.0">
        <title>OneShot AI - Generating...</title>
        <style>
          body {
            font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
            margin: 0;
            padding: 2rem;
            background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
            min-height: 100vh;
            display: flex;
            align-items: center;
            justify-content: center;
          }
          .preview-container {
            background: white;
            border-radius: 12px;
            padding: 2rem;
            box-shadow: 0 20px 40px rgba(0,0,0,0.1);
            text-align: center;
            max-width: 500px;
          }
          .loading-spinner {
            width: 40px;
            height: 40px;
            border: 4px solid #f3f3f3;
            border-top: 4px solid #667eea;
            border-radius: 50%;
            animation: spin 1s linear infinite;
            margin: 0 auto 1rem;
          }
          @keyframes spin {
            0% { transform: rotate(0deg); }
            100% { transform: rotate(360deg); }
          }
        </style>
      </head>
      <body>
        <div class="preview-container">
          <div class="loading-spinner"></div>
          <h1>🚀 OneShot AI</h1>
          <p>Initializing generation process...</p>
        </div>
      </body>
      </html>
    `;
  }

  /**
   * Get CSS for preview
   */
  getPreviewCSS() {
    return `
      <style>
        * { margin: 0; padding: 0; box-sizing: border-box; }
        body { 
          font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
          line-height: 1.6; 
          color: #333;
          background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
          min-height: 100vh;
        }
        .container { 
          max-width: 1200px; 
          margin: 0 auto; 
          padding: 2rem;
        }
        header { 
          text-align: center; 
          margin-bottom: 3rem;
          color: white;
        }
        header h1 { 
          font-size: 2.5rem; 
          margin-bottom: 0.5rem;
          font-weight: 300;
        }
        header p { 
          font-size: 1.2rem; 
          opacity: 0.9;
        }
        .feature-section { 
          background: white; 
          padding: 2rem; 
          border-radius: 12px;
          box-shadow: 0 10px 30px rgba(0,0,0,0.1);
        }
        .feature-section h2 { 
          margin-bottom: 2rem; 
          color: #333;
          text-align: center;
        }
        .features-grid { 
          display: grid; 
          grid-template-columns: repeat(auto-fit, minmax(250px, 1fr)); 
          gap: 1.5rem;
        }
        .feature-card { 
          padding: 1.5rem; 
          border: 1px solid #e2e8f0; 
          border-radius: 8px;
          transition: transform 0.2s ease;
        }
        .feature-card:hover { 
          transform: translateY(-2px);
          box-shadow: 0 4px 12px rgba(0,0,0,0.1);
        }
        .feature-card h3 { 
          color: #667eea; 
          margin-bottom: 0.5rem;
        }
        .demo-section {
          margin-top: 2rem;
          background: white;
          padding: 2rem;
          border-radius: 12px;
          box-shadow: 0 10px 30px rgba(0,0,0,0.1);
        }
        .demo-button {
          background: linear-gradient(135deg, #667eea, #764ba2);
          color: white;
          border: none;
          padding: 0.75rem 2rem;
          border-radius: 6px;
          cursor: pointer;
          font-size: 1rem;
          transition: transform 0.2s ease;
        }
        .demo-button:hover {
          transform: translateY(-1px);
        }
      </style>
    `;
  }

  /**
   * Get interactive elements for complete preview
   */
  getInteractiveElements() {
    return `
      <section class="demo-section">
        <h2>Interactive Demo</h2>
        <p>Click the button below to see the application in action:</p>
        <br>
        <button class="demo-button" onclick="showDemo()">Try Demo Feature</button>
        <div id="demo-result" style="margin-top: 1rem; padding: 1rem; background: #f8f9fa; border-radius: 6px; display: none;">
          <p>🎉 Demo feature activated! Your application is fully functional.</p>
        </div>
      </section>
    `;
  }

  /**
   * Get JavaScript for preview
   */
  getPreviewJS() {
    return `
      <script>
        function showDemo() {
          const result = document.getElementById('demo-result');
          result.style.display = 'block';
          result.style.animation = 'fadeIn 0.5s ease-out';
        }
      </script>
      <style>
        @keyframes fadeIn {
          from { opacity: 0; transform: translateY(10px); }
          to { opacity: 1; transform: translateY(0); }
        }
      </style>
    `;
  }

  /**
   * Simulate work being done with realistic timing
   */
  async simulateWork(duration) {
    return new Promise(resolve => {
      setTimeout(resolve, duration);
    });
  }

  /**
   * Show success state
   */
  showSuccess() {
    if (this.successElement) {
      this.successElement.classList.add('show');
      
      // Initialize icons in success element
      setTimeout(() => {
        if (typeof lucide !== 'undefined') {
          lucide.createIcons();
        }
      }, 100);
    }
  }

  /**
   * Set the generated files for the experience
   */
  setGeneratedFiles(files) {
    this.generatedFiles = files;
  }

  /**
   * Generate JavaScript stage preview
   */
  generateJavaScriptPreview() {
    return `
      <!DOCTYPE html>
      <html lang="en">
      <head>
        <meta charset="UTF-8">
        <meta name="viewport" content="width=device-width, initial-scale=1.0">
        <title>OneShot AI - JavaScript Generated</title>
        <style>
          body {
            font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
            margin: 0;
            padding: 2rem;
            background: #1a1a1a;
            color: white;
            min-height: 100vh;
          }
          .container {
            max-width: 800px;
            margin: 0 auto;
          }
          .header {
            text-align: center;
            margin-bottom: 2rem;
          }
          .status {
            color: #10b981;
            font-weight: bold;
            font-size: 1.1rem;
          }
          .feature-grid {
            display: grid;
            grid-template-columns: repeat(auto-fit, minmax(250px, 1fr));
            gap: 1rem;
            margin-bottom: 2rem;
          }
          .feature-card {
            background: #2a2a2a;
            padding: 1.5rem;
            border-radius: 8px;
            border: 1px solid #444;
          }
          .interactive-demo {
            background: #2a2a2a;
            padding: 2rem;
            border-radius: 8px;
            text-align: center;
          }
          .demo-button {
            background: #667eea;
            color: white;
            border: none;
            padding: 0.75rem 1.5rem;
            border-radius: 6px;
            cursor: pointer;
            margin: 0.5rem;
            transition: background 0.3s;
          }
          .demo-button:hover {
            background: #5a67d8;
          }
        </style>
      </head>
      <body>
        <div class="container">
          <div class="header">
            <h1>⚡ JavaScript Functionality Generated</h1>
            <p class="status">✅ Interactive features are now active</p>
          </div>

          <div class="feature-grid">
            <div class="feature-card">
              <h3>🎯 Event Handling</h3>
              <p>Click events, form submissions, and user interactions</p>
            </div>
            <div class="feature-card">
              <h3>📊 Data Management</h3>
              <p>State management and data processing logic</p>
            </div>
            <div class="feature-card">
              <h3>🔄 Dynamic Updates</h3>
              <p>Real-time content updates and DOM manipulation</p>
            </div>
            <div class="feature-card">
              <h3>🌐 API Integration</h3>
              <p>External service connections and data fetching</p>
            </div>
          </div>

          <div class="interactive-demo">
            <h3>Interactive Demo</h3>
            <p>JavaScript functionality is now working:</p>
            <button class="demo-button" onclick="this.textContent = 'Clicked! ✨'">Click Me</button>
            <button class="demo-button" onclick="this.style.background = '#10b981'">Change Color</button>
            <button class="demo-button" onclick="alert('JavaScript is working!')">Show Alert</button>
          </div>
        </div>
      </body>
      </html>
    `;
  }

  /**
   * Generate styled preview
   */
  generateStyledPreview() {
    return `
      <!DOCTYPE html>
      <html lang="en">
      <head>
        <meta charset="UTF-8">
        <meta name="viewport" content="width=device-width, initial-scale=1.0">
        <title>OneShot AI - Styled Application</title>
        <style>
          * { margin: 0; padding: 0; box-sizing: border-box; }
          body {
            font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
            line-height: 1.6;
            color: #333;
            background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
            min-height: 100vh;
          }
          .container {
            max-width: 1200px;
            margin: 0 auto;
            padding: 2rem;
          }
          .header {
            text-align: center;
            margin-bottom: 3rem;
            padding: 2rem;
            background: rgba(255, 255, 255, 0.95);
            border-radius: 12px;
            box-shadow: 0 20px 40px rgba(0,0,0,0.1);
            backdrop-filter: blur(10px);
          }
          .header h1 {
            font-size: 2.5rem;
            margin-bottom: 0.5rem;
            background: linear-gradient(135deg, #667eea, #764ba2);
            -webkit-background-clip: text;
            -webkit-text-fill-color: transparent;
          }
          .status {
            color: #10b981;
            font-weight: bold;
            font-size: 1.1rem;
          }
          .features-grid {
            display: grid;
            grid-template-columns: repeat(auto-fit, minmax(300px, 1fr));
            gap: 2rem;
          }
          .feature-card {
            background: rgba(255, 255, 255, 0.95);
            padding: 2rem;
            border-radius: 12px;
            box-shadow: 0 20px 40px rgba(0,0,0,0.1);
            backdrop-filter: blur(10px);
            transition: transform 0.3s ease;
          }
          .feature-card:hover {
            transform: translateY(-5px);
          }
          .feature-card h3 {
            color: #667eea;
            margin-bottom: 1rem;
            font-size: 1.3rem;
          }
        </style>
      </head>
      <body>
        <div class="container">
          <div class="header">
            <h1>🎨 CSS Styling Applied</h1>
            <p class="status">✅ Beautiful design is now active</p>
          </div>

          <div class="features-grid">
            <div class="feature-card">
              <h3>🌈 Modern Design</h3>
              <p>Beautiful gradients, shadows, and modern aesthetics</p>
            </div>
            <div class="feature-card">
              <h3>📱 Responsive Layout</h3>
              <p>Perfectly adapts to all screen sizes and devices</p>
            </div>
            <div class="feature-card">
              <h3>✨ Smooth Animations</h3>
              <p>Elegant transitions and hover effects</p>
            </div>
            <div class="feature-card">
              <h3>🎯 Professional UI</h3>
              <p>Clean, accessible, and user-friendly interface</p>
            </div>
          </div>
        </div>
      </body>
      </html>
    `;
  }

  /**
   * Generate complete preview
   */
  generateCompletePreview() {
    return this.getPreviewCSS() + this.getInteractiveElements();
  }

  /**
   * Generate final preview
   */
  generateFinalPreview() {
    return `
      <!DOCTYPE html>
      <html lang="en">
      <head>
        <meta charset="UTF-8">
        <meta name="viewport" content="width=device-width, initial-scale=1.0">
        <title>OneShot AI - Application Complete</title>
        <style>
          * { margin: 0; padding: 0; box-sizing: border-box; }
          body {
            font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
            line-height: 1.6;
            color: #333;
            background: linear-gradient(135deg, #10b981 0%, #059669 100%);
            min-height: 100vh;
            display: flex;
            align-items: center;
            justify-content: center;
          }
          .success-container {
            text-align: center;
            background: rgba(255, 255, 255, 0.95);
            padding: 3rem;
            border-radius: 20px;
            box-shadow: 0 30px 60px rgba(0,0,0,0.2);
            backdrop-filter: blur(10px);
            max-width: 600px;
          }
          .success-icon {
            font-size: 4rem;
            margin-bottom: 1rem;
          }
          .success-title {
            font-size: 2.5rem;
            margin-bottom: 1rem;
            background: linear-gradient(135deg, #10b981, #059669);
            -webkit-background-clip: text;
            -webkit-text-fill-color: transparent;
          }
          .success-subtitle {
            font-size: 1.2rem;
            color: #666;
            margin-bottom: 2rem;
          }
          .feature-list {
            text-align: left;
            margin: 2rem 0;
          }
          .feature-item {
            display: flex;
            align-items: center;
            margin: 1rem 0;
            font-size: 1.1rem;
          }
          .feature-item::before {
            content: '✅';
            margin-right: 1rem;
            font-size: 1.2rem;
          }
        </style>
      </head>
      <body>
        <div class="success-container">
          <div class="success-icon">🎉</div>
          <h1 class="success-title">Application Generated Successfully!</h1>
          <p class="success-subtitle">Your PRD has been transformed into a fully functional web application</p>

          <div class="feature-list">
            <div class="feature-item">Interactive JavaScript functionality</div>
            <div class="feature-item">Beautiful CSS styling and animations</div>
            <div class="feature-item">Semantic HTML structure</div>
            <div class="feature-item">Cross-reference validation complete</div>
            <div class="feature-item">Integration report generated</div>
            <div class="feature-item">Evaluation and recommendations ready</div>
          </div>
        </div>
      </body>
      </html>
    `;
  }
}

// Export for use in other modules
if (typeof module !== 'undefined' && module.exports) {
  module.exports = GenerationExperience;
} else {
  window.GenerationExperience = GenerationExperience;
}
