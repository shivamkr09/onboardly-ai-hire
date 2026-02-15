import { useState, useEffect } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import { ArrowLeft, Download, FileText, FileJson, Copy, Check, Loader2, User, Bot } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Badge } from "@/components/ui/badge";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Separator } from "@/components/ui/separator";
import { toast } from "sonner";

const API_URL = import.meta.env.VITE_API_URL || "http://localhost:3001";

interface TranscriptEntry {
  role: string;
  content: string;
}

const InterviewResults = () => {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const conversationId = searchParams.get("conversationId");
  const jobTitle = searchParams.get("jobTitle") || "Interview";
  const candidateName = searchParams.get("candidateName") || "Candidate";

  const [transcript, setTranscript] = useState<TranscriptEntry[] | null>(null);
  const [loading, setLoading] = useState(true);
  const [copied, setCopied] = useState(false);
  const [pollCount, setPollCount] = useState(0);
  const [pollStatus, setPollStatus] = useState("");

  const maxPolls = 40; // 40 × 3s = 120s (Tavus can take 1-2 minutes to process)

  useEffect(() => {
    if (!conversationId) {
      setLoading(false);
      return;
    }

    // Check if transcript was passed via localStorage
    const stored = localStorage.getItem(`transcript-${conversationId}`);
    if (stored) {
      try {
        const parsed = JSON.parse(stored);
        if (Array.isArray(parsed)) {
          setTranscript(parsed);
          setLoading(false);
          return;
        }
      } catch {
        // fall through to polling
      }
    }

    // Poll the backend for transcript
    let cancelled = false;
    let count = 0;

    const poll = async () => {
      while (!cancelled && count < maxPolls) {
        try {
          const response = await fetch(
            `${API_URL}/api/tavus/conversation/${conversationId}/transcript`
          );
          if (response.ok) {
            const contentType = response.headers.get("content-type") || "";
            if (contentType.includes("application/json")) {
              const data = await response.json();
              if (Array.isArray(data.transcript) && data.transcript.length > 0) {
                setTranscript(data.transcript);
                localStorage.setItem(
                  `transcript-${conversationId}`,
                  JSON.stringify(data.transcript)
                );
                setLoading(false);
                return;
              }
            }
          } else if (response.status === 202) {
            setPollStatus("Conversation still active, waiting for it to end...");
          } else if (response.status === 404) {
            try {
              const errData = await response.json();
              setPollStatus(errData.hint || "Waiting for transcript to be processed...");
            } catch {
              setPollStatus("Waiting for transcript...");
            }
          }
        } catch (err) {
          console.warn("Transcript poll error:", err);
          setPollStatus("Connecting to server...");
        }

        count++;
        setPollCount(count);
        await new Promise((r) => setTimeout(r, 3000));
      }

      setLoading(false);
    };

    poll();

    return () => {
      cancelled = true;
    };
  }, [conversationId]);

  const downloadTextFile = () => {
    if (!transcript) return;
    const text = transcript
      .map((e) => `${e.role.toUpperCase()}: ${e.content}`)
      .join("\n\n");
    const blob = new Blob([text], { type: "text/plain;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `interview-transcript-${conversationId}.txt`;
    a.click();
    URL.revokeObjectURL(url);
    toast.success("Text transcript downloaded");
  };

  const downloadJsonFile = () => {
    if (!transcript) return;
    const blob = new Blob([JSON.stringify(transcript, null, 2)], {
      type: "application/json;charset=utf-8",
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `interview-transcript-${conversationId}.json`;
    a.click();
    URL.revokeObjectURL(url);
    toast.success("JSON transcript downloaded");
  };

  const copyToClipboard = async () => {
    if (!transcript) return;
    const text = transcript
      .map((e) => `${e.role.toUpperCase()}: ${e.content}`)
      .join("\n\n");
    await navigator.clipboard.writeText(text);
    setCopied(true);
    toast.success("Copied to clipboard");
    setTimeout(() => setCopied(false), 2000);
  };

  const getRoleBadge = (role: string) => {
    if (role === "user") {
      return (
        <Badge variant="secondary" className="gap-1">
          <User className="h-3 w-3" />
          Candidate
        </Badge>
      );
    }
    if (role === "assistant") {
      return (
        <Badge className="gap-1 bg-primary">
          <Bot className="h-3 w-3" />
          AI Interviewer
        </Badge>
      );
    }
    return (
      <Badge variant="outline" className="gap-1">
        {role}
      </Badge>
    );
  };

  const userMessages = transcript?.filter((e) => e.role === "user") || [];
  const assistantMessages = transcript?.filter((e) => e.role === "assistant") || [];

  return (
    <div className="min-h-screen bg-background">
      {/* Header */}
      <header className="border-b bg-card sticky top-0 z-10 shadow-soft">
        <div className="container mx-auto px-4 py-4 flex items-center justify-between">
          <Link
            to="/"
            className="text-2xl font-bold bg-gradient-hero bg-clip-text text-transparent"
          >
            Onboardly
          </Link>
          <div className="text-sm font-medium">Interview Results</div>
        </div>
      </header>

      <div className="container max-w-5xl mx-auto px-4 py-8">
        <Button variant="ghost" asChild className="mb-6">
          <Link to="/jobs">
            <ArrowLeft className="mr-2 h-4 w-4" />
            Back to Jobs
          </Link>
        </Button>

        {/* Summary Header */}
        <div className="mb-6">
          <h1 className="text-3xl font-bold mb-2">Interview Results</h1>
          <div className="flex flex-wrap items-center gap-3 text-sm text-muted-foreground">
            <span>
              <strong>Position:</strong> {jobTitle}
            </span>
            <Separator orientation="vertical" className="h-4" />
            <span>
              <strong>Candidate:</strong> {candidateName}
            </span>
            {conversationId && (
              <>
                <Separator orientation="vertical" className="h-4" />
                <span className="font-mono text-xs">ID: {conversationId}</span>
              </>
            )}
          </div>
        </div>

        {/* Loading State */}
        {loading && (
          <Card className="mb-6">
            <CardContent className="flex flex-col items-center justify-center py-16 gap-4">
              <Loader2 className="h-10 w-10 animate-spin text-primary" />
              <div className="text-center">
                <p className="text-lg font-medium">
                  Waiting for transcript from Tavus...
                </p>
                <p className="text-sm text-muted-foreground mt-1">
                  {pollStatus || "This usually takes 30–90 seconds after the interview ends."}
                  <br />
                  Attempt {pollCount}/{maxPolls}
                </p>
              </div>
            </CardContent>
          </Card>
        )}

        {/* No transcript */}
        {!loading && !transcript && (
          <Card className="mb-6">
            <CardContent className="flex flex-col items-center justify-center py-16 gap-4">
              <FileText className="h-10 w-10 text-muted-foreground" />
              <div className="text-center">
                <p className="text-lg font-medium">Transcript Not Available</p>
                <p className="text-sm text-muted-foreground mt-1">
                  The transcript hasn't been received yet. This can happen if the
                  callback URL isn't configured or Tavus hasn't finished
                  processing.
                </p>
              </div>
              <Button
                variant="outline"
                onClick={() => {
                  setLoading(true);
                  setPollCount(0);
                  // re-trigger polling by remounting
                  window.location.reload();
                }}
              >
                Retry
              </Button>
            </CardContent>
          </Card>
        )}

        {/* Transcript Content */}
        {transcript && (
          <>
            {/* Stats */}
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-6">
              <Card>
                <CardContent className="pt-6 text-center">
                  <p className="text-3xl font-bold">{transcript.length}</p>
                  <p className="text-sm text-muted-foreground">Total Messages</p>
                </CardContent>
              </Card>
              <Card>
                <CardContent className="pt-6 text-center">
                  <p className="text-3xl font-bold">{userMessages.length}</p>
                  <p className="text-sm text-muted-foreground">
                    Candidate Responses
                  </p>
                </CardContent>
              </Card>
              <Card>
                <CardContent className="pt-6 text-center">
                  <p className="text-3xl font-bold">
                    {assistantMessages.length}
                  </p>
                  <p className="text-sm text-muted-foreground">AI Questions</p>
                </CardContent>
              </Card>
              <Card>
                <CardContent className="pt-6 text-center">
                  <p className="text-3xl font-bold">
                    {transcript
                      .filter((e) => e.role === "user")
                      .reduce(
                        (acc, e) => acc + e.content.split(/\s+/).length,
                        0
                      )}
                  </p>
                  <p className="text-sm text-muted-foreground">
                    Candidate Word Count
                  </p>
                </CardContent>
              </Card>
            </div>

            {/* Action Buttons */}
            <div className="flex flex-wrap gap-3 mb-6">
              <Button variant="outline" onClick={downloadTextFile}>
                <FileText className="mr-2 h-4 w-4" />
                Download TXT
              </Button>
              <Button variant="outline" onClick={downloadJsonFile}>
                <FileJson className="mr-2 h-4 w-4" />
                Download JSON
              </Button>
              <Button variant="outline" onClick={copyToClipboard}>
                {copied ? (
                  <Check className="mr-2 h-4 w-4" />
                ) : (
                  <Copy className="mr-2 h-4 w-4" />
                )}
                {copied ? "Copied!" : "Copy to Clipboard"}
              </Button>
            </div>

            {/* Tabs: Conversation / JSON */}
            <Tabs defaultValue="conversation" className="w-full">
              <TabsList className="mb-4">
                <TabsTrigger value="conversation">Conversation</TabsTrigger>
                <TabsTrigger value="json">JSON Log</TabsTrigger>
              </TabsList>

              {/* Conversation View */}
              <TabsContent value="conversation">
                <Card>
                  <CardHeader>
                    <CardTitle className="text-lg">
                      Full Interview Transcript
                    </CardTitle>
                  </CardHeader>
                  <CardContent>
                    <ScrollArea className="max-h-[600px] pr-4">
                      <div className="space-y-4">
                        {transcript
                          .filter((entry) => entry.role !== "system")
                          .map((entry, index) => (
                            <div
                              key={index}
                              className={`flex gap-3 ${
                                entry.role === "user"
                                  ? "flex-row-reverse"
                                  : "flex-row"
                              }`}
                            >
                              <div
                                className={`flex-1 max-w-[80%] ${
                                  entry.role === "user"
                                    ? "ml-auto"
                                    : "mr-auto"
                                }`}
                              >
                                <div className="mb-1">
                                  {getRoleBadge(entry.role)}
                                </div>
                                <div
                                  className={`rounded-lg p-4 text-sm leading-relaxed ${
                                    entry.role === "user"
                                      ? "bg-primary/10 border border-primary/20"
                                      : "bg-muted"
                                  }`}
                                >
                                  {entry.content}
                                </div>
                              </div>
                            </div>
                          ))}
                      </div>
                    </ScrollArea>
                  </CardContent>
                </Card>
              </TabsContent>

              {/* JSON View */}
              <TabsContent value="json">
                <Card>
                  <CardHeader>
                    <CardTitle className="text-lg">
                      Raw JSON Transcript
                    </CardTitle>
                  </CardHeader>
                  <CardContent>
                    <ScrollArea className="max-h-[600px]">
                      <pre className="bg-muted rounded-lg p-4 text-xs font-mono overflow-x-auto whitespace-pre-wrap break-words">
                        {JSON.stringify(transcript, null, 2)}
                      </pre>
                    </ScrollArea>
                  </CardContent>
                </Card>
              </TabsContent>
            </Tabs>
          </>
        )}
      </div>
    </div>
  );
};

export default InterviewResults;
