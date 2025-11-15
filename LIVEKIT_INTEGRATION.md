# LiveKit Integration for AI Avatar Interview

## Overview

The AI Interview page now integrates LiveKit for real-time video and audio communication, enabling live interviews with an AI Avatar.

## Features

- **Live Video Streaming**: LiveKit for real-time communication
- **Audio Communication**: Two-way audio for natural conversation
- **AI Avatar Integration**: Ready for AI-powered interviewer
- **Demo Mode**: Works locally without LiveKit server for testing
- **Media Controls**: Toggle camera and microphone during interview
- **Question Flow**: Structured interview with multiple questions

## Tech Stack

- **LiveKit Client SDK**: Core WebRTC functionality
- **@livekit/components-react**: React components for LiveKit
- **React**: Frontend framework
- **TypeScript**: Type safety

## Setup Instructions

### 1. Get LiveKit Credentials

#### Option A: LiveKit Cloud (Recommended for Production)
1. Visit [LiveKit Cloud](https://cloud.livekit.io/)
2. Create a new account or sign in
3. Create a new project
4. Copy your:
   - WebSocket URL (e.g., `wss://your-project.livekit.cloud`)
   - API Key
   - API Secret

#### Option B: Self-Hosted (Development)
1. Install LiveKit server:
   ```bash
   # macOS/Linux
   brew install livekit
   
   # or download from https://github.com/livekit/livekit/releases
   ```

2. Run LiveKit server locally:
   ```bash
   livekit-server --dev
   # Server will run on ws://localhost:7880
   ```

### 2. Configure Environment Variables

Create a `.env` file in the project root:

```env
VITE_LIVEKIT_URL=wss://your-livekit-url.livekit.cloud
VITE_LIVEKIT_API_KEY=your-api-key
VITE_LIVEKIT_API_SECRET=your-api-secret
```

For local development:
```env
VITE_LIVEKIT_URL=ws://localhost:7880
VITE_LIVEKIT_API_KEY=devkey
VITE_LIVEKIT_API_SECRET=secret
```

### 3. Install Dependencies

```bash
npm install @livekit/components-react livekit-client
```

## How It Works

### Interview Flow

1. User clicks "Start Interview"
2. Generate LiveKit access token (via backend in production)
3. LiveKit Room connects
4. Local camera and microphone are enabled
5. AI Avatar joins the room (backend integration needed)
6. Interview proceeds with questions
7. User can control audio/video during session
8. Interview ends and user is redirected

### Component Architecture

```tsx
AIInterview (Main Component)
├── LiveKitRoom (Connected Mode)
│   └── InterviewRoom
│       ├── Video Tracks
│       ├── Audio Tracks
│       └── Media Controls
└── DemoInterviewRoom (Demo Mode)
    ├── Local MediaStream
    └── Media Controls
```

## LiveKit Setup

### Token Generation

For production, you need a backend endpoint to generate access tokens:

```typescript
// Example backend endpoint (Node.js/Express)
import { AccessToken } from 'livekit-server-sdk';

app.post('/api/livekit/token', (req, res) => {
  const { roomName, participantName } = req.body;
  
  const token = new AccessToken(
    process.env.LIVEKIT_API_KEY,
    process.env.LIVEKIT_API_SECRET,
    {
      identity: participantName,
      ttl: '2h', // Token valid for 2 hours
    }
  );
  
  token.addGrant({
    room: roomName,
    roomJoin: true,
    canPublish: true,
    canSubscribe: true,
  });
  
  res.json({ token: token.toJwt() });
});
```

Update the frontend to call this endpoint:

```typescript
const response = await fetch('/api/livekit/token', {
  method: 'POST',
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify({ 
    roomName: 'ai-interview-room',
    participantName: `candidate-${Date.now()}`
  })
});
const { token } = await response.json();
```

## AI Avatar Integration

To integrate an AI avatar (future enhancement):

1. **Backend Service**: Create a service that:
   - Joins the LiveKit room as a participant
   - Listens to candidate's audio
   - Generates AI responses
   - Streams AI avatar video

2. **Audio Processing**:
   - Capture candidate audio from LiveKit
   - Send to speech-to-text service
   - Process with AI (GPT-4, Claude, etc.)
   - Generate response audio (TTS)

3. **Video Avatar**:
   - Use services like D-ID, Synthesia, or HeyGen
   - Stream AI avatar video to LiveKit room
   - Sync with audio responses

4. **Workflow**:
   ```
   Candidate speaks → LiveKit → Backend
   Backend → AI Processing → Response
   Response → TTS + Avatar → LiveKit → Candidate
   ```

## Demo Mode

When no LiveKit credentials are configured, the app runs in demo mode:

- Uses browser's `getUserMedia` API
- Local camera/microphone only
- No network connection required
- Perfect for testing UI/UX
- Shows "Demo Mode" indicators

To enable demo mode, simply don't set the LiveKit environment variables.

## Performance Optimization

### Code Splitting
```typescript
const LiveKitRoom = lazy(() => import('@livekit/components-react'));
```

### Track Management
- Only subscribe to needed tracks
- Disable tracks when not in use
- Use appropriate video quality settings

### Error Handling
- Handle camera/microphone permissions
- Graceful fallback to demo mode
- Connection state monitoring

## Troubleshooting

### Common Issues

1. **"Failed to access camera/microphone"**
   - Check browser permissions
   - Ensure HTTPS (required for WebRTC)
   - Try different browser

2. **"Connection failed"**
   - Verify LiveKit URL is correct
   - Check network/firewall settings
   - Ensure LiveKit server is running

3. **"Token error"**
   - Verify API Key and Secret
   - Check token generation logic
   - Ensure token hasn't expired

4. **Video not showing**
   - Check track subscriptions
   - Verify video element rendering
   - Check browser console for errors

## Migration from Agora

This project has been migrated from Agora to LiveKit. Key differences:

| Feature | Agora | LiveKit |
|---------|-------|---------|
| SDK | agora-rtc-sdk-ng | livekit-client |
| Components | Custom | @livekit/components-react |
| Setup | App ID | URL + API Key + Secret |
| Token | Optional | Required for production |
| Open Source | No | Yes |

## Resources

- [LiveKit Documentation](https://docs.livekit.io/)
- [LiveKit React SDK](https://docs.livekit.io/client-sdk-js/react/)
- [LiveKit Cloud](https://cloud.livekit.io/)
- [LiveKit GitHub](https://github.com/livekit/livekit)
- [LiveKit Examples](https://github.com/livekit/livekit-examples)

## Support

For LiveKit-specific issues:
- [LiveKit Community](https://livekit.io/community)
- [GitHub Issues](https://github.com/livekit/livekit/issues)
- [Stack Overflow](https://stackoverflow.com/questions/tagged/livekit)

## Next Steps

1. Set up backend token generation service
2. Integrate AI avatar service
3. Add analytics and monitoring
4. Implement recording functionality
5. Add network quality indicators
6. Enhance error handling
