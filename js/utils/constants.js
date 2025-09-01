/**
 * OneShot AI - Application Constants
 * Contains all configuration constants and enums used throughout the application
 */

// Application Configuration
export const APP_CONFIG = {
  name: 'OneShot AI',
  version: '1.0.0',
  description: 'Transform PRDs into Web Applications',
  maxFileSize: 10 * 1024 * 1024, // 10MB
  supportedFileTypes: ['.md', '.txt'],
  maxProjectNameLength: 50,
  maxPromptLength: 2000,
  debounceDelay: 300,
  autoSaveInterval: 30000, // 30 seconds
};

// API Configuration
export const API_CONFIG = {
  openai: {
    baseUrl: 'https://api.openai.com/v1',
    defaultModel: 'gpt-5',
    maxTokens: 4000,
    temperature: 0.7,
    timeout: 60000, // 60 seconds
  },
  retryAttempts: 3,
  retryDelay: 1000,
};

// Available AI Models
export const AI_MODELS = {
  'gpt-5': {
    id: 'gpt-5',
    name: 'GPT-5',
    description: 'Most advanced model with superior reasoning and creativity',
    maxTokens: 12000,
    isDefault: true,
    apiEndpoint: 'responses', // Uses Responses API instead of Chat Completions
    supportsCustomTemperature: false,
    defaultTemperature: 1,
    supportsCustomTopP: false,
    supportsFrequencyPenalty: false,
    supportsPresencePenalty: false,
    // GPT-5 specific parameters
    defaultReasoning: 'medium',
    defaultVerbosity: 'medium',
    supportedReasoningLevels: ['minimal', 'low', 'medium', 'high'],
    supportedVerbosityLevels: ['low', 'medium', 'high']
  },
  'gpt-5-mini': {
    id: 'gpt-5-mini',
    name: 'GPT-5 Mini',
    description: 'Faster, cost-effective GPT-5 variant',
    maxTokens: 8000,
    isDefault: false,
    apiEndpoint: 'responses',
    supportsCustomTemperature: false,
    defaultTemperature: 1,
    supportsCustomTopP: false,
    supportsFrequencyPenalty: false,
    supportsPresencePenalty: false,
    defaultReasoning: 'low',
    defaultVerbosity: 'medium',
    supportedReasoningLevels: ['minimal', 'low', 'medium'],
    supportedVerbosityLevels: ['low', 'medium', 'high']
  },
  'gpt-5-nano': {
    id: 'gpt-5-nano',
    name: 'GPT-5 Nano',
    description: 'Ultra-fast GPT-5 variant for simple tasks',
    maxTokens: 4000,
    isDefault: false,
    apiEndpoint: 'responses',
    supportsCustomTemperature: false,
    defaultTemperature: 1,
    supportsCustomTopP: false,
    supportsFrequencyPenalty: false,
    supportsPresencePenalty: false,
    defaultReasoning: 'minimal',
    defaultVerbosity: 'low',
    supportedReasoningLevels: ['minimal', 'low'],
    supportedVerbosityLevels: ['low', 'medium']
  },
  'gpt-4': {
    id: 'gpt-4',
    name: 'GPT-4',
    description: 'Highly capable model for complex tasks',
    maxTokens: 4000,
    isDefault: false,
    apiEndpoint: 'chat/completions', // Uses Chat Completions API
    supportsCustomTemperature: true,
    defaultTemperature: 0.7,
    supportsCustomTopP: true,
    supportsFrequencyPenalty: true,
    supportsPresencePenalty: true
  },
  'gpt-4-turbo': {
    id: 'gpt-4-turbo',
    name: 'GPT-4 Turbo',
    description: 'Faster GPT-4 with improved performance',
    maxTokens: 4000,
    isDefault: false,
    supportsCustomTemperature: true,
    defaultTemperature: 0.7,
    supportsCustomTopP: true,
    supportsFrequencyPenalty: true,
    supportsPresencePenalty: true
  },
  'gpt-3.5-turbo': {
    id: 'gpt-3.5-turbo',
    name: 'GPT-3.5 Turbo',
    description: 'Fast and efficient for most tasks',
    maxTokens: 4000,
    isDefault: false,
    supportsCustomTemperature: true,
    defaultTemperature: 0.7,
    supportsCustomTopP: true,
    supportsFrequencyPenalty: true,
    supportsPresencePenalty: true
  }
};

