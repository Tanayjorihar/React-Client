taimport { NativeModules, Platform } from 'react-native';
import BackgroundTimer from 'react-native-background-timer';

/**
 * Foreground Service - Keeps app alive with persistent notification
 * Required for Android background execution
 */
class ForegroundService {
  private static instance: ForegroundService | null = null;

  private constructor() {}

  static getInstance(): ForegroundService {
    if (!ForegroundService.instance) {
      ForegroundService.instance = new ForegroundService();
    }
    return ForegroundService.instance;
  }

  async start(status: string = 'Waiting for connection', id: string) {
    if (Platform.OS === 'android') {
      try {
        // Start native foreground service
        const { ForegroundServiceModule } = NativeModules;
        await ForegroundServiceModule.startService(
          `Remote Client Active\nID: ${id}\nStatus: ${status}`,
          1 // Notification ID
        );
        console.log('🔔 Foreground service started');
        
        // Background heartbeat
        BackgroundTimer.start();
        const interval = BackgroundTimer.setInterval(() => {
          console.log('💓 Foreground service heartbeat');
        }, 30000); // 30s
        
        return interval;
      } catch (error) {
        console.error('Foreground service start error:', error);
      }
    }
  }

  async stop() {
    if (Platform.OS === 'android') {
      try {
        const { ForegroundServiceModule } = NativeModules;
        await ForegroundServiceModule.stopService();
        BackgroundTimer.stopBackgroundTimer();
        console.log('🔔 Foreground service stopped');
      } catch (error) {
        console.error('Foreground service stop error:', error);
      }
    }
  }

  isRunning(): boolean {
    // Check native service status
    return false; // Placeholder
  }
}

// React Hook
export const useForegroundService = () => {
  const service = ForegroundService.getInstance();

  return {
    start: service.start.bind(service),
    stop: service.stop.bind(service),
    isRunning: service.isRunning.bind(service)
  };
};

export default ForegroundService;

