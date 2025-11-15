# 🧪 Testing Guide - LiveKit + Tavus Integration

## Pre-Flight Checklist

Before testing, ensure:

- [ ] Node.js v18+ installed
- [ ] All dependencies installed (`npm install` in both root and `server/`)
- [ ] LiveKit credentials in `server/.env`
- [ ] Tavus credentials in `server/.env`
- [ ] Tavus replica is trained and active
- [ ] Camera and microphone available
- [ ] Browser supports WebRTC (Chrome, Firefox, Edge recommended)

## Testing Modes

### Mode 1: Demo Mode (No Backend)
Tests local camera/microphone functionality only.

**Setup:**
```env
# .env
VITE_DEMO_MODE=true
```

**Start:**
```bash
npm run dev
```

**Expected Behavior:**
1. ✅ Yellow demo mode alert appears
2. ✅ "Start Interview" button works
3. ✅ Local camera preview shows
4. ✅ Mic/camera toggle buttons work
5. ✅ Questions display correctly
6. ✅ "Next Question" and "End Interview" work

### Mode 2: LiveKit Only (No Tavus)
Tests LiveKit video connectivity.

**Setup:**
```env
# server/.env
LIVEKIT_URL=wss://your-project.livekit.cloud
LIVEKIT_API_KEY=your-key
LIVEKIT_API_SECRET=your-secret
# Leave TAVUS_API_KEY empty
```

**Start:**
```bash
# Terminal 1
cd server && npm run dev

# Terminal 2  
npm run dev
```

**Test Endpoints:**
```bash
# 1. Health check
curl http://localhost:3001/health

# 2. Generate token
curl -X POST http://localhost:3001/api/livekit/token \
  -H "Content-Type: application/json" \
  -d '{"roomName":"test-room","participantName":"tester"}'
```

**Expected Behavior:**
1. ✅ Backend server starts on port 3001
2. ✅ Health endpoint returns `{"status":"ok"}`
3. ✅ Token generation succeeds
4. ✅ Frontend connects to backend
5. ✅ "Start Interview" calls backend API
6. ✅ Loading spinner shows during connection
7. ✅ Camera/mic permissions requested
8. ✅ Local video preview displays

### Mode 3: Full Integration (LiveKit + Tavus)
Tests complete AI Avatar interview.

**Setup:**
```env
# server/.env
LIVEKIT_URL=wss://your-project.livekit.cloud
LIVEKIT_API_KEY=your-key
LIVEKIT_API_SECRET=your-secret
TAVUS_API_KEY=your-tavus-key
TAVUS_REPLICA_ID=your-replica-id
```

**Start:**
```bash
# Use the start script
start-dev.bat

# Or manually:
# Terminal 1
cd server && npm run dev

# Terminal 2
npm run dev
```

**Test Full Flow:**

1. **Start Interview**
   - Click "Start Interview"
   - Check browser console for API calls
   - Verify loading state shows

2. **Backend Verification**
   ```bash
   # Should see in server console:
   # POST /api/interview/start
   # Creating LiveKit token...
   # Creating Tavus conversation...
   ```

3. **Connection Verification**
   - LiveKit room connects (check console)
   - Camera preview shows
   - "Live" indicator appears
   - Tavus iframe loads (if conversation URL provided)

4. **AI Avatar Verification**
   - Wait for AI avatar to appear
   - Avatar should greet candidate
   - Audio should be clear
   - Video should be smooth

5. **Controls Test**
   - Toggle microphone - audio should mute/unmute
   - Toggle camera - video should stop/start
   - "Next Question" - question changes
   - "End Interview" - session terminates

## API Testing

### Test All Endpoints

```bash
# 1. Health Check
curl http://localhost:3001/health

# 2. Generate LiveKit Token
curl -X POST http://localhost:3001/api/livekit/token \
  -H "Content-Type: application/json" \
  -d '{
    "roomName": "test-interview",
    "participantName": "test-candidate"
  }'

# 3. Create Tavus Conversation
curl -X POST http://localhost:3001/api/tavus/conversation \
  -H "Content-Type: application/json" \
  -d '{
    "conversationName": "Test Interview",
    "customGreeting": "Hello! This is a test."
  }'

# 4. List Replicas
curl http://localhost:3001/api/tavus/replicas

# 5. Start Full Interview
curl -X POST http://localhost:3001/api/interview/start \
  -H "Content-Type: application/json" \
  -d '{
    "candidateName": "Test User",
    "jobPosition": "Software Engineer"
  }'
```

## Common Issues & Solutions

### Issue: Backend doesn't start
```bash
# Check if port 3001 is in use
netstat -ano | findstr :3001

# Solution 1: Kill the process
taskkill /PID <PID> /F

# Solution 2: Change port in server/.env
PORT=3002
```

