/**
 * OneShot AI - Code Generator Module
 * Handles sequential code generation with context awareness and prompt chaining
 */

import { GENERATION_STEPS, GENERATION_STEP_LABELS, PROMPT_TEMPLATES } from '../utils/constants.js';
import AIIntegration from './aiIntegration.js';

// Create fresh instance with enhanced response parsing
const aiIntegration = new AIIntegration();

/**
 * CodeGenerator class for managing sequential code generation
 */
class CodeGenerator {
  constructor() {
    this.generationContext = {
      prdContent: '',
      userPrompt: '',
      generatedFiles: {},
      features: [],
      metadata: {},
      currentStep: null,
      stepHistory: [],
      errors: []
    };
    
    this.callbacks = {
      onStepStart: null,
      onStepComplete: null,
      onStepError: null,
      onProgress: null,
      onComplete: null,
      onError: null
    };
  }

  /**
   * Set callbacks for generation events
   * @param {Object} callbacks - Callback functions
   */
  setCallbacks(callbacks) {
    this.callbacks = { ...this.callbacks, ...callbacks };
  }

  /**
   * Initialize generation context
   * @param {Object} context - Generation context
   */
  initializeContext(context) {
    this.generationContext = {
      ...this.generationContext,
      ...context,
      generatedFiles: {},
      stepHistory: [],
      errors: []
    };
  }

  /**
   * Generate complete application
   * @param {Object} options - Generation options
   * @returns {Promise<Object>} Generated files
   */
  async generateApplication(options = {}) {
    try {
      const steps = this.getGenerationSteps(options);
      
      for (let i = 0; i < steps.length; i++) {
        const step = steps[i];
        await this.executeStep(step, i, steps.length);
      }
      
      // Post-process generated files
      await this.postProcessFiles();
      
      if (this.callbacks.onComplete) {
        this.callbacks.onComplete(this.generationContext.generatedFiles);
      }
      
      return this.generationContext.generatedFiles;
      
    } catch (error) {
      console.error('Application generation failed:', error);
      
      if (this.callbacks.onError) {
        this.callbacks.onError(error);
      }
      
      throw error;
    }
  }

  /**
   * Get generation steps based on options
   * @param {Object} options - Generation options
   * @returns {Array} Array of generation steps
   */
  getGenerationSteps(options) {
    const baseSteps = [
      {
        id: GENERATION_STEPS.PARSING,
        name: GENERATION_STEP_LABELS[GENERATION_STEPS.PARSING],
        action: () => this.parseRequirements()
      },
      {
        id: GENERATION_STEPS.ANALYSIS,
        name: GENERATION_STEP_LABELS[GENERATION_STEPS.ANALYSIS],
        action: () => this.analyzeRequirements()
      },
      {
        id: GENERATION_STEPS.HTML_GENERATION,
        name: GENERATION_STEP_LABELS[GENERATION_STEPS.HTML_GENERATION],
        action: () => this.generateHtml()
      },
      {
        id: GENERATION_STEPS.CSS_GENERATION,
        name: GENERATION_STEP_LABELS[GENERATION_STEPS.CSS_GENERATION],
        action: () => this.generateCss()
      },
      {
        id: GENERATION_STEPS.JS_GENERATION,
        name: GENERATION_STEP_LABELS[GENERATION_STEPS.JS_GENERATION],
        action: () => this.generateJavaScript()
      },
      {
        id: GENERATION_STEPS.OPTIMIZATION,
        name: GENERATION_STEP_LABELS[GENERATION_STEPS.OPTIMIZATION],
        action: () => this.optimizeCode()
      },
      {
        id: GENERATION_STEPS.COMPLETION,
        name: GENERATION_STEP_LABELS[GENERATION_STEPS.COMPLETION],
        action: () => this.finalizeGeneration()
      }
    ];

    // Filter steps based on options
    return baseSteps.filter(step => {
      if (options.skipOptimization && step.id === GENERATION_STEPS.OPTIMIZATION) {
        return false;
      }
      return true;
    });
  }

