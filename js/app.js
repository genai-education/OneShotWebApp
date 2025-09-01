/**
 * OneShot AI - Main Application
 * Entry point and application orchestration
 */

import { UI_STATES, SUCCESS_MESSAGES, ERROR_MESSAGES } from './utils/constants.js';
import storage from './utils/storage.js';
import fileHandler from './modules/fileHandler.js';
import markdownParser from './modules/markdownParser.js';
import AIIntegration from './modules/aiIntegration.js';
import codeGenerator from './modules/codeGenerator.js';
import sequentialGenerator from './modules/sequentialGenerator.js';
import previewManager from './modules/previewManager.js';
import uiManager from './modules/uiManager.js';

// Create fresh instance of AIIntegration with enhanced response parsing
const aiIntegration = new AIIntegration();

/**
 * Main Application class
 */
class OneShotApp {
  constructor() {
    this.currentState = UI_STATES.INITIAL;
    this.currentProject = null;
    this.parsedContent = null;
    this.generatedFiles = {};
    this.isGenerating = false;
    this.generationExperience = null;

    // Initialize the application
    this.init().catch(error => {
      console.error('Initialization failed:', error);
    });
  }

  /**
   * Initialize the application
   */
  async init() {
    try {
      // Initialize Lucide icons
      if (window.lucide) {
        window.lucide.createIcons();
      }

      // Setup event listeners
      this.setupEventListeners();

      // Initialize modules
      await this.initializeModules();

      // Load last project if available
      await this.loadLastProject();

      // Set initial state
      this.setState(UI_STATES.INITIAL);

      console.log('OneShot AI initialized successfully');

    } catch (error) {
      console.error('Failed to initialize application:', error);
      this.showError('Failed to initialize application. Please refresh the page.');
    }
  }

  /**
   * Setup event listeners
   */
  setupEventListeners() {
    // Get started button
    const getStartedBtn = document.getElementById('get-started-btn');
    if (getStartedBtn) {
      getStartedBtn.addEventListener('click', (e) => {
        e.preventDefault();
        this.showAppInterface();
      });
    }

    // Demo button
    const demoBtn = document.getElementById('demo-btn');
    if (demoBtn) {
      demoBtn.addEventListener('click', (e) => {
        e.preventDefault();
        this.showDemo();
      });
    }

    // Settings button
    const settingsBtn = document.getElementById('settings-btn');
    if (settingsBtn) {
      settingsBtn.addEventListener('click', (e) => {
        e.preventDefault();
        this.showSettings();
      });
    }

    // New project button
    const newProjectBtn = document.getElementById('new-project-btn');
    if (newProjectBtn) {
      newProjectBtn.addEventListener('click', (e) => {
        e.preventDefault();
        this.createNewProject();
      });
    }

    // Generate button
    const generateBtn = document.getElementById('generate-btn');
    if (generateBtn) {
      generateBtn.addEventListener('click', (e) => {
        e.preventDefault();
        this.startGeneration();
      });
    }

    // Download project button
    const downloadBtn = document.getElementById('download-project-btn');
    if (downloadBtn) {
      downloadBtn.addEventListener('click', (e) => {
        e.preventDefault();
        this.downloadProject();
      });
    }

    // Save project button
    const saveBtn = document.getElementById('save-project-btn');
    if (saveBtn) {
      saveBtn.addEventListener('click', (e) => {
        e.preventDefault();
        this.saveProject();
      });
    }

    // Modal close buttons
    document.addEventListener('click', (e) => {
      if (e.target.classList.contains('modal-close') ||
          e.target.closest('.modal-close')) {
        const modal = e.target.closest('.modal');
        uiManager.closeModal(modal);
      }
    });

    // Keyboard shortcuts
    document.addEventListener('keydown', (e) => {
      this.handleKeyboardShortcuts(e);
    });

    // Window beforeunload
    window.addEventListener('beforeunload', (e) => {
      if (this.hasUnsavedChanges()) {
        e.preventDefault();
        e.returnValue = 'You have unsaved changes. Are you sure you want to leave?';
      }
    });
  }

  /**
   * Initialize modules
   */
  async initializeModules() {
    // Setup file handler callbacks
    fileHandler.setCallbacks({
      onFileSelected: (fileData) => {
        this.handleFileSelected(fileData);
      },
      onFileProcessed: (fileData) => {
        this.handleFileProcessed(fileData);
      },
      onError: (error) => {
        this.showError(error);
      },
      onProgress: (message, percent) => {
        this.showProgress(message, percent);
      }
    });

    // Setup code generator callbacks (legacy)
    codeGenerator.setCallbacks({
      onStepStart: (step, index, total) => {
        this.updateGenerationStep(step.name, index);
      },
      onStepComplete: (step, index, total) => {
        this.completeGenerationStep(index);
      },
      onStepError: (step, error, index, total) => {
        this.errorGenerationStep(index, error.message);
      },
      onProgress: (message, percent) => {
        uiManager.showProgress(message, percent);
      },
      onComplete: (files) => {
        this.generatedFiles = files;
        this.displayGeneratedFiles();
        previewManager.updatePreview(files['complete.html'] || files['index.html']);
      },
      onError: (error) => {
        this.showError(error.message);
      }
    });

    // Setup sequential generator callbacks
    sequentialGenerator.setCallbacks({
      onStageStart: (stageName, stageIndex, totalStages) => {
        console.log(`Starting ${stageName} (${stageIndex}/${totalStages})`);
        if (this.generationExperience) {
          this.generationExperience.onStageStart(stageName, stageIndex, totalStages);
        }
      },
      onStageComplete: (stageName, stageIndex, totalStages) => {
        console.log(`Completed ${stageName} (${stageIndex}/${totalStages})`);
        if (this.generationExperience) {
          this.generationExperience.onStageComplete(stageName, stageIndex, totalStages);
        }
        // Update project files in real-time
        this.updateProjectFilesForStage(stageIndex);
      },
      onStageError: (stageName, error, stageIndex, totalStages) => {
        console.error(`Error in ${stageName}:`, error);
        this.showError(`Error in ${stageName}: ${error.message}`);
      },
      onProgress: (message, percent) => {
        if (this.generationExperience) {
          this.generationExperience.updateProgress(message, percent);
        } else {
          uiManager.showProgress(message, percent);
        }
      },
      onComplete: (files) => {
        this.generatedFiles = files;

        // Notify generation experience of completion
        if (this.generationExperience) {
          this.generationExperience.onGenerationComplete(files);
        }

        // Update project files display
        this.displayGeneratedFiles();

        // Update preview with the main HTML file
        const htmlFile = files['index.html'] || files['complete.html'];
        if (htmlFile) {
          previewManager.updatePreview(htmlFile);
        }
      },
      onError: (error) => {
        this.showError(error.message);
      }
    });

    // Initialize AI integration
    await aiIntegration.init();

    // Initialize generation experience
    if (typeof GenerationExperience !== 'undefined') {
      this.generationExperience = new GenerationExperience();
      // Make it globally accessible for success button callbacks
      window.app = this;
    }
  }

  /**
   * Handle file selection
   * @param {Object} fileData - Selected file data
   */
  async handleFileSelected(fileData) {
    try {
      this.setState(UI_STATES.PARSING);
      
      // Parse the content
      this.parsedContent = markdownParser.parse(fileData.content);
      
      // Update UI with parsed content
      this.displayParsedContent(this.parsedContent);
      
      // Update state
      this.setState(UI_STATES.READY);
      
      this.showSuccess('PRD parsed successfully. Ready to generate application.');
      
    } catch (error) {
      console.error('Failed to parse file:', error);
      this.showError(ERROR_MESSAGES.PARSING_FAILED);
      this.setState(UI_STATES.ERROR);
    }
  }

  /**
   * Handle file processing completion
   * @param {Object} fileData - Processed file data
   */
  handleFileProcessed(fileData) {
    // File processing is complete
    console.log('File processed:', fileData.name);
  }

