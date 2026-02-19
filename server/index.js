import express from 'express';
import cors from 'cors';
import dotenv from 'dotenv';
import { AccessToken } from 'livekit-server-sdk';
import { Redis } from '@upstash/redis';

dotenv.config();

const app = express();
const PORT = process.env.PORT || 3001;

// Upstash Redis for persistent storage (survives server restarts)
const redis = new Redis({
  url: process.env.UPSTASH_REDIS_REST_URL,
  token: process.env.UPSTASH_REDIS_REST_TOKEN,
});

const TRANSCRIPT_PREFIX = 'transcript:';
const RECORDING_PREFIX = 'recording:';
const TTL_SECONDS = 60 * 60 * 24 * 7; // 7 days

// Middleware
app.use(cors());
app.use(express.json());

// Tavus API configuration
const TAVUS_API_KEY = process.env.TAVUS_API_KEY;
const TAVUS_API_URL = 'https://tavusapi.com/v2';
const TAVUS_CALLBACK_URL = process.env.TAVUS_CALLBACK_URL;
const TAVUS_RECORDING_AWS_ASSUME_ROLE_ARN = process.env.TAVUS_RECORDING_AWS_ASSUME_ROLE_ARN;
const TAVUS_RECORDING_S3_BUCKET_REGION = process.env.TAVUS_RECORDING_S3_BUCKET_REGION;
const TAVUS_RECORDING_S3_BUCKET_NAME = process.env.TAVUS_RECORDING_S3_BUCKET_NAME;
const TAVUS_RECORDING_PUBLIC_BASE_URL = process.env.TAVUS_RECORDING_PUBLIC_BASE_URL;

const getRecordingProperties = () => {
  if (!TAVUS_RECORDING_AWS_ASSUME_ROLE_ARN || !TAVUS_RECORDING_S3_BUCKET_REGION || !TAVUS_RECORDING_S3_BUCKET_NAME) {
    return null;
  }

  return {
    enable_recording: true,
    aws_assume_role_arn: TAVUS_RECORDING_AWS_ASSUME_ROLE_ARN,
    recording_s3_bucket_region: TAVUS_RECORDING_S3_BUCKET_REGION,
    recording_s3_bucket_name: TAVUS_RECORDING_S3_BUCKET_NAME,
  };
};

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

  const text = await response.text();
  return text ? JSON.parse(text) : {};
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
      callback_url: TAVUS_CALLBACK_URL,
      properties: {
        max_call_duration: 3600, // 1 hour max
        participant_left_timeout: 120, // 2 minutes
        ...getRecordingProperties(),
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
      callback_url: TAVUS_CALLBACK_URL,
      properties: {
        max_call_duration: 3600,
        participant_left_timeout: 120,
        ...getRecordingProperties(),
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

app.post('/api/tavus/webhook', async(req, res) => {
  console.log('Received Tavus webhook:', JSON.stringify(req.body));
  const { event_type: eventType, conversation_id: conversationId, properties } = req.body || {};

  if (!eventType || !conversationId) {
    return res.status(400).json({ error: 'Invalid webhook payload' });
  }

  if (eventType === 'application.transcription_ready') {
    const transcript = properties?.transcript;
    if (Array.isArray(transcript)) {
      await redis.set(`${TRANSCRIPT_PREFIX}${conversationId}`, JSON.stringify(transcript), { ex: TTL_SECONDS });
    }
    const response = await fetch(
      'https://onboardly-web-app-adeubbfrgghmb8e8.southindia-01.azurewebsites.net/api/ApplicationEvaluation/evaluate-summary',
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          conversationId,
          transcript: JSON.stringify(transcript),
          prompt: 'Grade the interview transcript with a focus on technical depth, clarity, and communication quality.',
        }),
      }
    );
    

    console.log(JSON.stringify(response))


  }

  if (eventType === 'application.recording_ready') {
    await redis.set(`${RECORDING_PREFIX}${conversationId}`, JSON.stringify({
      s3_key: properties?.s3_key,
      properties,
    }), { ex: TTL_SECONDS });
  }

  return res.json({ status: 'ok' });
});

