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
import { generateInterviewQuestions } from "@/services/claudeService";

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
  const [jobDetails, setJobDetails] = useState<{
    jobTitle: string;
    jobDescription: string;
    jobPostingId: string;
  } | null>(null);
  const [questions, setQuestions] = useState<string[]>([
    "Describe your experience with the core technologies required for this role.",
    "How would you architect a scalable solution for the main challenges of this position?",
    "Explain your approach to code quality, testing, and maintaining production systems.",
  ]);
  const [questionsLoading, setQuestionsLoading] = useState(false);
  const [screenStream, setScreenStream] = useState<MediaStream | null>(null);
  const [screenSharingEnabled, setScreenSharingEnabled] = useState(false);
  const [tabChangeWarningCount, setTabChangeWarningCount] = useState(0);
  const [interviewCancelled, setInterviewCancelled] = useState(false);

  const sleep = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

  const downloadTextFile = (filename: string, content: string) => {
    const blob = new Blob([content], { type: "text/plain;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = filename;
    document.body.appendChild(link);
    link.click();
    link.remove();
    URL.revokeObjectURL(url);
  };

  const downloadJsonFile = (filename: string, data: unknown) => {
    const blob = new Blob([JSON.stringify(data, null, 2)], { type: "application/json;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = filename;
    document.body.appendChild(link);
    link.click();
    link.remove();
    URL.revokeObjectURL(url);
  };

  const formatTranscriptToText = (transcript: { role: string; content: string }[]) => {
    return transcript.map((entry) => `${entry.role}: ${entry.content}`).join("\n");
  };

  const fetchConversationArtifacts = async (activeConversationId: string) => {
    if (!activeConversationId || DEMO_MODE) {
      return;
    }

    // Quick check if transcript is already available (e.g. fast webhook)
    try {
      const response = await fetch(`${API_URL}/api/tavus/conversation/${activeConversationId}/transcript`);
      if (response.ok) {
        const data = await response.json();
        if (Array.isArray(data.transcript)) {
          localStorage.setItem(`transcript-${activeConversationId}`, JSON.stringify(data.transcript));
        }
      }
    } catch {
      // Transcript not ready yet — the results page will poll for it
    }

    // Navigate to results page — it handles polling and display
    const jobTitle = localStorage.getItem("jobTitle") || "Interview";
    const candidateName = localStorage.getItem("candidateName") || "Candidate";
    const jobApplicationId = localStorage.getItem("jobApplicationId") || "";

    // Save pre-interview details to backend
    try {
      await fetch(
        "https://onboardly-web-app-adeubbfrgghmb8e8.southindia-01.azurewebsites.net/api/ApplicationEvaluation/save-pre-interview-details",
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            conversationId: activeConversationId,
            jobApplicationId: jobApplicationId ? parseInt(jobApplicationId, 10) : 0,
          }),
        }
      );
      console.log("[Interview] Pre-interview details saved:", activeConversationId, jobApplicationId);
    } catch (err) {
      console.warn("[Interview] Failed to save pre-interview details:", err);
    }

    navigate(
      `/interview/results?conversationId=${encodeURIComponent(activeConversationId)}&jobTitle=${encodeURIComponent(jobTitle)}&candidateName=${encodeURIComponent(candidateName)}&jobApplicationId=${encodeURIComponent(jobApplicationId)}`
    );
  };

  // Load job details from localStorage and generate questions using Claude
  useEffect(() => {
    const loadJobDetailsAndGenerateQuestions = async () => {
      const jobTitle = localStorage.getItem("jobTitle") || "";
      const jobDescription = localStorage.getItem("jobDescription") || "";
      const jobPostingId = localStorage.getItem("jobPostingId") || "";
      
      if (jobTitle && jobDescription) {
        setJobDetails({ jobTitle, jobDescription, jobPostingId });
        
        // Generate questions using Claude API
        setQuestionsLoading(true);
        try {
          const result = await generateInterviewQuestions({
            jobTitle,
            jobDescription,
            numberOfQuestions: 3,
          });
          
          if (result.questions && result.questions.length > 0) {
            setQuestions(result.questions);
            toast.success("Interview questions generated based on job description!");
          }
          
          if (result.error) {
            console.warn("Question generation had issues:", result.error);
            toast.info("Using standard interview questions as fallback.");
          }
        } catch (error) {
          console.error("Failed to generate questions:", error);
          toast.error("Failed to generate custom questions. Using standard questions.");
        } finally {
          setQuestionsLoading(false);
        }
      }
    };

    loadJobDetailsAndGenerateQuestions();
  }, []);

  // Track tab visibility changes and cursor movements
  useEffect(() => {
    if (!isRecording) return;

    const handleVisibilityChange = () => {
      if (document.hidden) {
        // User switched tabs or minimized window
        setTabChangeWarningCount((prev) => {
          const newCount = prev + 1;
          
          if (newCount === 1) {
            toast.warning("⚠️ Warning: Switching tabs is not allowed during the interview. This is your only warning.", {
              duration: 5000,
            });
          } else if (newCount >= 2) {
            toast.error("Interview cancelled due to violation of interview rules.", {
              duration: 5000,
            });
            setInterviewCancelled(true);
            endInterview();
          }
          
          return newCount;
        });
      }
    };

    const handleBlur = () => {
      if (isRecording && !document.hidden) {
        // Window lost focus but tab is still visible
        console.log("Window lost focus");
      }
    };

    document.addEventListener("visibilitychange", handleVisibilityChange);
    window.addEventListener("blur", handleBlur);

    return () => {
      document.removeEventListener("visibilitychange", handleVisibilityChange);
      window.removeEventListener("blur", handleBlur);
    };
  }, [isRecording]);

  // Request screen sharing before starting interview
  const requestScreenShare = async (): Promise<boolean> => {
    try {
      const stream = await navigator.mediaDevices.getDisplayMedia({
        video: {
          displaySurface: "monitor", // Force entire screen sharing only
          cursor: "always",
        } as any,
        audio: false,
        preferCurrentTab: false,
      } as any);

      setScreenStream(stream);
      setScreenSharingEnabled(true);

      // Listen for when user stops sharing
      stream.getVideoTracks()[0].addEventListener("ended", () => {
        toast.error("Screen sharing stopped. Interview will be cancelled.");
        setScreenSharingEnabled(false);
        if (isRecording) {
          endInterview();
        }
      });

      toast.success("Screen sharing enabled. You can now start the interview.");
      return true;
    } catch (error) {
      console.error("Error requesting screen share:", error);
      toast.error("Screen sharing is required to start the interview. Please allow screen sharing and select 'Entire Screen'.");
      return false;
    }
  };

  // Start interview session
  const startInterview = async () => {
    // First request screen sharing
    const screenShareGranted = await requestScreenShare();
    if (!screenShareGranted) {
      return;
    }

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
    const activeConversationId = conversationId;

    if (conversationId && !DEMO_MODE) {
      try {
        await fetch(`${API_URL}/api/tavus/conversation/${conversationId}/end`, {
          method: "POST",
        });
      } catch (error) {
        console.error("Error ending Tavus conversation:", error);
      }
    }

    // Stop screen sharing
    if (screenStream) {
      screenStream.getTracks().forEach((track) => track.stop());
      setScreenStream(null);
      setScreenSharingEnabled(false);
    }

    setIsRecording(false);
    setToken("");
    setServerUrl("");
    setRoomName("");
    setConversationId("");

    if (interviewCancelled) {
      toast.error("Interview was cancelled due to violation of rules.");
      setTimeout(() => navigate("/jobs"), 2000);
      return;
    }

    toast.success("Interview completed!");

    if (activeConversationId && !DEMO_MODE) {
      await fetchConversationArtifacts(activeConversationId);
    } else {
      setTimeout(() => navigate("/jobs"), 2000);
    }
  };

  const nextQuestion = () => {
    if (currentQuestion < questions.length - 1) {
      setCurrentQuestion(currentQuestion + 1);
      toast.info("Moving to next question");
    }
  };

  return (
    <div className="min-h-screen bg-background">
      {/* Screen Sharing Indicator - Red border across entire screen */}
      {isRecording && screenSharingEnabled && (
        <>
          <div className="fixed top-0 left-0 right-0 h-1 bg-red-600 z-50 animate-pulse"></div>
          <div className="fixed top-0 left-0 right-0 bg-red-600 text-white text-center py-1 text-xs font-bold z-50 shadow-lg">
            🔴 SCREEN SHARING ACTIVE - YOUR SCREEN IS BEING RECORDED
          </div>
        </>
      )}
      
      {/* Header */}
      <header className="border-b bg-card sticky top-0 z-10 shadow-soft">
        <div className="container mx-auto px-4 py-4 flex items-center justify-between">
          <Link to="/" className="text-2xl font-bold bg-gradient-hero bg-clip-text text-transparent">
            Onboardly
          </Link>
          <div className="text-sm font-medium">AI Avatar Interview</div>
        </div>
      </header>

      <div className="container max-w-full mx-auto px-4 py-4" style={{ marginTop: isRecording && screenSharingEnabled ? '1.5rem' : '0' }}>
        <div className="max-w-7xl mx-auto">
          <Button variant="ghost" asChild className="mb-4">
            <Link to="/jobs">
              <ArrowLeft className="mr-2 h-4 w-4" />
              Exit Interview
            </Link>
          </Button>

          {jobDetails && (
            <div className="mb-4 p-4 bg-primary/5 border border-primary/20 rounded-lg">
              <h2 className="text-lg font-semibold mb-1">Interview for: {jobDetails.jobTitle}</h2>
              <p className="text-sm text-muted-foreground">Job ID: {jobDetails.jobPostingId}</p>
              {questionsLoading && (
                <div className="mt-2 flex items-center gap-2 text-xs text-muted-foreground">
                  <Loader2 className="h-3 w-3 animate-spin" />
                  Generating tailored questions using AI...
                </div>
              )}
            </div>
          )}

          {DEMO_MODE && !isRecording && (
            <Alert className="mb-4 bg-amber-50 dark:bg-amber-950 border-amber-200 dark:border-amber-800">
              <AlertCircle className="h-4 w-4 text-amber-600 dark:text-amber-400" />
              <AlertDescription className="text-amber-800 dark:text-amber-200">
                <strong>Demo Mode:</strong> Backend server not configured. Running with local camera only. 
                Set <code className="text-xs bg-amber-100 dark:bg-amber-900 px-1 py-0.5 rounded">VITE_API_URL</code> to enable full features.
              </AlertDescription>
            </Alert>
          )}
        </div>

        {interviewCancelled && (
          <Alert className="mb-4 bg-destructive/10 border-destructive/50">
            <AlertCircle className="h-4 w-4 text-destructive" />
            <AlertDescription className="text-destructive">
              <strong>Interview Cancelled:</strong> You violated interview rules by switching tabs multiple times. 
              The interview has been terminated.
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
              screenStream={screenStream}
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
            screenSharingEnabled={screenSharingEnabled}
            screenStream={screenStream}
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
  screenStream,
}: {
  questions: string[];
  currentQuestion: number;
  onNextQuestion: () => void;
  onEndInterview: () => void;
  conversationUrl?: string;
  screenStream: MediaStream | null;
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
    <div className="grid lg:grid-cols-4 gap-4 max-w-7xl mx-auto">
      <RoomAudioRenderer />
      
      {/* Video Section */}
      <div className="lg:col-span-3 space-y-4">
        {/* AI Avatar Video */}
        <Card className="border-2">
          <CardHeader className="pb-3">
            <CardTitle className="text-base">AI Avatar Interviewer</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="aspect-video bg-gradient-hero rounded-lg flex items-center justify-center relative overflow-hidden shadow-lg">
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
                  <div className="absolute top-3 right-3 bg-green-500 text-white px-2 py-1 rounded-full text-xs font-medium flex items-center gap-1.5 z-10">
                    <span className="w-1.5 h-1.5 bg-white rounded-full animate-pulse"></span>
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
                  <div className="absolute top-3 right-3 bg-blue-500 text-white px-2 py-1 rounded-full text-xs font-medium flex items-center gap-1.5 z-10">
                    <Loader2 className="w-3 h-3 animate-spin" />
                    Connecting...
                  </div>
                </>
              ) : (
                <div className="absolute inset-0 bg-gradient-to-br from-primary/20 to-accent/20 backdrop-blur-sm">
                  <div className="absolute inset-0 flex items-center justify-center">
                    <div className="text-center text-white">
                      <div className="w-20 h-20 bg-white/10 rounded-full flex items-center justify-center mx-auto mb-3 animate-pulse">
                        <User className="h-10 w-10" />
                      </div>
                      <p className="text-sm font-medium">Waiting for AI...</p>
                    </div>
                  </div>
                </div>
              )}
              <div className="absolute bottom-3 left-3 bg-black/50 text-white px-2 py-1 rounded text-xs z-10">
                Question {currentQuestion + 1}/{questions.length}
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Controls */}
        <Card>
          <CardContent className="pt-6">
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
  screenSharingEnabled,
  screenStream,
}: {
  questions: string[];
  currentQuestion: number;
  isRecording: boolean;
  isLoading?: boolean;
  onStartInterview: () => void;
  onNextQuestion: () => void;
  onEndInterview: () => void;
  screenSharingEnabled: boolean;
  screenStream: MediaStream | null;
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
    <div className="grid lg:grid-cols-4 gap-4 max-w-7xl mx-auto">
      {/* Video Section */}
      <div className="lg:col-span-3 space-y-4">
        {/* AI Avatar Video */}
        <Card className="border-2">
          <CardHeader className="pb-3">
            <CardTitle className="text-base">AI Avatar Interviewer</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="aspect-video bg-gradient-hero rounded-lg flex items-center justify-center relative overflow-hidden shadow-lg">
              {isRecording ? (
                <>
                  <div className="absolute inset-0 bg-gradient-to-br from-primary/20 to-accent/20 backdrop-blur-sm">
                    <div className="absolute inset-0 flex items-center justify-center">
                      <div className="text-center text-white">
                        <div className="w-20 h-20 bg-white/10 rounded-full flex items-center justify-center mx-auto mb-3 animate-pulse">
                          <User className="h-10 w-10" />
                        </div>
                        <p className="text-sm font-medium">AI Speaking...</p>
                      </div>
                    </div>
                  </div>
                  <div className="absolute top-3 right-3 bg-destructive text-destructive-foreground px-2 py-1 rounded-full text-xs font-medium flex items-center gap-1.5 z-10">
                    <span className="w-1.5 h-1.5 bg-white rounded-full animate-pulse"></span>
                    Live (Demo)
                  </div>
                  <div className="absolute bottom-3 left-3 bg-black/50 text-white px-2 py-1 rounded text-xs z-10">
                    Question {currentQuestion + 1}/{questions.length}
                  </div>
                </>
              ) : (
                <div className="text-white text-center">
                  <User className="h-12 w-12 mx-auto mb-3" />
                  <p className="text-sm font-medium">AI Avatar Ready</p>
                </div>
              )}
            </div>
          </CardContent>
        </Card>

        {/* Controls */}
        <Card>
          <CardContent className="pt-6">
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
              <li className="font-semibold text-destructive">Screen sharing is mandatory</li>
              <li className="font-semibold text-destructive">Do NOT switch tabs during interview</li>
              <li>Ensure good lighting</li>
              <li>Allow camera & microphone access</li>
              <li>Find a quiet space</li>
              <li>Look directly at the camera</li>
              <li>Speak clearly and confidently</li>
            </ul>
          </div>

          <Alert className="bg-amber-50 dark:bg-amber-950 border-amber-200 dark:border-amber-800">
            <AlertCircle className="h-4 w-4 text-amber-600 dark:text-amber-400" />
            <AlertDescription className="text-amber-800 dark:text-amber-200 text-xs">
              <strong>Important:</strong> You must share your ENTIRE SCREEN (not a window or tab). 
              Switching tabs will result in one warning. A second violation will cancel the interview immediately.
            </AlertDescription>
          </Alert>

          <div className="space-y-2">
            <h4 className="font-medium">Interview Format:</h4>
            <ul className="text-sm text-muted-foreground space-y-1 list-disc list-inside">
              <li>{questions.length} technical questions</li>
              <li>Real-time AI interaction</li>
              <li>Focus on technical depth</li>
              <li>Duration: ~5 minutes</li>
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
