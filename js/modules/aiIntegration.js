/**
 * OneShot AI - AI Integration Module (ENHANCED RESPONSE PARSING VERSION)
 * Handles OpenAI API integration and prompt management
 * Last Updated: 2025-01-27 - Enhanced response parsing and error handling
 */

import { API_CONFIG, AI_MODELS, PROMPT_TEMPLATES, ERROR_MESSAGES } from '../utils/constants.js';
import storage from '../utils/storage.js';

/**
 * AIIntegration class for managing AI services
 */
class AIIntegration {
  constructor() {
    this.apiKey = null;
    this.baseUrl = API_CONFIG.openai.baseUrl;
    this.model = API_CONFIG.openai.defaultModel;
    this.isInitialized = false;
    this.requestQueue = [];
    this.isProcessing = false;

    // Version check for debugging
    this.version = 'ENHANCED_RESPONSE_PARSING_v2.0';
    console.log('🔧 AIIntegration initialized with version:', this.version);
    console.log('🔧 Enhanced response parsing and detailed error handling active');

    this.init();
  }

  /**
   * Initialize AI integration
   */
  async init() {
    try {
      console.log('🔐 AIIntegration.init() - Starting initialization...');

      this.apiKey = await storage.getApiKey();
      console.log('🔐 AIIntegration.init() - Retrieved API key:', {
        hasApiKey: !!this.apiKey,
        keyLength: this.apiKey ? this.apiKey.length : 0,
        startsWithSk: this.apiKey ? this.apiKey.startsWith('sk-') : false
      });

      // Load user's preferred model or use default
      const userPreferences = storage.getUserPreferences();
      this.model = userPreferences.aiModel || API_CONFIG.openai.defaultModel;
      console.log('🔐 AIIntegration.init() - Model set to:', this.model);

      this.isInitialized = true;
      console.log('✅ AIIntegration.init() - Initialization completed successfully');
    } catch (error) {
      console.error('❌ AIIntegration.init() - Failed to initialize:', error);
    }
  }

  /**
   * Set API key
   * @param {string} apiKey - OpenAI API key
   */
  async setApiKey(apiKey) {
    if (!apiKey || typeof apiKey !== 'string') {
      throw new Error('Invalid API key provided');
    }

    if (!apiKey.startsWith('sk-')) {
      throw new Error('API key must start with "sk-"');
    }

    console.log('🔑 AIIntegration.setApiKey() - Setting API key...', {
      keyLength: apiKey.length,
      startsWithSk: apiKey.startsWith('sk-'),
      preview: apiKey.substring(0, 10) + '...'
    });

    try {
      // Save to storage first
      console.log('🔑 AIIntegration.setApiKey() - Calling storage.saveApiKey()...');
      await storage.saveApiKey(apiKey);
      console.log('✅ AIIntegration.setApiKey() - Storage save completed');

      // Only set in memory after successful storage
      this.apiKey = apiKey;
      this.isInitialized = true;

      console.log('✅ AIIntegration.setApiKey() - API key set and saved successfully');

      // Verify it was saved by trying to retrieve it
      const retrievedKey = await storage.getApiKey();
      if (retrievedKey === apiKey) {
        console.log('✅ AIIntegration.setApiKey() - Verification successful - key can be retrieved');
      } else {
        console.error('⚠️ AIIntegration.setApiKey() - Verification failed - retrieved key does not match');
      }

    } catch (error) {
      console.error('❌ AIIntegration.setApiKey() - Failed to save API key:', error);
      throw new Error(`Failed to save API key: ${error.message}`);
    }
  }

  /**
   * Get API key
   * @returns {string|null} API key
   */
  getApiKey() {
    return this.apiKey;
  }

  /**
   * Check if API key is configured
   * @returns {boolean} True if API key is available
   */
  hasApiKey() {
    const hasKey = !!this.apiKey;
    console.log('🔐 AIIntegration.hasApiKey() - Check result:', {
      hasApiKey: hasKey,
      keyLength: this.apiKey ? this.apiKey.length : 0,
      isInitialized: this.isInitialized
    });
    return hasKey;
  }

  /**
   * Get current API key (for debugging/display purposes)
   * @returns {string|null} Current API key or null
   */
  getApiKey() {
    return this.apiKey;
  }

  /**
   * Clear API key
   */
  async clearApiKey() {
    try {
      await storage.clearApiKey();
      this.apiKey = null;
      this.isInitialized = false;
    } catch (error) {
      console.error('Failed to clear API key:', error);
    }
  }

  /**
   * Generate HTML from PRD content
   * @param {string} prdContent - PRD content
   * @param {string} userPrompt - Additional user instructions
   * @returns {Promise<string>} Generated HTML
   */
  async generateHtml(prdContent, userPrompt = '') {
    const prompt = PROMPT_TEMPLATES.HTML_GENERATION
      .replace('{prd_content}', prdContent)
      .replace('{user_prompt}', userPrompt);

    return await this.makeRequest(prompt, {
      temperature: 0.7,
      maxTokens: 3000
    });
  }

  /**
   * Generate CSS from HTML and PRD content
   * @param {string} htmlContent - Generated HTML content
   * @param {string} prdContent - PRD content
   * @param {string} userPrompt - Additional user instructions
   * @returns {Promise<string>} Generated CSS
   */
  async generateCss(htmlContent, prdContent, userPrompt = '') {
    const prompt = PROMPT_TEMPLATES.CSS_GENERATION
      .replace('{html_content}', htmlContent)
      .replace('{prd_content}', prdContent)
      .replace('{user_prompt}', userPrompt);

    return await this.makeRequest(prompt, {
      temperature: 0.6,
      maxTokens: 2500
    });
  }

