/**
 * OneShot AI - Storage Utilities
 * Handles local storage, IndexedDB operations, and data persistence
 */

import { STORAGE_KEYS, DEFAULT_SETTINGS } from './constants.js';
import { generateId, deepClone, deepMerge } from './helpers.js';

/**
 * Storage class for handling all data persistence
 */
class Storage {
  constructor() {
    this.dbName = 'OneShotAI';
    this.dbVersion = 1;
    this.db = null;
    this.initDB();
  }

  /**
   * Initialize IndexedDB
   */
  async initDB() {
    return new Promise((resolve, reject) => {
      const request = indexedDB.open(this.dbName, this.dbVersion);

      request.onerror = () => {
        console.error('Failed to open IndexedDB:', request.error);
        reject(request.error);
      };

      request.onsuccess = () => {
        this.db = request.result;
        resolve(this.db);
      };

      request.onupgradeneeded = (event) => {
        const db = event.target.result;

        // Create projects store
        if (!db.objectStoreNames.contains('projects')) {
          const projectStore = db.createObjectStore('projects', { keyPath: 'id' });
          projectStore.createIndex('name', 'name', { unique: false });
          projectStore.createIndex('createdAt', 'createdAt', { unique: false });
          projectStore.createIndex('updatedAt', 'updatedAt', { unique: false });
        }

        // Create files store
        if (!db.objectStoreNames.contains('files')) {
          const fileStore = db.createObjectStore('files', { keyPath: 'id' });
          fileStore.createIndex('projectId', 'projectId', { unique: false });
          fileStore.createIndex('filename', 'filename', { unique: false });
        }

        // Create settings store
        if (!db.objectStoreNames.contains('settings')) {
          db.createObjectStore('settings', { keyPath: 'key' });
        }
      };
    });
  }

  /**
   * Save project to IndexedDB
   * @param {Object} project - Project data
   * @returns {Promise<string>} Project ID
   */
  async saveProject(project) {
    if (!this.db) await this.initDB();

    const projectData = {
      id: project.id || generateId('project'),
      name: project.name,
      description: project.description || '',
      prdContent: project.prdContent,
      prdFilename: project.prdFilename,
      files: project.files || {},
      settings: project.settings || {},
      createdAt: project.createdAt || new Date().toISOString(),
      updatedAt: new Date().toISOString(),
      version: '1.0.0'
    };

    return new Promise((resolve, reject) => {
      const transaction = this.db.transaction(['projects'], 'readwrite');
      const store = transaction.objectStore('projects');
      const request = store.put(projectData);

      request.onsuccess = () => {
        this.setLastProject(projectData.id);
        resolve(projectData.id);
      };

      request.onerror = () => {
        console.error('Failed to save project:', request.error);
        reject(request.error);
      };
    });
  }

  /**
   * Load project from IndexedDB
   * @param {string} projectId - Project ID
   * @returns {Promise<Object>} Project data
   */
  async loadProject(projectId) {
    if (!this.db) await this.initDB();

    return new Promise((resolve, reject) => {
      const transaction = this.db.transaction(['projects'], 'readonly');
      const store = transaction.objectStore('projects');
      const request = store.get(projectId);

      request.onsuccess = () => {
        if (request.result) {
          resolve(request.result);
        } else {
          reject(new Error('Project not found'));
        }
      };

      request.onerror = () => {
        console.error('Failed to load project:', request.error);
        reject(request.error);
      };
    });
  }

  /**
   * Get all projects
   * @returns {Promise<Array>} Array of projects
   */
  async getAllProjects() {
    if (!this.db) await this.initDB();

    return new Promise((resolve, reject) => {
      const transaction = this.db.transaction(['projects'], 'readonly');
      const store = transaction.objectStore('projects');
      const request = store.getAll();

      request.onsuccess = () => {
        const projects = request.result.sort((a, b) => 
          new Date(b.updatedAt) - new Date(a.updatedAt)
        );
        resolve(projects);
      };

      request.onerror = () => {
        console.error('Failed to get projects:', request.error);
        reject(request.error);
      };
    });
  }