  /**
   * Display parsed content in UI
   * @param {Object} parsedContent - Parsed content data
   */
  displayParsedContent(parsedContent) {
    // Hide upload area
    const uploadArea = document.getElementById('upload-area');
    if (uploadArea) {
      uploadArea.style.display = 'none';
    }

    // Show PRD viewer
    const prdViewer = document.getElementById('prd-viewer');
    if (prdViewer) {
      prdViewer.style.display = 'flex';
      
      // Update outline
      const outlineNav = prdViewer.querySelector('.outline-nav');
      if (outlineNav) {
        outlineNav.innerHTML = markdownParser.generateTocHtml(parsedContent.outline);
      }
      
      // Update content
      const prdContent = document.getElementById('prd-content');
      if (prdContent) {
        prdContent.innerHTML = parsedContent.html;
      }
    }

    // Show preview panel
    const previewPanel = document.getElementById('preview-panel');
    if (previewPanel) {
      previewPanel.style.display = 'flex';
    }
  }

  /**
   * Start application generation
   */
  async startGeneration() {
    if (!this.parsedContent) {
      this.showError('No PRD content available. Please upload a file first.');
      return;
    }

    if (!aiIntegration.hasApiKey()) {
      const confirmed = await uiManager.showConfirmation(
        'No OpenAI API key configured. Would you like to run a demo generation with mock data?',
        'Demo Mode'
      );

      if (!confirmed) {
        this.showError('OpenAI API key required. Please configure it in settings.');
        this.showSettings();
        return;
      }

      // Run demo generation with spectacular experience
      await this.runSpectacularDemoGeneration();
      return;
    }

    try {
      this.setState(UI_STATES.GENERATING);
      this.isGenerating = true;

      // Start the spectacular generation experience
      if (this.generationExperience) {
        await this.generationExperience.start({
          prdContent: this.parsedContent.content,
          userPrompt: this.getUserPrompt(),
          features: this.parsedContent.features,
          metadata: this.parsedContent.metadata
        });
      } else {
        // Fallback to old method
        this.showGenerationProgress();
      }

      // Initialize sequential generator context
      sequentialGenerator.initializeContext({
        prdContent: this.parsedContent.content,
        userPrompt: this.getUserPrompt(),
        features: this.parsedContent.features,
        metadata: this.parsedContent.metadata
      });

      // Generate application using sequential generator
      await sequentialGenerator.generateApplication();

      // Update state only after generation is complete
      this.setState(UI_STATES.PREVIEW);

      // Success message will be shown by the generation experience
      // this.showSuccess(SUCCESS_MESSAGES.GENERATION_COMPLETE);

    } catch (error) {
      console.error('Generation failed:', error);
      this.showError(error.message || ERROR_MESSAGES.GENERATION_FAILED);
      this.setState(UI_STATES.ERROR);
    } finally {
      this.isGenerating = false;
      if (!this.generationExperience) {
        this.hideGenerationProgress();
      }
    }
  }

  /**
   * Update project files for a specific stage (V2 Enhanced 6-Stage)
   */
  updateProjectFilesForStage(stageIndex) {
    if (!this.generatedFiles) return;

    const stageFiles = {
      1: ['script.js'],
      2: ['index.html'],
      3: ['styles.css'],
      4: ['integration-report.md', 'evaluation.md'],
      5: ['enhancement-report.md'],
      6: ['README.md']
    };

    const filesToShow = stageFiles[stageIndex] || [];

    // Update the file tree to show only completed files
    this.displayGeneratedFilesPartial(filesToShow);
  }

  /**
   * Display generated files in file tree (partial for real-time updates)
   */
  displayGeneratedFilesPartial(newFiles) {
    const fileTree = document.getElementById('file-tree');
    if (!fileTree) return;

    // Add new files to existing tree
    newFiles.forEach(filename => {
      if (this.generatedFiles[filename] && !fileTree.querySelector(`[data-filename="${filename}"]`)) {
        const fileElement = document.createElement('div');
        fileElement.className = 'file-tree-item';
        fileElement.setAttribute('data-filename', filename);
        fileElement.innerHTML = `
          <i class="file-tree-icon" data-lucide="file"></i>
          <span class="file-tree-name">${filename}</span>
          <div class="file-tree-actions">
            <button class="file-tree-action" data-action="view" title="View file">
              <i data-lucide="eye"></i>
            </button>
            <button class="file-tree-action" data-action="download" title="Download file">
              <i data-lucide="download"></i>
            </button>
          </div>
        `;

        fileTree.appendChild(fileElement);

        // Animate the new file appearance
        setTimeout(() => {
          fileElement.classList.add('file-added');
        }, 100);
      }
    });

    // Initialize Lucide icons
    if (window.lucide) {
      window.lucide.createIcons();
    }

    // Add event listeners for new file actions
    this.setupFileTreeActions();
  }

  /**
   * Display generated files in file tree
   */
  displayGeneratedFiles() {
    const fileTree = document.getElementById('file-tree');
    if (!fileTree) return;

    let html = '';

    // Add original PRD file first if available
    if (this.parsedContent && this.parsedContent.filename) {
      html += `
        <div class="file-tree-item" data-filename="${this.parsedContent.filename}">
          <i class="file-tree-icon" data-lucide="file-text"></i>
          <span class="file-tree-name">${this.parsedContent.filename}</span>
          <div class="file-tree-actions">
            <button class="file-tree-action" data-action="view" title="View file">
              <i data-lucide="eye"></i>
            </button>
            <button class="file-tree-action" data-action="download" title="Download file">
              <i data-lucide="download"></i>
            </button>
          </div>
        </div>
      `;
    }

    // Add generated files
    Object.entries(this.generatedFiles).forEach(([filename, content]) => {
      html += `
        <div class="file-tree-item" data-filename="${filename}">
          <i class="file-tree-icon" data-lucide="file"></i>
          <span class="file-tree-name">${filename}</span>
          <div class="file-tree-actions">
            <button class="file-tree-action" data-action="view" title="View file">
              <i data-lucide="eye"></i>
            </button>
            <button class="file-tree-action" data-action="download" title="Download file">
              <i data-lucide="download"></i>
            </button>
          </div>
        </div>
      `;
    });

    fileTree.innerHTML = html;
    
    // Re-initialize Lucide icons
    if (window.lucide) {
      window.lucide.createIcons();
    }
    
    // Setup file tree actions
    this.setupFileTreeActions();

    // Enable project actions
    const downloadBtn = document.getElementById('download-project-btn');
    const saveBtn = document.getElementById('save-project-btn');
    if (downloadBtn) downloadBtn.disabled = false;
    if (saveBtn) saveBtn.disabled = false;
  }

  /**
   * Setup file tree action event listeners
   */
  setupFileTreeActions() {
    const fileTree = document.getElementById('file-tree');
    if (!fileTree) return;

    // Remove existing listeners to prevent duplicates
    const existingHandler = fileTree._fileActionHandler;
    if (existingHandler) {
      fileTree.removeEventListener('click', existingHandler);
    }

    // Create new handler
    const handler = (e) => {
      const action = e.target.closest('[data-action]');
      if (action) {
        const filename = action.closest('.file-tree-item').dataset.filename;
        this.handleFileAction(action.dataset.action, filename);
      }
    };

    // Store handler reference and add listener
    fileTree._fileActionHandler = handler;
    fileTree.addEventListener('click', handler);
  }

  /**
   * Handle file tree actions
   * @param {string} action - Action to perform
   * @param {string} filename - Target filename
   */
  handleFileAction(action, filename) {
    switch (action) {
      case 'view':
        this.openFileViewer(filename);
        break;
      case 'download':
        this.downloadFile(filename);
        break;
    }
  }

  /**
   * Open file viewer modal
   * @param {string} selectedFilename - Initially selected file
   */
  openFileViewer(selectedFilename = null) {
    const modal = document.getElementById('file-viewer-modal');
    if (!modal) return;

    // Populate file tree
    this.populateFileViewerTree();

    // Show modal
    uiManager.showModal(modal);

    // Select initial file if provided
    if (selectedFilename) {
      setTimeout(() => {
        this.selectFileInViewer(selectedFilename);
      }, 100);
    }

    // Setup event listeners
    this.setupFileViewerListeners();
  }