  /**
   * Generate JavaScript from HTML, CSS, and PRD content
   * @param {string} htmlContent - Generated HTML content
   * @param {string} cssContent - Generated CSS content
   * @param {string} prdContent - PRD content
   * @param {string} userPrompt - Additional user instructions
   * @returns {Promise<string>} Generated JavaScript
   */
  async generateJavaScript(htmlContent, cssContent, prdContent, userPrompt = '') {
    const prompt = PROMPT_TEMPLATES.JS_GENERATION
      .replace('{html_content}', htmlContent)
      .replace('{css_content}', cssContent)
      .replace('{prd_content}', prdContent)
      .replace('{user_prompt}', userPrompt);

    return await this.makeRequest(prompt, {
      temperature: 0.8,
      maxTokens: 3500
    });
  }

  /**
   * Enhance existing code based on user feedback
   * @param {string} currentCode - Current code to enhance
   * @param {string} userFeedback - User feedback and suggestions
   * @returns {Promise<string>} Enhanced code
   */
  async enhanceCode(currentCode, userFeedback) {
    const prompt = PROMPT_TEMPLATES.ENHANCEMENT
      .replace('{current_code}', currentCode)
      .replace('{user_feedback}', userFeedback);

    return await this.makeRequest(prompt, {
      temperature: 0.7,
      maxTokens: 4000
    });
  }

  /**
   * Enhance user prompt using AI
   * @param {string} userPrompt - Original user prompt
   * @returns {Promise<string>} Enhanced prompt
   */
  async enhancePrompt(userPrompt) {
    const systemPrompt = `You are an expert at improving user prompts for web development. Take the following user prompt and enhance it to be more specific, clear, and actionable for generating high-quality web application code. Keep the original intent but add helpful details about best practices, accessibility, and modern web standards.

Original prompt: "${userPrompt}"

Enhanced prompt:`;

    return await this.makeRequest(systemPrompt, {
      temperature: 0.5,
      maxTokens: 500
    });
  }

  /**
   * Generate code using AI with custom prompt and options
   * @param {string} prompt - Custom prompt for code generation
   * @param {Object} options - Generation options (temperature, maxTokens, etc.)
   * @returns {Promise<string>} Generated code
   */
  async generateCode(prompt, options = {}) {
    console.log(`🔧 generateCode called with maxTokens: ${options.maxTokens}`);

    const defaultOptions = {
      temperature: 0.7,
      maxTokens: 3000
    };

    const requestOptions = { ...defaultOptions, ...options };

    return await this.makeRequest(prompt, requestOptions);
  }

  /**
   * Make API request to OpenAI
   * @param {string} prompt - Prompt to send
   * @param {Object} options - Request options
   * @returns {Promise<string>} API response
   */
  async makeRequest(prompt, options = {}) {
    if (!this.hasApiKey()) {
      throw new Error(ERROR_MESSAGES.API_KEY_REQUIRED);
    }

    const modelConfig = this.getModelConfig(options.model || this.model);
    const requestOptions = this.buildModelSpecificOptions(modelConfig, options);

    try {
      console.log('makeRequest: About to call sendRequest with options:', requestOptions);
      const response = await this.sendRequest(prompt, requestOptions);
      console.log('makeRequest: sendRequest completed successfully, about to extract content');
      console.log('makeRequest: Response received, type:', typeof response, 'keys:', response ? Object.keys(response) : 'null');

      const extractedContent = this.extractContent(response);
      console.log('makeRequest: Content extraction successful, length:', extractedContent.length);
      return extractedContent;
    } catch (error) {
      console.error('makeRequest: Error occurred in makeRequest:', error);

      // Check if this is a GPT-5 model error and try fallback
      const isGPT5Model = (options.model || this.model).startsWith('gpt-5');
      if (isGPT5Model && (error.message.includes('404') || error.message.includes('model') || error.message.includes('not found'))) {
        console.error('🔄 GPT-5 model not available, attempting fallback to GPT-4...');

        try {
          // Retry with GPT-4 as fallback
          const fallbackOptions = { ...requestOptions, model: 'gpt-4' };
          const fallbackModelConfig = this.getModelConfig('gpt-4');
          const fallbackRequestOptions = this.buildModelSpecificOptions(fallbackModelConfig, fallbackOptions);

          console.log('🔄 Fallback to GPT-4 with options:', fallbackRequestOptions);

          const fallbackResponse = await this.sendRequest(prompt, fallbackRequestOptions);
          const extractedContent = this.extractContent(fallbackResponse);

          console.error('✅ GPT-4 fallback successful, content length:', extractedContent.length);
          return extractedContent;

        } catch (fallbackError) {
          console.error('❌ GPT-4 fallback also failed:', fallbackError);
          // Continue with original error handling
        }
      }

      console.error('makeRequest: Error occurred in makeRequest:', error);
      console.error('makeRequest: Error name:', error.name);
      console.error('makeRequest: Error message:', error.message);

      // Check if this is a timeout error - use progressive timeout retry
      if (error.name === 'AbortError' || error.message.includes('timed out')) {
        console.log('🔄 Timeout detected, attempting progressive timeout retry...');
        try {
          const response = await this.retryRequestWithProgressiveTimeout(prompt, requestOptions);
          console.log('makeRequest: Progressive timeout retry successful, extracting content');
          const extractedContent = this.extractContent(response);
          console.log('makeRequest: Content extraction successful after retry, length:', extractedContent.length);
          return extractedContent;
        } catch (retryError) {
          console.error('makeRequest: Progressive timeout retry failed:', retryError);
          throw this.handleApiError(retryError);
        }
      }

      // Check if this is a parameter compatibility error
      if (error.message && error.message.includes('temperature') && error.message.includes('does not support')) {
        console.warn('Temperature parameter not supported by model, retrying with default parameters');
        // Retry with model defaults
        const fallbackOptions = this.buildModelSpecificOptions(modelConfig, options, true);
        try {
          console.log('makeRequest: Attempting fallback request with options:', fallbackOptions);
          const response = await this.sendRequest(prompt, fallbackOptions);
          console.log('makeRequest: Fallback sendRequest completed, extracting content');
          return this.extractContent(response);
        } catch (fallbackError) {
          console.error('Fallback request also failed:', fallbackError);
          throw this.handleApiError(fallbackError);
        }
      }

      console.error('makeRequest: Handling API error:', error.message);
      throw this.handleApiError(error);
    }
  }