  /**
   * Execute a generation step
   * @param {Object} step - Step to execute
   * @param {number} index - Step index
   * @param {number} total - Total steps
   */
  async executeStep(step, index, total) {
    try {
      this.generationContext.currentStep = step.id;
      
      if (this.callbacks.onStepStart) {
        this.callbacks.onStepStart(step, index, total);
      }
      
      if (this.callbacks.onProgress) {
        this.callbacks.onProgress(step.name, (index / total) * 100);
      }
      
      // Execute the step
      await step.action();
      
      // Record step completion
      this.generationContext.stepHistory.push({
        id: step.id,
        name: step.name,
        completedAt: new Date().toISOString(),
        success: true
      });
      
      if (this.callbacks.onStepComplete) {
        this.callbacks.onStepComplete(step, index, total);
      }
      
    } catch (error) {
      console.error(`Step ${step.id} failed:`, error);
      
      // Record step error
      this.generationContext.stepHistory.push({
        id: step.id,
        name: step.name,
        completedAt: new Date().toISOString(),
        success: false,
        error: error.message
      });
      
      this.generationContext.errors.push({
        step: step.id,
        error: error.message,
        timestamp: new Date().toISOString()
      });
      
      if (this.callbacks.onStepError) {
        this.callbacks.onStepError(step, error, index, total);
      }
      
      throw error;
    }
  }

  /**
   * Parse requirements from PRD
   */
  async parseRequirements() {
    // This step is typically done by the markdown parser
    // Here we can add additional analysis or validation
    
    if (!this.generationContext.prdContent) {
      throw new Error('No PRD content provided');
    }
    
    // Validate content length
    if (this.generationContext.prdContent.length < 100) {
      throw new Error('PRD content too short for meaningful generation');
    }
    
    // Extract key information for context
    this.generationContext.parsedInfo = {
      wordCount: this.generationContext.prdContent.split(/\s+/).length,
      hasUserStories: /user\s+(can|should|shall|will|must)/i.test(this.generationContext.prdContent),
      hasUIComponents: /\b(button|form|input|menu|navigation)\b/i.test(this.generationContext.prdContent),
      hasTechnicalRequirements: /\b(responsive|accessibility|performance)\b/i.test(this.generationContext.prdContent)
    };
  }

  /**
   * Analyze requirements for generation strategy
   */
  async analyzeRequirements() {
    const analysisPrompt = `Analyze the following PRD and provide a brief summary of:
1. Main application purpose
2. Key features to implement
3. UI complexity level (simple/moderate/complex)
4. Technical considerations

PRD Content:
${this.generationContext.prdContent}

Provide a concise analysis in JSON format.`;

    try {
      const analysis = await aiIntegration.makeRequest(analysisPrompt, {
        temperature: 0.3,
        maxTokens: 500
      });
      
      this.generationContext.analysis = analysis;
    } catch (error) {
      // Fallback analysis based on content
      this.generationContext.analysis = this.createFallbackAnalysis();
    }
  }

  /**
   * Generate HTML structure
   */
  async generateHtml() {
    const context = this.buildPromptContext();
    const prompt = this.buildHtmlPrompt(context);
    
    const html = await aiIntegration.makeRequest(prompt, {
      temperature: 0.7,
      maxTokens: 3000
    });
    
    this.generationContext.generatedFiles['index.html'] = this.cleanGeneratedCode(html, 'html');
  }

  /**
   * Generate CSS styles
   */
  async generateCss() {
    const context = this.buildPromptContext();
    const prompt = this.buildCssPrompt(context);
    
    const css = await aiIntegration.makeRequest(prompt, {
      temperature: 0.6,
      maxTokens: 2500
    });
    
    this.generationContext.generatedFiles['styles.css'] = this.cleanGeneratedCode(css, 'css');
  }

  /**
   * Generate JavaScript functionality
   */
  async generateJavaScript() {
    const context = this.buildPromptContext();
    const prompt = this.buildJsPrompt(context);
    
    const js = await aiIntegration.makeRequest(prompt, {
      temperature: 0.8,
      maxTokens: 3500
    });
    
    this.generationContext.generatedFiles['script.js'] = this.cleanGeneratedCode(js, 'javascript');
  }