### Issue: "Failed to start interview"
**Check:**
1. Backend server is running (`http://localhost:3001/health`)
2. CORS is enabled in server
3. `.env` has correct `VITE_API_URL`
4. LiveKit credentials are valid
5. Tavus API key is valid

**Debug:**
```javascript
// Add to AIInterview.tsx startInterview function
console.log('API URL:', API_URL);
console.log('Request payload:', { candidateName, jobPosition });
```

### Issue: "Cannot access camera/microphone"
**Solutions:**
- Allow permissions in browser settings
- Use HTTPS in production
- Check if camera is used by another app
- Try different browser
- Check browser console for specific errors

### Issue: Tavus conversation fails
**Check:**
1. `TAVUS_API_KEY` is correct
2. `TAVUS_REPLICA_ID` is valid
3. Replica status is "ready" or "active"
4. Replica training is complete

**Verify replica:**
```bash
curl http://localhost:3001/api/tavus/replicas
```

### Issue: Video doesn't show
**Check:**
1. LiveKit room connection succeeded
2. Tracks are published
3. Camera permissions granted
4. No browser extensions blocking video

**Debug:**
```javascript
// In InterviewRoom component
console.log('Participants:', participants);
console.log('Tracks:', tracks);
console.log('Local participant:', localParticipant);
```

## Performance Testing

### Network Requirements
- **Minimum:** 1 Mbps upload/download
- **Recommended:** 3+ Mbps upload/download
- **Latency:** < 100ms preferred

### Test Network Resilience
1. Start interview
2. Throttle network in browser DevTools
3. Verify video quality adapts
4. Check audio remains clear

### Test Multiple Participants
1. Open interview in multiple browser tabs
2. Join same room from different devices
3. Verify all participants see each other
4. Check audio mixing works

## Browser Compatibility

### ✅ Fully Supported
- Chrome 90+
- Edge 90+
- Firefox 88+
- Safari 14+
- Opera 76+

### ⚠️ Limited Support
- IE 11 (not recommended)
- Older mobile browsers

### 📱 Mobile Testing
- iOS Safari 14+
- Android Chrome 90+
- Test landscape/portrait modes
- Verify controls are accessible

## Production Readiness Checklist

Before deploying to production:

### Backend
- [ ] All environment variables set on hosting platform
- [ ] HTTPS enabled
- [ ] Rate limiting implemented
- [ ] Error logging configured
- [ ] Health monitoring set up
- [ ] Database for session storage (optional)
- [ ] Webhook handlers for LiveKit/Tavus events

### Frontend
- [ ] Production build tested (`npm run build`)
- [ ] Environment variables configured for production
- [ ] Error boundaries implemented
- [ ] Analytics integrated
- [ ] Performance optimized
- [ ] Accessibility tested
- [ ] Cross-browser tested

### Security
- [ ] No sensitive data in frontend
- [ ] API authentication implemented
- [ ] Rate limiting on endpoints
- [ ] Input validation on all endpoints
- [ ] CORS configured for specific domains
- [ ] CSP headers configured

### Monitoring
- [ ] Error tracking (Sentry, etc.)
- [ ] Performance monitoring
- [ ] User analytics
- [ ] Server logs
- [ ] Uptime monitoring

## Success Criteria

An integration is successful when:

1. ✅ Backend server starts without errors
2. ✅ Frontend connects to backend
3. ✅ LiveKit token generation works
4. ✅ Tavus conversation creation succeeds
5. ✅ Video room connects
6. ✅ AI avatar appears and speaks
7. ✅ Candidate can see/hear AI
8. ✅ AI can see/hear candidate
9. ✅ All controls work properly
10. ✅ Session ends cleanly

## Debugging Tips

### Enable Verbose Logging

**Backend:**
```javascript
// In server/index.js
app.use((req, res, next) => {
  console.log(`${req.method} ${req.path}`, req.body);
  next();
});
```

**Frontend:**
```javascript
// In AIInterview.tsx
console.log('State:', { isRecording, token, serverUrl, conversationId });
```

### Use Browser DevTools
1. Open Network tab - check API calls
2. Open Console - look for errors
3. Open Application - check localStorage
4. Use React DevTools - inspect component state

### Monitor LiveKit
- Check LiveKit Cloud dashboard
- View active rooms
- Monitor participant connections
- Check bandwidth usage

### Monitor Tavus
- Check Tavus dashboard
- View conversation history
- Monitor replica usage
- Check API quota

## Need Help?

1. **Check Logs** - Server console and browser console
2. **Verify Environment** - All `.env` variables set correctly
3. **Test Incrementally** - Demo mode → LiveKit → Full integration
4. **Read Documentation** - Check `README_INTEGRATION.md` and `server/README.md`
5. **Check Issues** - Look for similar problems in GitHub issues

---

**Ready to test?** Start with Demo Mode and work your way up! 🧪
