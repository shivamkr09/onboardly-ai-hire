import express from 'express';
import cors from 'cors';
import dotenv from 'dotenv';
import { AccessToken } from 'livekit-server-sdk';

dotenv.config();

const app = express();
const PORT = process.env.PORT || 3001;

// Middleware
app.use(cors());
app.use(express.json());

// Tavus API configuration
const TAVUS_API_KEY = process.env.TAVUS_API_KEY;
const TAVUS_API_URL = 'https://tavusapi.com/v2';

// Helper function for Tavus API calls
async function callTavusAPI(endpoint, method = 'GET', body = null) {
  const options = {
    method,
    headers: {
      'x-api-key': TAVUS_API_KEY,
      'Content-Type': 'application/json',
    },
  };

  if (body && method !== 'GET') {
    options.body = JSON.stringify(body);
  }

  const response = await fetch(`${TAVUS_API_URL}${endpoint}`, options);
  
  if (!response.ok) {
    const error = await response.text();
    throw new Error(`Tavus API error: ${response.status} - ${error}`);
  }

  return response.json();
}

// Health check endpoint
app.get('/health', (req, res) => {
  res.json({ status: 'ok', message: 'Onboardly API Server is running' });
});

// Generate LiveKit access token
app.post('/api/livekit/token', async (req, res) => {
  try {
    const { roomName, participantName, metadata } = req.body;

    if (!roomName || !participantName) {
      return res.status(400).json({
        error: 'roomName and participantName are required',
      });
    }

    const apiKey = process.env.LIVEKIT_API_KEY;
    const apiSecret = process.env.LIVEKIT_API_SECRET;

    if (!apiKey || !apiSecret) {
      return res.status(500).json({
        error: 'LiveKit credentials not configured',
      });
    }

    // Create access token
    const at = new AccessToken(apiKey, apiSecret, {
      identity: participantName,
      ttl: '2h', // Token valid for 2 hours
      metadata: metadata || '',
    });

    // Grant permissions
    at.addGrant({
      room: roomName,
      roomJoin: true,
      canPublish: true,
      canPublishData: true,
      canSubscribe: true,
    });

    const token = await at.toJwt();

    res.json({
      token,
      serverUrl: process.env.LIVEKIT_URL,
    });
  } catch (error) {
    console.error('Error generating LiveKit token:', error);
    res.status(500).json({
      error: 'Failed to generate token',
      message: error.message,
    });
  }
});

// Create Tavus conversation for AI Avatar
app.post('/api/tavus/conversation', async (req, res) => {
  try {
    const {
      conversationName,
      replicaId,
      conversationContext,
      customGreeting,
    } = req.body;

    const replica = replicaId || process.env.TAVUS_REPLICA_ID;

    if (!replica) {
      return res.status(400).json({
        error: 'Replica ID is required. Provide in request or set TAVUS_REPLICA_ID env variable',
      });
    }

    if (!TAVUS_API_KEY) {
      return res.status(500).json({
        error: 'Tavus API key not configured',
      });
    }

    // Create conversation with Tavus
    const conversationData = {
      replica_id: replica,
      conversation_name: conversationName || `Interview-${Date.now()}`,
      conversational_context: conversationContext || process.env.TAVUS_PERSONA_CONTEXT || 
        'You are a professional AI interviewer. Conduct a friendly but thorough interview.',
      custom_greeting: customGreeting || 
        'Hello! I\'m your AI interviewer today. I\'m excited to learn more about you and your experience. Shall we begin?',
      properties: {
        max_call_duration: 3600, // 1 hour max
        participant_left_timeout: 120, // 2 minutes
        enable_recording: false,
      },
    };

    const conversation = await callTavusAPI('/conversations', 'POST', conversationData);

    res.json({
      conversationId: conversation.conversation_id,
      conversationUrl: conversation.conversation_url,
      status: conversation.status,
    });
  } catch (error) {
    console.error('Error creating Tavus conversation:', error);
    res.status(500).json({
      error: 'Failed to create Tavus conversation',
      message: error.message,
    });
  }
});

// Get Tavus conversation status
app.get('/api/tavus/conversation/:conversationId', async (req, res) => {
  try {
    const { conversationId } = req.params;

    const conversation = await callTavusAPI(`/conversations/${conversationId}`);

    res.json({
      conversationId: conversation.conversation_id,
      status: conversation.status,
      duration: conversation.duration,
      createdAt: conversation.created_at,
    });
  } catch (error) {
    console.error('Error retrieving Tavus conversation:', error);
    res.status(500).json({
      error: 'Failed to retrieve conversation',
      message: error.message,
    });
  }
});