// File Types and Extensions
export const FILE_TYPES = {
  MARKDOWN: 'markdown',
  TEXT: 'text',
  HTML: 'html',
  CSS: 'css',
  JAVASCRIPT: 'javascript',
  JSON: 'json',
};

export const FILE_EXTENSIONS = {
  '.md': FILE_TYPES.MARKDOWN,
  '.txt': FILE_TYPES.TEXT,
  '.html': FILE_TYPES.HTML,
  '.htm': FILE_TYPES.HTML,
  '.css': FILE_TYPES.CSS,
  '.js': FILE_TYPES.JAVASCRIPT,
  '.json': FILE_TYPES.JSON,
};

// Enhanced V2 Generation Steps - 6-Stage Architecture
export const GENERATION_STEPS = {
  PARSING: 'parsing',
  ANALYSIS: 'analysis',
  JS_GENERATION: 'js_generation',
  HTML_GENERATION: 'html_generation',
  CSS_GENERATION: 'css_generation',
  VALIDATION: 'validation',
  QUALITY_ENHANCEMENT: 'quality_enhancement',
  PRODUCTION_OPTIMIZATION: 'production_optimization',
  COMPLETION: 'completion',
};

export const GENERATION_STEP_LABELS = {
  [GENERATION_STEPS.PARSING]: 'Parsing PRD',
  [GENERATION_STEPS.ANALYSIS]: 'Analyzing Requirements',
  [GENERATION_STEPS.JS_GENERATION]: 'Generating JavaScript Functionality',
  [GENERATION_STEPS.HTML_GENERATION]: 'Creating HTML Structure',
  [GENERATION_STEPS.CSS_GENERATION]: 'Designing Professional Styles',
  [GENERATION_STEPS.VALIDATION]: 'Enhanced Quality Validation',
  [GENERATION_STEPS.QUALITY_ENHANCEMENT]: 'Applying Professional Polish',
  [GENERATION_STEPS.PRODUCTION_OPTIMIZATION]: 'Production Optimization',
  [GENERATION_STEPS.COMPLETION]: 'Finalizing Application',
};

// Enhanced 6-Stage Sequential Generation Architecture - V2 Upgrade
export const GENERATION_STAGES = [
  {
    id: 1,
    name: 'JavaScript Functionality Generation',
    description: 'Generate interactive JavaScript functionality with professional UX patterns',
    outputFile: 'script.js',
    dependencies: [],
    v2Enhancements: ['loading-states', 'error-handling', 'keyboard-navigation', 'accessibility', 'performance-optimization']
  },
  {
    id: 2,
    name: 'HTML Structure Generation',
    description: 'Generate production-ready HTML structure with comprehensive SEO and accessibility',
    outputFile: 'index.html',
    dependencies: ['script.js'],
    v2Enhancements: ['meta-tags', 'seo-optimization', 'performance-preloading', 'enhanced-accessibility', 'professional-structure']
  },
  {
    id: 3,
    name: 'CSS Styling Generation',
    description: 'Generate professional design system with 40% more features and glass morphism',
    outputFile: 'styles.css',
    dependencies: ['script.js', 'index.html'],
    v2Enhancements: ['design-system', 'glass-morphism', 'micro-interactions', 'typography-scale', 'shadow-system']
  },
  {
    id: 4,
    name: 'Enhanced Validation & Quality Assurance',
    description: 'Comprehensive validation: design system, accessibility audit, performance analysis, SEO validation',
    outputFile: 'integration-report.md',
    dependencies: ['script.js', 'index.html', 'styles.css'],
    v2Enhancements: ['design-system-validation', 'accessibility-audit', 'performance-analysis', 'seo-validation', 'cross-browser-compatibility']
  },
  {
    id: 5,
    name: 'Quality Enhancement',
    description: 'Apply professional polish and advanced features to all generated files',
    outputFile: 'enhancement-report.md',
    dependencies: ['script.js', 'index.html', 'styles.css', 'integration-report.md'],
    v2Enhancements: ['professional-polish', 'advanced-features', 'ux-patterns', 'accessibility-enhancements']
  },
  {
    id: 6,
    name: 'Production Optimization',
    description: 'Final production-ready optimizations and comprehensive documentation',
    outputFile: 'README.md',
    dependencies: ['script.js', 'index.html', 'styles.css', 'integration-report.md', 'enhancement-report.md'],
    v2Enhancements: ['performance-optimization', 'documentation-generation', 'deployment-guides', 'compatibility-testing']
  }
];