  /**
   * Delete project from IndexedDB
   * @param {string} projectId - Project ID
   * @returns {Promise<void>}
   */
  async deleteProject(projectId) {
    if (!this.db) await this.initDB();

    return new Promise((resolve, reject) => {
      const transaction = this.db.transaction(['projects'], 'readwrite');
      const store = transaction.objectStore('projects');
      const request = store.delete(projectId);

      request.onsuccess = () => {
        // Clear last project if it was deleted
        if (this.getLastProject() === projectId) {
          this.clearLastProject();
        }
        resolve();
      };

      request.onerror = () => {
        console.error('Failed to delete project:', request.error);
        reject(request.error);
      };
    });
  }

  /**
   * Save settings to localStorage
   * @param {Object} settings - Settings object
   */
  saveSettings(settings) {
    try {
      const currentSettings = this.getSettings();
      const mergedSettings = deepMerge(currentSettings, settings);
      localStorage.setItem(STORAGE_KEYS.SETTINGS, JSON.stringify(mergedSettings));
    } catch (error) {
      console.error('Failed to save settings:', error);
    }
  }

  /**
   * Get settings from localStorage
   * @returns {Object} Settings object
   */
  getSettings() {
    try {
      const settings = localStorage.getItem(STORAGE_KEYS.SETTINGS);
      return settings ? { ...DEFAULT_SETTINGS, ...JSON.parse(settings) } : DEFAULT_SETTINGS;
    } catch (error) {
      console.error('Failed to get settings:', error);
      return DEFAULT_SETTINGS;
    }
  }

  /**
   * Save API key to localStorage (encrypted)
   * @param {string} apiKey - API key
   */
  async saveApiKey(apiKey) {
    try {
      console.log('🔐 Saving API key to localStorage...');

      if (!apiKey || typeof apiKey !== 'string') {
        throw new Error('Invalid API key provided');
      }

      // Use a more reliable encryption approach
      const encryptedKey = await this.encryptApiKey(apiKey);
      localStorage.setItem(STORAGE_KEYS.API_KEY, encryptedKey);

      console.log('✅ API key saved successfully');

      // Verify the key was saved by trying to retrieve it
      const retrievedKey = await this.getApiKey();
      if (retrievedKey !== apiKey) {
        console.warn('⚠️ API key verification failed, using fallback storage');
        // Fallback to simple base64 encoding
        localStorage.setItem(STORAGE_KEYS.API_KEY, btoa(apiKey));
      }

    } catch (error) {
      console.error('Failed to save API key with encryption:', error);
      try {
        // Fallback to simple base64 encoding
        console.log('🔄 Using fallback base64 encoding...');
        localStorage.setItem(STORAGE_KEYS.API_KEY, btoa(apiKey));
        console.log('✅ API key saved with fallback method');
      } catch (fallbackError) {
        console.error('Failed to save API key even with fallback:', fallbackError);
        throw new Error('Failed to save API key');
      }
    }
  }

  /**
   * Encrypt API key using Web Crypto API
   * @param {string} apiKey - API key to encrypt
   * @returns {Promise<string>} Encrypted API key as base64 string
   */
  async encryptApiKey(apiKey) {
    try {
      // Check if Web Crypto API is available
      if (!crypto.subtle) {
        throw new Error('Web Crypto API not available');
      }

      const encoder = new TextEncoder();
      const data = encoder.encode(apiKey);

      // Generate a key for encryption
      const key = await crypto.subtle.generateKey(
        { name: 'AES-GCM', length: 256 },
        true,
        ['encrypt', 'decrypt']
      );

      // Generate IV
      const iv = crypto.getRandomValues(new Uint8Array(12));

      // Encrypt the API key
      const encrypted = await crypto.subtle.encrypt(
        { name: 'AES-GCM', iv: iv },
        key,
        data
      );

      // Export the key
      const exportedKey = await crypto.subtle.exportKey('raw', key);

      // Create encrypted data object
      const encryptedData = {
        encrypted: Array.from(new Uint8Array(encrypted)),
        iv: Array.from(iv),
        key: Array.from(new Uint8Array(exportedKey)),
        version: 1 // Version for future compatibility
      };

      return btoa(JSON.stringify(encryptedData));

    } catch (error) {
      console.error('Encryption failed:', error);
      throw error;
    }
  }

