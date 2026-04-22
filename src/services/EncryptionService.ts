import CryptoJS from 'crypto-js';

/**
 * Encryption Service - AES encryption for all signaling/commands
 * Uses app secret derived from device ID
 */
class EncryptionService {
  private static readonly APP_SECRET = 'RemoteClientSecret2024!@#'; // Production: derive from device secure storage
  private static instance: EncryptionService | null = null;

  private constructor() {}

  static getInstance(): EncryptionService {
    if (!EncryptionService.instance) {
      EncryptionService.instance = new EncryptionService();
    }
    return EncryptionService.instance;
  }

  /**
   * Encrypt data with AES-256-CBC
   */
  encrypt(data: string, customKey?: string): string {
    const key = customKey || CryptoJS.enc.Utf8.parse(EncryptionService.APP_SECRET);
    const iv = CryptoJS.lib.WordArray.random(16);
    const encrypted = CryptoJS.AES.encrypt(data, key, { iv });
    return iv.toString() + ':' + encrypted.toString();
  }

  /**
   * Decrypt data
   */
  decrypt(encryptedData: string, customKey?: string): string {
    try {
      const [ivStr, encryptedStr] = encryptedData.split(':');
      const key = customKey || CryptoJS.enc.Utf8.parse(EncryptionService.APP_SECRET);
      const iv = CryptoJS.enc.Hex.parse(ivStr);
      const decrypted = CryptoJS.AES.decrypt(encryptedStr, key, { iv });
      return decrypted.toString(CryptoJS.enc.Utf8);
    } catch (error) {
      console.error('Decryption failed:', error);
      throw new Error('Invalid encrypted data or key');
    }
  }

  /**
   * Validate session token from host
   */
  validateSessionToken(token: string, expectedSessionId: string): boolean {
    try {
      const decrypted = this.decrypt(token);
      return decrypted === `SESSION_${expectedSessionId}`;
    } catch {
      return false;
    }
  }
}

// React Hook
export const useEncryption = () => {
  const service = EncryptionService.getInstance();
  
  return {
    encrypt: (data: string, customKey?: string) => service.encrypt(data, customKey),
    decrypt: (encryptedData: string, customKey?: string) => service.decrypt(encryptedData, customKey),
    validateSessionToken: (token: string, sessionId: string) => service.validateSessionToken(token, sessionId)
  };
};

export default EncryptionService;

