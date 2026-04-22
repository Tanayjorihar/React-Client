import database from '@react-native-firebase/realtime-database';
import { useEffect, useState, useRef } from 'react';

/**
 * Firebase RealtimeDB Service - Listens for host connections/commands
 * Auto-responds to offers, handles signaling
 */
interface FirebaseData {
  offer?: string;
  answer?: string;
  iceCandidates: string[];
  sessionToken?: string;
  command?: string;
  timestamp: number;
}

class FirebaseService {
  private static instance: FirebaseService | null = null;
  private sessionId: string = '';
  private callbacks: {
    onOffer?: (offer: any) => void;
    onCommand?: (command: any) => void;
    onConnected?: () => void;
  } = {};

  private constructor() {}

  static getInstance(): FirebaseService {
    if (!FirebaseService.instance) {
      FirebaseService.instance = new FirebaseService();
    }
    return FirebaseService.instance;
  }

  async init(sessionId: string) {
    this.sessionId = sessionId;
    
    // Listen to all signaling paths
    const paths = ['offers', 'commands', 'sessions', 'ice'];
    for (const path of paths) {
      await this.listenPath(`${path}/${this.sessionId}`);
    }
  }

  private async listenPath(path: string) {
    const ref = database().ref(path);
    
    ref.on('value', (snapshot) => {
      const data = snapshot.val() as FirebaseData | null;
      if (!data) return;

      // Handle offers (auto-connect)
      if (path.includes('offers') && data.offer) {
        this.callbacks.onOffer?.(JSON.parse(data.offer));
        // Clear offer after processing
        ref.update({ offer: null });
      }

      // Handle commands
      if (path.includes('commands') && data.command) {
        this.callbacks.onCommand?.(JSON.parse(data.command));
        // ACK command
        ref.update({ commandAck: true, timestamp: Date.now() });
      }

      // Session active
      if (path.includes('sessions') && data.sessionToken) {
        this.callbacks.onConnected?.();
      }
    });

    ref.on('child_added', (snapshot) => {
      if (snapshot.key === 'iceCandidates') {
        // Handle ICE candidates
      }
    });
  }

  /**
   * Send answer back to host
   */
  async sendAnswer(answer: any) {
    await database().ref(`answers/${this.sessionId}`).update({
      answer: JSON.stringify(answer),
      timestamp: Date.now()
    });
  }

  /**
   * Send ICE candidate
   */
  async sendIceCandidate(candidate: any) {
    const ref = database().ref(`ice/${this.sessionId}/iceCandidates`);
    ref.push({
      candidate: JSON.stringify(candidate),
      timestamp: Date.now()
    });
  }

  /**
   * Update session status
   */
  async updateSessionStatus(status: string, token?: string) {
    await database().ref(`sessions/${this.sessionId}`).update({
      status,
      timestamp: Date.now(),
      ...(token && { sessionToken: token })
    });
  }

  setCallbacks(callbacks: Partial<typeof this.callbacks>) {
    this.callbacks = { ...this.callbacks, ...callbacks };
  }

  cleanup() {
    // Remove all listeners
    database().ref(`/${this.sessionId}`).off();
  }
}

// React Hook
export const useFirebaseService = (sessionId: string) => {
  const [status, setStatus] = useState<'disconnected' | 'waiting' | 'connected'>('disconnected');
  const serviceRef = useRef(FirebaseService.getInstance());

  useEffect(() => {
    serviceRef.current.init(sessionId);

    serviceRef.current.setCallbacks({
      onOffer: (offer) => {
        console.log('📡 Incoming offer received');
        setStatus('waiting');
      },
      onCommand: (command) => {
        console.log('🛠️ Command:', command);
      },
      onConnected: () => {
        setStatus('connected');
      }
    });

    return () => {
      serviceRef.current.cleanup();
    };
  }, [sessionId]);

  return {
    status,
    service: serviceRef.current,
    sendAnswer: serviceRef.current.sendAnswer.bind(serviceRef.current),
    sendIceCandidate: serviceRef.current.sendIceCandidate.bind(serviceRef.current),
    updateSessionStatus: serviceRef.current.updateSessionStatus.bind(serviceRef.current)
  };
};

export default FirebaseService;

