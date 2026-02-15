# 🎯 LiveKit + Tavus Integration - Complete Setup Guide

## Overview

This project now features a **fully integrated AI Avatar Interview system** using:
- **LiveKit** for real-time video/audio communication
- **Tavus** for AI Avatar generation and conversation
- **Backend API** for secure token generation and conversation management
- **Interview Results** page with transcript + JSON log

## 🏗️ Architecture

```
┌─────────────────┐
│  React Frontend │
│   (Vite + TS)   │
└────────┬────────┘
         │
         ▼
┌─────────────────┐
│  Express Server │
│  (Backend API)  │
└────┬─────┬──────┘
     │     │
     ▼     ▼
┌─────┐  ┌──────┐
│LiveKit│ │Tavus │
│Video  │ │AI Bot│
└─────┘  └──────┘

         Transcript Webhooks
            (Tavus -> API)
```

## 📋 Prerequisites

1. **Node.js** v18+ installed
2. **LiveKit Account** - [Sign up free](https://cloud.livekit.io/)
3. **Tavus Account** - [Sign up](https://tavus.io/)
4. **Git** (optional for cloning)

## 🚀 Quick Start

### Step 1: Install Dependencies

```bash
# Install frontend dependencies
npm install

# Install backend dependencies
cd server
npm install
cd ..
```

### Step 2: Configure LiveKit

1. Go to [LiveKit Cloud](https://cloud.livekit.io/)
2. Create a new project or select existing
3. Copy your credentials:
   - **WebSocket URL** (e.g., `wss://your-project.livekit.cloud`)
   - **API Key**
   - **API Secret**

### Step 3: Configure Tavus

1. Go to [Tavus Platform](https://platform.tavus.io/)
2. Create an account and sign in
3. **Create a Replica** (AI Avatar):
   - Upload a video clip (20-120 seconds)
   - Or use a photo for a basic avatar
   - Wait for training to complete (1-4 hours)
4. Copy your credentials:
   - **API Key** from Settings
   - **Replica ID** from your replica details

### Step 4: Set Up Environment Variables

#### Backend Configuration (`server/.env`)

Create `server/.env` file:

```bash
# Copy the example file
cd server
cp .env.example .env
```

Edit `server/.env` with your credentials:

```env
# Server Configuration
PORT=3001

# LiveKit Configuration
LIVEKIT_URL=wss://your-project.livekit.cloud
LIVEKIT_API_KEY=your-livekit-api-key
LIVEKIT_API_SECRET=your-livekit-api-secret

# Tavus Configuration
TAVUS_API_KEY=your-tavus-api-key
TAVUS_REPLICA_ID=your-replica-id

# Tavus Webhook Callback (required for transcripts)
# Use a public URL in production or a tunneling service in local dev
# Example: https://abcd1234.ngrok-free.app/api/tavus/webhook
TAVUS_CALLBACK_URL=https://your-public-url/api/tavus/webhook

# Claude API Key (for generating interview questions server-side)
CLAUDE_API_KEY=your-claude-api-key

# Optional: Customize AI Interviewer Persona
TAVUS_PERSONA_CONTEXT=You are a professional AI interviewer conducting technical and behavioral interviews. Be friendly, professional, and encouraging.
```

#### Frontend Configuration (`.env`)

The frontend `.env` is already configured to point to `localhost:3001`. You can modify if needed:

```env
# Backend API Configuration
VITE_API_URL=http://localhost:3001
VITE_DEMO_MODE=false
```

**Important (ngrok free tier):** ngrok may show a browser warning page (ERR_NGROK_6024),
which causes Tavus webhooks and frontend API calls to return HTML instead of JSON.
If that happens, keep `VITE_API_URL` on `http://localhost:3001` for local testing and
use a paid ngrok plan or another tunnel that supports webhook delivery.

### Step 5: Start the Application

#### Option A: Full Integration (Recommended)

```bash
# Terminal 1: Start Backend Server
cd server
npm run dev

# Terminal 2: Start Frontend
npm run dev
```

Visit `http://localhost:5173` and click "AI Interview" to start!

#### Option B: Demo Mode (No Backend Required)

Edit `.env`:
```env
VITE_DEMO_MODE=true
```

Then run:
```bash
npm run dev
```

This will use local camera only, without LiveKit or Tavus.

## 🎬 How It Works

### Interview Flow

1. **Candidate Starts Interview**
   - Clicks "Start Interview" button
   - Frontend calls `/api/interview/start`

2. **Backend Creates Session**
   - Generates LiveKit access token
   - Creates Tavus AI conversation
   - Returns credentials to frontend

3. **Video Connection**
   - Frontend joins LiveKit room with token
   - Tavus AI Avatar joins as participant
   - Real-time video/audio streaming begins

4. **AI Conversation**
   - Tavus AI Avatar greets candidate
   - Conducts intelligent interview
   - Responds to candidate's answers
   - Asks follow-up questions

5. **Interview Ends**
   - Candidate clicks "End Interview"
   - Frontend calls `/api/tavus/conversation/:id/end`
   - Session closes, data saved

6. **Transcript Available**
   - Tavus sends `application.transcription_ready` webhook
   - Backend stores transcript in memory
   - Results page polls `/api/tavus/conversation/:id/transcript`

## 🔧 API Endpoints

### Start Interview
```http
POST http://localhost:3001/api/interview/start
Content-Type: application/json

{
  "candidateName": "John Doe",
  "jobPosition": "Software Engineer"
}
```

**Response:**
```json
{
  "success": true,
  "roomName": "interview-1234567890",
  "candidateToken": "eyJhbGc...",
  "serverUrl": "wss://your-project.livekit.cloud",
  "tavus": {
    "conversationId": "conv_abc123",
    "conversationUrl": "https://tavus.io/conversations/conv_abc123"
  }
}
```

### Generate LiveKit Token
```http
POST http://localhost:3001/api/livekit/token
Content-Type: application/json

{
  "roomName": "interview-room",
  "participantName": "candidate-john"
}
```

### Create Tavus Conversation
```http
POST http://localhost:3001/api/tavus/conversation
Content-Type: application/json

{
  "conversationName": "Interview-123",
  "conversationContext": "Interview for Software Engineer position",
  "customGreeting": "Hello! Let's begin the interview."
}
```

### List Available Replicas
```http
GET http://localhost:3001/api/tavus/replicas
```

### End Conversation
```http
POST http://localhost:3001/api/tavus/conversation/conv_abc123/end
```

### Tavus Webhook (Transcript + Recording)
```http
POST http://localhost:3001/api/tavus/webhook
```

### Get Transcript
```http
GET http://localhost:3001/api/tavus/conversation/conv_abc123/transcript
```

### Get Recording (Optional)
```http
GET http://localhost:3001/api/tavus/conversation/conv_abc123/recording
```

## 🎨 Features

### ✅ Implemented
- ✅ LiveKit video room creation
- ✅ Secure token generation
- ✅ Tavus AI Avatar integration
- ✅ Real-time video/audio streaming
- ✅ AI-powered conversations
- ✅ Microphone and camera controls
- ✅ Demo mode for testing
- ✅ Transcript capture (webhook + Tavus API fallback)
- ✅ Interview Results page (conversation view + JSON log)
- ✅ Responsive UI
- ✅ Error handling
- ✅ Session management

### 🔮 Future Enhancements
- Recording and playback
- Interview analytics
- Custom AI personas per job
- Multi-language support
- Interview scoring
- Candidate feedback

## 🐛 Troubleshooting

### Server won't start
```bash
# Check if port 3001 is in use
netstat -ano | findstr :3001

# Kill the process or change PORT in server/.env
```

### LiveKit connection fails
- Verify `LIVEKIT_URL` starts with `wss://`
- Check API key and secret are correct
- Ensure firewall allows WebSocket connections

### Tavus conversation fails
- Confirm `TAVUS_API_KEY` is valid
- Ensure replica is fully trained and active
- Check replica ID is correct

### Transcript not available
- Verify `TAVUS_CALLBACK_URL` is a public HTTPS URL
- Check if your tunnel shows an ngrok warning page (ERR_NGROK_6024)
- The backend also tries Tavus API fallback; wait 30-120 seconds
- Ensure the interview was ended cleanly

### Camera/microphone not working
- Allow browser permissions for camera/mic
- Use HTTPS in production (required for WebRTC)
- Check if device is available

### CORS errors
- Ensure backend server is running
- Check `VITE_API_URL` in frontend `.env`
- Verify CORS is enabled in `server/index.js`

## 📁 Project Structure

```
onboardly-ai-hire/
├── src/
│   ├── pages/
│   │   └── AIInterview.tsx    # Main interview component
│   └── ...
├── server/
│   ├── index.js               # Express server
│   ├── package.json          # Server dependencies
│   ├── .env                  # Server config (create this)
│   └── README.md             # Server documentation
├── .env                       # Frontend config
├── package.json              # Frontend dependencies
└── README_INTEGRATION.md     # This file
```

## 🔒 Security Best Practices

1. **Never commit `.env` files** - They're in `.gitignore`
2. **Use environment variables** for all secrets
3. **Implement rate limiting** in production
4. **Enable HTTPS** for production deployment
5. **Validate all API inputs** on backend
6. **Add authentication** for production use

## 🚢 Production Deployment

### Backend Deployment

Deploy to platforms like:
- **Railway** (Recommended) - Easy Node.js hosting
- **Heroku** - Classic PaaS
- **Render** - Modern alternative
- **AWS/GCP/Azure** - Full control

Set environment variables on your platform:
- `PORT` (auto-set by most platforms)
- `LIVEKIT_URL`
- `LIVEKIT_API_KEY`
- `LIVEKIT_API_SECRET`
- `TAVUS_API_KEY`
- `TAVUS_REPLICA_ID`

### Frontend Deployment

Deploy to:
- **Vercel** (Recommended for Vite apps)
- **Netlify**
- **Cloudflare Pages**

Update `.env` production values:
```env
VITE_API_URL=https://your-backend.railway.app
VITE_DEMO_MODE=false
```

## 📚 Additional Resources

- [LiveKit Documentation](https://docs.livekit.io/)
- [Tavus Documentation](https://docs.tavus.io/)
- [LiveKit React SDK](https://docs.livekit.io/client-sdk-js/react/)
- [Express.js Guide](https://expressjs.com/)

## 🆘 Support

For issues:
1. Check this guide first
2. Review `server/README.md` for backend details
3. Check browser console for errors
4. Verify all environment variables are set
5. Test with demo mode first

## 📝 License

MIT

---

**Ready to start?** Follow the Quick Start guide above! 🚀