  /**
   * View file in code editor modal
   * @param {string} filename - Filename
   * @param {string} content - File content
   */
  viewFile(filename, content) {
    const modal = document.getElementById('code-editor-modal');
    if (!modal) {
      console.error('Code editor modal not found');
      return;
    }

    // Update modal title
    const title = modal.querySelector('#editor-title');
    if (title) {
      title.textContent = `Code Editor - ${filename}`;
    }

    // Update code editor content
    const codeEditor = modal.querySelector('#code-editor');
    if (codeEditor) {
      // Create a simple textarea-based editor for now
      codeEditor.innerHTML = `
        <textarea class="code-textarea" style="width: 100%; height: 400px; font-family: monospace; padding: 1rem; border: 1px solid #d1d5db; border-radius: 0.375rem;">${content}</textarea>
      `;
    }

    // Show modal
    uiManager.showModal(modal);

    // Setup save functionality
    const saveBtn = modal.querySelector('#save-code-btn');
    if (saveBtn) {
      saveBtn.onclick = () => {
        const textarea = modal.querySelector('.code-textarea');
        if (textarea) {
          this.generatedFiles[filename] = textarea.value;
          this.showSuccess('File saved successfully');

          // Update preview if it's the main HTML file
          if (filename === 'complete.html' || filename === 'index.html') {
            previewManager.updatePreview(textarea.value);
          }
        }
      };
    }
  }

