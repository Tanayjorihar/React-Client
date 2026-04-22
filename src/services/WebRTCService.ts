import { 
  RTCPeerConnection, 
  RTCSessionDescription, 
  RTCIceCandidate, 
  MediaStream, 
  getUserMedia 
} from 'react-native-webrtc';
import BackgroundTimer from 'react-native-background-timer';

/**
 * WebRTC Service - Handles peer connection, screen sharing simulation
 * Auto-starts stream when connected
 */
interface WebRTCState {
  state: 'disconnected' | 'connecting' | 'connected' | 'stream-ready';
  localStream?: MediaStream;
  remoteStream?: MediaStream;
}

class WebRTCService {
  private static instance: WebRTCService | null = null;
  private pc: RTCPeerConnection | null = null;
  private state: WebRTCState = { state: 'disconnected' };
  private localStream: MediaStream | null = null;
  private dataChannel: RTCDataChannel | null = null;

  private config = {
    iceServers: [
      { urls: 'stun:stun.l.google.com:19302' },
      { urls: 'stun:stun1.l.google.com:19302' }
    ]
  };

  private constructor() {}

  static getInstance(): WebRTCService {
    if (!WebRTCService.instance) {
      WebRTCService.instance = new WebRTCService();
    }
    return WebRTCService.instance;
  }

  async init() {
    this.pc = new RTCPeerConnection(this.config);

    // Handle ICE candidates
    this.pc.onicecandidate = (event) => {
      if (event.candidate) {
        // Send via Firebase
        console.log('🌐 New ICE candidate');
      }
    };

    // Handle remote stream
    this.pc.ontrack = (event) => {
      this.state.remoteStream = event.streams[0];
      console.log('📹 Remote stream received');
    };

    // Data channel for commands
    this.pc.ondatachannel = (event) => {
      this.dataChannel = event.channel;
      this.dataChannel.onmessage = (event) => {
        console.log('📨 Data channel command:', event.data);
      };
    };
  }

  async handleOffer(offer: any) {
    if (!this.pc) await this.init();

    try {
      await this.pc.setRemoteDescription(new RTCSessionDescription(offer));
      const answer = await this.pc.createAnswer();
      await this.pc.setLocalDescription(answer);
      
      // Send answer via Firebase
      console.log('✅ Answer created');
      return answer;
    } catch (error) {
      console.error('Offer handle error:', error);
      throw error;
    }
  }

  async startScreenShare() {
    try {
      // Simulate screen share with camera/audio (real impl needs MediaProjection)
      this.localStream = await getUserMedia({
        video: {
          facingMode: 'environment',
          width: { ideal: 1280 },
          height: { ideal: 720 }
        },
        audio: true
      });

      if (this.pc && this.localStream) {
        this.localStream.getTracks().forEach(track => this.pc!.addTrack(track, this.localStream!));
        this.state = { ...this.state, state: 'stream-ready', localStream: this.localStream! };
        console.log('🎥 Local screen stream started');
      }
    } catch (error) {
      console.error('Screen share error (needs camera permission):', error);
    }
  }

  async sendCommand(command: string) {
    if (this.dataChannel && this.dataChannel.readyState === 'open') {
      this.dataChannel.send(command);
    }
  }

  disconnect() {
    this.pc?.close();
    this.localStream?.getTracks().forEach(track => track.stop());
    this.state = { state: 'disconnected' };
  }

  getState() {
    return this.state;
  }
}

// React Hook
export const useWebRTC = () => {
  const service = WebRTCService.getInstance();

  return {
    state: service.getState(),
    handleOffer: service.handleOffer.bind(service),
    startScreenShare: service.startScreenShare.bind(service),
    sendCommand: service.sendCommand.bind(service),
    disconnect: service.disconnect.bind(service)
  };
};

export default WebRTCService;

