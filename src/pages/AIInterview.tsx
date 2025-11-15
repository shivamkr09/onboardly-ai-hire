import { useState, useEffect } from "react";
import { Link, useNavigate } from "react-router-dom";
import { ArrowLeft, Video, Mic, MicOff, VideoOff, User, AlertCircle, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { toast } from "sonner";
import { 
  LiveKitRoom,
  VideoTrack,
  useLocalParticipant,
  useTracks,
  RoomAudioRenderer,
  useParticipants,
} from "@livekit/components-react";
import { Track } from "livekit-client";

// API Configuration
const API_URL = import.meta.env.VITE_API_URL || "http://localhost:3001";
const DEMO_MODE = import.meta.env.VITE_DEMO_MODE === "true";


const AIInterview = () => {
  const navigate = useNavigate();
  const [isRecording, setIsRecording] = useState(false);
  const [token, setToken] = useState("");
  const [serverUrl, setServerUrl] = useState("");
  const [roomName, setRoomName] = useState("");
  const [conversationId, setConversationId] = useState("");
  const [conversationUrl, setConversationUrl] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [currentQuestion, setCurrentQuestion] = useState(0);

  const questions = [
    "Tell me about yourself and your professional background.",
    "Can you describe a challenging project you worked on and how you overcame the obstacles?",
    "How do you stay updated with the latest technologies in your field?",
    "Describe a time when you had to work with a difficult team member. How did you handle it?",
    "Where do you see yourself in the next 5 years?",
    "What interests you most about this position and our company?",
  ];

  // Start interview session
  const startInterview = async () => {
    if (DEMO_MODE) {
      setIsRecording(true);
      toast.success("Demo mode: Interview started locally");
      return;
    }

    setIsLoading(true);
    try {
      // Get candidate name from localStorage or generate one
      const candidateName = localStorage.getItem("candidateName") || `Candidate-${Date.now()}`;
      const jobPosition = localStorage.getItem("jobPosition") || "Software Engineer";

      const response = await fetch(`${API_URL}/api/interview/start`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          candidateName,
          jobPosition,
        }),
      });

      if (!response.ok) {
        throw new Error(`Failed to start interview: ${response.statusText}`);
      }

      const data = await response.json();

      setToken(data.candidateToken);
      setServerUrl(data.serverUrl);
      setRoomName(data.roomName);
      setConversationId(data.tavus.conversationId);
      setConversationUrl(data.tavus.conversationUrl);
      setIsRecording(true);

      toast.success("Interview session started!");
      
      // Open Tavus conversation in iframe or new window (optional)
      if (data.tavus.conversationUrl) {
        console.log("Tavus Conversation URL:", data.tavus.conversationUrl);
        // You can open this in an iframe to show the AI avatar
      }
    } catch (error) {
      console.error("Error starting interview:", error);
      toast.error("Failed to start interview. Please try again.");
    } finally {
      setIsLoading(false);
    }
  };

  // End interview session
  const endInterview = async () => {
    if (conversationId && !DEMO_MODE) {
      try {
        await fetch(`${API_URL}/api/tavus/conversation/${conversationId}/end`, {
          method: "POST",
        });
      } catch (error) {
        console.error("Error ending Tavus conversation:", error);
      }
    }

    setIsRecording(false);
    setToken("");
    setServerUrl("");
    setRoomName("");
    setConversationId("");
    toast.success("Interview completed!");
    setTimeout(() => navigate("/admin"), 2000);
  };

  const nextQuestion = () => {
    if (currentQuestion < questions.length - 1) {
      setCurrentQuestion(currentQuestion + 1);
      toast.info("Moving to next question");
    }
  };

  return (
    <div className="min-h-screen bg-background">
      {/* Header */}
      <header className="border-b bg-card sticky top-0 z-10 shadow-soft">
        <div className="container mx-auto px-4 py-4 flex items-center justify-between">
          <Link to="/" className="text-2xl font-bold bg-gradient-hero bg-clip-text text-transparent">
            Onboardly
          </Link>
          <div className="text-sm font-medium">AI Avatar Interview</div>
        </div>
      </header>

      <div className="container max-w-6xl mx-auto px-4 py-8">
        <Button variant="ghost" asChild className="mb-6">
          <Link to="/jobs">
            <ArrowLeft className="mr-2 h-4 w-4" />
            Exit Interview
          </Link>
        </Button>

        {DEMO_MODE && !isRecording && (
          <Alert className="mb-6 bg-amber-50 dark:bg-amber-950 border-amber-200 dark:border-amber-800">
            <AlertCircle className="h-4 w-4 text-amber-600 dark:text-amber-400" />
            <AlertDescription className="text-amber-800 dark:text-amber-200">
              <strong>Demo Mode:</strong> Backend server not configured. Running with local camera only. 
              Set <code className="text-xs bg-amber-100 dark:bg-amber-900 px-1 py-0.5 rounded">VITE_API_URL</code> to enable full features.
            </AlertDescription>
          </Alert>
        )}

        {!DEMO_MODE && token && serverUrl && isRecording ? (
          <LiveKitRoom
            serverUrl={serverUrl}
            token={token}
            connect={true}
            audio={true}
            video={true}
            onDisconnected={() => {
              toast.info("Disconnected from interview session");
              endInterview();
            }}
          >
            <InterviewRoom
              questions={questions}
              currentQuestion={currentQuestion}
              onNextQuestion={nextQuestion}
              onEndInterview={endInterview}
              conversationUrl={conversationUrl}
            />
          </LiveKitRoom>
        ) : (
          <DemoInterviewRoom
            questions={questions}
            currentQuestion={currentQuestion}
            isRecording={isRecording}
            isLoading={isLoading}
            onStartInterview={startInterview}
            onNextQuestion={nextQuestion}
            onEndInterview={endInterview}
          />
        )}
      </div>
    </div>
  );
};

