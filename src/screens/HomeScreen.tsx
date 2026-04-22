import React, { useEffect, useState } from 'react';
import {
  SafeAreaView,
  View,
  Text,
  StyleSheet,
  ScrollView,
  StatusBar,
  Alert,
  PermissionsAndroid,
} from 'react-native';
import { useSessionId } from '../services/SessionService';
import { useFirebaseService } from '../services/FirebaseService';
import { useWebRTC } from '../services/WebRTCService';
import { useForegroundService } from '../services/ForegroundService';
import { useEncryption } from '../services/EncryptionService';

/**
 * Home Screen - Main UI
 * Shows permanent ID, connection status, realtime logs
 * No controls - always ready
 */
const HomeScreen: React.FC = () => {
  const { id, formattedId, loading: idLoading } = useSessionId();
  const { status: firebaseStatus, service: firebaseService } = useFirebaseService(id || '');
  const { state: webrtcState, handleOffer, startScreenShare } = useWebRTC();
  const { start: startForeground } = useForegroundService();
  const { encrypt } = useEncryption();

  const [logs, setLogs] = useState<string[]>([]);

  const addLog = (message: string) => {
    setLogs(prev => [`[${new Date().toLocaleTimeString()}] ${message}`, ...prev.slice(0, 20)]);
  };

  // Auto-init on mount
  useEffect(() => {
    if (id) {
      firebaseService.setCallbacks({
        onOffer: async (offer) => {
          addLog('🔗 Host connecting...');
          try {
            await handleOffer(offer);
            firebaseService.sendAnswer({ type: 'answer', sdp: '' }); // Placeholder
            await startScreenShare();
            startForeground('Connected', formattedId);
            addLog('✅ Connection established - sharing screen');
          } catch (error) {
            addLog(`❌ Connection failed: ${error}`);
          }
        },
        onCommand: (command) => {
          addLog(`📨 Command: ${command.type || 'unknown'}`);
          // Execute safe commands
          switch (command.type) {
            case 'SHOW_TOAST':
              Alert.alert('Remote Command', command.message);
              break;
            case 'LOG_EVENT':
              console.log('Remote log:', command.event);
              break;
          }
        }
      });

      // Start foreground service
      startForeground('Waiting for connection', formattedId);

      addLog(`🆔 Client ready - ID: ${formattedId}`);
    }
  }, [id, formattedId]);

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'connected': return '#4CAF50';
      case 'waiting': return '#FF9800';
      default: return '#9E9E9E';
    }
  };

  const getStatusText = () => {
    if (idLoading) return 'Loading...';
    if (webrtcState.state === 'connected' || webrtcState.state === 'stream-ready') return '🔴 CONNECTED - Sharing';
    if (firebaseStatus === 'waiting') return '⏳ Incoming connection...';
    return '🟢 Ready - Share this ID';
  };

  if (idLoading) {
    return (
      <SafeAreaView style={styles.container}>
        <StatusBar barStyle="dark-content" />
        <View style={styles.center}>
          <Text style={styles.loadingText}>Initializing Remote Client...</Text>
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.container}>
      <StatusBar barStyle="dark-content" backgroundColor="#f8f9fa" />
      <ScrollView contentContainerStyle={styles.scrollContent}>
        {/* Header */}
        <View style={styles.header}>
          <Text style={styles.title}>Remote Client</Text>
          <Text style={[styles.status, { color: getStatusColor(firebaseStatus) }]}>
            {getStatusText()}
          </Text>
        </View>

        {/* ID Card */}
        <View style={styles.idCard}>
          <Text style={styles.idLabel}>Your Permanent ID:</Text>
          <Text style={styles.id}>{formattedId}</Text>
          <Text style={styles.idSubtext}>Share this ID with host to connect anytime</Text>
        </View>

        {/* Status Details */}
        <View style={styles.statusCard}>
          <Text style={styles.statusTitle}>Connection Status</Text>
          <View style={styles.statusRow}>
            <Text>Firebase:</Text>
            <Text style={{ color: getStatusColor(firebaseStatus) }}>{firebaseStatus.toUpperCase()}</Text>
          </View>
          <View style={styles.statusRow}>
            <Text>WebRTC:</Text>
            <Text>{webrtcState.state.toUpperCase()}</Text>
          </View>
          <View style={styles.statusRow}>
            <Text>Foreground:</Text>
            <Text style={styles.active}>ACTIVE</Text>
          </View>
        </View>

        {/* Logs */}
        <View style={styles.logsCard}>
          <Text style={styles.logsTitle}>Recent Activity</Text>
          {logs.map((log, index) => (
            <Text key={index} style={styles.log}>{log}</Text>
          ))}
        </View>
      </ScrollView>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#f8f9fa' },
  scrollContent: { flexGrow: 1, padding: 20 },
  header: {
    alignItems: 'center',
    marginBottom: 30,
    paddingBottom: 20,
    borderBottomWidth: 1,
    borderBottomColor: '#e0e0e0',
  },
  title: { fontSize: 28, fontWeight: 'bold', color: '#333', marginBottom: 5 },
  status: { fontSize: 16, fontWeight: '600' },
  idCard: {
    backgroundColor: 'white',
    padding: 30,
    borderRadius: 16,
    alignItems: 'center',
    marginBottom: 20,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.1,
    shadowRadius: 8,
    elevation: 6,
  },
  idLabel: { fontSize: 16, color: '#666', marginBottom: 10 },
  id: { fontSize: 48, fontWeight: '900', color: '#2196F3', letterSpacing: 4 },
  idSubtext: { fontSize: 14, color: '#999', marginTop: 10, textAlign: 'center' },
  statusCard: {
    backgroundColor: 'white',
    padding: 20,
    borderRadius: 12,
    marginBottom: 20,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    elevation: 3,
  },
  statusTitle: { fontSize: 18, fontWeight: '600', marginBottom: 15 },
  statusRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingVertical: 8,
    borderBottomWidth: 1,
    borderBottomColor: '#f0f0f0',
  },
  active: { color: '#4CAF50', fontWeight: 'bold' },
  logsCard: {
    backgroundColor: 'white',
    padding: 20,
    borderRadius: 12,
    flex: 1,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    elevation: 3,
  },
  logsTitle: { fontSize: 18, fontWeight: '600', marginBottom: 15 },
  log: { 
    fontSize: 14, 
    lineHeight: 20, 
    color: '#555', 
    paddingVertical: 2,
    fontFamily: 'monospace'
  },
  center: { flex: 1, justifyContent: 'center', alignItems: 'center' },
  loadingText: { fontSize: 18, color: '#666' },
});

export default HomeScreen;