  /**
   * Optimize generated code
   */
  async optimizeCode() {
    // Perform basic optimizations
    for (const [filename, content] of Object.entries(this.generationContext.generatedFiles)) {
      if (filename.endsWith('.html')) {
        this.generationContext.generatedFiles[filename] = this.optimizeHtml(content);
      } else if (filename.endsWith('.css')) {
        this.generationContext.generatedFiles[filename] = this.optimizeCss(content);
      } else if (filename.endsWith('.js')) {
        this.generationContext.generatedFiles[filename] = this.optimizeJs(content);
      }
    }
  }

  /**
   * Finalize generation
   */
  async finalizeGeneration() {
    // Create complete HTML file with embedded CSS and JS
    const completeHtml = this.createCompleteHtml();
    this.generationContext.generatedFiles['complete.html'] = completeHtml;
    
    // Add metadata
    this.generationContext.generatedFiles['README.md'] = this.generateReadme();
  }

  /**
   * Build prompt context for generation
   * @returns {Object} Context object
   */
  buildPromptContext() {
    return {
      prdContent: this.generationContext.prdContent,
      userPrompt: this.generationContext.userPrompt || '',
      features: this.generationContext.features || [],
      metadata: this.generationContext.metadata || {},
      analysis: this.generationContext.analysis || '',
      generatedFiles: this.generationContext.generatedFiles
    };
  }

  /**
   * Build HTML generation prompt
   * @param {Object} context - Generation context
   * @returns {string} HTML prompt
   */
  buildHtmlPrompt(context) {
    return PROMPT_TEMPLATES.HTML_GENERATION
      .replace('{prd_content}', context.prdContent)
      .replace('{user_prompt}', context.userPrompt);
  }

  /**
   * Build CSS generation prompt
   * @param {Object} context - Generation context
   * @returns {string} CSS prompt
   */
  buildCssPrompt(context) {
    const htmlContent = context.generatedFiles['index.html'] || '';
    
    return PROMPT_TEMPLATES.CSS_GENERATION
      .replace('{html_content}', htmlContent)
      .replace('{prd_content}', context.prdContent)
      .replace('{user_prompt}', context.userPrompt);
  }

  /**
   * Build JavaScript generation prompt
   * @param {Object} context - Generation context
   * @returns {string} JavaScript prompt
   */
  buildJsPrompt(context) {
    const htmlContent = context.generatedFiles['index.html'] || '';
    const cssContent = context.generatedFiles['styles.css'] || '';
    
    return PROMPT_TEMPLATES.JS_GENERATION
      .replace('{html_content}', htmlContent)
      .replace('{css_content}', cssContent)
      .replace('{prd_content}', context.prdContent)
      .replace('{user_prompt}', context.userPrompt);
  }

  /**
   * Clean generated code
   * @param {string} code - Generated code
   * @param {string} type - Code type (html, css, javascript)
   * @returns {string} Cleaned code
   */
  cleanGeneratedCode(code, type) {
    // Remove markdown code block markers
    code = code.replace(/^```[\w]*\n?/gm, '').replace(/\n?```$/gm, '');
    
    // Remove extra whitespace
    code = code.trim();
    
    // Type-specific cleaning
    switch (type) {
      case 'html':
        return this.cleanHtml(code);
      case 'css':
        return this.cleanCss(code);
      case 'javascript':
        return this.cleanJs(code);
      default:
        return code;
    }
  }

  /**
   * Clean HTML code
   * @param {string} html - HTML code
   * @returns {string} Cleaned HTML
   */
  cleanHtml(html) {
    // Ensure proper DOCTYPE
    if (!html.includes('<!DOCTYPE')) {
      html = '<!DOCTYPE html>\n' + html;
    }
    
    // Basic validation and cleanup
    return html;
  }

  /**
   * Clean CSS code
   * @param {string} css - CSS code
   * @returns {string} Cleaned CSS
   */
  cleanCss(css) {
    // Remove duplicate rules (basic)
    return css;
  }

  /**
   * Clean JavaScript code
   * @param {string} js - JavaScript code
   * @returns {string} Cleaned JavaScript
   */
  cleanJs(js) {
    // Basic cleanup
    return js;
  }

