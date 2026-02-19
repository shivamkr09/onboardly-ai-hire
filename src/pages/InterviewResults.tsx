import { useState, useEffect } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import { ArrowLeft, CheckCircle2, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";

const InterviewResults = () => {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const conversationId = searchParams.get("conversationId");
  const jobTitle = searchParams.get("jobTitle") || "Interview";
  const candidateName = searchParams.get("candidateName") || "Candidate";
  const jobApplicationId = searchParams.get("jobApplicationId") || "";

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

      <div className="container max-w-3xl mx-auto px-4 py-8">
        <Button variant="ghost" asChild className="mb-6">
          <Link to="/jobs">
            <ArrowLeft className="mr-2 h-4 w-4" />
            Back to Jobs
          </Link>
        </Button>

        {/* Summary Header */}
        <div className="mb-6">
          <h1 className="text-3xl font-bold mb-2">Interview Complete</h1>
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

        {/* Interview Completed Card */}
        <Card className="mb-6">
          <CardContent className="flex flex-col items-center justify-center py-16 gap-4">
            <CheckCircle2 className="h-16 w-16 text-green-500" />
            <div className="text-center">
              <p className="text-2xl font-semibold mb-2">Interview Submitted Successfully</p>
              <p className="text-muted-foreground max-w-md">
                Thank you, {candidateName}! Your interview for the <strong>{jobTitle}</strong> position has been recorded.
                The transcript and evaluation are being processed on the server.
              </p>
            </div>
            <Badge variant="secondary" className="mt-2 text-sm">
              Evaluation in progress
            </Badge>
          </CardContent>
        </Card>

        {/* Info Card */}
        <Card>
          <CardHeader>
            <CardTitle className="text-base">What happens next?</CardTitle>
            <CardDescription>
              Your interview is being evaluated automatically.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-3 text-sm text-muted-foreground">
            <p>1. The interview transcript is processed and evaluated by AI on the server.</p>
            <p>2. The hiring team will review your evaluation results.</p>
            <p>3. You will be contacted with the next steps.</p>
          </CardContent>
        </Card>

        <div className="flex justify-center mt-8">
          <Button asChild>
            <Link to="/jobs">Browse More Jobs</Link>
          </Button>
        </div>
      </div>
    </div>
  );
};

export default InterviewResults;
