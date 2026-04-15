import * as keytar from 'keytar';
import * as CryptoJS from 'crypto-js';

const SERVICE_NAME = 'AI-Video-Editor';

export class CredentialManager {
  private static instance: CredentialManager;
  private encryptionKey: string;

  private constructor() {
    // Generate a deterministic key from machine-specific data
    this.encryptionKey = this.generateEncryptionKey();
  }

  public static getInstance(): CredentialManager {
    if (!CredentialManager.instance) {
      CredentialManager.instance = new CredentialManager();
    }
    return CredentialManager.instance;
  }

  /**
   * Generate encryption key from system identifiers
   */
  private generateEncryptionKey(): string {
    // Use hostname and username as seed (available in Electron main process)
    const seed = `${process.env.HOSTNAME || 'default'}-${process.env.USER || 'user'}`;
    return CryptoJS.SHA256(seed).toString().substring(0, 32);
  }

  /**
   * Encrypt sensitive data
   */
  async encrypt(data: string): Promise<string> {
    const encrypted = CryptoJS.AES.encrypt(data, this.encryptionKey).toString();
    return encrypted;
  }

  /**
   * Decrypt sensitive data
   */
  async decrypt(encryptedData: string): Promise<string> {
    const decrypted = CryptoJS.AES.decrypt(encryptedData, this.encryptionKey);
    return decrypted.toString(CryptoJS.enc.Utf8);
  }

  /**
   * Store credentials securely in OS keychain
   */
  async storeCredentials(
    service: 'storyblocks' | 'pexels' | 'gemini',
    identifier: string,
    secret: string
  ): Promise<void> {
    try {
      const encrypted = await this.encrypt(secret);
      await keytar.setPassword(SERVICE_NAME, `${service}-${identifier}`, encrypted);
      console.log(`Credentials stored securely for ${service}`);
    } catch (error) {
      console.error('Failed to store credentials:', error);
      throw new Error('Could not access system keychain. Please check permissions.');
    }
  }

  /**
   * Retrieve credentials from OS keychain
   */
  async getCredentials(
    service: 'storyblocks' | 'pexels' | 'gemini',
    identifier: string
  ): Promise<string | null> {
    try {
      const encrypted = await keytar.getPassword(SERVICE_NAME, `${service}-${identifier}`);
      
      if (!encrypted) {
        return null;
      }

      const decrypted = await this.decrypt(encrypted);
      return decrypted || null;
    } catch (error) {
      console.error('Failed to retrieve credentials:', error);
      return null;
    }
  }

  /**
   * Delete credentials from OS keychain
   */
  async deleteCredentials(
    service: 'storyblocks' | 'pexels' | 'gemini',
    identifier: string
  ): Promise<void> {
    try {
      await keytar.deletePassword(SERVICE_NAME, `${service}-${identifier}`);
      console.log(`Credentials deleted for ${service}`);
    } catch (error) {
      console.error('Failed to delete credentials:', error);
    }
  }

  /**
   * Check if credentials exist
   */
  async hasCredentials(
    service: 'storyblocks' | 'pexels' | 'gemini',
    identifier: string
  ): Promise<boolean> {
    try {
      const creds = await this.getCredentials(service, identifier);
      return creds !== null && creds.length > 0;
    } catch {
      return false;
    }
  }

  /**
   * Store Storyblocks credentials (email + password)
   */
  async storeStoryblocksCredentials(email: string, password: string): Promise<void> {
    await this.storeCredentials('storyblocks', 'email', email);
    await this.storeCredentials('storyblocks', 'password', password);
  }

  /**
   * Get Storyblocks credentials
   */
  async getStoryblocksCredentials(): Promise<{ email: string; password: string } | null> {
    const email = await this.getCredentials('storyblocks', 'email');
    const password = await this.getCredentials('storyblocks', 'password');

    if (!email || !password) {
      return null;
    }

    return { email, password };
  }

  /**
   * Store Gemini API key
   */
  async storeGeminiApiKey(apiKey: string): Promise<void> {
    await this.storeCredentials('gemini', 'api_key', apiKey);
  }

  /**
   * Get Gemini API key
   */
  async getGeminiApiKey(): Promise<string | null> {
    return this.getCredentials('gemini', 'api_key');
  }

  /**
   * Clear all stored credentials
   */
  async clearAllCredentials(): Promise<void> {
    const services: Array<'storyblocks' | 'pexels' | 'gemini'> = ['storyblocks', 'pexels', 'gemini'];
    
    for (const service of services) {
      await this.deleteCredentials(service, 'email');
      await this.deleteCredentials(service, 'password');
      await this.deleteCredentials(service, 'api_key');
    }
  }
}

// Export singleton instance
export const credentialManager = CredentialManager.getInstance();