  /**
   * Build model-specific request options
   * @param {Object} modelConfig - Model configuration
   * @param {Object} options - User-provided options
   * @param {boolean} useDefaults - Force use of model defaults
   * @returns {Object} Model-specific request options
   */
  buildModelSpecificOptions(modelConfig, options, useDefaults = false) {
    // Force minimum token allocation for reliable generation
    let maxCompletionTokens = options.maxTokens || modelConfig.maxTokens || API_CONFIG.openai.maxTokens;

    // Force minimum of 8000 tokens to prevent token limit issues
    if (maxCompletionTokens < 8000) {
      console.log(`🔧 Token limit increased from ${maxCompletionTokens} to 8000 for reliable generation`);
      maxCompletionTokens = 8000;
    }

    const requestOptions = {
      model: options.model || this.model,
      max_completion_tokens: maxCompletionTokens
    };

    // Handle temperature parameter based on model support
    if (modelConfig.supportsCustomTemperature && !useDefaults) {
      requestOptions.temperature = options.temperature || modelConfig.defaultTemperature || API_CONFIG.openai.temperature;
    } else {
      // Use model's default temperature or omit the parameter
      if (modelConfig.defaultTemperature !== undefined) {
        requestOptions.temperature = modelConfig.defaultTemperature;
      }
      // If no default is specified, omit temperature to use API default
    }

    // Handle other parameters based on model support
    if (modelConfig.supportsCustomTopP && !useDefaults) {
      requestOptions.top_p = options.top_p || 1;
    }

    if (modelConfig.supportsFrequencyPenalty && !useDefaults) {
      requestOptions.frequency_penalty = options.frequency_penalty || 0;
    }

    if (modelConfig.supportsPresencePenalty && !useDefaults) {
      requestOptions.presence_penalty = options.presence_penalty || 0;
    }

    return requestOptions;
  }

  /**
   * Calculate dynamic timeout based on request parameters
   * @param {Object} options - Request options
   * @param {string} prompt - Request prompt
   * @returns {number} Timeout in milliseconds
   */
  calculateDynamicTimeout(options, prompt) {
    const baseTimeout = API_CONFIG.openai.timeout; // 60 seconds
    const maxTokens = options.max_tokens || options.max_completion_tokens || 1000;
    const promptLength = prompt.length;

    // Base timeout multipliers
    let timeoutMultiplier = 1;

    // Increase timeout for high token requests
    if (maxTokens >= 3000) {
      timeoutMultiplier = 2.5; // 150 seconds for 3000+ tokens
    } else if (maxTokens >= 2000) {
      timeoutMultiplier = 2.0; // 120 seconds for 2000+ tokens
    } else if (maxTokens >= 1500) {
      timeoutMultiplier = 1.5; // 90 seconds for 1500+ tokens
    }

    // Increase timeout for long prompts (complex requests)
    if (promptLength > 5000) {
      timeoutMultiplier += 0.5;
    } else if (promptLength > 3000) {
      timeoutMultiplier += 0.3;
    }

    // Model-specific adjustments
    if (options.model === 'gpt-5' || options.model === 'gpt-4') {
      timeoutMultiplier += 0.5; // Extra time for advanced models
    }

    const calculatedTimeout = Math.round(baseTimeout * timeoutMultiplier);
    const maxTimeout = 300000; // 5 minutes maximum

    const finalTimeout = Math.min(calculatedTimeout, maxTimeout);

    console.log(`🕐 Dynamic timeout calculation:`, {
      baseTimeout: baseTimeout / 1000 + 's',
      maxTokens,
      promptLength,
      model: options.model,
      multiplier: timeoutMultiplier,
      calculatedTimeout: calculatedTimeout / 1000 + 's',
      finalTimeout: finalTimeout / 1000 + 's'
    });

    return finalTimeout;
  }

  /**
   * Send HTTP request to OpenAI API
   * @param {string} prompt - Prompt to send
   * @param {Object} options - Request options
   * @returns {Promise<Object>} API response
   */
  async sendRequest(prompt, options) {
    const controller = new AbortController();
    const dynamicTimeout = this.calculateDynamicTimeout(options, prompt);

    // Determine which API endpoint to use based on model
    const modelConfig = this.getModelConfig(options.model || this.model);
    const isGPT5Model = modelConfig.apiEndpoint === 'responses';

    console.log(`🔧 Using ${modelConfig.apiEndpoint} API for ${options.model || this.model}`);

    if (isGPT5Model) {
      return await this.sendResponsesAPIRequest(prompt, options, controller, dynamicTimeout);
    } else {
      return await this.sendChatCompletionsRequest(prompt, options, controller, dynamicTimeout);
    }
  }

