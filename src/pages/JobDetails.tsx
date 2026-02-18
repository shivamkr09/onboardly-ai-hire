import { useState, useEffect } from "react";
import { fetchJobs, JobPosting } from "@/services/jobListService";
import { applyForJob } from "@/services/applicationService";
import { useParams, Link } from "react-router-dom";
import { ArrowLeft, MapPin, Briefcase, Clock, Upload, Check, FileText, Sparkles, CheckCircle, XCircle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { toast } from "sonner";
import { ThemeToggle } from "@/components/ThemeToggle";

const JobDetails = () => {
  const { id } = useParams();
  const [resumeUploaded, setResumeUploaded] = useState(false);
  const [isEligible, setIsEligible] = useState<boolean | null>(null);
  const [form, setForm] = useState({
    Name: '',
    Email: '',
    Resume: null as File | null,
  });
  const [submitting, setSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);

  const [job, setJob] = useState<JobPosting | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!id) return;
    setLoading(true);
    fetchJobs()
      .then((jobs) => {
        const found = jobs.find((j) => String(j.jobPostingId) === String(id));
        setJob(found || null);
        setError(found ? null : "Job not found");
      })
      .catch(() => {
        setError("Failed to fetch job details");
        setJob(null);
      })
      .finally(() => setLoading(false));
  }, [id]);

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const { name, value, files } = e.target;
    if (name === 'Resume' && files) {
      setForm((prev) => ({ ...prev, Resume: files[0] }));
      setResumeUploaded(!!files[0]);
    } else {
      setForm((prev) => ({ ...prev, [name]: value }));
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.Name || !form.Email || !form.Resume || !job) {
      toast.error('Please fill all fields and upload your resume.');
      return;
    }
    setSubmitting(true);
    const payload = {
      Name: form.Name,
      Email: form.Email,
      Position: job.jobTitle,
      JobPostingId: String(job.jobPostingId),
      Resume: form.Resume,
    };
    try {
      const response = await applyForJob(payload);
      if (response.ok) {
        setIsEligible(true);
        setSubmitted(true);
        
        // Try to extract jobApplicationId from response
        try {
          const responseData = await response.clone().json();
          if (responseData?.jobApplicationId) {
            localStorage.setItem("jobApplicationId", String(responseData.jobApplicationId));
          }
        } catch {
          // Response may not be JSON — that's fine
        }
        
        // Store candidate and job information in localStorage for interview
        localStorage.setItem("candidateName", form.Name);
        localStorage.setItem("candidateEmail", form.Email);
        localStorage.setItem("jobPostingId", String(job.jobPostingId));
        localStorage.setItem("jobTitle", job.jobTitle);
        localStorage.setItem("jobDescription", job.jobDescription);
        localStorage.setItem("jobPosition", job.jobTitle);
        
        toast.success("Great news! You're eligible for this position. You can now proceed to the interview process.");
      } else {
        setIsEligible(false);
        setSubmitted(true);
        toast.error("Unfortunately, your profile doesn't match the requirements for this position at this time.");
      }
    } catch (error) {
      setIsEligible(false);
      setSubmitted(true);
      toast.error("An error occurred while uploading your resume. Please try again.");
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-center space-y-4">
          <div className="h-12 w-12 border-4 border-primary border-t-transparent rounded-full animate-spin mx-auto"></div>
          <p className="text-lg text-muted-foreground">Loading job details...</p>
        </div>
      </div>
    );
  }
  if (error || !job) {
    return (
      <div className="min-h-screen flex items-center justify-center animate-fade-in">
        <div className="text-center max-w-md">
          <div className="h-16 w-16 bg-destructive/10 rounded-full flex items-center justify-center mx-auto mb-4">
            <XCircle className="h-8 w-8 text-destructive" />
          </div>
          <h3 className="text-2xl font-bold mb-2">Job Not Found</h3>
          <p className="text-muted-foreground mb-6">{error || 'This job posting no longer exists.'}</p>
          <Button asChild>
            <Link to="/jobs">Browse All Jobs</Link>
          </Button>
        </div>
      </div>
    );
  }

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
              className="text-sm font-medium text-primary hover:text-primary/80 transition-colors"
            >
              Jobs
            </Link>
            <Link
              to="/admin"
              className="text-sm font-medium text-muted-foreground hover:text-foreground transition-colors"
            >
              Admin
            </Link>
            <ThemeToggle />
          </nav>
        </div>
      </header>

      <div className="container mx-auto px-4 py-8">
        <Button variant="ghost" asChild className="mb-6 hover-lift animate-slide-in-left">
          <Link to="/jobs">
            <ArrowLeft className="mr-2 h-4 w-4" />
            Back to Jobs
          </Link>
        </Button>

        <div className="grid lg:grid-cols-3 gap-8">
          {/* Main Content */}
          <div className="lg:col-span-2 space-y-6">
            <Card className="animate-scale-in hover-lift rounded-card-lg border-border bg-card/50 backdrop-blur-sm">
              <CardHeader>
                <div className="flex items-start justify-between mb-4">
                  <div>
                    <CardTitle className="text-3xl mb-2">{job.jobTitle}</CardTitle>
                    <Badge variant="secondary" className="text-sm px-3 py-1">
                      <Sparkles className="h-3 w-3 mr-1" />
                      General
                    </Badge>
                  </div>
                  <div className="text-right">
                    <div className="text-xs text-muted-foreground">Job ID</div>
                    <div className="font-mono text-sm">{job.jobPostingId}</div>
                  </div>
                </div>
                <div className="flex flex-wrap gap-6 text-sm text-muted-foreground">
                  <div className="flex items-center gap-2 px-3 py-2 bg-muted/50 rounded-lg">
                    <MapPin className="h-4 w-4 text-primary" />
                    <span>Remote</span>
                  </div>
                  <div className="flex items-center gap-2 px-3 py-2 bg-muted/50 rounded-lg">
                    <Briefcase className="h-4 w-4 text-primary" />
                    <span>Full-time</span>
                  </div>
                  <div className="flex items-center gap-2 px-3 py-2 bg-muted/50 rounded-lg">
                    <Clock className="h-4 w-4 text-primary" />
                    <span>5+ years exp.</span>
                  </div>
                </div>
              </CardHeader>
              <CardContent className="space-y-6">
                <div>
                  <h3 className="text-xl font-semibold mb-3">About the Role</h3>
                  <p className="text-muted-foreground whitespace-pre-line">{job.jobDescription}</p>
                </div>

                {/* No responsibilities, requirements, or skills in API. Optionally add placeholder or omit. */}
              </CardContent>
            </Card>
          </div>

          {/* Sidebar */}
          <div className="space-y-6">
            <Card className="sticky top-24 animate-scale-in stagger-1 rounded-card-lg border-border bg-card/50 backdrop-blur-sm hover-lift">
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <FileText className="h-5 w-5 text-primary" />
                  Apply for this Position
                </CardTitle>
                <CardDescription>Submit your details to check eligibility</CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">

                {!submitted && (
                  <form onSubmit={handleSubmit} className="space-y-4">
                    <div className="space-y-2">
                      <label htmlFor="name" className="block text-left text-sm font-medium text-foreground">Full Name</label>
                      <input
                        id="name"
                        name="Name"
                        type="text"
                        value={form.Name}
                        onChange={handleInputChange}
                        className="w-full px-3 py-2 border rounded-md bg-background text-foreground focus:outline-none focus:ring-2 focus:ring-primary"
                        placeholder="Enter your full name"
                        required
                      />
                    </div>
                    <div className="space-y-2">
                      <label htmlFor="email" className="block text-left text-sm font-medium text-foreground">Email</label>
                      <input
                        id="email"
                        name="Email"
                        type="email"
                        value={form.Email}
                        onChange={handleInputChange}
                        className="w-full px-3 py-2 border rounded-md bg-background text-foreground focus:outline-none focus:ring-2 focus:ring-primary"
                        placeholder="Enter your email"
                        required
                      />
                    </div>
                    <div className="space-y-2">
                      <label htmlFor="resume-upload" className="block text-left text-sm font-medium text-foreground">Resume</label>
                      <div className={`border-2 border-dashed rounded-lg p-6 text-center transition-all ${
                        resumeUploaded
                          ? 'border-primary bg-primary/5'
                          : 'border-border hover:border-primary hover:bg-muted/30'
                      }`}>
                        <input
                          type="file"
                          accept=".pdf,.doc,.docx"
                          onChange={handleInputChange}
                          name="Resume"
                          className="hidden"
                          id="resume-upload"
                        />
                        <label htmlFor="resume-upload" className="cursor-pointer">
                          {resumeUploaded ? (
                            <Check className="h-10 w-10 mx-auto mb-2 text-primary animate-scale-in" />
                          ) : (
                            <Upload className="h-10 w-10 mx-auto mb-2 text-muted-foreground" />
                          )}
                          <p className="text-sm font-medium mb-1">
                            {resumeUploaded && form.Resume ? form.Resume.name : "Click to upload resume"}
                          </p>
                          <p className="text-xs text-muted-foreground">PDF, DOC, or DOCX (Max 5MB)</p>
                        </label>
                      </div>
                    </div>
                    <Button
                      type="submit"
                      className="w-full"
                      size="lg"
                      disabled={submitting || !form.Name || !form.Email || !form.Resume}
                    >
                      {submitting ? "Submitting..." : "Submit Application"}
                    </Button>
                  </form>
                )}

                {isEligible !== null && (
                  <div
                    className={`p-4 rounded-lg border-2 animate-scale-in ${
                      isEligible
                        ? "bg-green-500/10 border-green-500"
                        : "bg-destructive/10 border-destructive"
                    }`}
                  >
                    <div className="flex items-center gap-3">
                      {isEligible ? (
                        <CheckCircle className="h-5 w-5 text-green-600 dark:text-green-400" />
                      ) : (
                        <XCircle className="h-5 w-5 text-destructive" />
                      )}
                      <div>
                        <p className={`text-sm font-semibold ${
                          isEligible ? "text-green-600 dark:text-green-400" : "text-destructive"
                        }`}>
                          {isEligible
                            ? "You meet the requirements!"
                            : "Profile doesn't match requirements"}
                        </p>
                        <p className="text-xs text-muted-foreground mt-1">
                          {isEligible
                            ? "Proceed to the interview process"
                            : "Keep exploring other opportunities"}
                        </p>
                      </div>
                    </div>
                  </div>
                )}

                {isEligible && (
                  <Button className="w-full hover-scale animate-bounce-in" size="lg" asChild>
                    <Link to="/interview/ai">
                      <Sparkles className="mr-2 h-5 w-5" />
                      Start Interview Process
                    </Link>
                  </Button>
                )}

                {/* No salary or type in API. Optionally add placeholder or omit. */}
              </CardContent>
            </Card>
          </div>
        </div>
      </div>
    </div>
  );
};

export default JobDetails;