app.get('/api/tavus/conversation/:conversationId/transcript', async (req, res) => {
  const { conversationId } = req.params;

  // 1. Check Redis cache first
  const cached = await redis.get(`${TRANSCRIPT_PREFIX}${conversationId}`);
  const transcript = cached ? (typeof cached === 'string' ? JSON.parse(cached) : cached) : null;
  if (transcript) {
    console.log(`[Transcript] Returning cached transcript for ${conversationId}`);
    return res.json({ conversationId, transcript });
  }

  // 2. Fallback: fetch directly from Tavus API
  try {
    console.log(`[Transcript] Webhook transcript not found for ${conversationId}, fetching from Tavus API...`);
    const conversation = await callTavusAPI(`/conversations/${conversationId}`);

    // Tavus returns transcript in the conversation details when status is "ended"
    if (conversation.status === 'active') {
      return res.status(202).json({ error: 'Conversation still active', status: conversation.status });
    }

    // Check for transcript in conversation response
    if (conversation.transcript && Array.isArray(conversation.transcript) && conversation.transcript.length > 0) {
      // Cache it for future requests
      await redis.set(`${TRANSCRIPT_PREFIX}${conversationId}`, JSON.stringify(conversation.transcript), { ex: TTL_SECONDS });
      console.log(`[Transcript] Got transcript from Tavus API for ${conversationId} (${conversation.transcript.length} entries)`);
      return res.json({ conversationId, transcript: conversation.transcript });
    }

    // Try the dedicated transcript endpoint if available
    try {
      const transcriptData = await callTavusAPI(`/conversations/${conversationId}/transcript`);
      if (transcriptData && (Array.isArray(transcriptData) || transcriptData.transcript)) {
        const t = Array.isArray(transcriptData) ? transcriptData : transcriptData.transcript;
        if (t && t.length > 0) {
          await redis.set(`${TRANSCRIPT_PREFIX}${conversationId}`, JSON.stringify(t), { ex: TTL_SECONDS });
          console.log(`[Transcript] Got transcript from Tavus transcript endpoint for ${conversationId}`);
          return res.json({ conversationId, transcript: t });
        }
      }
    } catch (e) {
      console.log(`[Transcript] Tavus transcript endpoint not available: ${e.message}`);
    }

    // Conversation ended but transcript not yet ready
    console.log(`[Transcript] Conversation ${conversationId} status: ${conversation.status}, transcript not yet available`);
    return res.status(404).json({
      error: 'Transcript not ready yet',
      conversationStatus: conversation.status,
      hint: 'Tavus may still be processing the transcript. Try again in a few seconds.',
    });
  } catch (error) {
    console.error(`[Transcript] Error fetching from Tavus API:`, error.message);
    return res.status(404).json({ error: 'Transcript not ready' });
  }
});

app.get('/api/tavus/conversation/:conversationId/recording', async (req, res) => {
  const { conversationId } = req.params;
  const cached = await redis.get(`${RECORDING_PREFIX}${conversationId}`);
  const recording = cached ? (typeof cached === 'string' ? JSON.parse(cached) : cached) : null;

  if (!recording) {
    return res.status(404).json({ error: 'Recording not ready' });
  }

  const publicBase = TAVUS_RECORDING_PUBLIC_BASE_URL
    || (TAVUS_RECORDING_S3_BUCKET_NAME && TAVUS_RECORDING_S3_BUCKET_REGION
      ? `https://${TAVUS_RECORDING_S3_BUCKET_NAME}.s3.${TAVUS_RECORDING_S3_BUCKET_REGION}.amazonaws.com`
      : null);

  const recordingUrl = publicBase && recording.s3_key
    ? `${publicBase.replace(/\/$/, '')}/${recording.s3_key}`
    : null;

  return res.json({
    conversationId,
    recording,
    recordingUrl,
  });
});

// Proxy Claude API calls (browser can't call Anthropic directly due to CORS)
app.post('/api/claude/generate-questions', async (req, res) => {
  try {
    const { jobTitle, jobDescription, numberOfQuestions = 3 } = req.body;

    if (!jobTitle || !jobDescription) {
      return res.status(400).json({ error: 'jobTitle and jobDescription are required' });
    }

    const claudeApiKey = process.env.CLAUDE_API_KEY;
    if (!claudeApiKey) {
      return res.status(500).json({ error: 'Claude API key not configured on server' });
    }

    const prompt = `You are an expert technical interviewer conducting a technical screening interview. Based on the following job posting, generate exactly ${numberOfQuestions} highly technical, in-depth interview questions that will rigorously assess the candidate's technical expertise and hands-on experience for this specific role.

Job Title: ${jobTitle}

Job Description:
${jobDescription}

Critical Requirements:
1. Generate exactly ${numberOfQuestions} questions - ALL QUESTIONS MUST BE TECHNICAL
2. Focus EXCLUSIVELY on technical skills, tools, technologies, and frameworks mentioned in the job description
3. Ask about specific technical implementations, architecture decisions, and problem-solving approaches
4. Questions should require detailed technical explanations, not just yes/no answers
5. Avoid generic behavioral questions - focus on technical depth
6. Each question should test practical, hands-on knowledge, not just theory

Return ONLY a valid JSON array of strings - no additional text, markdown, or formatting:
["Question 1?", "Question 2?", "Question 3?", ...]`;

    const response = await fetch('https://api.anthropic.com/v1/messages', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-api-key': claudeApiKey,
        'anthropic-version': '2023-06-01',
      },
      body: JSON.stringify({
        model: 'claude-opus-4-5',
        max_tokens: 1024,
        messages: [{ role: 'user', content: prompt }],
      }),
    });

    if (!response.ok) {
      const errorText = await response.text();
      console.error('Claude API error:', errorText);
      throw new Error(`Claude API error: ${response.status}`);
    }

    const data = await response.json();
    const content = data.content[0].text;

    let questions;
    const jsonMatch = content.match(/\[[\s\S]*\]/);
    if (jsonMatch) {
      questions = JSON.parse(jsonMatch[0]);
    } else {
      questions = content
        .split('\n')
        .filter(line => line.trim().length > 0 && line.includes('?'))
        .map(line => line.replace(/^[-*\d.)\s]+/, '').trim())
        .slice(0, numberOfQuestions);
    }

    res.json({ questions: questions.slice(0, numberOfQuestions) });
  } catch (error) {
    console.error('Error generating questions via Claude:', error);
    res.status(500).json({
      error: 'Failed to generate questions',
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