  /**
   * Send request to GPT-5 Responses API
   * @param {string} prompt - Prompt to send
   * @param {Object} options - Request options
   * @param {AbortController} controller - Abort controller
   * @param {number} timeout - Request timeout
   * @returns {Promise<Object>} API response
   */
  async sendResponsesAPIRequest(prompt, options, controller, timeout) {
    const modelConfig = this.getModelConfig(options.model || this.model);

    // Build GPT-5 Responses API payload
    const requestPayload = {
      model: options.model || this.model,
      input: prompt,
      reasoning: {
        effort: options.reasoning || modelConfig.defaultReasoning || 'medium'
      },
      text: {
        verbosity: options.verbosity || modelConfig.defaultVerbosity || 'medium'
      },
      max_output_tokens: options.max_completion_tokens
    };

    console.log(`🔧 GPT-5 request: ${requestPayload.max_output_tokens} tokens, ${requestPayload.reasoning.effort} reasoning`);

    const timeoutId = setTimeout(() => {
      console.log(`⏰ GPT-5 Request timeout after ${timeout / 1000} seconds`);
      controller.abort();
    }, timeout);

    try {
      const response = await fetch(`${this.baseUrl}/responses`, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${this.apiKey}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify(requestPayload),
        signal: controller.signal
      });

      clearTimeout(timeoutId);

      if (!response.ok) {
        const errorText = await response.text();
        console.error(`❌ GPT-5 API error:`, errorText);
        throw new Error(`GPT-5 API request failed: ${response.status} ${response.statusText} - ${errorText}`);
      }

      const data = await response.json();
      console.log(`✅ GPT-5 response received: ${data.status}`);

      // Transform GPT-5 response to match expected format
      let extractedContent = '';

      // GPT-5 Responses API returns: { output: [{ type: "message", content: [{ type: "output_text", text: "..." }] }] }
      if (data.output && Array.isArray(data.output)) {
        // Find the message output in the array
        const messageOutput = data.output.find(item => item.type === 'message');
        if (messageOutput && messageOutput.content && Array.isArray(messageOutput.content)) {
          // Find the output_text content
          const textContent = messageOutput.content.find(item => item.type === 'output_text');
          if (textContent && textContent.text) {
            extractedContent = textContent.text;
          }
        }
      }

      // Fallback to legacy format if new format fails
      if (!extractedContent) {
        extractedContent = data.output_text || data.output || '';
        console.warn('GPT-5 response: Using fallback content extraction');
      }

      console.log('GPT-5 response: Successfully extracted content, length:', extractedContent.length);

      return {
        choices: [{
          message: {
            content: extractedContent,
            role: 'assistant'
          },
          finish_reason: data.status === 'completed' ? 'stop' : (data.incomplete_details?.reason || 'stop'),
          index: 0
        }]
      };

    } catch (error) {
      clearTimeout(timeoutId);
      console.error(`❌ GPT-5 API request failed:`, error);
      throw error;
    }
  }

  /**
   * Send request to Chat Completions API (GPT-4, GPT-3.5, etc.)
   * @param {string} prompt - Prompt to send
   * @param {Object} options - Request options
   * @param {AbortController} controller - Abort controller
   * @param {number} timeout - Request timeout
   * @returns {Promise<Object>} API response
   */
  async sendChatCompletionsRequest(prompt, options, controller, timeout) {
    const timeoutId = setTimeout(() => {
      console.log(`⏰ Chat Completions timeout after ${timeout / 1000} seconds`);
      controller.abort();
    }, timeout);

    // Build the request payload for Chat Completions API
    const requestPayload = {
      model: options.model,
      messages: [
        {
          role: 'system',
          content: PROMPT_TEMPLATES.SYSTEM_PROMPT
        },
        {
          role: 'user',
          content: prompt
        }
      ],
      max_completion_tokens: options.max_completion_tokens
    };

    // Only add optional parameters if they exist in options
    if (options.temperature !== undefined) {
      requestPayload.temperature = options.temperature;
    }
    if (options.top_p !== undefined) {
      requestPayload.top_p = options.top_p;
    }
    if (options.frequency_penalty !== undefined) {
      requestPayload.frequency_penalty = options.frequency_penalty;
    }
    if (options.presence_penalty !== undefined) {
      requestPayload.presence_penalty = options.presence_penalty;
    }

    console.log(`🔧 Chat Completions request: ${requestPayload.model}, ${requestPayload.max_completion_tokens} tokens`);

    try {
      const response = await fetch(`${this.baseUrl}/chat/completions`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${this.apiKey}`
        },
        body: JSON.stringify(requestPayload),
        signal: controller.signal
      });

      clearTimeout(timeoutId);

      if (!response.ok) {
        const errorData = await response.json().catch(() => ({}));
        throw new Error(`API request failed: ${response.status} ${response.statusText} - ${errorData.error?.message || 'Unknown error'}`);
      }

      console.log('sendRequest: Attempting to parse JSON response...');
      const jsonResponse = await response.json();
      console.log('sendRequest: JSON parsing successful');

      // Log response structure for debugging
      console.log('sendRequest: About to log response structure...');
      this.logResponseStructure(jsonResponse);
      console.log('sendRequest: Response structure logged, returning response');

      return jsonResponse;
    } catch (error) {
      clearTimeout(timeoutId);

      console.error('sendRequest: Error occurred in sendRequest method:', error);
      console.error('sendRequest: Error name:', error.name);
      console.error('sendRequest: Error message:', error.message);
      console.error('sendRequest: Error stack:', error.stack);

      // Enhanced error logging for response parsing issues
      if (error.name === 'SyntaxError' && error.message.includes('JSON')) {
        console.error('JSON parsing error - response may not be valid JSON');
        console.error('Response status:', response?.status);
        console.error('Response headers:', response?.headers);
        throw new Error('Invalid JSON response from AI service. The service may be experiencing issues.');
      }

      // Log the original error before re-throwing
      console.error('sendRequest: Re-throwing original error:', error.message);
      throw error;
    }
  }

  /**
   * Log response structure for debugging purposes
   * @param {Object} response - API response to log
   */
  logResponseStructure(response) {
    if (!response) {
      console.log('Response structure: null/undefined');
      return;
    }

    const structure = {
      type: typeof response,
      keys: Object.keys(response),
      hasChoices: 'choices' in response,
      hasError: 'error' in response,
      choicesCount: response.choices ? response.choices.length : 0
    };

    if (response.choices && response.choices.length > 0) {
      const firstChoice = response.choices[0];
      structure.firstChoice = {
        type: typeof firstChoice,
        keys: Object.keys(firstChoice || {}),
        hasMessage: 'message' in (firstChoice || {}),
        hasText: 'text' in (firstChoice || {}),
        hasDelta: 'delta' in (firstChoice || {}),
        hasContent: 'content' in (firstChoice || {})
      };

      if (firstChoice && firstChoice.message) {
        structure.firstChoice.message = {
          type: typeof firstChoice.message,
          keys: Object.keys(firstChoice.message),
          hasContent: 'content' in firstChoice.message,
          contentType: typeof firstChoice.message.content
        };
      }
    }

    if (response.error) {
      structure.error = {
        type: typeof response.error,
        message: response.error.message,
        code: response.error.code
      };
    }

    console.log('OpenAI Response Structure Analysis:', structure);
  }

  /**
   * Extract content from API response with robust validation and fallback strategies
   * @param {Object} response - API response
   * @returns {string} Extracted content
   */
  extractContent(response) {
    // DEBUGGING: Log that we're using the NEW enhanced extractContent method
    console.log('🔧 ENHANCED extractContent method called - Response parsing fix is active!');
    console.log('🔧 This should NOT show the generic "Received invalid response from AI service" error');

    // Log the response structure for debugging
    console.log('OpenAI API Response Structure:', {
      hasResponse: !!response,
      responseType: typeof response,
      hasChoices: !!(response && response.choices),
      choicesLength: response && response.choices ? response.choices.length : 0,
      responseKeys: response ? Object.keys(response) : []
    });

    // Detailed validation with specific error messages
    if (!response) {
      console.error('extractContent: Response is null or undefined');
      throw new Error('No response received from AI service. The API request may have failed silently.');
    }

    if (typeof response !== 'object') {
      console.error('extractContent: Response is not an object:', typeof response, response);
      throw new Error(`Invalid response type: expected object, got ${typeof response}`);
    }

    // Check for OpenAI API error format
    if (response.error) {
      console.error('extractContent: API returned error:', response.error);
      throw new Error(`AI service error: ${response.error.message || 'Unknown API error'}`);
    }

    // Validate choices array
    if (!response.choices) {
      console.error('extractContent: Response missing choices array. Response keys:', Object.keys(response));
      console.error('extractContent: Full response:', JSON.stringify(response, null, 2));
      throw new Error('Invalid response format: missing choices array. This may indicate an API format change.');
    }

    if (!Array.isArray(response.choices)) {
      console.error('extractContent: Choices is not an array:', typeof response.choices, response.choices);
      throw new Error(`Invalid response format: choices should be an array, got ${typeof response.choices}`);
    }

    if (response.choices.length === 0) {
      console.error('extractContent: Choices array is empty');
      throw new Error('Invalid response format: choices array is empty. The AI service may not have generated any content.');
    }

    // Validate first choice
    const choice = response.choices[0];
    console.log('First choice structure:', {
      hasChoice: !!choice,
      choiceType: typeof choice,
      choiceKeys: choice ? Object.keys(choice) : [],
      hasMessage: !!(choice && choice.message),
      messageType: choice && choice.message ? typeof choice.message : 'undefined'
    });

    if (!choice) {
      console.error('extractContent: First choice is null or undefined');
      throw new Error('Invalid response format: first choice is null or undefined');
    }

    if (typeof choice !== 'object') {
      console.error('extractContent: First choice is not an object:', typeof choice, choice);
      throw new Error(`Invalid response format: choice should be an object, got ${typeof choice}`);
    }

    // Handle different response formats (streaming vs non-streaming)
    let content = null;

    // Try standard chat completion format
    if (choice.message && choice.message.content) {
      content = choice.message.content;
      console.log('extractContent: Found content in choice.message.content');
    }
    // Try legacy completion format
    else if (choice.text) {
      content = choice.text;
      console.log('extractContent: Found content in choice.text (legacy format)');
    }
    // Try streaming format
    else if (choice.delta && choice.delta.content) {
      content = choice.delta.content;
      console.log('extractContent: Found content in choice.delta.content (streaming format)');
    }
    // Try direct content field
    else if (choice.content) {
      content = choice.content;
      console.log('extractContent: Found content in choice.content (direct format)');
    }

    if (content === null || content === undefined) {
      console.error('extractContent: No content found in any expected location');
      console.error('extractContent: Choice structure:', JSON.stringify(choice, null, 2));

      // Check if this is a length-limited response
      if (choice.finish_reason === 'length') {
        throw new Error('Response was cut off due to token limit. The prompt may be too long or max_completion_tokens too small. Try reducing the prompt length or increasing the token limit.');
      } else if (choice.finish_reason === 'content_filter') {
        throw new Error('Response was filtered by content policy. Please modify your request to comply with OpenAI usage policies.');
      } else {
        throw new Error('Invalid response format: no content found in message, text, delta, or content fields');
      }
    }

    if (typeof content !== 'string') {
      console.error('extractContent: Content is not a string:', typeof content, content);
      // Try to convert to string as fallback
      try {
        content = String(content);
        console.log('extractContent: Successfully converted content to string');
      } catch (conversionError) {
        throw new Error(`Invalid content type: expected string, got ${typeof content}, and conversion failed`);
      }
    }

    const trimmedContent = content.trim();

    if (trimmedContent.length === 0) {
      console.warn('extractContent: Content is empty after trimming');
      throw new Error('AI service returned empty content. The model may not have generated any response.');
    }

    console.log('extractContent: Successfully extracted content, length:', trimmedContent.length);
    return trimmedContent;
  }

  /**
   * Handle API errors with enhanced response parsing error detection
   * @param {Error} error - Error object
   * @returns {Error} Processed error
   */
  handleApiError(error) {
    // Enhanced timeout error handling
    if (error.name === 'AbortError' || error.message.includes('timed out')) {
      const isComplexRequest = error.message.includes('3000') || error.message.includes('GPT-5');
      const baseMessage = 'Request timed out during AI generation.';

      if (isComplexRequest) {
        return new Error(`${baseMessage} Complex requests with high token counts may require more time. The system has attempted progressive timeout increases. Please try again with a simpler request or check your internet connection.`);
      } else {
        return new Error(`${baseMessage} This may be due to network issues or high server load. Please check your internet connection and try again.`);
      }
    }

    if (error.message.includes('401')) {
      return new Error(ERROR_MESSAGES.API_KEY_REQUIRED);
    }

    if (error.message.includes('429')) {
      return new Error(ERROR_MESSAGES.QUOTA_EXCEEDED);
    }

    if (error.message.includes('network') || error.message.includes('fetch')) {
      return new Error(ERROR_MESSAGES.NETWORK_ERROR);
    }

    // Handle parameter compatibility errors
    if (error.message.includes('temperature') && error.message.includes('does not support')) {
      return new Error('Model parameter compatibility issue. The selected model has parameter restrictions. Please try again or select a different model.');
    }

    if (error.message.includes('Unsupported value')) {
      return new Error('Model parameter not supported. The request contains parameters not supported by the selected model.');
    }

    // Handle response parsing errors with more specific messages
    if (error.message.includes('Invalid response format') || error.message.includes('missing choices array')) {
      return new Error(`Response parsing error: ${error.message}. This may indicate an API format change or service issue.`);
    }

    if (error.message.includes('choices array is empty')) {
      return new Error('AI service did not generate any content. This may be due to content filtering or model limitations. Please try rephrasing your request.');
    }

    if (error.message.includes('no content found')) {
      return new Error('AI service response format is unexpected. The response structure may have changed. Please try again or contact support.');
    }

    if (error.message.includes('Content is not a string')) {
      return new Error('AI service returned content in an unexpected format. Please try again.');
    }

    if (error.message.includes('empty content')) {
      return new Error('AI service returned empty content. The model may have encountered content filtering or generation limits.');
    }

    // Handle JSON parsing errors
    if (error.message.includes('JSON') || error.message.includes('parse')) {
      return new Error('Failed to parse AI service response. The service may be experiencing issues. Please try again.');
    }

    // Default fallback with original error message for debugging
    console.error('Unhandled API error:', error);
    return new Error(`${ERROR_MESSAGES.API_REQUEST_FAILED} (${error.message})`);
  }

  /**
   * Test API connection with current API key
   * @returns {Promise<boolean>} True if connection is successful
   */
  async testConnection() {
    try {
      if (!this.hasApiKey()) {
        throw new Error('No API key configured');
      }

      const response = await this.makeRequest('Test connection. Respond with "OK".', {
        maxTokens: 10,
        temperature: 0
      });

      return response && response.toLowerCase().includes('ok');
    } catch (error) {
      console.error('Connection test failed:', error);
      return false;
    }
  }

  /**
   * Test API key validity without saving it
   * @param {string} apiKey - API key to test
   * @param {string} modelToTest - Model to test with (optional, defaults to gpt-3.5-turbo)
   * @returns {Promise<{valid: boolean, error?: string, model?: string}>} Test result
   */
  async testApiKey(apiKey, modelToTest = 'gpt-3.5-turbo') {
    if (!apiKey || typeof apiKey !== 'string') {
      return { valid: false, error: 'Invalid API key format' };
    }

    if (!apiKey.startsWith('sk-')) {
      return { valid: false, error: 'API key must start with "sk-"' };
    }

    // Store current API key
    const originalApiKey = this.apiKey;

    try {
      // Temporarily set the test API key
      this.apiKey = apiKey;

      console.log('🧪 Testing API key validity with model:', modelToTest);

      // Make a minimal test request with the specified model
      // GPT-5 Responses API requires minimum 16 tokens, GPT-4/3.5 can use 10
      const minTokens = modelToTest.startsWith('gpt-5') ? 16 : 10;

      const response = await this.sendRequest('Test connection. Respond with "OK".', {
        model: modelToTest,
        max_completion_tokens: minTokens,
        temperature: 0
      });

      if (response && response.choices && response.choices[0]) {
        console.log('✅ API key test successful with model:', modelToTest);
        return {
          valid: true,
          model: response.model || modelToTest
        };
      } else {
        console.warn('⚠️ API key test returned unexpected response format');
        return { valid: false, error: 'Unexpected response format' };
      }

    } catch (error) {
      console.error('❌ API key test failed with model', modelToTest, ':', error);

      // Parse specific error types with model context
      if (error.message.includes('401') || error.message.includes('Unauthorized')) {
        return { valid: false, error: 'Invalid API key - authentication failed' };
      } else if (error.message.includes('403') || error.message.includes('Forbidden')) {
        return { valid: false, error: 'API key lacks required permissions' };
      } else if (error.message.includes('404') || error.message.includes('model') || error.message.includes('not found')) {
        // Check if this is a GPT-5 model that's not available
        if (modelToTest.startsWith('gpt-5')) {
          return { valid: false, error: `GPT-5 model (${modelToTest}) is not available with your API key. Try GPT-4 or contact OpenAI for access.` };
        } else {
          return { valid: false, error: `Model ${modelToTest} is not available with your API key` };
        }
      } else if (error.message.includes('429') || error.message.includes('rate limit')) {
        return { valid: false, error: 'Rate limit exceeded - API key may be valid but overused' };
      } else if (error.message.includes('quota') || error.message.includes('billing')) {
        return { valid: false, error: 'API key has exceeded quota or billing issues' };
      } else if (error.message.includes('timed out') || error.name === 'AbortError') {
        return { valid: false, error: 'Request timed out - check your internet connection' };
      } else {
        return { valid: false, error: `Connection failed with ${modelToTest}: ${error.message}` };
      }

    } finally {
      // Restore original API key
      this.apiKey = originalApiKey;
    }
  }

  /**
   * Get available models
   * @returns {Promise<Array>} Array of available models
   */
  async getAvailableModels() {
    if (!this.hasApiKey()) {
      throw new Error(ERROR_MESSAGES.API_KEY_REQUIRED);
    }

    try {
      const response = await fetch(`${this.baseUrl}/models`, {
        headers: {
          'Authorization': `Bearer ${this.apiKey}`
        }
      });

      if (!response.ok) {
        throw new Error('Failed to fetch models');
      }

      const data = await response.json();
      return data.data
        .filter(model => model.id.includes('gpt'))
        .map(model => ({
          id: model.id,
          name: model.id,
          created: model.created
        }))
        .sort((a, b) => b.created - a.created);
    } catch (error) {
      console.error('Failed to get available models:', error);
      return [
        { id: 'gpt-5', name: 'GPT-5', created: 0 },
        { id: 'gpt-4', name: 'GPT-4', created: 0 },
        { id: 'gpt-4-turbo', name: 'GPT-4 Turbo', created: 0 },
        { id: 'gpt-3.5-turbo', name: 'GPT-3.5 Turbo', created: 0 }
      ];
    }
  }

  /**
   * Set API key
   * @param {string} apiKey - OpenAI API key
   */
  async setApiKey(apiKey) {
    if (!apiKey || typeof apiKey !== 'string') {
      throw new Error('Invalid API key provided');
    }

    if (!apiKey.startsWith('sk-')) {
      throw new Error('API key must start with "sk-"');
    }

    console.log('🔑 Setting API key...');

    try {
      // Save to storage first
      await storage.saveApiKey(apiKey);

      // Only set in memory after successful storage
      this.apiKey = apiKey;
      this.isInitialized = true;

      console.log('✅ API key set and saved successfully');
    } catch (error) {
      console.error('Failed to save API key:', error);
      throw new Error(`Failed to save API key: ${error.message}`);
    }
  }

  /**
   * Set model
   * @param {string} model - Model ID
   */
  setModel(model) {
    this.model = model;

    // Save user preference
    const userPreferences = storage.getUserPreferences();
    userPreferences.aiModel = model;
    storage.saveUserPreferences(userPreferences);
  }

  /**
   * Get available AI models
   * @returns {Array} Array of available models
   */
  getAvailableModels() {
    return Object.values(AI_MODELS).map(model => ({
      id: model.id,
      name: model.name,
      description: model.description,
      isDefault: model.isDefault
    }));
  }

  /**
   * Get model configuration
   * @param {string} modelId - Model ID
   * @returns {Object} Model configuration
   */
  getModelConfig(modelId) {
    return AI_MODELS[modelId] || AI_MODELS[API_CONFIG.openai.defaultModel];
  }

  /**
   * Get current model
   * @returns {string} Current model ID
   */
  getModel() {
    return this.model;
  }

  /**
   * Estimate token count for text
   * @param {string} text - Text to count tokens for
   * @returns {number} Estimated token count
   */
  estimateTokenCount(text) {
    // Rough estimation: 1 token ≈ 4 characters for English text
    return Math.ceil(text.length / 4);
  }

  /**
   * Check if text exceeds token limit
   * @param {string} text - Text to check
   * @param {number} maxTokens - Maximum tokens allowed
   * @returns {boolean} True if text exceeds limit
   */
  exceedsTokenLimit(text, maxTokens = API_CONFIG.openai.maxTokens) {
    return this.estimateTokenCount(text) > maxTokens;
  }

  /**
   * Truncate text to fit token limit
   * @param {string} text - Text to truncate
   * @param {number} maxTokens - Maximum tokens allowed
   * @returns {string} Truncated text
   */
  truncateToTokenLimit(text, maxTokens = API_CONFIG.openai.maxTokens) {
    if (!this.exceedsTokenLimit(text, maxTokens)) {
      return text;
    }

    const maxChars = maxTokens * 4; // Rough estimation
    return text.substring(0, maxChars - 100) + '...\n[Content truncated to fit token limit]';
  }

  /**
   * Retry request with progressive timeout increases for timeout errors
   * @param {string} prompt - Request prompt
   * @param {Object} options - Request options
   * @param {number} maxRetries - Maximum number of retries
   * @returns {Promise<Object>} API response
   */
  async retryRequestWithProgressiveTimeout(prompt, options, maxRetries = 3) {
    let lastError;
    let baseTimeout = this.calculateDynamicTimeout(options, prompt);

    for (let attempt = 0; attempt <= maxRetries; attempt++) {
      try {
        // Increase timeout for each retry attempt
        const timeoutMultiplier = 1 + (attempt * 0.5); // 1x, 1.5x, 2x, 2.5x
        const adjustedTimeout = Math.round(baseTimeout * timeoutMultiplier);
        const maxAllowedTimeout = 600000; // 10 minutes absolute maximum
        const finalTimeout = Math.min(adjustedTimeout, maxAllowedTimeout);

        console.log(`🔄 Retry attempt ${attempt + 1}/${maxRetries + 1} with timeout: ${finalTimeout / 1000}s`);

        // Create a modified options object with the adjusted timeout
        const modifiedOptions = { ...options };

        // Use the sendRequestWithCustomTimeout method
        return await this.sendRequestWithCustomTimeout(prompt, modifiedOptions, finalTimeout);

      } catch (error) {
        lastError = error;

        console.log(`❌ Attempt ${attempt + 1} failed:`, error.message);

        if (attempt === maxRetries) {
          console.log(`🚫 All ${maxRetries + 1} attempts failed`);
          break;
        }

        // Don't retry certain errors
        if (error.message.includes('401') || error.message.includes('403') ||
            error.message.includes('API key')) {
          console.log('🚫 Non-retryable error detected, stopping retries');
          break;
        }

        // Only retry timeout errors with progressive timeout
        if (!error.message.includes('timed out') && error.name !== 'AbortError') {
          console.log('🚫 Non-timeout error, stopping progressive timeout retries');
          break;
        }

        // Wait before retry (shorter delay since we're increasing timeout)
        const delay = 2000 + (attempt * 1000); // 2s, 3s, 4s
        console.log(`⏳ Waiting ${delay / 1000}s before retry...`);
        await new Promise(resolve => setTimeout(resolve, delay));
      }
    }

    throw lastError;
  }

  /**
   * Send request with custom timeout
   * @param {string} prompt - Request prompt
   * @param {Object} options - Request options
   * @param {number} customTimeout - Custom timeout in milliseconds
   * @returns {Promise<Object>} API response
   */
  async sendRequestWithCustomTimeout(prompt, options, customTimeout) {
    const controller = new AbortController();
    const timeoutId = setTimeout(() => {
      console.log(`⏰ Custom timeout reached after ${customTimeout / 1000} seconds`);
      controller.abort();
    }, customTimeout);

    // Build the request payload, only including supported parameters
    const requestPayload = {
      model: options.model,
      messages: [
        {
          role: 'system',
          content: PROMPT_TEMPLATES.SYSTEM_PROMPT
        },
        {
          role: 'user',
          content: prompt
        }
      ],
      max_completion_tokens: options.max_tokens
    };

    // Only add optional parameters if they exist in options
    if (options.temperature !== undefined) {
      requestPayload.temperature = options.temperature;
    }
    if (options.top_p !== undefined) {
      requestPayload.top_p = options.top_p;
    }
    if (options.frequency_penalty !== undefined) {
      requestPayload.frequency_penalty = options.frequency_penalty;
    }
    if (options.presence_penalty !== undefined) {
      requestPayload.presence_penalty = options.presence_penalty;
    }

    console.log(`Making API request with custom timeout (${customTimeout / 1000}s) to ${options.model}`);

    try {
      const response = await fetch(`${this.baseUrl}/chat/completions`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${this.apiKey}`
        },
        body: JSON.stringify(requestPayload),
        signal: controller.signal
      });

      clearTimeout(timeoutId);

      if (!response.ok) {
        const errorData = await response.json().catch(() => ({}));
        throw new Error(`API request failed: ${response.status} ${response.statusText} - ${errorData.error?.message || 'Unknown error'}`);
      }

      const jsonResponse = await response.json();
      this.logResponseStructure(jsonResponse);

      return jsonResponse;
    } catch (error) {
      clearTimeout(timeoutId);
      throw error;
    }
  }

  /**
   * Retry failed request with exponential backoff
   * @param {Function} requestFn - Request function to retry
   * @param {number} maxRetries - Maximum number of retries
   * @returns {Promise<any>} Request result
   */
  async retryRequest(requestFn, maxRetries = API_CONFIG.retryAttempts) {
    let lastError;

    for (let attempt = 0; attempt <= maxRetries; attempt++) {
      try {
        return await requestFn();
      } catch (error) {
        lastError = error;

        if (attempt === maxRetries) {
          break;
        }

        // Don't retry certain errors
        if (error.message.includes('401') || error.message.includes('403')) {
          break;
        }

        // Exponential backoff
        const delay = API_CONFIG.retryDelay * Math.pow(2, attempt);
        await new Promise(resolve => setTimeout(resolve, delay));
      }
    }

    throw lastError;
  }
}

// Export the class (not singleton) to ensure fresh instances
export default AIIntegration;

// Also export a singleton instance for backward compatibility
export const aiIntegration = new AIIntegration();