// Component for LiveKit-connected interview
const InterviewRoom = ({
  questions,
  currentQuestion,
  onNextQuestion,
  onEndInterview,
  conversationUrl,
}: {
  questions: string[];
  currentQuestion: number;
  onNextQuestion: () => void;
  onEndInterview: () => void;
  conversationUrl?: string;
}) => {
  const { localParticipant } = useLocalParticipant();
  const participants = useParticipants();
  const tracks = useTracks([Track.Source.Camera, Track.Source.Microphone]);
  
  const toggleMute = () => {
    localParticipant.setMicrophoneEnabled(!localParticipant.isMicrophoneEnabled);
  };

  const toggleVideo = () => {
    localParticipant.setCameraEnabled(!localParticipant.isCameraEnabled);
  };

  // Find Tavus AI avatar participant (not the local participant)
  const aiAvatarParticipant = participants.find(p => p.identity !== localParticipant.identity);

  return (
    <div className="grid lg:grid-cols-3 gap-6">
      <RoomAudioRenderer />
      
      {/* Video Section */}
      <div className="lg:col-span-2 space-y-4">
        {/* AI Avatar Video */}
        <Card>
          <CardHeader>
            <CardTitle>AI Avatar Interviewer</CardTitle>
            <CardDescription>Interactive AI-powered interview session</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="aspect-video bg-gradient-hero rounded-lg flex items-center justify-center mb-4 relative overflow-hidden">
              {aiAvatarParticipant ? (
                <>
                  {/* Render AI Avatar's video track */}
                  {tracks
                    .filter((track) => 
                      track.participant.identity === aiAvatarParticipant.identity && 
                      track.source === Track.Source.Camera
                    )
                    .map((track) => (
                      <VideoTrack 
                        key={track.participant.sid} 
                        trackRef={track}
                        className="w-full h-full object-cover"
                      />
                    ))}
                  <div className="absolute top-4 right-4 bg-green-500 text-white px-3 py-1 rounded-full text-sm font-medium flex items-center gap-2 z-10">
                    <span className="w-2 h-2 bg-white rounded-full animate-pulse"></span>
                    Live
                  </div>
                </>
              ) : conversationUrl ? (
                <>
                  {/* Tavus conversation iframe */}
                  <iframe
                    src={conversationUrl}
                    className="w-full h-full border-0"
                    allow="camera; microphone; fullscreen; display-capture; autoplay"
                    title="AI Avatar Interview"
                  />
                  <div className="absolute top-4 right-4 bg-blue-500 text-white px-3 py-1 rounded-full text-sm font-medium flex items-center gap-2 z-10">
                    <Loader2 className="w-3 h-3 animate-spin" />
                    Connecting to AI...
                  </div>
                </>
              ) : (
                <div className="absolute inset-0 bg-gradient-to-br from-primary/20 to-accent/20 backdrop-blur-sm">
                  <div className="absolute inset-0 flex items-center justify-center">
                    <div className="text-center text-white">
                      <div className="w-32 h-32 bg-white/10 rounded-full flex items-center justify-center mx-auto mb-4 animate-pulse">
                        <User className="h-16 w-16" />
                      </div>
                      <p className="text-lg font-medium">Waiting for AI Avatar...</p>
                      <p className="text-sm opacity-90">The interview will start shortly</p>
                    </div>
                  </div>
                </div>
              )}
              <div className="absolute bottom-4 left-4 bg-black/50 text-white px-3 py-1 rounded text-sm z-10">
                Question {currentQuestion + 1} of {questions.length}
              </div>
            </div>

            {/* Controls */}
            <div className="flex items-center justify-center gap-4">
              <Button
                variant={!localParticipant.isMicrophoneEnabled ? "destructive" : "outline"}
                size="icon"
                className="h-12 w-12 rounded-full"
                onClick={toggleMute}
              >
                {!localParticipant.isMicrophoneEnabled ? <MicOff className="h-5 w-5" /> : <Mic className="h-5 w-5" />}
              </Button>
              <Button
                variant={!localParticipant.isCameraEnabled ? "destructive" : "outline"}
                size="icon"
                className="h-12 w-12 rounded-full"
                onClick={toggleVideo}
              >
                {!localParticipant.isCameraEnabled ? <VideoOff className="h-5 w-5" /> : <Video className="h-5 w-5" />}
              </Button>
              <Button
                variant="outline"
                size="sm"
                onClick={onNextQuestion}
                disabled={currentQuestion >= questions.length - 1}
              >
                Next Question
              </Button>
            </div>
          </CardContent>
        </Card>

        {/* Your Video Preview */}
        <Card>
          <CardHeader>
            <CardTitle className="text-base">Your Video</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="aspect-video bg-muted rounded-lg overflow-hidden">
              {tracks
                .filter((track) => 
                  track.participant.identity === localParticipant.identity &&
                  track.source === Track.Source.Camera
                )
                .map((track) => (
                  <VideoTrack 
                    key={track.participant.sid} 
                    trackRef={track}
                    className="w-full h-full object-cover"
                  />
                ))}
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Instructions & Controls */}
      <InterviewSidebar
        questions={questions}
        currentQuestion={currentQuestion}
        isRecording={true}
        onEndInterview={onEndInterview}
      />
    </div>
  );
};

