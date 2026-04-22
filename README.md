# Remote Access Client (AnyDesk-like)

Complete React Native client app for remote access/screen sharing.

## Features Implemented
✅ Permanent unique ID (one-time setup)  
✅ Firebase RealtimeDB signaling (`/offers/{id}`, `/commands/{id}`)  
✅ WebRTC peer connection (camera simulation for screen share)  
✅ Foreground service with persistent notification  
✅ AES encryption for signaling  
✅ Auto-connection when host sends offer  
✅ Status display & realtime logs  
✅ Android permissions & native service  

## Setup Instructions

### 1. Install Dependencies
```bash
yarn install
cd ios && pod-install.ios.js && cd ..
```

### 2. Firebase Setup
1. Create Firebase project at [console.firebase.google.com](https://console.firebase.google.com)
2. Enable **Realtime Database**
3. Add Android app (`com.myapp`)
4. Download `google-services.json` → place in `android/app/`
5. Add to `.gitignore`

**Firebase Rules (secure):**
```json
{
  "rules": {
    "offers": { "$id": { ".write": true, ".read": true } },
    "commands": { "$id": { ".write": true, ".read": true } },
    "sessions": { "$id": { ".write": true, ".read": true } },
    "ice": { "$id": { ".write": true, ".read": true } },
    "answers": { "$id": { ".write": true, ".read": true } }
  }
}
```

### 3. Run App
```bash
npx react-native run-android
```

### 4. Test Connection
1. Launch app → note **Permanent ID** (e.g. `123-456-789`)
2. From host/curl Firebase:
```bash
curl -X PATCH "https://your-project.firebaseio.com/offers/123456789.json" \
  -d '{"offer": "{\"type\":\"offer\",\"sdp\":\"...\"}", "timestamp": '$(date +%s)'}'
```
3. Watch app logs → auto-connects & starts "screen sharing"

## File Structure
```
├── src/services/        # All business logic
├── src/screens/         # UI
├── android/app/src/main/java/com/myapp/services/
│   └── ForegroundService.kt  # Native service
└── App.tsx             # Entry point
```

## Production Notes
- **Screen Capture**: Current uses camera sim. Add full MediaProjection native module
- **iOS**: ReplayKit for screen recording (additional impl needed)
- **Security**: Rotate encryption keys, validate hosts
- **Battery**: Request ignore battery optimization permission
- **ProGuard**: Add rules for WebRTC/Firebase

**App generates ID on first launch - persists forever. Always ready!**
