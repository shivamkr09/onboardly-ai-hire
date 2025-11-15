# Onboardly Backend Server

Backend API server for Onboardly AI Interview platform with LiveKit and Tavus integration.

## Features

- 🎥 LiveKit token generation for secure video sessions
- 🤖 Tavus AI Avatar integration for interview conversations
- 🔒 Secure credential management
- 🚀 RESTful API endpoints
- ⚡ Fast Express.js server

## Prerequisites

1. **Node.js** (v18 or higher)
2. **LiveKit Account** - [Sign up at LiveKit Cloud](https://cloud.livekit.io/)
3. **Tavus Account** - [Sign up at Tavus](https://tavus.io/)

## Setup

### 1. Install Dependencies

```bash
cd server
npm install
```

### 2. Configure Environment Variables

Create a `.env` file in the `server` directory:

```bash
cp .env.example .env
```

Edit `.env` with your credentials:

```env
# Server Configuration
PORT=3001

# LiveKit Configuration
LIVEKIT_URL=wss://your-project.livekit.cloud
LIVEKIT_API_KEY=your-api-key
LIVEKIT_API_SECRET=your-api-secret

# Tavus Configuration
TAVUS_API_KEY=your-tavus-api-key
TAVUS_REPLICA_ID=your-replica-id
```

### 3. Get LiveKit Credentials

1. Go to [LiveKit Cloud](https://cloud.livekit.io/)
2. Create a new project or select existing
3. Copy your:
   - WebSocket URL (e.g., `wss://your-project.livekit.cloud`)
   - API Key
   - API Secret

### 4. Get Tavus Credentials

1. Go to [Tavus Dashboard](https://platform.tavus.io/)
2. Sign up or log in
3. Create a replica (AI avatar):
   - Upload a video or photo
   - Train your replica (takes a few hours)
4. Copy your:
   - API Key from Settings
   - Replica ID from your replica details

### 5. Start the Server

Development mode (with auto-reload):
```bash
npm run dev
```

Production mode:
```bash
npm start
```

The server will start on `http://localhost:3001`

## API Endpoints

### Health Check
```http
GET /health
```

Returns server status.

### Generate LiveKit Token
```http
POST /api/livekit/token
Content-Type: application/json

{
  "roomName": "interview-room-123",
  "participantName": "candidate-john",
  "metadata": "{\"role\":\"candidate\"}"
}
```

Returns LiveKit access token and server URL.

### Start Interview Session
```http
POST /api/interview/start
Content-Type: application/json

{
  "candidateName": "John Doe",
  "jobPosition": "Software Engineer"
}
```

Creates a complete interview session with:
- LiveKit room and token
- Tavus AI avatar conversation
- Returns all necessary credentials for the frontend

### Create Tavus Conversation
```http
POST /api/tavus/conversation
Content-Type: application/json

{
  "conversationName": "Interview-123",
  "replicaId": "optional-replica-id",
  "personaName": "AI Interviewer",
  "conversationContext": "Custom context...",
  "customGreeting": "Hello! Let's begin..."
}
```

Creates a new Tavus conversation for AI avatar.

### Get Conversation Status
```http
GET /api/tavus/conversation/:conversationId
```

Retrieves conversation status and details.

### End Conversation
```http
POST /api/tavus/conversation/:conversationId/end
```

Ends an active Tavus conversation.

### List Replicas
```http
GET /api/tavus/replicas
```

Lists all available Tavus replicas (AI avatars).

## Architecture

```
Frontend (React + LiveKit Client)
         ↓
Backend API Server (Express)
    ↓           ↓
LiveKit      Tavus API
(Video)    (AI Avatar)
```

## Development

### File Structure

```
server/
├── index.js           # Main server file
├── package.json       # Dependencies
├── .env              # Environment variables (create this)
├── .env.example      # Environment template
└── README.md         # This file
```

### Adding New Endpoints

1. Edit `index.js`
2. Add your route handler
3. Follow existing patterns for error handling
4. Update this README with new endpoint documentation

## Troubleshooting

### "LiveKit credentials not configured"
- Check that `.env` file exists in `server/` directory
- Verify `LIVEKIT_API_KEY` and `LIVEKIT_API_SECRET` are set

### "Failed to create Tavus conversation"
- Verify `TAVUS_API_KEY` is correct
- Ensure `TAVUS_REPLICA_ID` exists and is trained
- Check Tavus API status

### Port already in use
- Change `PORT` in `.env` to a different port
- Or stop the process using port 3001:
  ```bash
  # Windows
  netstat -ano | findstr :3001
  taskkill /PID <PID> /F
  
  # Linux/Mac
  lsof -ti:3001 | xargs kill -9
  ```

### CORS errors
- Server has CORS enabled for all origins in development
- For production, configure specific origins in `index.js`

## Production Deployment

### Environment Variables

Set these on your hosting platform (Heroku, Vercel, Railway, etc.):

- `PORT` (usually auto-set)
- `LIVEKIT_URL`
- `LIVEKIT_API_KEY`
- `LIVEKIT_API_SECRET`
- `TAVUS_API_KEY`
- `TAVUS_REPLICA_ID`

### Security Considerations

1. **Never commit `.env` file** - It's in `.gitignore`
2. **Use environment variables** for all secrets
3. **Enable CORS only for your domain** in production
4. **Use HTTPS** for all endpoints
5. **Implement rate limiting** for production
6. **Add authentication** if needed

### Recommended Platforms

- **Railway** - Easy Node.js deployment
- **Heroku** - Classic PaaS
- **Render** - Modern alternative
- **Vercel** - Serverless functions
- **AWS/GCP/Azure** - Full control

## Support

For issues with:
- **LiveKit**: [LiveKit Docs](https://docs.livekit.io/)
- **Tavus**: [Tavus Docs](https://docs.tavus.io/)
- **This server**: Check GitHub issues or create a new one

## License

MIT