  /**
   * Create complete HTML file with embedded resources
   * @returns {string} Complete HTML
   */
  createCompleteHtml() {
    const html = this.generationContext.generatedFiles['index.html'] || '';
    const css = this.generationContext.generatedFiles['styles.css'] || '';
    const js = this.generationContext.generatedFiles['script.js'] || '';
    
    let completeHtml = html;
    
    // Embed CSS
    if (css) {
      const cssTag = `<style>\n${css}\n</style>`;
      if (completeHtml.includes('</head>')) {
        completeHtml = completeHtml.replace('</head>', `${cssTag}\n</head>`);
      } else {
        completeHtml = cssTag + '\n' + completeHtml;
      }
    }
    
    // Embed JavaScript
    if (js) {
      const jsTag = `<script>\n${js}\n</script>`;
      if (completeHtml.includes('</body>')) {
        completeHtml = completeHtml.replace('</body>', `${jsTag}\n</body>`);
      } else {
        completeHtml = completeHtml + '\n' + jsTag;
      }
    }
    
    return completeHtml;
  }

  /**
   * Generate README for the project
   * @returns {string} README content
   */
  generateReadme() {
    const metadata = this.generationContext.metadata || {};
    const title = metadata.title || 'Generated Web Application';
    
    return `# ${title}

This web application was generated by OneShot AI based on the provided Product Requirements Document.

## Files

- \`index.html\` - Main HTML structure
- \`styles.css\` - CSS styles and layout
- \`script.js\` - JavaScript functionality
- \`complete.html\` - Complete application with embedded CSS and JS

## Usage

Open \`complete.html\` in a web browser to run the application.

## Generated on

${new Date().toLocaleString()}

## Generation Summary

- Steps completed: ${this.generationContext.stepHistory.length}
- Errors encountered: ${this.generationContext.errors.length}
- Files generated: ${Object.keys(this.generationContext.generatedFiles).length}
`;
  }

  /**
   * Create fallback analysis when AI analysis fails
   * @returns {string} Fallback analysis
   */
  createFallbackAnalysis() {
    const info = this.generationContext.parsedInfo || {};
    
    return JSON.stringify({
      purpose: 'Web application based on provided requirements',
      complexity: info.hasUIComponents ? 'moderate' : 'simple',
      features: info.hasUserStories ? 'User-focused functionality' : 'Basic functionality',
      technical: info.hasTechnicalRequirements ? 'Modern web standards' : 'Standard implementation'
    });
  }

  /**
   * Post-process generated files
   */
  async postProcessFiles() {
    // Validate generated files
    for (const [filename, content] of Object.entries(this.generationContext.generatedFiles)) {
      if (!content || content.trim().length === 0) {
        console.warn(`Generated file ${filename} is empty`);
      }
    }
  }

  /**
   * Optimize HTML
   * @param {string} html - HTML content
   * @returns {string} Optimized HTML
   */
  optimizeHtml(html) {
    // Basic HTML optimization
    return html.replace(/\s+/g, ' ').trim();
  }

  /**
   * Optimize CSS
   * @param {string} css - CSS content
   * @returns {string} Optimized CSS
   */
  optimizeCss(css) {
    // Basic CSS optimization
    return css.replace(/\s+/g, ' ').replace(/;\s*}/g, '}').trim();
  }

  /**
   * Optimize JavaScript
   * @param {string} js - JavaScript content
   * @returns {string} Optimized JavaScript
   */
  optimizeJs(js) {
    // Basic JavaScript optimization
    return js.trim();
  }

  /**
   * Get generation context
   * @returns {Object} Current generation context
   */
  getContext() {
    return this.generationContext;
  }

  /**
   * Reset generation context
   */
  reset() {
    this.generationContext = {
      prdContent: '',
      userPrompt: '',
      generatedFiles: {},
      features: [],
      metadata: {},
      currentStep: null,
      stepHistory: [],
      errors: []
    };
  }
}

// Create and export singleton instance
const codeGenerator = new CodeGenerator();
export default codeGenerator;