  /**
   * Download individual file
   * @param {string} filename - Filename
   */
  downloadFile(filename) {
    let content = '';

    // Get file content
    if (this.parsedContent && this.parsedContent.filename === filename) {
      content = this.parsedContent.content;
    } else if (this.generatedFiles[filename]) {
      content = this.generatedFiles[filename];
    } else {
      this.showError('File not found');
      return;
    }

    const blob = new Blob([content], { type: 'text/plain' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = filename;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  }

  /**
   * Populate file viewer tree
   */
  populateFileViewerTree() {
    const tree = document.getElementById('file-viewer-tree');
    if (!tree) return;

    let html = '';

    // Add original PRD file if available
    if (this.parsedContent && this.parsedContent.filename) {
      html += `
        <div class="file-viewer-tree-item" data-filename="${this.parsedContent.filename}">
          <i data-lucide="file-text"></i>
          <span>${this.parsedContent.filename}</span>
        </div>
      `;
    }

    // Add generated files
    Object.keys(this.generatedFiles).forEach(filename => {
      const icon = this.getFileIcon(filename);
      html += `
        <div class="file-viewer-tree-item" data-filename="${filename}">
          <i data-lucide="${icon}"></i>
          <span>${filename}</span>
        </div>
      `;
    });

    tree.innerHTML = html;

    // Initialize icons
    if (window.lucide) {
      window.lucide.createIcons();
    }
  }

  /**
   * Get appropriate icon for file type
   */
  getFileIcon(filename) {
    const extension = filename.split('.').pop().toLowerCase();
    const iconMap = {
      'html': 'code',
      'css': 'palette',
      'js': 'code-2',
      'md': 'file-text',
      'txt': 'file-text',
      'json': 'braces'
    };
    return iconMap[extension] || 'file';
  }

  /**
   * Setup file viewer event listeners
   */
  setupFileViewerListeners() {
    const tree = document.getElementById('file-viewer-tree');
    const downloadBtn = document.getElementById('download-current-file-btn');

    // Remove existing listeners
    if (tree && tree._fileViewerHandler) {
      tree.removeEventListener('click', tree._fileViewerHandler);
    }
    if (downloadBtn && downloadBtn._downloadHandler) {
      downloadBtn.removeEventListener('click', downloadBtn._downloadHandler);
    }

    // File selection
    if (tree) {
      const handler = (e) => {
        const item = e.target.closest('.file-viewer-tree-item');
        if (item) {
          const filename = item.dataset.filename;
          this.selectFileInViewer(filename);
        }
      };
      tree._fileViewerHandler = handler;
      tree.addEventListener('click', handler);
    }

    // Download current file
    if (downloadBtn) {
      const handler = () => {
        const activeItem = tree?.querySelector('.file-viewer-tree-item.active');
        if (activeItem) {
          const filename = activeItem.dataset.filename;
          this.downloadFile(filename);
        }
      };
      downloadBtn._downloadHandler = handler;
      downloadBtn.addEventListener('click', handler);
    }
  }

  /**
   * Select and display file in viewer
   */
  selectFileInViewer(filename) {
    const tree = document.getElementById('file-viewer-tree');
    const filenameSpan = document.getElementById('file-viewer-filename');
    const fileIcon = document.getElementById('file-viewer-icon');
    const sizeSpan = document.getElementById('file-viewer-size');
    const typeSpan = document.getElementById('file-viewer-type');
    const contentDiv = document.getElementById('file-viewer-content');
    const loadingDiv = document.getElementById('file-viewer-loading');

    // Update active state in tree
    tree?.querySelectorAll('.file-viewer-tree-item').forEach(item => {
      item.classList.toggle('active', item.dataset.filename === filename);
    });

    // Get file content
    let content = '';

    if (this.parsedContent && this.parsedContent.filename === filename) {
      content = this.parsedContent.content;
    } else if (this.generatedFiles[filename]) {
      content = this.generatedFiles[filename];
    } else {
      this.showError('File not found');
      return;
    }

    // Update header info
    if (filenameSpan) filenameSpan.textContent = filename;
    if (fileIcon) {
      fileIcon.setAttribute('data-lucide', this.getFileIcon(filename));
      if (window.lucide) window.lucide.createIcons();
    }
    if (sizeSpan) sizeSpan.textContent = `${(content.length / 1024).toFixed(1)} KB`;
    if (typeSpan) {
      const extension = filename.split('.').pop().toUpperCase();
      typeSpan.textContent = `${extension} File`;
    }

    // Show loading
    if (loadingDiv) loadingDiv.style.display = 'flex';
    if (contentDiv) contentDiv.innerHTML = '';

    // Render content with delay for smooth UX
    setTimeout(() => {
      this.renderFileContent(filename, content, contentDiv);
      if (loadingDiv) loadingDiv.style.display = 'none';
    }, 200);
  }

  /**
   * Render file content with appropriate syntax highlighting
   */
  renderFileContent(filename, content, container) {
    if (!container) return;

    const extension = filename.split('.').pop().toLowerCase();

    if (extension === 'md') {
      // Render Markdown
      if (typeof marked !== 'undefined') {
        const html = marked.parse(content);
        container.innerHTML = `<div class="file-viewer-markdown">${html}</div>`;
      } else {
        container.innerHTML = `<pre><code>${this.escapeHtml(content)}</code></pre>`;
      }
    } else {
      // Render with syntax highlighting
      const languageMap = {
        'html': 'html',
        'css': 'css',
        'js': 'javascript',
        'json': 'json',
        'txt': 'text'
      };

      const language = languageMap[extension] || 'text';
      const escapedContent = this.escapeHtml(content);

      container.innerHTML = `<pre><code class="language-${language}">${escapedContent}</code></pre>`;

      // Apply syntax highlighting
      if (typeof Prism !== 'undefined') {
        Prism.highlightAllUnder(container);
      }
    }
  }

  /**
   * Escape HTML characters
   */
  escapeHtml(text) {
    const div = document.createElement('div');
    div.textContent = text;
    return div.innerHTML;
  }

  /**
   * Show app interface
   */
  showAppInterface() {
    const heroSection = document.querySelector('.hero');
    const appInterface = document.getElementById('app-interface');

    if (heroSection) heroSection.style.display = 'none';
    if (appInterface) {
      appInterface.style.display = 'block';
      // Ensure the layout is properly displayed
      const appLayout = appInterface.querySelector('.app-layout');
      if (appLayout) {
        appLayout.style.display = 'grid';
      }
    }
  }

  /**
   * Show demo
   */
  async showDemo() {
    try {
      // Load the sample PRD
      const response = await fetch('sample-prd.md');
      const content = await response.text();

      // Create a mock file object
      const mockFile = {
        name: 'sample-prd.md',
        size: content.length,
        type: 'text/markdown',
        lastModified: Date.now(),
        content: content
      };

      // Show app interface
      this.showAppInterface();

      // Process the demo file
      await this.handleFileSelected({
        name: mockFile.name,
        size: mockFile.size,
        type: mockFile.type,
        lastModified: mockFile.lastModified,
        extension: '.md',
        content: content,
        processedAt: new Date().toISOString()
      });

      this.showSuccess('Demo PRD loaded! You can now explore the interface or try generating with an API key.');

    } catch (error) {
      console.error('Failed to load demo:', error);
      this.showError('Failed to load demo. Please try uploading a file manually.');
    }
  }

  /**
   * Show settings modal
   */
  async showSettings() {
    const modal = document.getElementById('settings-modal');
    if (modal) {
      await this.populateSettingsModal();
      uiManager.showModal(modal);
    }
  }

  /**
   * Generate model options for the settings modal
   */
  generateModelOptions() {
    const availableModels = aiIntegration.getAvailableModels();
    const currentModel = aiIntegration.getModel();

    return availableModels.map(model => {
      const isSelected = currentModel === model.id ? 'selected' : '';
      const badge = model.id === 'gpt-5' ? ' (Latest)' : '';
      return `<option value="${model.id}" ${isSelected} title="${model.description}">${model.name}${badge}</option>`;
    }).join('');
  }

  /**
   * Update model selection UI when user changes model
   */
  updateModelSelectionUI(selectedModel) {
    const modalBody = document.querySelector('#settings-modal .modal-body');
    if (!modalBody) return;

    // Update label badge
    const label = modalBody.querySelector('label[for="ai-model-select"]');
    if (label) {
      const existingBadge = label.querySelector('.gpt5-badge');
      if (existingBadge) {
        existingBadge.remove();
      }

      if (selectedModel === 'gpt-5') {
        label.innerHTML += '<span class="gpt5-badge">Latest</span>';
      }
    }

    // Update indicator
    const existingIndicator = modalBody.querySelector('.model-selection-indicator');
    if (existingIndicator) {
      existingIndicator.remove();
    }

    if (selectedModel === 'gpt-5') {
      const formGroup = modalBody.querySelector('#ai-model-select').closest('.form-group');
      const indicator = document.createElement('div');
      indicator.className = 'model-selection-indicator';
      indicator.textContent = 'Using the latest GPT-5 model for superior results';
      formGroup.appendChild(indicator);
    }
  }

  /**
   * Populate settings modal
   */
  async populateSettingsModal() {
    const modalBody = document.querySelector('#settings-modal .modal-body');
    if (!modalBody) return;

    const settings = storage.getSettings();
    const hasApiKey = aiIntegration.hasApiKey();

    // Get the current API key for display (but don't show the full key for security)
    let currentApiKeyDisplay = '';
    if (hasApiKey) {
      const currentApiKey = aiIntegration.getApiKey();
      if (currentApiKey && currentApiKey.length > 10) {
        currentApiKeyDisplay = currentApiKey.substring(0, 7) + '••••••••••••••••';
      }
    }

    console.log('🔐 Settings Modal - API Key Status:', {
      hasApiKey,
      currentApiKeyLength: hasApiKey ? aiIntegration.getApiKey()?.length : 0,
      displayValue: currentApiKeyDisplay
    });

    modalBody.innerHTML = `
      <div class="form-group">
        <label class="form-label" for="api-key-input">OpenAI API Key</label>
        <input type="password" id="api-key-input" class="form-input"
               placeholder="${hasApiKey ? 'Current: ' + currentApiKeyDisplay : 'Enter your OpenAI API key (starts with sk-)'}"
               value="">
        <div class="form-help">
          Your API key is encrypted and stored locally. It never leaves your device except for API calls to OpenAI.
          ${hasApiKey ? '<br><strong>Current status:</strong> ✅ API key is configured and stored.' : '<br><strong>Current status:</strong> ❌ No API key configured.'}
        </div>
        <div id="api-key-validation" class="form-validation" style="display: none;"></div>
      </div>
      
      <div class="form-group">
        <label class="form-label" for="ai-model-select">
          AI Model
          ${aiIntegration.getModel() === 'gpt-5' ? '<span class="gpt5-badge">Latest</span>' : ''}
        </label>
        <select id="ai-model-select" class="form-select">
          ${this.generateModelOptions()}
        </select>
        <div class="form-help">
          Choose the AI model for code generation. GPT-5 offers the most advanced capabilities.
        </div>
        ${aiIntegration.getModel() === 'gpt-5' ? '<div class="model-selection-indicator">Using the latest GPT-5 model for superior results</div>' : ''}
      </div>
      
      <div class="form-group">
        <label class="form-label">
          <input type="checkbox" ${settings.autoSave ? 'checked' : ''}> Auto-save projects
        </label>
      </div>
      
      <div class="form-group">
        <button class="btn btn-primary" id="save-settings-btn">Save Settings</button>
        <button class="btn btn-outline" id="test-connection-btn">Test API Connection</button>
        <button class="btn btn-secondary" id="save-without-validation-btn" style="display: none;">Save Without Validation</button>
      </div>

      <div class="form-group">
        <div class="form-help">
          <strong>💡 Tips:</strong>
          <ul style="margin: 0.5rem 0; padding-left: 1.5rem;">
            <li>Test your API key before saving to ensure it works</li>
            <li>If testing fails due to network issues, you can save without validation</li>
            <li>Your API key is stored securely and encrypted in your browser</li>
          </ul>
        </div>
      </div>
    `;
    
    // Add event listeners
    const saveBtn = modalBody.querySelector('#save-settings-btn');
    const testBtn = modalBody.querySelector('#test-connection-btn');
    const saveWithoutValidationBtn = modalBody.querySelector('#save-without-validation-btn');
    const modelSelect = modalBody.querySelector('#ai-model-select');
    const apiKeyInput = modalBody.querySelector('#api-key-input');

    if (saveBtn) {
      saveBtn.addEventListener('click', () => this.saveSettings(true)); // true = validate
    }

    if (saveWithoutValidationBtn) {
      saveWithoutValidationBtn.addEventListener('click', () => this.saveSettings(false)); // false = skip validation
    }

    if (testBtn) {
      testBtn.addEventListener('click', () => this.testApiConnection());
    }

    if (modelSelect) {
      modelSelect.addEventListener('change', (e) => {
        this.updateModelSelectionUI(e.target.value);
      });
    }

    // Add real-time API key validation
    if (apiKeyInput) {
      apiKeyInput.addEventListener('input', (e) => {
        this.validateApiKeyInput(e.target.value);
      });
    }
  }

  /**
   * Save settings
   * @param {boolean} validateApiKey - Whether to validate API key before saving
   */
  async saveSettings(validateApiKey = true) {
    try {
      const apiKeyInput = document.getElementById('api-key-input');
      const modelSelect = document.getElementById('ai-model-select');
      const saveWithoutValidationBtn = document.getElementById('save-without-validation-btn');

      // Handle API key saving
      if (apiKeyInput && apiKeyInput.value.trim()) {
        const newApiKey = apiKeyInput.value.trim();

        console.log('💾 Saving new API key...');

        if (validateApiKey) {
          // Validate the API key before saving
          console.log('🧪 Validating API key before saving...');
          const testResult = await aiIntegration.testApiKey(newApiKey);

          if (!testResult.valid) {
            this.showError(`Cannot save invalid API key: ${testResult.error}`);

            // Show the "Save Without Validation" button
            if (saveWithoutValidationBtn) {
              saveWithoutValidationBtn.style.display = 'inline-block';
            }
            return;
          }

          console.log('✅ API key validation successful');
        } else {
          console.log('⚠️ Saving API key without validation (user choice)');
        }

        // Save the API key
        await aiIntegration.setApiKey(newApiKey);
        console.log('✅ API key saved successfully');
      }

      // Handle model selection
      if (modelSelect) {
        aiIntegration.setModel(modelSelect.value);
        console.log('✅ Model preference saved');
      }

      const message = validateApiKey ? 'Settings saved successfully' : 'Settings saved (API key not validated)';
      this.showSuccess(message);
      this.closeModal(document.getElementById('settings-modal'));

    } catch (error) {
      console.error('Failed to save settings:', error);
      this.showError('Failed to save settings: ' + error.message);
    }
  }

  /**
   * Validate API key input in real-time
   * @param {string} apiKey - API key to validate
   */
  validateApiKeyInput(apiKey) {
    const validationDiv = document.getElementById('api-key-validation');
    const saveWithoutValidationBtn = document.getElementById('save-without-validation-btn');

    if (!validationDiv) return;

    if (!apiKey || apiKey.length === 0) {
      validationDiv.style.display = 'none';
      if (saveWithoutValidationBtn) {
        saveWithoutValidationBtn.style.display = 'none';
      }
      return;
    }

    validationDiv.style.display = 'block';

    if (!apiKey.startsWith('sk-')) {
      validationDiv.innerHTML = '<span style="color: #ef4444;">⚠️ API key should start with "sk-"</span>';
      validationDiv.className = 'form-validation error';
    } else if (apiKey.length < 20) {
      validationDiv.innerHTML = '<span style="color: #f59e0b;">⚠️ API key seems too short</span>';
      validationDiv.className = 'form-validation warning';
    } else {
      validationDiv.innerHTML = '<span style="color: #10b981;">✓ API key format looks correct</span>';
      validationDiv.className = 'form-validation success';
    }
  }

  /**
   * Test API connection
   */
  async testApiConnection() {
    try {
      const testBtn = document.getElementById('test-connection-btn');
      const apiKeyInput = document.getElementById('api-key-input');
      const modelSelect = document.getElementById('ai-model-select');

      if (testBtn) {
        testBtn.disabled = true;
        testBtn.textContent = 'Testing...';
      }

      // Get the API key from input or current stored key
      let apiKeyToTest = null;
      if (apiKeyInput && apiKeyInput.value.trim()) {
        apiKeyToTest = apiKeyInput.value.trim();
      } else if (aiIntegration.hasApiKey()) {
        apiKeyToTest = aiIntegration.getApiKey();
      }

      if (!apiKeyToTest) {
        this.showError('Please enter an API key to test');
        return;
      }

      // Get the selected model from the dropdown
      const selectedModel = modelSelect ? modelSelect.value : aiIntegration.getModel();

      console.log('🧪 Testing API key with model:', selectedModel);

      // Test the API key with the selected model
      const testResult = await aiIntegration.testApiKey(apiKeyToTest, selectedModel);

      if (testResult.valid) {
        this.showSuccess(`✅ API key is valid! Successfully tested with ${testResult.model || selectedModel}`);
        console.log('✅ API key validation successful with model:', testResult.model || selectedModel);
      } else {
        this.showError(`❌ API key test failed: ${testResult.error}`);
        console.error('❌ API key validation failed:', testResult.error);
      }

    } catch (error) {
      console.error('Connection test failed:', error);
      this.showError('Connection test failed: ' + error.message);
    } finally {
      const testBtn = document.getElementById('test-connection-btn');
      if (testBtn) {
        testBtn.disabled = false;
        testBtn.textContent = 'Test API Connection';
      }
    }
  }

  // Additional methods would continue here...
  // Due to length constraints, I'll continue with the remaining methods in the next part

  /**
   * Set application state
   * @param {string} state - New state
   */
  setState(state) {
    this.currentState = state;
    document.body.setAttribute('data-state', state);
  }

  /**
   * Show modal
   * @param {HTMLElement} modal - Modal element
   */
  showModal(modal) {
    if (modal) {
      modal.classList.add('active');
      modal.setAttribute('aria-hidden', 'false');
    }
  }

  /**
   * Close modal
   * @param {HTMLElement} modal - Modal element
   */
  closeModal(modal) {
    if (modal) {
      modal.classList.remove('active');
      modal.setAttribute('aria-hidden', 'true');
    }
  }

  /**
   * Show success message
   * @param {string} message - Success message
   */
  showSuccess(message) {
    this.showToast(message, 'success');
  }

  /**
   * Show error message
   * @param {string} message - Error message
   */
  showError(message) {
    this.showToast(message, 'error');
  }

  /**
   * Show info message
   * @param {string} message - Info message
   */
  showInfo(message) {
    this.showToast(message, 'info');
  }

  /**
   * Show toast notification
   * @param {string} message - Message to show
   * @param {string} type - Toast type
   */
  showToast(message, type = 'info') {
    if (window.uiManager && uiManager.showToast) {
      uiManager.showToast(message, type);
    } else {
      // Fallback for when UI manager is not available
      console.log(`${type.toUpperCase()}: ${message}`);

      // Create a simple fallback toast
      const toast = document.createElement('div');
      toast.style.cssText = `
        position: fixed;
        top: 20px;
        right: 20px;
        background: ${type === 'error' ? '#ef4444' : type === 'success' ? '#10b981' : '#3b82f6'};
        color: white;
        padding: 12px 16px;
        border-radius: 6px;
        box-shadow: 0 4px 12px rgba(0,0,0,0.15);
        z-index: 10000;
        font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
        font-size: 14px;
        max-width: 300px;
        word-wrap: break-word;
      `;
      toast.textContent = message;
      document.body.appendChild(toast);

      setTimeout(() => {
        if (toast.parentNode) {
          toast.parentNode.removeChild(toast);
        }
      }, 5000);
    }
  }

  /**
   * Show generation progress UI
   */
  showGenerationProgress() {
    const workspace = document.querySelector('.workspace');
    const prdViewer = document.getElementById('prd-viewer');
    const progressContainer = document.getElementById('generation-progress');

    if (prdViewer) prdViewer.style.display = 'none';
    if (progressContainer) progressContainer.style.display = 'flex';
  }

  /**
   * Hide generation progress UI
   */
  hideGenerationProgress() {
    const progressContainer = document.getElementById('generation-progress');
    if (progressContainer) progressContainer.style.display = 'none';
  }

  /**
   * Update generation step
   * @param {string} name - Step name
   * @param {number} index - Step index
   */
  updateGenerationStep(name, index) {
    const progressSteps = document.getElementById('progress-steps');
    if (!progressSteps) return;

    // Create step elements if they don't exist
    if (progressSteps.children.length === 0) {
      this.createProgressSteps();
    }

    // Update current step
    const steps = progressSteps.querySelectorAll('.progress-step');
    steps.forEach((step, i) => {
      step.classList.remove('active', 'completed', 'error');
      if (i < index) {
        step.classList.add('completed');
      } else if (i === index) {
        step.classList.add('active');
      }
    });

    // Log progress
    this.logProgress(`Starting: ${name}`, 'info');
  }

  /**
   * Complete generation step
   * @param {number} index - Step index
   */
  completeGenerationStep(index) {
    const progressSteps = document.getElementById('progress-steps');
    if (!progressSteps) return;

    const steps = progressSteps.querySelectorAll('.progress-step');
    if (steps[index]) {
      steps[index].classList.remove('active');
      steps[index].classList.add('completed');
    }

    this.logProgress(`Completed step ${index + 1}`, 'success');
  }

  /**
   * Mark generation step as error
   * @param {number} index - Step index
   * @param {string} error - Error message
   */
  errorGenerationStep(index, error) {
    const progressSteps = document.getElementById('progress-steps');
    if (!progressSteps) return;

    const steps = progressSteps.querySelectorAll('.progress-step');
    if (steps[index]) {
      steps[index].classList.remove('active');
      steps[index].classList.add('error');
    }

    this.logProgress(`Error in step ${index + 1}: ${error}`, 'error');
  }

  /**
   * Create progress steps UI
   */
  createProgressSteps() {
    const progressSteps = document.getElementById('progress-steps');
    if (!progressSteps) return;

    const steps = [
      'Parsing PRD',
      'Analyzing Requirements',
      'Enhanced JavaScript Generation',
      'Production-Ready HTML Structure',
      'Professional CSS Design System',
      'Enhanced Quality Validation',
      'Quality Enhancement',
      'Production Optimization',
      'Finalizing Application'
    ];

    progressSteps.innerHTML = steps.map((step, index) => `
      <div class="progress-step" data-step="${index}">
        <div class="progress-step-icon">${index + 1}</div>
        <div class="progress-step-text">${step}</div>
      </div>
    `).join('');
  }

  /**
   * Log progress message
   * @param {string} message - Log message
   * @param {string} type - Log type
   */
  logProgress(message, type = 'info') {
    const progressLog = document.getElementById('progress-log');
    if (!progressLog) return;

    const timestamp = new Date().toLocaleTimeString();
    const logEntry = document.createElement('div');
    logEntry.className = `log-entry ${type}`;
    logEntry.innerHTML = `
      <span class="log-timestamp">[${timestamp}]</span>
      <span class="log-message">${message}</span>
    `;

    progressLog.appendChild(logEntry);
    progressLog.scrollTop = progressLog.scrollHeight;
  }

  /**
   * Show progress with message and percentage
   * @param {string} message - Progress message
   * @param {number} percent - Progress percentage
   */
  showProgress(message, percent) {
    uiManager.showProgress(message, percent);
  }

  /**
   * Get user prompt from UI
   * @returns {string} User prompt
   */
  getUserPrompt() {
    // This could be from a text input in the UI
    return '';
  }

  /**
   * Run spectacular demo generation with visual experience
   */
  async runSpectacularDemoGeneration() {
    try {
      this.setState(UI_STATES.GENERATING);
      this.isGenerating = true;

      // Start the spectacular generation experience
      if (this.generationExperience) {
        // Start the visual experience
        await this.generationExperience.start({
          prdContent: this.parsedContent.content,
          userPrompt: this.getUserPrompt(),
          features: this.parsedContent.features,
          metadata: this.parsedContent.metadata,
          isDemo: true
        });

        // Use sequential generator for demo with mock data
        sequentialGenerator.initializeContext({
          prdContent: this.parsedContent.content,
          userPrompt: this.getUserPrompt(),
          features: this.parsedContent.features,
          metadata: this.parsedContent.metadata
        });

        // Generate files using sequential architecture (will be mock data in demo)
        try {
          await sequentialGenerator.generateApplication();
        } catch (error) {
          // If sequential generation fails in demo, fall back to mock files
          console.warn('Sequential generation failed in demo, using mock files:', error);
          this.generatedFiles = this.createMockGeneratedFiles();
          this.displayGeneratedFiles();
          previewManager.updatePreview(this.generatedFiles['complete.html']);
        }

        // Update state
        this.setState(UI_STATES.PREVIEW);

      } else {
        // Fallback to old demo generation
        await this.runDemoGeneration();
      }

    } catch (error) {
      console.error('Demo generation failed:', error);
      this.showError('Demo generation failed');
      this.setState(UI_STATES.ERROR);
      if (this.generationExperience) {
        this.generationExperience.hide();
      }
    } finally {
      this.isGenerating = false;
    }
  }

  /**
   * Run demo generation with mock data (fallback method)
   */
  async runDemoGeneration() {
    try {
      this.setState(UI_STATES.GENERATING);
      this.isGenerating = true;

      // Show generation progress
      this.showGenerationProgress();

      // Simulate generation steps with delays
      const steps = [
        'Parsing PRD',
        'Analyzing Requirements',
        'Generating HTML',
        'Creating CSS',
        'Adding JavaScript',
        'Optimizing Code',
        'Finalizing Application'
      ];

      for (let i = 0; i < steps.length; i++) {
        this.updateGenerationStep(steps[i], i);
        await new Promise(resolve => setTimeout(resolve, 1000 + Math.random() * 1000));
        this.completeGenerationStep(i);
      }

      // Generate mock files
      this.generatedFiles = this.createMockGeneratedFiles();

      // Display generated files
      this.displayGeneratedFiles();

      // Update preview
      previewManager.updatePreview(this.generatedFiles['complete.html']);

      // Update state
      this.setState(UI_STATES.PREVIEW);

      this.showSuccess('Demo generation complete! This is mock data - use an API key for real generation.');

    } catch (error) {
      console.error('Demo generation failed:', error);
      this.showError('Demo generation failed');
      this.setState(UI_STATES.ERROR);
    } finally {
      this.isGenerating = false;
      this.hideGenerationProgress();
    }
  }

  /**
   * Create mock generated files for demo
   * @returns {Object} Mock generated files
   */
  createMockGeneratedFiles() {
    const projectTitle = this.parsedContent?.metadata?.title || 'Task Management Application';

    const mockHtml = `<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>${projectTitle}</title>
    <style>
        * {
            margin: 0;
            padding: 0;
            box-sizing: border-box;
        }

        body {
            font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
            line-height: 1.6;
            color: #333;
            background: #f5f5f5;
        }

        .container {
            max-width: 800px;
            margin: 0 auto;
            padding: 2rem;
        }

        .header {
            background: white;
            padding: 2rem;
            border-radius: 8px;
            box-shadow: 0 2px 10px rgba(0,0,0,0.1);
            margin-bottom: 2rem;
            text-align: center;
        }

        .header h1 {
            color: #2563eb;
            margin-bottom: 0.5rem;
        }

        .task-form {
            background: white;
            padding: 2rem;
            border-radius: 8px;
            box-shadow: 0 2px 10px rgba(0,0,0,0.1);
            margin-bottom: 2rem;
        }

        .form-group {
            margin-bottom: 1rem;
        }

        .form-group label {
            display: block;
            margin-bottom: 0.5rem;
            font-weight: 500;
        }

        .form-group input,
        .form-group textarea,
        .form-group select {
            width: 100%;
            padding: 0.75rem;
            border: 1px solid #d1d5db;
            border-radius: 4px;
            font-size: 1rem;
        }

        .btn {
            background: #2563eb;
            color: white;
            border: none;
            padding: 0.75rem 1.5rem;
            border-radius: 4px;
            cursor: pointer;
            font-size: 1rem;
            font-weight: 500;
        }

        .btn:hover {
            background: #1d4ed8;
        }

        .task-list {
            background: white;
            border-radius: 8px;
            box-shadow: 0 2px 10px rgba(0,0,0,0.1);
        }

        .task-item {
            padding: 1rem;
            border-bottom: 1px solid #e5e7eb;
            display: flex;
            align-items: center;
            gap: 1rem;
        }

        .task-item:last-child {
            border-bottom: none;
        }

        .task-checkbox {
            width: 20px;
            height: 20px;
        }

        .task-content {
            flex: 1;
        }

        .task-title {
            font-weight: 500;
            margin-bottom: 0.25rem;
        }

        .task-description {
            color: #6b7280;
            font-size: 0.875rem;
        }

        .task-actions {
            display: flex;
            gap: 0.5rem;
        }

        .btn-sm {
            padding: 0.5rem 1rem;
            font-size: 0.875rem;
        }

        .btn-outline {
            background: transparent;
            color: #6b7280;
            border: 1px solid #d1d5db;
        }

        .btn-outline:hover {
            background: #f9fafb;
        }

        .stats {
            display: grid;
            grid-template-columns: repeat(auto-fit, minmax(200px, 1fr));
            gap: 1rem;
            margin-bottom: 2rem;
        }

        .stat-card {
            background: white;
            padding: 1.5rem;
            border-radius: 8px;
            box-shadow: 0 2px 10px rgba(0,0,0,0.1);
            text-align: center;
        }

        .stat-number {
            font-size: 2rem;
            font-weight: bold;
            color: #2563eb;
        }

        .stat-label {
            color: #6b7280;
            font-size: 0.875rem;
        }

        @media (max-width: 768px) {
            .container {
                padding: 1rem;
            }

            .task-item {
                flex-direction: column;
                align-items: flex-start;
            }

            .task-actions {
                width: 100%;
                justify-content: flex-end;
            }
        }
    </style>
</head>
<body>
    <div class="container">
        <div class="header">
            <h1>${projectTitle}</h1>
            <p>Organize, track, and complete your daily tasks efficiently</p>
        </div>

        <div class="stats">
            <div class="stat-card">
                <div class="stat-number">5</div>
                <div class="stat-label">Total Tasks</div>
            </div>
            <div class="stat-card">
                <div class="stat-number">2</div>
                <div class="stat-label">Completed</div>
            </div>
            <div class="stat-card">
                <div class="stat-number">3</div>
                <div class="stat-label">Remaining</div>
            </div>
            <div class="stat-card">
                <div class="stat-number">60%</div>
                <div class="stat-label">Progress</div>
            </div>
        </div>

        <div class="task-form">
            <h2>Add New Task</h2>
            <form id="taskForm">
                <div class="form-group">
                    <label for="taskTitle">Task Title</label>
                    <input type="text" id="taskTitle" name="title" required>
                </div>
                <div class="form-group">
                    <label for="taskDescription">Description</label>
                    <textarea id="taskDescription" name="description" rows="3"></textarea>
                </div>
                <div class="form-group">
                    <label for="taskCategory">Category</label>
                    <select id="taskCategory" name="category">
                        <option value="work">Work</option>
                        <option value="personal">Personal</option>
                        <option value="shopping">Shopping</option>
                        <option value="health">Health</option>
                    </select>
                </div>
                <div class="form-group">
                    <label for="taskPriority">Priority</label>
                    <select id="taskPriority" name="priority">
                        <option value="low">Low</option>
                        <option value="medium">Medium</option>
                        <option value="high">High</option>
                    </select>
                </div>
                <button type="submit" class="btn">Add Task</button>
            </form>
        </div>

        <div class="task-list">
            <div class="task-item">
                <input type="checkbox" class="task-checkbox" checked>
                <div class="task-content">
                    <div class="task-title">Complete project proposal</div>
                    <div class="task-description">Finish the quarterly project proposal for the client meeting</div>
                </div>
                <div class="task-actions">
                    <button class="btn btn-sm btn-outline">Edit</button>
                    <button class="btn btn-sm btn-outline">Delete</button>
                </div>
            </div>
            <div class="task-item">
                <input type="checkbox" class="task-checkbox">
                <div class="task-content">
                    <div class="task-title">Buy groceries</div>
                    <div class="task-description">Get ingredients for dinner this week</div>
                </div>
                <div class="task-actions">
                    <button class="btn btn-sm btn-outline">Edit</button>
                    <button class="btn btn-sm btn-outline">Delete</button>
                </div>
            </div>
            <div class="task-item">
                <input type="checkbox" class="task-checkbox" checked>
                <div class="task-content">
                    <div class="task-title">Schedule dentist appointment</div>
                    <div class="task-description">Book routine cleaning for next month</div>
                </div>
                <div class="task-actions">
                    <button class="btn btn-sm btn-outline">Edit</button>
                    <button class="btn btn-sm btn-outline">Delete</button>
                </div>
            </div>
            <div class="task-item">
                <input type="checkbox" class="task-checkbox">
                <div class="task-content">
                    <div class="task-title">Review code changes</div>
                    <div class="task-description">Review and approve pending pull requests</div>
                </div>
                <div class="task-actions">
                    <button class="btn btn-sm btn-outline">Edit</button>
                    <button class="btn btn-sm btn-outline">Delete</button>
                </div>
            </div>
            <div class="task-item">
                <input type="checkbox" class="task-checkbox">
                <div class="task-content">
                    <div class="task-title">Plan weekend trip</div>
                    <div class="task-description">Research and book accommodation for the weekend getaway</div>
                </div>
                <div class="task-actions">
                    <button class="btn btn-sm btn-outline">Edit</button>
                    <button class="btn btn-sm btn-outline">Delete</button>
                </div>
            </div>
        </div>
    </div>

    <script>
        // Simple task management functionality
        document.getElementById('taskForm').addEventListener('submit', function(e) {
            e.preventDefault();

            const formData = new FormData(e.target);
            const task = {
                title: formData.get('title'),
                description: formData.get('description'),
                category: formData.get('category'),
                priority: formData.get('priority'),
                completed: false
            };

            // Add task to list (simplified)
            alert('Task added: ' + task.title);
            e.target.reset();
        });

        // Handle checkbox changes
        document.querySelectorAll('.task-checkbox').forEach(checkbox => {
            checkbox.addEventListener('change', function() {
                const taskItem = this.closest('.task-item');
                if (this.checked) {
                    taskItem.style.opacity = '0.6';
                    taskItem.querySelector('.task-title').style.textDecoration = 'line-through';
                } else {
                    taskItem.style.opacity = '1';
                    taskItem.querySelector('.task-title').style.textDecoration = 'none';
                }
            });
        });

        // Handle edit and delete buttons
        document.querySelectorAll('.task-actions button').forEach(button => {
            button.addEventListener('click', function() {
                const action = this.textContent.toLowerCase();
                const taskTitle = this.closest('.task-item').querySelector('.task-title').textContent;
                alert(action.charAt(0).toUpperCase() + action.slice(1) + ' task: ' + taskTitle);
            });
        });
    </script>
</body>
</html>`;

    return {
      'index.html': mockHtml,
      'complete.html': mockHtml,
      'styles.css': '/* CSS styles are embedded in the HTML for this demo */',
      'script.js': '/* JavaScript is embedded in the HTML for this demo */',
      'integration-report.md': `# Integration Report
Generated: ${new Date().toISOString()}

## Validation Summary
- CSS Selectors Validated: 15
- JavaScript Queries Validated: 12
- File References Validated: 2

## Integration Status
🎉 **PERFECT INTEGRATION** - All cross-references validated successfully!

*This is a demo report generated by OneShot AI Sequential Generation Architecture*`,
      'evaluation.md': `# Application Evaluation

## Executive Summary
This demo application demonstrates the OneShot AI Sequential Generation Architecture with a four-stage workflow.

## Claims Validation Table
| Feature | Status | Implementation |
|---------|--------|----------------|
| Task Management | ✅ Verified | Complete CRUD operations implemented |
| Responsive Design | ✅ Verified | Mobile-first responsive layout |
| Interactive UI | ✅ Verified | Dynamic task creation and management |

## Final Scoring
- Feature Completeness: 9/10
- Architecture Robustness: 8/10
- Code Quality: 8/10
- Real-World Readiness: 7/10

**Overall Verdict:** 8.0/10 - **Excellent** demo implementation showcasing sequential generation capabilities.

*Generated by OneShot AI ApplicationClaimsEvaluator*`,
      'README.md': `# ${projectTitle}

This is a demo application generated by OneShot AI using the Sequential Generation Architecture.

## Sequential Generation Process
1. **Stage 1:** JavaScript Functionality Generation
2. **Stage 2:** HTML Structure Generation
3. **Stage 3:** CSS Styling Generation
4. **Stage 4:** Cross-Reference Validation & Integration

## Features
- Task creation and management
- Category and priority organization
- Progress tracking
- Responsive design
- Accessibility features

## Usage
Open the HTML file in a web browser to use the application.

Generated on: ${new Date().toLocaleString()}
`
    };
  }

  /**
   * Create new project
   */
  createNewProject() {
    if (this.hasUnsavedChanges()) {
      uiManager.showConfirmation(
        'You have unsaved changes. Are you sure you want to create a new project?',
        'Create New Project'
      ).then(confirmed => {
        if (confirmed) {
          this.resetProject();
        }
      });
    } else {
      this.resetProject();
    }
  }

  /**
   * Reset project to initial state
   */
  resetProject() {
    this.currentProject = null;
    this.parsedContent = null;
    this.generatedFiles = {};

    // Reset UI
    fileHandler.clearCurrentFile();
    previewManager.clear();

    const prdViewer = document.getElementById('prd-viewer');
    const uploadArea = document.getElementById('upload-area');
    const progressContainer = document.getElementById('generation-progress');

    if (prdViewer) prdViewer.style.display = 'none';
    if (uploadArea) uploadArea.style.display = 'flex';
    if (progressContainer) progressContainer.style.display = 'none';

    this.setState(UI_STATES.INITIAL);
  }

  /**
   * Save current project
   */
  async saveProject() {
    if (!this.parsedContent && !this.generatedFiles) {
      this.showError('No project data to save');
      return;
    }

    try {
      const projectData = {
        name: this.getProjectName(),
        description: this.getProjectDescription(),
        prdContent: this.parsedContent?.content || '',
        prdFilename: fileHandler.getCurrentFile()?.name || 'untitled.md',
        files: this.generatedFiles,
        parsedContent: this.parsedContent,
        createdAt: this.currentProject?.createdAt || new Date().toISOString(),
        updatedAt: new Date().toISOString()
      };

      const projectId = await storage.saveProject(projectData);
      this.currentProject = { ...projectData, id: projectId };

      this.showSuccess('Project saved successfully');

    } catch (error) {
      console.error('Failed to save project:', error);
      this.showError('Failed to save project');
    }
  }

  /**
   * Download project as ZIP
   */
  async downloadProject() {
    if (!this.generatedFiles || Object.keys(this.generatedFiles).length === 0) {
      this.showError('No files to download');
      return;
    }

    try {
      // Check if JSZip is available
      if (typeof JSZip === 'undefined') {
        this.showError('ZIP functionality not available');
        return;
      }

      const projectName = this.getProjectName() || 'oneshot-project';
      const zip = new JSZip();

      // Add original PRD file if available
      if (this.parsedContent && this.parsedContent.content && this.parsedContent.filename) {
        zip.file(`docs/${this.parsedContent.filename}`, this.parsedContent.content);
      }

      // Add generated files to appropriate folders
      Object.entries(this.generatedFiles).forEach(([filename, content]) => {
        let folder = '';

        // Organize files by type
        if (filename.endsWith('.html')) {
          folder = '';  // HTML files in root
        } else if (filename.endsWith('.css')) {
          folder = 'styles/';
        } else if (filename.endsWith('.js')) {
          folder = 'scripts/';
        } else if (filename.endsWith('.md')) {
          folder = 'docs/';
        } else {
          folder = 'assets/';
        }

        zip.file(`${folder}${filename}`, content);
      });

      // Add a README file with project information
      const readmeContent = this.generateProjectReadme();
      zip.file('README.md', readmeContent);

      // Generate ZIP file
      const zipBlob = await zip.generateAsync({ type: 'blob' });

      // Download the ZIP file
      const url = URL.createObjectURL(zipBlob);
      const link = document.createElement('a');
      link.href = url;
      link.download = `${projectName}.zip`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      URL.revokeObjectURL(url);

      this.showSuccess('Project downloaded successfully as ZIP file');

    } catch (error) {
      console.error('Failed to download project:', error);
      this.showError('Failed to download project');
    }
  }

  /**
   * Generate README content for the project
   */
  generateProjectReadme() {
    const projectName = this.getProjectName() || 'OneShot AI Generated Project';
    const timestamp = new Date().toLocaleString();

    return `# ${projectName}

Generated by OneShot AI on ${timestamp}

## Project Structure

- **index.html** - Main HTML file with the application structure
- **styles/styles.css** - CSS styles for the application
- **scripts/script.js** - JavaScript functionality and interactivity
- **docs/** - Documentation and reports
  - **integration-report.md** - Technical integration report
  - **evaluation.md** - Project evaluation and recommendations
  - **${this.parsedContent?.filename || 'requirements.md'}** - Original project requirements

## Getting Started

1. Open \`index.html\` in a web browser to view the application
2. All files are self-contained and ready to use
3. Review the documentation in the \`docs/\` folder for technical details

## Generated with OneShot AI

This project was generated using OneShot AI's sequential generation architecture:
- Stage 1: JavaScript functionality generation
- Stage 2: HTML structure generation
- Stage 3: CSS styling generation
- Stage 4: Cross-reference validation and integration

For more information, visit: https://github.com/your-repo/oneshot-ai
`;
  }

  /**
   * Load last project
   */
  async loadLastProject() {
    try {
      const lastProjectId = storage.getLastProject();
      if (!lastProjectId) return;

      const project = await storage.loadProject(lastProjectId);
      if (project) {
        await this.loadProject(project);
      }
    } catch (error) {
      console.error('Failed to load last project:', error);
      // Don't show error to user as this is automatic
    }
  }

  /**
   * Load project data
   * @param {Object} project - Project data
   */
  async loadProject(project) {
    this.currentProject = project;
    this.generatedFiles = project.files || {};

    if (project.parsedContent) {
      this.parsedContent = project.parsedContent;
      this.displayParsedContent(this.parsedContent);
    }

    if (Object.keys(this.generatedFiles).length > 0) {
      this.displayGeneratedFiles();
      const previewContent = this.generatedFiles['complete.html'] || this.generatedFiles['index.html'];
      if (previewContent) {
        previewManager.updatePreview(previewContent);
      }
      this.setState(UI_STATES.PREVIEW);
    } else if (this.parsedContent) {
      this.setState(UI_STATES.READY);
    }
  }

  /**
   * Check if there are unsaved changes
   * @returns {boolean} True if there are unsaved changes
   */
  hasUnsavedChanges() {
    if (!this.currentProject) {
      return !!(this.parsedContent || Object.keys(this.generatedFiles).length > 0);
    }

    // Check if current state differs from saved state
    const currentData = JSON.stringify({
      parsedContent: this.parsedContent,
      generatedFiles: this.generatedFiles
    });

    const savedData = JSON.stringify({
      parsedContent: this.currentProject.parsedContent,
      generatedFiles: this.currentProject.files
    });

    return currentData !== savedData;
  }

  /**
   * Handle keyboard shortcuts
   * @param {KeyboardEvent} e - Keyboard event
   */
  handleKeyboardShortcuts(e) {
    // Ctrl/Cmd + S: Save project
    if ((e.ctrlKey || e.metaKey) && e.key === 's') {
      e.preventDefault();
      this.saveProject();
    }

    // Ctrl/Cmd + N: New project
    if ((e.ctrlKey || e.metaKey) && e.key === 'n') {
      e.preventDefault();
      this.createNewProject();
    }

    // Ctrl/Cmd + Enter: Generate/Regenerate
    if ((e.ctrlKey || e.metaKey) && e.key === 'Enter') {
      e.preventDefault();
      if (this.currentState === UI_STATES.READY || this.currentState === UI_STATES.PREVIEW) {
        this.startGeneration();
      }
    }

    // Ctrl/Cmd + ,: Settings
    if ((e.ctrlKey || e.metaKey) && e.key === ',') {
      e.preventDefault();
      this.showSettings();
    }
  }

  /**
   * Get project name
   * @returns {string} Project name
   */
  getProjectName() {
    return this.parsedContent?.metadata?.title ||
           this.currentProject?.name ||
           'Untitled Project';
  }

  /**
   * Get project description
   * @returns {string} Project description
   */
  getProjectDescription() {
    return this.parsedContent?.metadata?.description ||
           this.currentProject?.description ||
           '';
  }
}

// Initialize application when DOM is loaded
document.addEventListener('DOMContentLoaded', () => {
  try {
    window.oneShotApp = new OneShotApp();
  } catch (error) {
    console.error('Failed to initialize OneShot AI:', error);

    // Show error to user
    const errorDiv = document.createElement('div');
    errorDiv.style.cssText = 'position: fixed; top: 10px; left: 10px; right: 10px; background: #ff4444; color: white; padding: 1rem; border-radius: 4px; z-index: 10000;';
    errorDiv.innerHTML = `
      <strong>Application Error:</strong> ${error.message}<br>
      <small>Check the browser console for more details.</small>
    `;
    document.body.appendChild(errorDiv);
  }
});

// Handle module loading errors
window.addEventListener('error', (e) => {
  if (e.filename && e.filename.includes('.js')) {
    console.error('Module loading error:', e.error || e.message);
  }
});

// Handle unhandled promise rejections
window.addEventListener('unhandledrejection', (e) => {
  console.error('Unhandled promise rejection:', e.reason);
});

// Export for module usage
export default OneShotApp;