  /**
   * Get API key from localStorage (decrypted)
   * @returns {Promise<string|null>} API key or null
   */
  async getApiKey() {
    try {
      console.log('🔐 Retrieving API key from localStorage...');

      const storedData = localStorage.getItem(STORAGE_KEYS.API_KEY);
      if (!storedData) {
        console.log('📭 No API key found in localStorage');
        return null;
      }

      // Try to decrypt the API key
      try {
        const decryptedKey = await this.decryptApiKey(storedData);
        console.log('✅ API key retrieved and decrypted successfully');
        return decryptedKey;
      } catch (decryptError) {
        console.warn('⚠️ Decryption failed, trying fallback methods:', decryptError.message);

        // Try fallback methods
        try {
          // Try simple base64 decoding
          const decoded = atob(storedData);
          if (decoded && decoded.startsWith('sk-')) {
            console.log('✅ API key retrieved using base64 fallback');
            return decoded;
          }
        } catch (base64Error) {
          console.warn('⚠️ Base64 fallback also failed:', base64Error.message);
        }

        // If all methods fail, return null
        console.error('❌ All decryption methods failed');
        return null;
      }

    } catch (error) {
      console.error('Failed to get API key:', error);
      return null;
    }
  }

  /**
   * Decrypt API key using Web Crypto API
   * @param {string} encryptedData - Encrypted API key as base64 string
   * @returns {Promise<string>} Decrypted API key
   */
  async decryptApiKey(encryptedData) {
    try {
      // Check if Web Crypto API is available
      if (!crypto.subtle) {
        throw new Error('Web Crypto API not available');
      }

      // Try to parse as encrypted data
      let parsedData;
      try {
        parsedData = JSON.parse(atob(encryptedData));
      } catch (parseError) {
        // If parsing fails, try to parse directly
        parsedData = JSON.parse(encryptedData);
      }

      if (!parsedData.encrypted || !parsedData.iv || !parsedData.key) {
        throw new Error('Invalid encrypted data format');
      }

      // Import the key
      const key = await crypto.subtle.importKey(
        'raw',
        new Uint8Array(parsedData.key),
        { name: 'AES-GCM' },
        false,
        ['decrypt']
      );

      // Decrypt the API key
      const decrypted = await crypto.subtle.decrypt(
        { name: 'AES-GCM', iv: new Uint8Array(parsedData.iv) },
        key,
        new Uint8Array(parsedData.encrypted)
      );

      const decoder = new TextDecoder();
      return decoder.decode(decrypted);

    } catch (error) {
      console.error('Decryption failed:', error);
      throw error;
    }
  }

  /**
   * Clear API key from localStorage
   */
  clearApiKey() {
    console.log('🗑️ Clearing API key from localStorage...');
    try {
      localStorage.removeItem(STORAGE_KEYS.API_KEY);
      console.log('✅ API key cleared successfully');
    } catch (error) {
      console.error('Failed to clear API key:', error);
      throw new Error('Failed to clear API key from storage');
    }
  }

  /**
   * Check if API key exists in storage
   * @returns {boolean} True if API key exists
   */
  hasApiKey() {
    try {
      const storedData = localStorage.getItem(STORAGE_KEYS.API_KEY);
      return !!storedData;
    } catch (error) {
      console.error('Failed to check API key existence:', error);
      return false;
    }
  }