// UI States
export const UI_STATES = {
  INITIAL: 'initial',
  UPLOADING: 'uploading',
  PARSING: 'parsing',
  READY: 'ready',
  GENERATING: 'generating',
  PREVIEW: 'preview',
  ERROR: 'error',
};

// Device Types for Preview
export const DEVICE_TYPES = {
  DESKTOP: 'desktop',
  TABLET: 'tablet',
  MOBILE: 'mobile',
};

export const DEVICE_DIMENSIONS = {
  [DEVICE_TYPES.DESKTOP]: { width: '100%', height: '100%' },
  [DEVICE_TYPES.TABLET]: { width: '768px', height: '1024px' },
  [DEVICE_TYPES.MOBILE]: { width: '375px', height: '667px' },
};

// Toast Types
export const TOAST_TYPES = {
  SUCCESS: 'success',
  ERROR: 'error',
  WARNING: 'warning',
  INFO: 'info',
};

// Storage Keys
export const STORAGE_KEYS = {
  PROJECTS: 'oneshot_projects',
  SETTINGS: 'oneshot_settings',
  API_KEY: 'oneshot_api_key',
  LAST_PROJECT: 'oneshot_last_project',
  USER_PREFERENCES: 'oneshot_user_preferences',
};

// Default Settings
export const DEFAULT_SETTINGS = {
  theme: 'auto', // 'light', 'dark', 'auto'
  aiProvider: 'local', // 'local', 'openai'
  autoSave: true,
  showLineNumbers: true,
  wordWrap: true,
  fontSize: 14,
  tabSize: 2,
  enableSyntaxHighlighting: true,
  enableAutoComplete: true,
  showMinimap: false,
  outputFormat: 'single-page', // 'single-page', 'multi-page'
  includeComments: true,
  minifyOutput: false,
  enableAccessibility: true,
  showProgressDetails: true,
};

// Error Messages
export const ERROR_MESSAGES = {
  FILE_TOO_LARGE: 'File size exceeds the maximum limit of 10MB',
  INVALID_FILE_TYPE: 'Please upload a Markdown (.md) or text (.txt) file',
  UPLOAD_FAILED: 'Failed to upload file. Please try again.',
  PARSING_FAILED: 'Failed to parse the document. Please check the file format.',
  GENERATION_FAILED: 'Failed to generate application. Please try again.',
  API_KEY_REQUIRED: 'OpenAI API key is required for external AI processing',
  API_REQUEST_FAILED: 'API request failed. Please check your connection and API key.',
  SAVE_FAILED: 'Failed to save project. Please try again.',
  LOAD_FAILED: 'Failed to load project. The project may be corrupted.',
  NETWORK_ERROR: 'Network error. Please check your internet connection.',
  QUOTA_EXCEEDED: 'API quota exceeded. Please try again later.',
  INVALID_RESPONSE: 'Received invalid response from AI service',
  TIMEOUT_ERROR: 'Request timed out. Please try again.',
  TIMEOUT_ERROR_COMPLEX: 'Complex request timed out. The system attempted progressive timeout increases. Please try a simpler request or check your connection.',
  TIMEOUT_ERROR_NETWORK: 'Request timed out due to network issues. Please check your internet connection and try again.',
};

// Success Messages
export const SUCCESS_MESSAGES = {
  FILE_UPLOADED: 'File uploaded successfully',
  PROJECT_SAVED: 'Project saved successfully',
  PROJECT_LOADED: 'Project loaded successfully',
  GENERATION_COMPLETE: 'Application generated successfully',
  CODE_SAVED: 'Code saved successfully',
  SETTINGS_SAVED: 'Settings saved successfully',
  PROJECT_EXPORTED: 'Project exported successfully',
};

