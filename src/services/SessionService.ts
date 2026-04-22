import AsyncStorage from '@react-native-async-storage/async-storage';
import { v4 as uuidv4 } from 'uuid';
import { useState, useEffect } from 'react';

/**
 * Session Service - Manages permanent unique ID
 * Generates once on first launch, persists forever
 */
class SessionService {
  private static readonly ID_KEY = 'remote_client_id';
  private static instance: SessionService | null = null;
  private _id: string | null = null;

  private constructor() {}

  static getInstance(): SessionService {
    if (!SessionService.instance) {
      SessionService.instance = new SessionService();
    }
    return SessionService.instance;
  }

  async getId(): Promise<string> {
    if (this._id) return this._id;

    let id = await AsyncStorage.getItem(SessionService.ID_KEY);
    if (!id) {
      // Generate permanent UUID on first launch
      id = uuidv4().replace(/-/g, '').slice(0, 9); // 9 digits like AnyDesk
      await AsyncStorage.setItem(SessionService.ID_KEY, id);
    }
    this._id = id;
    return id;
  }

  formatId(id: string): string {
    // Format as XXX-XXX-XXX
    return `${id.slice(0,3)}-${id.slice(3,6)}-${id.slice(6,9)}`;
  }

  async clearId(): Promise<void> {
    await AsyncStorage.removeItem(SessionService.ID_KEY);
    this._id = null;
  }
}

// React Hook for easy use
export const useSessionId = () => {
  const [id, setId] = useState<string>('');
  const [loading, setLoading] = useState(true);
  const [formattedId, setFormattedId] = useState('');

  useEffect(() => {
    const init = async () => {
      try {
        const session = SessionService.getInstance();
        const rawId = await session.getId();
        const formatted = session.formatId(rawId);
        setId(rawId);
        setFormattedId(formatted);
      } catch (error) {
        console.error('Session init error:', error);
      } finally {
        setLoading(false);
      }
    };
    init();
  }, []);

  return { id, formattedId, loading };
};

export default SessionService;