  /**
   * Save last opened project ID
   * @param {string} projectId - Project ID
   */
  setLastProject(projectId) {
    localStorage.setItem(STORAGE_KEYS.LAST_PROJECT, projectId);
  }

  /**
   * Get last opened project ID
   * @returns {string|null} Project ID or null
   */
  getLastProject() {
    return localStorage.getItem(STORAGE_KEYS.LAST_PROJECT);
  }

  /**
   * Clear last project
   */
  clearLastProject() {
    localStorage.removeItem(STORAGE_KEYS.LAST_PROJECT);
  }

  /**
   * Save user preferences
   * @param {Object} preferences - User preferences
   */
  saveUserPreferences(preferences) {
    try {
      const current = this.getUserPreferences();
      const merged = deepMerge(current, preferences);
      localStorage.setItem(STORAGE_KEYS.USER_PREFERENCES, JSON.stringify(merged));
    } catch (error) {
      console.error('Failed to save user preferences:', error);
    }
  }

  /**
   * Get user preferences
   * @returns {Object} User preferences
   */
  getUserPreferences() {
    try {
      const preferences = localStorage.getItem(STORAGE_KEYS.USER_PREFERENCES);
      return preferences ? JSON.parse(preferences) : {};
    } catch (error) {
      console.error('Failed to get user preferences:', error);
      return {};
    }
  }

  /**
   * Export project data
   * @param {string} projectId - Project ID
   * @returns {Promise<Object>} Project data for export
   */
  async exportProject(projectId) {
    try {
      const project = await this.loadProject(projectId);
      return {
        ...project,
        exportedAt: new Date().toISOString(),
        exportVersion: '1.0.0'
      };
    } catch (error) {
      console.error('Failed to export project:', error);
      throw error;
    }
  }

  /**
   * Import project data
   * @param {Object} projectData - Project data to import
   * @returns {Promise<string>} New project ID
   */
  async importProject(projectData) {
    try {
      // Generate new ID to avoid conflicts
      const newProject = {
        ...projectData,
        id: generateId('project'),
        name: `${projectData.name} (Imported)`,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString()
      };
      
      return await this.saveProject(newProject);
    } catch (error) {
      console.error('Failed to import project:', error);
      throw error;
    }
  }

  /**
   * Clear all data
   * @returns {Promise<void>}
   */
  async clearAllData() {
    try {
      // Clear localStorage
      Object.values(STORAGE_KEYS).forEach(key => {
        localStorage.removeItem(key);
      });
      
      // Clear IndexedDB
      if (this.db) {
        const transaction = this.db.transaction(['projects', 'files', 'settings'], 'readwrite');
        await Promise.all([
          new Promise(resolve => {
            const request = transaction.objectStore('projects').clear();
            request.onsuccess = () => resolve();
          }),
          new Promise(resolve => {
            const request = transaction.objectStore('files').clear();
            request.onsuccess = () => resolve();
          }),
          new Promise(resolve => {
            const request = transaction.objectStore('settings').clear();
            request.onsuccess = () => resolve();
          })
        ]);
      }
    } catch (error) {
      console.error('Failed to clear all data:', error);
      throw error;
    }
  }

  /**
   * Get storage usage information
   * @returns {Promise<Object>} Storage usage info
   */
  async getStorageInfo() {
    try {
      const estimate = await navigator.storage.estimate();
      const projects = await this.getAllProjects();
      
      return {
        quota: estimate.quota,
        usage: estimate.usage,
        available: estimate.quota - estimate.usage,
        projectCount: projects.length,
        lastUpdated: new Date().toISOString()
      };
    } catch (error) {
      console.error('Failed to get storage info:', error);
      return {
        quota: 0,
        usage: 0,
        available: 0,
        projectCount: 0,
        lastUpdated: new Date().toISOString()
      };
    }
  }
}

// Create and export singleton instance
const storage = new Storage();
export default storage;
