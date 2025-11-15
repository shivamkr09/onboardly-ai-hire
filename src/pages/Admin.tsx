import { useState, useEffect } from "react";
import { v4 as uuidv4 } from "uuid";
import { fetchApplications, JobApplication } from "@/services/adminService";
import { createChatSession, sendChatMessage, ChatSession } from "@/services/chatService";
import { Link } from "react-router-dom";
import { Search, Download, Filter, Star, Users, CheckCircle, Clock, TrendingUp, Plus, Bot, X } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { ThemeToggle } from "@/components/ThemeToggle";

const Admin = () => {
  const [query, setQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState<'all' | 'processed' | 'pending'>('all');

  // API candidate data
  const [candidates, setCandidates] = useState<JobApplication[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Chatbot state
  const [chatOpen, setChatOpen] = useState(false);
  const [chatSession, setChatSession] = useState<ChatSession | null>(null);
  const [chatLoading, setChatLoading] = useState(false);
  const [chatInput, setChatInput] = useState("");
  const [chatHistory, setChatHistory] = useState<{ role: string; text: string }[]>([]);
  const [chatError, setChatError] = useState<string | null>(null);

  // Use GUIDs for userId and sessionId
  const appName = "greeting_agent";
  const [userId] = useState(() => `u_${uuidv4()}`);
  const [sessionId, setSessionId] = useState<string | null>(null);

  const openChat = async () => {
    setChatOpen(true);
    if (!chatSession) {
      setChatLoading(true);
      setChatError(null);
      try {
        const newSessionId = `s_${uuidv4()}`;
        const session = await createChatSession(appName, userId, { key1: "value1", key2: 42, sessionId: newSessionId });
  setChatSession(session);
  // Extract sessionId from the session response (if present) or from the payload
  const returnedSessionId = (session as any).sessionId || (session as any).id || newSessionId;
  setSessionId(returnedSessionId);
        setChatHistory([]);
      } catch (err) {
        setChatError("Failed to start chat session");
      } finally {
        setChatLoading(false);
      }
    }
  };

  const closeChat = () => {
    setChatOpen(false);
    setChatInput("");
    setChatError(null);
  };

  const handleSendChat = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    if (!chatSession || !chatInput.trim()) return;
    const userMsg = { role: "user", text: chatInput };
    setChatHistory((h) => [...h, userMsg]);
    setChatInput("");
    setChatLoading(true);
    setChatError(null);
    try {
      // Use the sessionId from the chatSession response
      const replyRaw = await sendChatMessage(
        chatSession.appName,
        chatSession.userId,
        sessionId,
        userMsg.text
      );
      // Extract the last available text from the last object in the response array
      let replyText = "";
      try {
        const parsed = Array.isArray(replyRaw) ? replyRaw : JSON.parse(replyRaw);
        if (Array.isArray(parsed) && parsed.length > 0) {
          const last = parsed[parsed.length - 1];
          // Try to find a 'text' property in the last object's content.parts
          if (last && last.content && Array.isArray(last.content.parts)) {
            // Look for a part with a 'text' property, prefer the last one
            for (let i = last.content.parts.length - 1; i >= 0; i--) {
              const part = last.content.parts[i];
              if (typeof part.text === 'string') {
                replyText = part.text;
                break;
              }
              // If part has functionResponse with response.content array
              if (part.functionResponse && part.functionResponse.response && Array.isArray(part.functionResponse.response.content)) {
                const contentArr = part.functionResponse.response.content;
                for (let j = contentArr.length - 1; j >= 0; j--) {
                  if (typeof contentArr[j].text === 'string') {
                    replyText = contentArr[j].text;
                    break;
                  }
                }
                if (replyText) break;
              }
            }
          }
          // Fallback: stringify the last object if no text found
          if (!replyText) replyText = JSON.stringify(last);
        } else {
          replyText = typeof replyRaw === "string" ? replyRaw : JSON.stringify(replyRaw);
        }
      } catch (e) {
        replyText = typeof replyRaw === "string" ? replyRaw : JSON.stringify(replyRaw);
      }
      setChatHistory((h) => [...h, { role: "assistant", text: replyText }]);
    } catch (err) {
      setChatError("Failed to get response");
    } finally {
      setChatLoading(false);
    }
  };

  useEffect(() => {
    setLoading(true);
    fetchApplications()
      .then((data) => {
        setCandidates(data);
        setError(null);
      })
      .catch((err) => {
        setError("Failed to fetch applications");
        setCandidates([]);
      })
      .finally(() => setLoading(false));
  }, []);

  const handleAIQuery = () => {
    // This would call an AI assistant in production
    console.log("AI Query:", query);
  };

  // Filter and search logic
  const filteredCandidates = candidates.filter((candidate) => {
    const matchesQuery =
      candidate.name.toLowerCase().includes(query.toLowerCase()) ||
      candidate.email.toLowerCase().includes(query.toLowerCase()) ||
      candidate.position.toLowerCase().includes(query.toLowerCase());
    const matchesStatus =
      statusFilter === 'all' ||
      (statusFilter === 'processed' && candidate.isApplicationProcessed) ||
      (statusFilter === 'pending' && !candidate.isApplicationProcessed);
    return matchesQuery && matchesStatus;
  });

  return (
    <div className="min-h-screen bg-background">
      {/* Header */}
      <header className="border-b border-border/50 bg-background/60 backdrop-blur-xl sticky top-0 z-50 shadow-lg">
        <div className="container mx-auto px-4 py-4 flex items-center justify-between">
          <Link to="/" className="flex items-center gap-2 group">
            <div className="w-8 h-8 bg-gradient-green rounded-lg flex items-center justify-center group-hover:scale-110 transition-transform shadow-green">
              <span className="text-background font-bold text-sm">O</span>
            </div>
            <span className="text-2xl font-bold text-gradient-green">
              Onboardly
            </span>
          </Link>
          <nav className="flex items-center gap-6">
            <Link
              to="/jobs"
              className="text-sm font-medium text-muted-foreground hover:text-foreground transition-colors"
            >
              Jobs
            </Link>
            <Link
              to="/admin"
              className="text-sm font-medium text-primary hover:text-primary/80 transition-colors relative after:absolute after:bottom-0 after:left-0 after:w-full after:h-0.5 after:bg-primary"
            >
              Admin
            </Link>
            <ThemeToggle />
          </nav>
        </div>
      </header>

      <div className="container mx-auto px-4 py-8">
        {/* Header Section */}
        <div className="mb-8 animate-fade-in">
          <div className="flex items-center justify-between mb-6">
            <div>
              <h1 className="text-4xl font-bold mb-2 animate-slide-up">Candidate Dashboard</h1>
              <p className="text-muted-foreground animate-slide-up stagger-1">Manage and review all candidate applications</p>
            </div>
            <Link to="/admin/post-job">
              <Button className="bg-gradient-green hover-green shadow-green animate-scale-in stagger-2 rounded-lg text-background font-semibold">
                <Plus className="h-5 w-5 mr-2" />
                Post New Job
              </Button>
            </Link>
          </div>
        </div>

        {/* Stats Cards */}
        <div className="grid md:grid-cols-4 gap-6 mb-8">
          <Card className="hover-lift transition-all animate-scale-in rounded-card-lg border-border bg-card/50 backdrop-blur-sm">
            <CardHeader className="flex flex-row items-center justify-between pb-2">
              <CardTitle className="text-sm font-medium text-muted-foreground">Total Applications</CardTitle>
              <div className="h-10 w-10 rounded-full bg-primary/10 flex items-center justify-center">
                <Users className="h-5 w-5 text-primary" />
              </div>
            </CardHeader>
            <CardContent>
              <div className="text-3xl font-bold">{candidates.length}</div>
              <p className="text-xs text-muted-foreground mt-1">All time submissions</p>
            </CardContent>
          </Card>
          <Card className="hover-lift transition-all animate-scale-in stagger-1 rounded-card-lg border-border bg-card/50 backdrop-blur-sm">
            <CardHeader className="flex flex-row items-center justify-between pb-2">
              <CardTitle className="text-sm font-medium text-muted-foreground">Processed</CardTitle>
              <div className="h-10 w-10 rounded-full bg-green-500/10 flex items-center justify-center">
                <CheckCircle className="h-5 w-5 text-green-600 dark:text-green-400" />
              </div>
            </CardHeader>
            <CardContent>
              <div className="text-3xl font-bold text-green-600 dark:text-green-400">
                {candidates.filter((c) => c.isApplicationProcessed).length}
              </div>
              <p className="text-xs text-muted-foreground mt-1">
                {candidates.length > 0 
                  ? `${Math.round((candidates.filter((c) => c.isApplicationProcessed).length / candidates.length) * 100)}% completion rate`
                  : 'No applications yet'}
              </p>
            </CardContent>
          </Card>
          <Card className="hover-lift transition-all animate-scale-in stagger-2 rounded-card-lg border-border bg-card/50 backdrop-blur-sm">
            <CardHeader className="flex flex-row items-center justify-between pb-2">
              <CardTitle className="text-sm font-medium text-muted-foreground">Pending</CardTitle>
              <div className="h-10 w-10 rounded-full bg-amber-500/10 flex items-center justify-center">
                <Clock className="h-5 w-5 text-amber-600 dark:text-amber-400" />
              </div>
            </CardHeader>
            <CardContent>
              <div className="text-3xl font-bold text-amber-600 dark:text-amber-400">
                {candidates.filter((c) => !c.isApplicationProcessed).length}
              </div>
              <p className="text-xs text-muted-foreground mt-1">Awaiting review</p>
            </CardContent>
          </Card>
          <Card className="hover-lift transition-all animate-scale-in stagger-3 rounded-card-lg border-border bg-card/50 backdrop-blur-sm">
            <CardHeader className="flex flex-row items-center justify-between pb-2">
              <CardTitle className="text-sm font-medium text-muted-foreground">Latest Application</CardTitle>
              <div className="h-10 w-10 rounded-full bg-blue-500/10 flex items-center justify-center">
                <TrendingUp className="h-5 w-5 text-blue-600 dark:text-blue-400" />
              </div>
            </CardHeader>
            <CardContent>
              <div className="text-lg font-bold truncate">
                {candidates[0]?.name || "No applications"}
              </div>
              <p className="text-xs text-muted-foreground mt-1">
                {candidates[0] ? new Date(candidates[0].appliedOn).toLocaleDateString() : '-'}
              </p>
            </CardContent>
          </Card>
        </div>

        {/* Chat Bot Button */}
        <div className="mb-8 flex justify-end animate-slide-in-right">
          <Button onClick={openChat} className="bg-gradient-green hover-green shadow-green rounded-lg text-background font-semibold">
            <Bot className="h-5 w-5 mr-2" />
            Open AI Chat Assistant
          </Button>
        </div>
        
        {/* Chat Modal */}
        {chatOpen && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm animate-fade-in">
            <div className="bg-card rounded-2xl shadow-2xl w-full max-w-md flex flex-col animate-scale-in border border-border">
              <div className="flex items-center justify-between px-6 py-4 border-b border-border bg-gradient-green text-background rounded-t-2xl">
                <div className="flex items-center gap-2">
                  <div className="h-8 w-8 rounded-full bg-background/20 flex items-center justify-center">
                    <Bot className="h-5 w-5" />
                  </div>
                  <span className="font-bold text-lg">AI Chat Assistant</span>
                </div>
                <Button variant="ghost" size="icon" onClick={closeChat} className="text-background hover:bg-background/20">
                  <X className="h-5 w-5" />
                </Button>
              </div>
              <div className="flex-1 overflow-y-auto px-6 py-4 space-y-3 bg-muted/30" style={{ minHeight: 300, maxHeight: 400 }}>
                {chatLoading && chatHistory.length === 0 && (
                  <div className="text-center text-muted-foreground py-8 animate-fade-in">
                    <div className="h-8 w-8 border-4 border-primary border-t-transparent rounded-full animate-spin mx-auto mb-2"></div>
                    Starting chat session...
                  </div>
                )}
                {chatError && (
                  <div className="text-center text-destructive bg-destructive/10 rounded-lg p-3 animate-scale-in">
                    {chatError}
                  </div>
                )}
                {chatHistory.map((msg, idx) => (
                  <div key={idx} className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'} animate-slide-up`}
                       style={{ animationDelay: `${idx * 0.1}s` }}>
                    <div className={`rounded-xl px-4 py-3 max-w-[80%] shadow-soft ${
                      msg.role === 'user' 
                        ? 'bg-gradient-green text-background' 
                        : 'bg-muted/50 text-foreground border border-border'
                    }`}>
                      {msg.text}
                    </div>
                  </div>
                ))}
              </div>
              <form onSubmit={handleSendChat} className="flex gap-2 p-4 border-t bg-background rounded-b-2xl">
                <Input
                  value={chatInput}
                  onChange={e => setChatInput(e.target.value)}
                  placeholder="Type your message..."
                  disabled={chatLoading}
                  className="flex-1"
                  autoFocus
                />
                <Button type="submit" disabled={chatLoading || !chatInput.trim()} className="hover-scale">
                  Send
                </Button>
              </form>
            </div>
          </div>
        )}

        {/* Candidates Table */}
        <Card className="animate-scale-in stagger-4 rounded-card-lg border-border bg-card/50 backdrop-blur-sm">
          <CardHeader className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
            <div className="flex items-center gap-4 w-full md:w-auto">
              <CardTitle className="text-xl">All Applications</CardTitle>
              <div className="flex gap-2">
                <Button
                  variant={statusFilter === 'all' ? 'default' : 'outline'}
                  size="sm"
                  onClick={() => setStatusFilter('all')}
                  className="transition-all"
                >
                  All
                </Button>
                <Button
                  variant={statusFilter === 'processed' ? 'default' : 'outline'}
                  size="sm"
                  onClick={() => setStatusFilter('processed')}
                  className="transition-all"
                >
                  Processed
                </Button>
                <Button
                  variant={statusFilter === 'pending' ? 'default' : 'outline'}
                  size="sm"
                  onClick={() => setStatusFilter('pending')}
                  className="transition-all"
                >
                  Pending
                </Button>
              </div>
            </div>
            <div className="flex gap-2 w-full md:w-auto">
              <div className="relative flex-1">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                <Input
                  placeholder="Search applications..."
                  className="pl-10"
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                />
              </div>
              <Button variant="outline" size="sm" className="hover-lift">
                <Download className="h-4 w-4 mr-2" />
                Export
              </Button>
            </div>
          </CardHeader>
          <CardContent>
            {loading ? (
              <div className="flex justify-center items-center py-16">
                <div className="text-center space-y-4">
                  <div className="h-12 w-12 border-4 border-primary border-t-transparent rounded-full animate-spin mx-auto"></div>
                  <p className="text-lg text-muted-foreground">Loading applications...</p>
                </div>
              </div>
            ) : error ? (
              <div className="text-center text-destructive py-16 animate-fade-in">
                <div className="h-16 w-16 bg-destructive/10 rounded-full flex items-center justify-center mx-auto mb-4">
                  <X className="h-8 w-8 text-destructive" />
                </div>
                <p className="text-lg font-semibold">{error}</p>
              </div>
            ) : (
              <div className="rounded-lg border overflow-hidden">
                <Table>
                  <TableHeader>
                    <TableRow className="bg-muted/50">
                      <TableHead className="font-semibold">Name</TableHead>
                      <TableHead className="font-semibold">Email</TableHead>
                      <TableHead className="font-semibold">Position</TableHead>
                      <TableHead className="font-semibold">Resume</TableHead>
                      <TableHead className="font-semibold">Applied On</TableHead>
                      <TableHead className="font-semibold">Status</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {filteredCandidates.length === 0 ? (
                      <TableRow>
                        <TableCell colSpan={6} className="text-center py-12 text-muted-foreground">
                          <Search className="h-12 w-12 mx-auto mb-3 opacity-50" />
                          <p className="text-lg">No applications found.</p>
                        </TableCell>
                      </TableRow>
                    ) : (
                      filteredCandidates.map((candidate, index) => (
                        <TableRow key={candidate.jobApplicationId} className="hover:bg-muted/30 transition-colors animate-fade-in"
                                  style={{ animationDelay: `${index * 0.05}s` }}>
                          <TableCell>
                            <div className="font-medium">{candidate.name}</div>
                          </TableCell>
                          <TableCell className="text-muted-foreground">{candidate.email}</TableCell>
                          <TableCell>
                            <Badge variant="outline">{candidate.position}</Badge>
                          </TableCell>
                          <TableCell>
                            <a 
                              href={candidate.resumeUrl} 
                              target="_blank" 
                              rel="noopener noreferrer" 
                              className="text-primary hover:underline font-medium transition-colors"
                            >
                              View Resume
                            </a>
                          </TableCell>
                          <TableCell className="text-sm text-muted-foreground">
                            {new Date(candidate.appliedOn).toLocaleDateString()}
                          </TableCell>
                          <TableCell>
                            <Badge 
                              className={candidate.isApplicationProcessed 
                                ? "bg-green-500/10 text-green-600 dark:text-green-400 border-green-500/20" 
                                : "bg-amber-500/10 text-amber-600 dark:text-amber-400 border-amber-500/20"}
                              variant="outline"
                            >
                              {candidate.isApplicationProcessed ? (
                                <><CheckCircle className="h-3 w-3 mr-1" />Processed</>
                              ) : (
                                <><Clock className="h-3 w-3 mr-1" />Pending</>
                              )}
                            </Badge>
                          </TableCell>
                        </TableRow>
                      ))
                    )}
                  </TableBody>
                </Table>
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
};

export default Admin;