// Prompt Templates
export const PROMPT_TEMPLATES = {
  SYSTEM_PROMPT: `You are OneShot AI V2, an expert web developer specializing in creating professional-grade, production-ready web applications from Product Requirements Documents (PRDs). Your enhanced V2 system generates applications with god-tier professional quality that require zero post-generation enhancement.

V2 Enhanced Principles:
- Generate production-ready code with professional polish by default
- Implement comprehensive design systems (22+ semantic colors, typography scales, shadow systems)
- Include professional UX patterns (loading states, error handling, micro-interactions)
- Follow WCAG 2.1 accessibility standards with enhanced keyboard navigation
- Use advanced CSS features (glass morphism, backdrop-filters, smooth animations)
- Write performant JavaScript with debouncing, lazy loading, and efficient DOM updates
- Ensure comprehensive SEO optimization and social media integration
- Implement professional error handling with user-friendly messages
- Follow modern security and performance best practices`,

  HTML_GENERATION_V2: `Generate production-ready HTML5 structure with comprehensive SEO and accessibility enhancements. This is Stage 2 of the V2 6-stage generation system.

JavaScript Context (from Stage 1):
{js_content}

PRD Content:
{prd_content}

Additional Instructions:
{user_prompt}

V2 ENHANCED HTML REQUIREMENTS:

📱 COMPREHENSIVE META TAGS & SEO:
- Enhanced meta description (150-160 characters, SEO-optimized)
- Relevant keywords meta tag based on PRD content
- Open Graph tags for Facebook/social media sharing
- Twitter Card meta tags for rich previews
- Author, robots, and canonical meta tags

🚀 PERFORMANCE OPTIMIZATION:
- Resource preloading for critical CSS and JavaScript files
- DNS prefetch hints for external resources
- Theme color and mobile browser optimization
- Professional inline SVG favicon with branding

♿ ENHANCED ACCESSIBILITY:
- ARIA live region for screen reader announcements
- Comprehensive ARIA attributes and labels
- Proper heading hierarchy and landmark roles
- Enhanced semantic structure with descriptive IDs
- Screen reader optimized content structure

🎯 PROFESSIONAL STRUCTURE:
- Proper HTML5 semantic elements (header, main, nav, section, aside, footer)
- Enhanced navigation with aria-label attributes
- Professional site title and tagline structure
- Optimized for the JavaScript functionality from Stage 1

Generate production-ready HTML that supports professional JavaScript functionality and demonstrates exceptional attention to SEO and accessibility details.`,

  CSS_GENERATION_V2: `Generate professional design system with 40% more features and glass morphism effects. This is Stage 3 of the V2 6-stage generation system.

JavaScript Context (from Stage 1):
{js_content}

HTML Structure (from Stage 2):
{html_content}

PRD Content:
{prd_content}

Additional Instructions:
{user_prompt}

V2 ENHANCED CSS REQUIREMENTS:

🎨 COMPREHENSIVE DESIGN SYSTEM (MANDATORY):
- 22+ semantic colors with hover variants (primary, secondary, success, warning, danger, info + hover states)
- Typography scale: --font-xs to --font-4xl (8-tier system)
- Spacing scale: --space-1 to --space-20 (consistent spacing system)
- 5-tier shadow system: --shadow-xs to --shadow-xl plus glow effects
- Border radius system: --radius-sm to --radius-xl
- Z-index scale for proper layering

✨ GLASS MORPHISM & ADVANCED EFFECTS:
- Glass morphism with backdrop-filter effects
- Enhanced hover states with smooth micro-interactions
- Professional button system with overlay effects and transforms
- Advanced card system with lift animations and glow effects
- Smooth transitions using cubic-bezier timing functions

🚀 PROFESSIONAL INTERACTIONS:
- Micro-interactions: hover transforms, smooth transitions
- Loading state styling with aria-busy support
- Enhanced focus states with proper contrast ratios
- Professional form styling with validation states
- Interactive elements with visual feedback

📱 ENHANCED RESPONSIVE DESIGN:
- Mobile-first approach with comprehensive breakpoints
- Enhanced touch targets for mobile devices
- Print stylesheet for professional reports
- High contrast mode support for accessibility
- Reduced motion support for user preferences

⚡ PERFORMANCE OPTIMIZATIONS:
- Optimized font rendering and smoothing
- Efficient CSS custom properties usage
- Minimal reflows with transform-based animations
- Optimized selector specificity

Target: ~35KB CSS (40% more features than basic ~25KB while maintaining performance)

Generate professional-grade CSS that demonstrates exceptional visual polish and attention to detail.`,

  JS_GENERATION_V2: `Generate professional-grade JavaScript functionality with enhanced UX patterns and performance optimizations. This is Stage 1 of the V2 6-stage generation system.

PRD Content:
{prd_content}

Additional Instructions:
{user_prompt}

V2 ENHANCED JAVASCRIPT REQUIREMENTS:

🚀 PROFESSIONAL UX PATTERNS (MANDATORY):
- Loading State Management: Implement setLoadingState() function with aria-busy states and visual indicators
- Error Handling: Context-aware user-friendly error messages with recovery patterns
- Success Feedback: Professional success messages and visual confirmations
- Debounced Functions: Performance-critical operations must use debouncing
- Lazy Loading: Non-critical features load on idle for optimal performance

⌨️ ENHANCED ACCESSIBILITY & KEYBOARD NAVIGATION:
- Comprehensive ARIA support with live regions for announcements
- Keyboard shortcuts (Ctrl+R, Ctrl+E, Ctrl+Shift+C) where applicable
- Enhanced focus management with proper focus trapping in modals
- Screen reader announcements for dynamic content changes

⚡ PERFORMANCE OPTIMIZATIONS:
- Efficient DOM updates with minimal reflows
- Event delegation for dynamic content
- Optimized localStorage operations with error handling
- Memory leak prevention with proper cleanup

🎯 CODE STRUCTURE:
- Modern ES6+ patterns with async/await
- Comprehensive error handling with try/catch blocks
- Detailed comments explaining functionality
- Modular functions for reusability
- State management with proper persistence

Generate production-ready JavaScript that demonstrates exceptional attention to detail and professional development practices.`,

  VALIDATION_V2: `Perform comprehensive quality assurance and validation. This is Stage 4 of the V2 6-stage generation system.

Generated Files:
JavaScript: {js_content}
HTML: {html_content}
CSS: {css_content}

PRD Content:
{prd_content}

V2 ENHANCED VALIDATION REQUIREMENTS:
- Design system validation: Verify all color, typography, and spacing tokens are properly used
- Accessibility audit: WCAG 2.1 compliance verification with detailed recommendations
- Performance analysis: Bundle size analysis, loading performance metrics
- SEO validation: Meta tags completeness, structured data verification
- Cross-browser compatibility: Modern browser feature usage verification
- Code quality assessment: Best practices compliance, security considerations

Generate a comprehensive integration report with validation results and recommendations.`,

  QUALITY_ENHANCEMENT_V2: `Apply professional polish and advanced features to all generated files. This is Stage 5 of the V2 6-stage generation system.

Current Generated Files:
JavaScript: {js_content}
HTML: {html_content}
CSS: {css_content}
Validation Report: {validation_content}

PRD Content:
{prd_content}

V2 QUALITY ENHANCEMENT REQUIREMENTS:
- JavaScript: Enhance with additional loading states, error handling patterns, and keyboard navigation
- CSS: Apply advanced glass morphism effects, micro-interactions, and enhanced animations
- HTML: Add performance optimizations, enhanced accessibility attributes, and SEO improvements
- Overall: Ensure professional polish that matches god-tier quality standards

Generate enhanced versions of all files with professional patterns applied.`,

  PRODUCTION_OPTIMIZATION_V2: `Final production-ready optimizations and comprehensive documentation. This is Stage 6 of the V2 6-stage generation system.

Enhanced Files:
JavaScript: {js_content}
HTML: {html_content}
CSS: {css_content}
Enhancement Report: {enhancement_content}

PRD Content:
{prd_content}

V2 PRODUCTION OPTIMIZATION REQUIREMENTS:
- Performance optimization recommendations
- Comprehensive README with setup instructions
- Deployment guides for various platforms
- Compatibility testing results
- Production-ready file structure recommendations
- Security and performance best practices documentation

Generate comprehensive production documentation and optimization recommendations.`,

  ENHANCEMENT: `Review and enhance the following code based on the user's feedback and suggestions. Maintain the existing functionality while implementing the requested improvements.

Current Code:
{current_code}

User Feedback:
{user_feedback}

Generate the improved version of the code.`,
};

