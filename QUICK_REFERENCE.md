# 🚀 Quick Reference - LiveKit + Tavus Integration

## ⚡ Quick Start (30 seconds)

```bash
# 1. Install dependencies
npm install && cd server && npm install && cd ..

# 2. Configure backend (edit server/.env with your credentials)
# - LIVEKIT_URL, LIVEKIT_API_KEY, LIVEKIT_API_SECRET
# - TAVUS_API_KEY, TAVUS_REPLICA_ID

# 3. Start both servers
start-dev.bat
# Or manually: Terminal 1: cd server && npm run dev
#              Terminal 2: npm run dev

# 4. Open http://localhost:5173 and start interview!
```

## 📋 Essential URLs

| Service | URL | Purpose |
|---------|-----|---------|
| **Frontend** | http://localhost:5173 | React app |
| **Backend** | http://localhost:3001 | API server |
| **Health Check** | http://localhost:3001/health | Server status |
| **LiveKit Cloud** | https://cloud.livekit.io/ | Get credentials |
| **Tavus Platform** | https://platform.tavus.io/ | Create AI avatar |

## 🔑 Required Credentials

### LiveKit (from cloud.livekit.io)
```env
LIVEKIT_URL=wss://your-project.livekit.cloud
LIVEKIT_API_KEY=APIxxxxx
LIVEKIT_API_SECRET=xxxxx
```

### Tavus (from platform.tavus.io)
```env
TAVUS_API_KEY=tvs-xxxxx
TAVUS_REPLICA_ID=r-xxxxx
```

## 🎯 Key API Endpoints

```bash
# Start full interview session
POST http://localhost:3001/api/interview/start
{
  "candidateName": "John Doe",
  "jobPosition": "Software Engineer"
}

# Generate LiveKit token only
POST http://localhost:3001/api/livekit/token
{
  "roomName": "interview-123",
  "participantName": "candidate-john"
}

# Create Tavus conversation only
POST http://localhost:3001/api/tavus/conversation
{
  "conversationName": "Interview-123",
  "customGreeting": "Hello! Let's begin."
}

# List available AI avatars
GET http://localhost:3001/api/tavus/replicas

# End conversation
POST http://localhost:3001/api/tavus/conversation/{id}/end
```

## 🐛 Quick Troubleshooting

| Problem | Solution |
|---------|----------|
| Port 3001 in use | Change `PORT` in `server/.env` |
| Can't start server | Run `cd server && npm install` |
| Backend 404 errors | Check `VITE_API_URL` in `.env` |
| No camera/mic | Allow browser permissions |
| Tavus 401 error | Verify `TAVUS_API_KEY` |
| LiveKit connection fails | Check `LIVEKIT_URL` format |
| CORS errors | Ensure backend is running |

## 🧪 Testing Modes

### 1. Demo Mode (No backend needed)
```env
# .env
VITE_DEMO_MODE=true
```
- Local camera only
- No AI avatar
- Perfect for UI testing

### 2. LiveKit Only
```env
# server/.env - Set LiveKit credentials
# Don't set TAVUS credentials
```
- Video rooms work
- No AI conversation
- Test connectivity

### 3. Full Integration
```env
# server/.env - Set both LiveKit and Tavus credentials
```
- Complete AI interview
- Real AI avatar
- Production-ready

## 📦 File Structure

```
onboardly-ai-hire/
├── .env                    # Frontend config
├── src/pages/
│   └── AIInterview.tsx    # Main interview component
└── server/
    ├── .env               # Backend config (CREATE THIS!)
    ├── index.js           # API server
    └── package.json       # Server dependencies
```

## 🔧 Essential Commands

```bash
# Development
npm run dev              # Start frontend
cd server && npm run dev # Start backend
start-dev.bat           # Start both (Windows)

# Build
npm run build           # Build frontend
npm run preview         # Preview build

# Install
npm install             # Frontend dependencies
cd server && npm install # Backend dependencies
```

## 🎬 Interview Flow

```mermaid
graph LR
    A[User clicks Start] --> B[API: /interview/start]
    B --> C[Generate LiveKit token]
    B --> D[Create Tavus conversation]
    C --> E[Join LiveKit room]
    D --> E
    E --> F[AI Avatar appears]
    F --> G[Interview begins]
    G --> H[End interview]
    H --> I[API: /conversation/end]
```

## 📊 Component Hierarchy

```
AIInterview (Main)
├── DemoInterviewRoom (Demo mode)
│   ├── AI Avatar Card (Placeholder)
│   ├── Video Preview (Local)
│   └── Sidebar (Controls)
│
└── InterviewRoom (Live mode)
    ├── AI Avatar Card (Tavus iframe or LiveKit track)
    ├── Video Preview (LiveKit local track)
    └── Sidebar (Controls)
```

## 🎨 State Management

```typescript
// AIInterview.tsx key state
const [isRecording, setIsRecording] = useState(false);
const [token, setToken] = useState("");           // LiveKit token
const [serverUrl, setServerUrl] = useState("");   // LiveKit URL
const [conversationId, setConversationId] = useState(""); // Tavus ID
const [conversationUrl, setConversationUrl] = useState(""); // Tavus URL
const [isLoading, setIsLoading] = useState(false);
```

## 🔒 Security Checklist

- [ ] Never commit `.env` files
- [ ] Use environment variables for all secrets
- [ ] Enable HTTPS in production
- [ ] Implement rate limiting
- [ ] Add authentication for production
- [ ] Validate all API inputs
- [ ] Configure CORS for specific domains only

## 📈 Performance Tips

- Use demo mode for testing UI/UX
- Monitor LiveKit bandwidth usage
- Check Tavus API quota
- Optimize video quality based on bandwidth
- Enable LiveKit adaptive streaming
- Cache static assets
- Use CDN for production

## 🆘 Support Resources

| Resource | Link |
|----------|------|
| **Full Setup** | README_INTEGRATION.md |
| **Testing Guide** | TESTING_GUIDE.md |
| **Server Docs** | server/README.md |
| **LiveKit Docs** | docs.livekit.io |
| **Tavus Docs** | docs.tavus.io |

## 💡 Pro Tips

1. **Start with Demo Mode** - Test UI before configuring services
2. **Test LiveKit First** - Ensure video works before adding Tavus
3. **Check Browser Console** - Most errors show up there
4. **Use start-dev.bat** - Easier than running two terminals
5. **Monitor Dashboards** - Check LiveKit and Tavus usage
6. **Test on Mobile** - Verify responsive design works

## 🎯 Success Indicators

When everything works:
- ✅ Backend responds to `/health` endpoint
- ✅ Frontend shows "Start Interview" button
- ✅ Clicking start shows loading spinner
- ✅ Video room connects without errors
- ✅ AI avatar appears and greets candidate
- ✅ Two-way audio/video works
- ✅ Controls (mute/camera) function properly
- ✅ Interview ends cleanly

---

**Questions?** Check the full documentation in `README_INTEGRATION.md` 📚
