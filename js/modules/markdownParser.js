/**
 * OneShot AI - Markdown Parser Module
 * Handles parsing of Markdown content, outline generation, and feature extraction
 */

import { REGEX_PATTERNS } from '../utils/constants.js';
import { parseMarkdownOutline, extractFeatures, escapeHtml } from '../utils/helpers.js';

/**
 * MarkdownParser class for processing PRD content
 */
class MarkdownParser {
  constructor() {
    this.content = '';
    this.outline = [];
    this.features = [];
    this.metadata = {};
  }

  /**
   * Parse markdown content
   * @param {string} content - Markdown content to parse
   * @returns {Object} Parsed content data
   */
  parse(content) {
    this.content = content;
    
    // Generate outline from headings
    this.outline = this.generateOutline(content);
    
    // Extract features and requirements
    this.features = this.extractFeatures(content);
    
    // Extract metadata
    this.metadata = this.extractMetadata(content);
    
    // Convert to HTML
    const html = this.toHtml(content);
    
    return {
      content: content,
      html: html,
      outline: this.outline,
      features: this.features,
      metadata: this.metadata,
      wordCount: this.getWordCount(content),
      readingTime: this.getReadingTime(content)
    };
  }

  /**
   * Generate document outline from headings
   * @param {string} content - Markdown content
   * @returns {Array} Array of heading objects
   */
  generateOutline(content) {
    const headings = [];
    const lines = content.split('\n');
    
    lines.forEach((line, index) => {
      const match = line.match(/^(#{1,6})\s+(.+)$/);
      if (match) {
        const level = match[1].length;
        const text = match[2].trim();
        const id = this.generateHeadingId(text);
        
        headings.push({
          level,
          text,
          id,
          line: index + 1,
          children: []
        });
      }
    });
    
    // Build hierarchical structure
    return this.buildHierarchy(headings);
  }

  /**
   * Build hierarchical outline structure
   * @param {Array} headings - Flat array of headings
   * @returns {Array} Hierarchical outline
   */
  buildHierarchy(headings) {
    const result = [];
    const stack = [];
    
    headings.forEach(heading => {
      // Find the appropriate parent level
      while (stack.length > 0 && stack[stack.length - 1].level >= heading.level) {
        stack.pop();
      }
      
      if (stack.length === 0) {
        result.push(heading);
      } else {
        stack[stack.length - 1].children.push(heading);
      }
      
      stack.push(heading);
    });
    
    return result;
  }

  /**
   * Generate heading ID for navigation
   * @param {string} text - Heading text
   * @returns {string} Generated ID
   */
  generateHeadingId(text) {
    return text
      .toLowerCase()
      .replace(/[^\w\s-]/g, '')
      .replace(/\s+/g, '-')
      .replace(/-+/g, '-')
      .replace(/^-|-$/g, '');
  }

  /**
   * Extract features and requirements from content
   * @param {string} content - Markdown content
   * @returns {Array} Array of extracted features
   */
  extractFeatures(content) {
    const features = [];
    const lines = content.split('\n');
    
    // Feature extraction patterns
    const patterns = [
      {
        regex: /(?:user|users?)\s+(?:can|should|shall|will|must)\s+(.+)/gi,
        type: 'user_story',
        priority: 'high'
      },
      {
        regex: /(?:the\s+)?(?:system|application|app)\s+(?:should|shall|will|must)\s+(.+)/gi,
        type: 'system_requirement',
        priority: 'high'
      },
      {
        regex: /(?:feature|functionality):\s*(.+)/gi,
        type: 'feature',
        priority: 'medium'
      },
      {
        regex: /(?:requirement|req):\s*(.+)/gi,
        type: 'requirement',
        priority: 'medium'
      },
      {
        regex: /\b(?:button|form|input|field|menu|navigation|nav|header|footer|sidebar|modal|dialog|popup|dropdown|select|checkbox|radio|textarea|table|list|card|panel|tab|accordion|slider|carousel|gallery|chart|graph)\b/gi,
        type: 'ui_component',
        priority: 'low'
      }
    ];
    
    lines.forEach((line, index) => {
      patterns.forEach(pattern => {
        const matches = [...line.matchAll(pattern.regex)];
        matches.forEach(match => {
          const text = match[1] ? match[1].trim() : match[0].trim();
          if (text && text.length > 3) {
            features.push({
              text,
              type: pattern.type,
              priority: pattern.priority,
              line: index + 1,
              context: line.trim(),
              id: this.generateFeatureId(text)
            });
          }
        });
      });
    });
    
    // Remove duplicates and sort by priority
    const uniqueFeatures = this.removeDuplicateFeatures(features);
    return this.sortFeaturesByPriority(uniqueFeatures);
  }

  /**
   * Generate feature ID
   * @param {string} text - Feature text
   * @returns {string} Generated ID
   */
  generateFeatureId(text) {
    return 'feature_' + text
      .toLowerCase()
      .replace(/[^\w\s]/g, '')
      .replace(/\s+/g, '_')
      .substring(0, 30);
  }

  /**
   * Remove duplicate features
   * @param {Array} features - Array of features
   * @returns {Array} Deduplicated features
   */
  removeDuplicateFeatures(features) {
    const seen = new Set();
    return features.filter(feature => {
      const key = feature.text.toLowerCase().trim();
      if (seen.has(key)) {
        return false;
      }
      seen.add(key);
      return true;
    });
  }

  /**
   * Sort features by priority
   * @param {Array} features - Array of features
   * @returns {Array} Sorted features
   */
  sortFeaturesByPriority(features) {
    const priorityOrder = { high: 3, medium: 2, low: 1 };
    return features.sort((a, b) => {
      return priorityOrder[b.priority] - priorityOrder[a.priority];
    });
  }

  /**
   * Extract metadata from content
   * @param {string} content - Markdown content
   * @returns {Object} Extracted metadata
   */
  extractMetadata(content) {
    const metadata = {
      title: '',
      description: '',
      version: '',
      author: '',
      date: '',
      tags: []
    };
    
    // Extract title (first H1)
    const titleMatch = content.match(/^#\s+(.+)$/m);
    if (titleMatch) {
      metadata.title = titleMatch[1].trim();
    }
    
    // Extract description (first paragraph after title)
    const lines = content.split('\n');
    let foundTitle = false;
    for (const line of lines) {
      if (line.match(/^#\s+/)) {
        foundTitle = true;
        continue;
      }
      if (foundTitle && line.trim() && !line.match(/^#{1,6}\s+/)) {
        metadata.description = line.trim();
        break;
      }
    }
    
    // Extract version, author, date from common patterns
    const versionMatch = content.match(/version:\s*([^\n]+)/i);
    if (versionMatch) metadata.version = versionMatch[1].trim();
    
    const authorMatch = content.match(/author:\s*([^\n]+)/i);
    if (authorMatch) metadata.author = authorMatch[1].trim();
    
    const dateMatch = content.match(/date:\s*([^\n]+)/i);
    if (dateMatch) metadata.date = dateMatch[1].trim();
    
    // Extract tags
    const tagMatches = content.matchAll(/(?:tags?|keywords?):\s*([^\n]+)/gi);
    for (const match of tagMatches) {
      const tags = match[1].split(/[,;]/).map(tag => tag.trim()).filter(tag => tag);
      metadata.tags.push(...tags);
    }
    
    return metadata;
  }

  /**
   * Convert markdown to HTML
   * @param {string} markdown - Markdown content
   * @returns {string} HTML content
   */
  toHtml(markdown) {
    let html = markdown;
    
    // Code blocks (must be processed first)
    html = html.replace(/```(\w+)?\n([\s\S]*?)```/g, (match, lang, code) => {
      const language = lang ? ` class="language-${lang}"` : '';
      return `<pre><code${language}>${escapeHtml(code.trim())}</code></pre>`;
    });
    
    // Inline code
    html = html.replace(/`([^`]+)`/g, '<code>$1</code>');
    
    // Headers with IDs
    html = html.replace(/^(#{1,6})\s+(.+)$/gm, (match, hashes, text) => {
      const level = hashes.length;
      const id = this.generateHeadingId(text);
      return `<h${level} id="${id}">${text.trim()}</h${level}>`;
    });
    
    // Bold
    html = html.replace(/\*\*(.*?)\*\*/g, '<strong>$1</strong>');
    html = html.replace(/__(.*?)__/g, '<strong>$1</strong>');
    
    // Italic
    html = html.replace(/\*(.*?)\*/g, '<em>$1</em>');
    html = html.replace(/_(.*?)_/g, '<em>$1</em>');
    
    // Links
    html = html.replace(/\[([^\]]+)\]\(([^)]+)\)/g, '<a href="$2" target="_blank" rel="noopener noreferrer">$1</a>');
    
    // Images
    html = html.replace(/!\[([^\]]*)\]\(([^)]+)\)/g, '<img src="$2" alt="$1" loading="lazy">');
    
    // Unordered lists
    html = html.replace(/^\* (.+)$/gm, '<li>$1</li>');
    html = html.replace(/(<li>.*<\/li>)/s, '<ul>$1</ul>');
    
    // Ordered lists
    html = html.replace(/^\d+\. (.+)$/gm, '<li>$1</li>');
    html = html.replace(/(<li>.*<\/li>)/s, '<ol>$1</ol>');
    
    // Blockquotes
    html = html.replace(/^> (.+)$/gm, '<blockquote>$1</blockquote>');
    
    // Horizontal rules
    html = html.replace(/^---$/gm, '<hr>');
    
    // Line breaks and paragraphs
    html = html.replace(/\n\n/g, '</p><p>');
    html = '<p>' + html + '</p>';
    
    // Clean up
    html = this.cleanupHtml(html);
    
    return html;
  }

  /**
   * Clean up generated HTML
   * @param {string} html - HTML to clean up
   * @returns {string} Cleaned HTML
   */
  cleanupHtml(html) {
    // Remove empty paragraphs
    html = html.replace(/<p><\/p>/g, '');
    html = html.replace(/<p>\s*<\/p>/g, '');
    
    // Fix headers in paragraphs
    html = html.replace(/<p>(<h[1-6][^>]*>)/g, '$1');
    html = html.replace(/(<\/h[1-6]>)<\/p>/g, '$1');
    
    // Fix lists in paragraphs
    html = html.replace(/<p>(<[uo]l>)/g, '$1');
    html = html.replace(/(<\/[uo]l>)<\/p>/g, '$1');
    
    // Fix code blocks in paragraphs
    html = html.replace(/<p>(<pre>)/g, '$1');
    html = html.replace(/(<\/pre>)<\/p>/g, '$1');
    
    // Fix blockquotes in paragraphs
    html = html.replace(/<p>(<blockquote>)/g, '$1');
    html = html.replace(/(<\/blockquote>)<\/p>/g, '$1');
    
    // Fix horizontal rules in paragraphs
    html = html.replace(/<p>(<hr>)<\/p>/g, '$1');
    
    return html;
  }

  /**
   * Get word count
   * @param {string} content - Content to count
   * @returns {number} Word count
   */
  getWordCount(content) {
    return content.trim().split(/\s+/).filter(word => word.length > 0).length;
  }

  /**
   * Get estimated reading time
   * @param {string} content - Content to analyze
   * @returns {number} Reading time in minutes
   */
  getReadingTime(content) {
    const wordsPerMinute = 200;
    const wordCount = this.getWordCount(content);
    return Math.ceil(wordCount / wordsPerMinute);
  }

  /**
   * Generate table of contents HTML
   * @param {Array} outline - Document outline
   * @returns {string} TOC HTML
   */
  generateTocHtml(outline) {
    if (!outline || outline.length === 0) {
      return '<p>No headings found</p>';
    }
    
    const generateTocItem = (item) => {
      const hasChildren = item.children && item.children.length > 0;
      const childrenHtml = hasChildren 
        ? `<ul>${item.children.map(generateTocItem).join('')}</ul>`
        : '';
      
      return `
        <li>
          <a href="#${item.id}" class="outline-item level-${item.level}" data-line="${item.line}">
            ${escapeHtml(item.text)}
          </a>
          ${childrenHtml}
        </li>
      `;
    };
    
    return `<ul class="toc-list">${outline.map(generateTocItem).join('')}</ul>`;
  }

  /**
   * Generate features summary HTML
   * @param {Array} features - Extracted features
   * @returns {string} Features HTML
   */
  generateFeaturesHtml(features) {
    if (!features || features.length === 0) {
      return '<p>No features extracted</p>';
    }
    
    const groupedFeatures = this.groupFeaturesByType(features);
    
    let html = '';
    Object.entries(groupedFeatures).forEach(([type, typeFeatures]) => {
      html += `
        <div class="feature-group">
          <h4>${this.formatFeatureType(type)}</h4>
          <ul>
            ${typeFeatures.map(feature => `
              <li class="feature-item priority-${feature.priority}">
                <span class="feature-text">${escapeHtml(feature.text)}</span>
                <span class="feature-line">Line ${feature.line}</span>
              </li>
            `).join('')}
          </ul>
        </div>
      `;
    });
    
    return html;
  }

  /**
   * Group features by type
   * @param {Array} features - Features to group
   * @returns {Object} Grouped features
   */
  groupFeaturesByType(features) {
    return features.reduce((groups, feature) => {
      if (!groups[feature.type]) {
        groups[feature.type] = [];
      }
      groups[feature.type].push(feature);
      return groups;
    }, {});
  }

  /**
   * Format feature type for display
   * @param {string} type - Feature type
   * @returns {string} Formatted type
   */
  formatFeatureType(type) {
    return type
      .replace(/_/g, ' ')
      .replace(/\b\w/g, l => l.toUpperCase());
  }
}

// Create and export singleton instance
const markdownParser = new MarkdownParser();
export default markdownParser;
