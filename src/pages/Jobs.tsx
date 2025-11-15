import { useState, useEffect } from "react";
import { fetchJobs, JobPosting } from "@/services/jobListService";
import { Search, MapPin, Briefcase, Clock, ArrowRight, AlertCircle } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Link } from "react-router-dom";
import { ThemeToggle } from "@/components/ThemeToggle";

const Jobs = () => {
  const [searchQuery, setSearchQuery] = useState("");
  const [jobs, setJobs] = useState<JobPosting[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    setLoading(true);
    fetchJobs()
      .then((data) => {
        setJobs(data);
        setError(null);
      })
      .catch(() => {
        setError("Failed to fetch jobs");
        setJobs([]);
      })
      .finally(() => setLoading(false));
  }, []);

  const filteredJobs = jobs.filter(
    (job) =>
      job.jobTitle.toLowerCase().includes(searchQuery.toLowerCase()) ||
      job.jobDescription.toLowerCase().includes(searchQuery.toLowerCase())
  );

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
              className="text-sm font-medium text-primary hover:text-primary/80 transition-colors relative after:absolute after:bottom-0 after:left-0 after:w-full after:h-0.5 after:bg-primary"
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

      {/* Search Section */}
      <section className="relative py-16 animate-fade-in border-b border-border overflow-hidden">
        {/* Background Video */}
        <div className="absolute inset-0 z-0">
          <video
            autoPlay
            loop
            muted
            playsInline
            className="w-full h-full object-cover opacity-15"
          >
            <source src="https://assets.mixkit.co/videos/preview/mixkit-business-people-working-in-an-office-4-79-large.mp4" type="video/mp4" />
          </video>
          <div className="absolute inset-0 bg-gradient-to-b from-background via-background/95 to-background"></div>
        </div>
        <div className="container mx-auto px-4 relative z-10">
          <div className="max-w-3xl mx-auto text-center">
            <h1 className="text-4xl md:text-5xl font-bold mb-4 animate-slide-up">
              Find Your Dream Job
            </h1>
            <p className="text-lg md:text-xl text-muted-foreground mb-8 animate-slide-up stagger-1">
              Browse through {jobs.length} open positions and kickstart your career
            </p>
            <div className="relative animate-scale-in stagger-2">
              <Search className="absolute left-4 top-1/2 -translate-y-1/2 h-5 w-5 text-muted-foreground" />
              <Input
                placeholder="Search by job title or description..."
                className="pl-12 h-14 text-lg bg-card border-border rounded-xl focus-visible:ring-primary"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
              />
            </div>
          </div>
        </div>
      </section>

      {/* Jobs Listing */}
      <section className="py-12">
        <div className="container mx-auto px-4">
          {loading ? (
            <div className="flex justify-center items-center min-h-[400px]">
              <div className="text-center space-y-4">
                <div className="h-12 w-12 border-4 border-primary border-t-transparent rounded-full animate-spin mx-auto"></div>
                <p className="text-lg text-muted-foreground">Loading opportunities...</p>
              </div>
            </div>
          ) : error ? (
            <div className="text-center py-16 animate-fade-in">
              <div className="max-w-md mx-auto">
                <div className="h-16 w-16 bg-destructive/10 rounded-full flex items-center justify-center mx-auto mb-4">
                  <AlertCircle className="h-8 w-8 text-destructive" />
                </div>
                <h3 className="text-2xl font-bold mb-2">Oops! Something went wrong</h3>
                <p className="text-muted-foreground mb-6">{error}</p>
                <Button onClick={() => window.location.reload()}>Try Again</Button>
              </div>
            </div>
          ) : (
            <>
              <div className="flex items-center justify-between mb-8 animate-slide-in-left">
                <div>
                  <h2 className="text-3xl font-bold">
                    {searchQuery ? "Search Results" : "Open Positions"}
                  </h2>
                  <p className="text-muted-foreground mt-1">
                    {filteredJobs.length} {filteredJobs.length === 1 ? "position" : "positions"} available
                  </p>
                </div>
              </div>

              {filteredJobs.length === 0 ? (
                <div className="text-center py-16 animate-fade-in">
                  <div className="max-w-md mx-auto">
                    <div className="h-16 w-16 bg-muted rounded-full flex items-center justify-center mx-auto mb-4">
                      <Search className="h-8 w-8 text-muted-foreground" />
                    </div>
                    <h3 className="text-2xl font-bold mb-2">No jobs found</h3>
                    <p className="text-muted-foreground mb-6">
                      No results for "{searchQuery}". Try different keywords.
                    </p>
                    <Button variant="outline" onClick={() => setSearchQuery("")}>
                      Clear Search
                    </Button>
                  </div>
                </div>
              ) : (
                <div className="grid lg:grid-cols-2 gap-6">
                  {filteredJobs.map((job, index) => (
                    <Card
                      key={job.jobPostingId}
                      className="hover-lift hover:shadow-large transition-all group animate-scale-in border-2 hover:border-primary/20"
                      style={{ animationDelay: `${index * 0.1}s` }}
                    >
                      <CardHeader>
                        <div className="flex items-start justify-between mb-2">
                          <Badge variant="secondary" className="text-xs px-3 py-1">
                            Full-time
                          </Badge>
                          <div className="text-xs text-muted-foreground">Job ID: {job.jobPostingId}</div>
                        </div>
                        <CardTitle className="text-2xl group-hover:text-primary transition-colors">
                          {job.jobTitle}
                        </CardTitle>
                        <div className="flex flex-wrap gap-4 text-sm text-muted-foreground mt-3">
                          <div className="flex items-center gap-2">
                            <MapPin className="h-4 w-4" />
                            <span>Remote</span>
                          </div>
                          <div className="flex items-center gap-2">
                            <Briefcase className="h-4 w-4" />
                            <span>5+ years exp.</span>
                          </div>
                          <div className="flex items-center gap-2">
                            <Clock className="h-4 w-4" />
                            <span>Posted recently</span>
                          </div>
                        </div>
                      </CardHeader>
                      <CardContent>
                        <CardDescription className="mb-4 line-clamp-3 text-base">
                          {job.jobDescription}
                        </CardDescription>
                        <div className="flex flex-wrap gap-2 mb-4">
                          <Badge variant="outline" className="text-xs">.NET 9</Badge>
                          <Badge variant="outline" className="text-xs">Azure</Badge>
                          <Badge variant="outline" className="text-xs">Docker</Badge>
                        </div>
                      </CardContent>
                      <CardFooter>
                        <Button
                          className="w-full bg-gradient-green hover-green text-background font-semibold rounded-lg"
                          asChild
                        >
                          <Link to={`/jobs/${job.jobPostingId}`}>
                            Apply Now
                            <ArrowRight className="ml-2 h-4 w-4 group-hover:translate-x-1 transition-transform" />
                          </Link>
                        </Button>
                      </CardFooter>
                    </Card>
                  ))}
                </div>
              )}
            </>
          )}
        </div>
      </section>

      {/* CTA Section */}
      {!loading && !error && filteredJobs.length > 0 && (
        <section className="py-16 bg-muted/30 animate-fade-in">
          <div className="container mx-auto px-4 text-center">
            <h2 className="text-3xl md:text-4xl font-bold mb-4">
              Don't see the right position?
            </h2>
            <p className="text-lg text-muted-foreground mb-6 max-w-2xl mx-auto">
              New opportunities are added regularly. Check back soon or set up job alerts to stay updated.
            </p>
            <Button variant="outline" size="lg" className="hover-lift">
              Set Up Job Alerts
            </Button>
          </div>
        </section>
      )}

      {/* Footer */}
      <footer className="border-t py-8 bg-card">
        <div className="container mx-auto px-4 text-center text-muted-foreground">
          <p>&copy; 2025 Onboardly. AI-Powered Talent Hiring System.</p>
        </div>
      </footer>
    </div>
  );
};

export default Jobs;