// End Tavus conversation
app.post('/api/tavus/conversation/:conversationId/end', async (req, res) => {
  try {
    const { conversationId } = req.params;

    await callTavusAPI(`/conversations/${conversationId}/end`, 'POST');

    res.json({
      message: 'Conversation ended successfully',
      conversationId,
    });
  } catch (error) {
    console.error('Error ending Tavus conversation:', error);
    res.status(500).json({
      error: 'Failed to end conversation',
      message: error.message,
    });
  }
});

// List available Tavus replicas
app.get('/api/tavus/replicas', async (req, res) => {
  try {
    const response = await callTavusAPI('/replicas');

    res.json({
      replicas: response.data.map(replica => ({
        replicaId: replica.replica_id,
        replicaName: replica.replica_name,
        status: replica.status,
        thumbnailVideoUrl: replica.thumbnail_video_url,
      })),
    });
  } catch (error) {
    console.error('Error listing Tavus replicas:', error);
    res.status(500).json({
      error: 'Failed to list replicas',
      message: error.message,
    });
  }
});

// Start interview session (combines LiveKit + Tavus)
app.post('/api/interview/start', async (req, res) => {
  try {
    const { candidateName, jobPosition } = req.body;

    if (!candidateName) {
      return res.status(400).json({
        error: 'candidateName is required',
      });
    }

    const roomName = `interview-${Date.now()}`;
    const participantName = `candidate-${candidateName.replace(/\s+/g, '-').toLowerCase()}`;

    // Generate LiveKit token for candidate
    const apiKey = process.env.LIVEKIT_API_KEY;
    const apiSecret = process.env.LIVEKIT_API_SECRET;

    const candidateToken = new AccessToken(apiKey, apiSecret, {
      identity: participantName,
      ttl: '2h',
      metadata: JSON.stringify({ role: 'candidate', jobPosition }),
    });

    candidateToken.addGrant({
      room: roomName,
      roomJoin: true,
      canPublish: true,
      canPublishData: true,
      canSubscribe: true,
    });

    const token = await candidateToken.toJwt();

    // Create Tavus conversation for AI interviewer
    const conversationContext = `You are conducting an interview for the ${jobPosition || 'Software Engineer'} position. 
    The candidate's name is ${candidateName}. 
    Ask relevant technical and behavioral questions. 
    Be professional, encouraging, and provide a positive interview experience.
    Ask follow-up questions based on their responses.`;

    const conversationData = {
      replica_id: process.env.TAVUS_REPLICA_ID,
      conversation_name: `Interview-${candidateName}-${Date.now()}`,
      conversational_context: conversationContext,
      custom_greeting: `Hello ${candidateName}! I'm excited to interview you today for the ${jobPosition || 'Software Engineer'} position. Let's have a great conversation. How are you doing today?`,
      properties: {
        max_call_duration: 3600,
        participant_left_timeout: 120,
        enable_recording: true,
      },
    };

    const conversation = await callTavusAPI('/conversations', 'POST', conversationData);

    res.json({
      success: true,
      roomName,
      candidateToken: token,
      serverUrl: process.env.LIVEKIT_URL,
      tavus: {
        conversationId: conversation.conversation_id,
        conversationUrl: conversation.conversation_url,
      },
    });
  } catch (error) {
    console.error('Error starting interview:', error);
    res.status(500).json({
      error: 'Failed to start interview',
      message: error.message,
    });
  }
});

// Error handling middleware
app.use((err, req, res, next) => {
  console.error('Server error:', err);
  res.status(500).json({
    error: 'Internal server error',
    message: process.env.NODE_ENV === 'development' ? err.message : undefined,
  });
});

// Start server
app.listen(PORT, () => {
  console.log(`🚀 Onboardly API Server running on http://localhost:${PORT}`);
  console.log(`📊 Health check: http://localhost:${PORT}/health`);
  console.log(`🎥 LiveKit URL: ${process.env.LIVEKIT_URL || 'Not configured'}`);
  console.log(`🤖 Tavus API: ${process.env.TAVUS_API_KEY ? 'Configured' : 'Not configured'}`);
});

export default app;