// Regex Patterns
export const REGEX_PATTERNS = {
  EMAIL: /^[^\s@]+@[^\s@]+\.[^\s@]+$/,
  URL: /^https?:\/\/(www\.)?[-a-zA-Z0-9@:%._\+~#=]{1,256}\.[a-zA-Z0-9()]{1,6}\b([-a-zA-Z0-9()@:%_\+.~#?&//=]*)$/,
  MARKDOWN_HEADING: /^(#{1,6})\s+(.+)$/gm,
  MARKDOWN_CODE_BLOCK: /```(\w+)?\n([\s\S]*?)```/g,
  HTML_TAG: /<[^>]+>/g,
  CSS_SELECTOR: /([.#]?[a-zA-Z][a-zA-Z0-9_-]*)\s*{/g,
  JS_FUNCTION: /function\s+([a-zA-Z_$][a-zA-Z0-9_$]*)\s*\(/g,
};

// Animation Durations
export const ANIMATION_DURATIONS = {
  FAST: 150,
  NORMAL: 250,
  SLOW: 350,
  EXTRA_SLOW: 500,
};

// Keyboard Shortcuts
export const KEYBOARD_SHORTCUTS = {
  SAVE: 'Ctrl+S',
  GENERATE: 'Ctrl+Enter',
  NEW_PROJECT: 'Ctrl+N',
  OPEN_SETTINGS: 'Ctrl+,',
  TOGGLE_PREVIEW: 'Ctrl+P',
  TOGGLE_SIDEBAR: 'Ctrl+B',
  FIND: 'Ctrl+F',
  REPLACE: 'Ctrl+H',
};

// Feature Flags
export const FEATURE_FLAGS = {
  ENABLE_LOCAL_AI: false, // Will be enabled when WebLLM is integrated
  ENABLE_VOICE_INPUT: true,
  ENABLE_COLLABORATIVE_EDITING: false,
  ENABLE_VERSION_CONTROL: false,
  ENABLE_PLUGIN_SYSTEM: false,
  ENABLE_ADVANCED_ANALYTICS: false,
};

// Content Security Policy
export const CSP_DIRECTIVES = {
  DEFAULT_SRC: "'self'",
  SCRIPT_SRC: "'self' 'unsafe-inline' https://cdn.jsdelivr.net",
  STYLE_SRC: "'self' 'unsafe-inline' https://fonts.googleapis.com https://cdn.jsdelivr.net",
  FONT_SRC: "'self' https://fonts.gstatic.com",
  CONNECT_SRC: "'self' https://api.openai.com",
  IMG_SRC: "'self' data: blob:",
  FRAME_SRC: "'self' blob:",
  OBJECT_SRC: "'none'",
  BASE_URI: "'self'",
  FORM_ACTION: "'self'",
};

// Export all constants as a single object for convenience
export default {
  APP_CONFIG,
  API_CONFIG,
  AI_MODELS,
  FILE_TYPES,
  FILE_EXTENSIONS,
  GENERATION_STEPS,
  GENERATION_STEP_LABELS,
  UI_STATES,
  DEVICE_TYPES,
  DEVICE_DIMENSIONS,
  TOAST_TYPES,
  STORAGE_KEYS,
  DEFAULT_SETTINGS,
  ERROR_MESSAGES,
  SUCCESS_MESSAGES,
  PROMPT_TEMPLATES,
  REGEX_PATTERNS,
  ANIMATION_DURATIONS,
  KEYBOARD_SHORTCUTS,
  FEATURE_FLAGS,
  CSP_DIRECTIVES,

  // ========================================
  // BACKWARD COMPATIBILITY EXPORTS
  // ========================================

  // Legacy 4-stage system for backward compatibility
  LEGACY_GENERATION_STAGES: [
    {
      id: 1,
      name: 'JavaScript Functionality Generation',
      description: 'Generate interactive JavaScript functionality',
      outputFile: 'script.js',
      dependencies: []
    },
    {
      id: 2,
      name: 'HTML Structure Generation',
      description: 'Generate semantic HTML structure',
      outputFile: 'index.html',
      dependencies: ['script.js']
    },
    {
      id: 3,
      name: 'CSS Styling Generation',
      description: 'Generate CSS styles',
      outputFile: 'styles.css',
      dependencies: ['script.js', 'index.html']
    },
    {
      id: 4,
      name: 'Cross-Reference Validation & Integration',
      description: 'Validate cross-references and generate integration report',
      outputFile: 'integration-report.md',
      dependencies: ['script.js', 'index.html', 'styles.css']
    }
  ],

  // Legacy prompt templates for backward compatibility
  LEGACY_PROMPT_TEMPLATES: {
    HTML_GENERATION: PROMPT_TEMPLATES.HTML_GENERATION_V2,
    CSS_GENERATION: PROMPT_TEMPLATES.CSS_GENERATION_V2,
    JS_GENERATION: PROMPT_TEMPLATES.JS_GENERATION_V2,
    SYSTEM_PROMPT: PROMPT_TEMPLATES.SYSTEM_PROMPT
  }
};