// Component for demo mode (local media only)
const DemoInterviewRoom = ({
  questions,
  currentQuestion,
  isRecording,
  isLoading,
  onStartInterview,
  onNextQuestion,
  onEndInterview,
}: {
  questions: string[];
  currentQuestion: number;
  isRecording: boolean;
  isLoading?: boolean;
  onStartInterview: () => void;
  onNextQuestion: () => void;
  onEndInterview: () => void;
}) => {
  const [isMuted, setIsMuted] = useState(false);
  const [isVideoOff, setIsVideoOff] = useState(false);
  const [mediaStream, setMediaStream] = useState<MediaStream | null>(null);

  useEffect(() => {
    if (isRecording && !mediaStream) {
      // Get local media in demo mode
      navigator.mediaDevices
        .getUserMedia({ video: true, audio: true })
        .then((stream) => {
          setMediaStream(stream);
          const videoElement = document.getElementById("demo-video") as HTMLVideoElement;
          if (videoElement) {
            videoElement.srcObject = stream;
          }
        })
        .catch((error) => {
          console.error("Error accessing media devices:", error);
          toast.error("Failed to access camera/microphone");
        });
    }

    return () => {
      if (mediaStream) {
        mediaStream.getTracks().forEach((track) => track.stop());
      }
    };
  }, [isRecording]);

  const toggleMute = () => {
    if (mediaStream) {
      mediaStream.getAudioTracks().forEach((track) => {
        track.enabled = isMuted;
      });
      setIsMuted(!isMuted);
    }
  };

  const toggleVideo = () => {
    if (mediaStream) {
      mediaStream.getVideoTracks().forEach((track) => {
        track.enabled = isVideoOff;
      });
      setIsVideoOff(!isVideoOff);
    }
  };

  return (
    <div className="grid lg:grid-cols-3 gap-6">
      {/* Video Section */}
      <div className="lg:col-span-2 space-y-4">
        {/* AI Avatar Video */}
        <Card>
          <CardHeader>
            <CardTitle>AI Avatar Interviewer</CardTitle>
            <CardDescription>Interactive AI-powered interview session</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="aspect-video bg-gradient-hero rounded-lg flex items-center justify-center mb-4 relative overflow-hidden">
              {isRecording ? (
                <>
                  <div className="absolute inset-0 bg-gradient-to-br from-primary/20 to-accent/20 backdrop-blur-sm">
                    <div className="absolute inset-0 flex items-center justify-center">
                      <div className="text-center text-white">
                        <div className="w-32 h-32 bg-white/10 rounded-full flex items-center justify-center mx-auto mb-4 animate-pulse">
                          <User className="h-16 w-16" />
                        </div>
                        <p className="text-lg font-medium">AI Avatar Speaking...</p>
                        <p className="text-sm opacity-90">Analyzing your responses</p>
                      </div>
                    </div>
                  </div>
                  <div className="absolute top-4 right-4 bg-destructive text-destructive-foreground px-3 py-1 rounded-full text-sm font-medium flex items-center gap-2 z-10">
                    <span className="w-2 h-2 bg-white rounded-full animate-pulse"></span>
                    Live (Demo)
                  </div>
                  <div className="absolute bottom-4 left-4 bg-black/50 text-white px-3 py-1 rounded text-sm z-10">
                    Question {currentQuestion + 1} of {questions.length}
                  </div>
                </>
              ) : (
                <div className="text-white text-center">
                  <User className="h-16 w-16 mx-auto mb-4" />
                  <p className="text-lg font-medium">AI Avatar Ready</p>
                  <p className="text-sm opacity-90">Click "Start Interview" when ready</p>
                </div>
              )}
            </div>

            {/* Controls */}
            <div className="flex items-center justify-center gap-4">
              <Button
                variant={isMuted ? "destructive" : "outline"}
                size="icon"
                className="h-12 w-12 rounded-full"
                onClick={toggleMute}
                disabled={!isRecording}
              >
                {isMuted ? <MicOff className="h-5 w-5" /> : <Mic className="h-5 w-5" />}
              </Button>
              <Button
                variant={isVideoOff ? "destructive" : "outline"}
                size="icon"
                className="h-12 w-12 rounded-full"
                onClick={toggleVideo}
                disabled={!isRecording}
              >
                {isVideoOff ? <VideoOff className="h-5 w-5" /> : <Video className="h-5 w-5" />}
              </Button>
              {isRecording && (
                <Button
                  variant="outline"
                  size="sm"
                  onClick={onNextQuestion}
                  disabled={currentQuestion >= questions.length - 1}
                >
                  Next Question
                </Button>
              )}
            </div>
          </CardContent>
        </Card>

        {/* Your Video Preview */}
        <Card>
          <CardHeader>
            <CardTitle className="text-base">Your Video</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="aspect-video bg-muted rounded-lg overflow-hidden flex items-center justify-center">
              {isRecording ? (
                <video
                  id="demo-video"
                  autoPlay
                  muted
                  playsInline
                  className="w-full h-full object-cover"
                />
              ) : (
                <div className="text-center text-muted-foreground">
                  <Video className="h-8 w-8 mx-auto mb-2" />
                  <p className="text-xs">Camera Preview</p>
                </div>
              )}
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Instructions & Controls */}
      <InterviewSidebar
        questions={questions}
        currentQuestion={currentQuestion}
        isRecording={isRecording}
        isLoading={isLoading}
        onStartInterview={onStartInterview}
        onEndInterview={onEndInterview}
      />
    </div>
  );
};

// Sidebar component for interview instructions and controls
const InterviewSidebar = ({
  questions,
  currentQuestion,
  isRecording,
  isLoading,
  onStartInterview,
  onEndInterview,
}: {
  questions: string[];
  currentQuestion: number;
  isRecording: boolean;
  isLoading?: boolean;
  onStartInterview?: () => void;
  onEndInterview: () => void;
}) => {
  return (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <CardTitle>Interview Instructions</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="space-y-2">
            <h4 className="font-medium">Before you start:</h4>
            <ul className="text-sm text-muted-foreground space-y-1 list-disc list-inside">
              <li>Ensure good lighting</li>
              <li>Allow camera & microphone access</li>
              <li>Find a quiet space</li>
              <li>Look directly at the camera</li>
              <li>Speak clearly and confidently</li>
            </ul>
          </div>

          <div className="space-y-2">
            <h4 className="font-medium">Interview Format:</h4>
            <ul className="text-sm text-muted-foreground space-y-1 list-disc list-inside">
              <li>{questions.length} AI-powered questions</li>
              <li>Real-time interaction</li>
              <li>Behavioral & technical topics</li>
              <li>Duration: ~20-30 minutes</li>
            </ul>
          </div>

          {!isRecording && onStartInterview ? (
            <Button onClick={onStartInterview} className="w-full" size="lg" disabled={isLoading}>
              {isLoading ? (
                <>
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  Starting Interview...
                </>
              ) : (
                "Start Interview"
              )}
            </Button>
          ) : (
            <Button onClick={onEndInterview} variant="destructive" className="w-full" size="lg">
              End Interview
            </Button>
          )}
        </CardContent>
      </Card>

      {isRecording && (
        <>
          <Card>
            <CardHeader>
              <CardTitle className="text-base">
                Current Question {currentQuestion + 1}/{questions.length}
              </CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-sm font-medium mb-2">{questions[currentQuestion]}</p>
              <p className="text-xs text-muted-foreground">
                Take your time to answer thoughtfully. The AI is listening and will respond.
              </p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="text-base">Tips</CardTitle>
            </CardHeader>
            <CardContent>
              <ul className="text-xs text-muted-foreground space-y-1 list-disc list-inside">
                <li>Maintain eye contact with camera</li>
                <li>Use STAR method for behavioral questions</li>
                <li>Be specific with examples</li>
                <li>Ask for clarification if needed</li>
              </ul>
            </CardContent>
          </Card>
        </>
      )}
    </div>
  );
};


export default AIInterview;
