import { useState } from "react";
import { useNavigate } from "react-router";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { Progress } from "@/components/ui/progress";
import { useAuth } from "@/hooks/useAuth";
import {
  getDemoProfile,
  listDemoOpportunities,
  matchDemoOpportunities,
  saveDemoMatchStatus,
  type DemoOpportunity,
} from "@/lib/demo-data";
import { trpc } from "@/providers/trpc";
import { toast } from "sonner";
import {
  Briefcase,
  MapPin,
  DollarSign,
  ArrowRight,
  Loader2,
  Star,
  BookOpen,
  Wrench,
  GraduationCap,
  Zap,
  Filter,
  CheckCircle2,
  AlertTriangle,
  ExternalLink,
  Target,
  Lightbulb,
} from "lucide-react";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";

export default function Opportunities() {
  const navigate = useNavigate();
  const { isAuthenticated, isDemo } = useAuth();
  const [oppType, setOppType] = useState<string>("all");
  const [isMatching, setIsMatching] = useState(false);
  const [, setDemoRefresh] = useState(0);

  const { data: allOpportunitiesData, isLoading: oppLoading } = trpc.opportunity.list.useQuery(
    { type: oppType === "all" ? undefined : oppType, limit: 50 },
    { enabled: isAuthenticated && !isDemo }
  );

  const { data: matchesData, isLoading: matchLoading, refetch: refetchMatches } = trpc.opportunity.matchForUser.useQuery(
    undefined,
    { enabled: isAuthenticated && !isDemo }
  );

  const allOpportunities = isDemo
    ? listDemoOpportunities().filter((item) => oppType === "all" || item.type === oppType)
    : allOpportunitiesData;

  const matches = isDemo ? matchDemoOpportunities(getDemoProfile()) : matchesData;

  const updateStatus = trpc.opportunity.updateMatchStatus.useMutation();

  const handleMatch = async () => {
    if (!isAuthenticated) {
      toast.error("Please sign in to see personalized matches");
      navigate("/login");
      return;
    }
    setIsMatching(true);
    try {
      if (isDemo) {
        setDemoRefresh((prev) => prev + 1);
      } else {
        await refetchMatches();
      }
      toast.success("Opportunities matched to your profile!");
    } catch (err: any) {
      toast.error(err.message || "Matching failed");
    } finally {
      setIsMatching(false);
    }
  };

  const handleSave = async (matchId: number) => {
    try {
      if (isDemo) {
        saveDemoMatchStatus(matchId);
        setDemoRefresh((prev) => prev + 1);
      } else {
        await updateStatus.mutateAsync({ matchId, status: "saved" });
      }
      toast.success("Saved to your list");
    } catch {
      toast.error("Failed to save");
    }
  };

  const typeIcon = {
    job: Briefcase,
    self_employment: Wrench,
    training: GraduationCap,
    apprenticeship: BookOpen,
  };

  const typeLabel = {
    job: "Job",
    self_employment: "Self-Employment",
    training: "Training",
    apprenticeship: "Apprenticeship",
  };

  const growthConfig = {
    declining: { color: "bg-red-50 text-red-700", label: "Declining" },
    stable: { color: "bg-slate-100 text-slate-700", label: "Stable" },
    growing: { color: "bg-emerald-50 text-emerald-700", label: "Growing" },
    fast_growing: { color: "bg-sky-50 text-sky-700", label: "Fast Growing" },
  };

  const feasibilityConfig = {
    easy: { color: "bg-emerald-50 text-emerald-700", label: "Easy Entry" },
    moderate: { color: "bg-amber-50 text-amber-700", label: "Moderate" },
    hard: { color: "bg-orange-50 text-orange-700", label: "Hard" },
    very_hard: { color: "bg-red-50 text-red-700", label: "Very Hard" },
  };

  return (
    <div className="max-w-5xl mx-auto space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Opportunity Matching Engine</h1>
          <p className="text-sm text-slate-600 mt-1">
            Realistic opportunities matched to your skill profile and local market.
          </p>
        </div>
        <div className="flex items-center gap-2">
          {isAuthenticated && (
            <Button
              onClick={handleMatch}
              disabled={isMatching}
              className="bg-indigo-600 hover:bg-indigo-700 gap-2"
            >
              {isMatching ? <Loader2 className="h-4 w-4 animate-spin" /> : <Zap className="h-4 w-4" />}
              Match For Me
            </Button>
          )}
        </div>
      </div>

      <Tabs defaultValue="matched" className="w-full">
        <TabsList className="bg-white border border-slate-200">
          <TabsTrigger value="matched">Matched For You</TabsTrigger>
          <TabsTrigger value="all">All Opportunities</TabsTrigger>
        </TabsList>

        <TabsContent value="matched" className="mt-4">
          {/* Skills Gap Analysis & Training Recommendations */}
          {isAuthenticated && matches && matches.length > 0 && (
            <Card className="border-emerald-200 bg-emerald-50/50 mb-6">
              <CardContent className="p-5">
                <div className="flex items-center gap-2 mb-4">
                  <Target className="h-5 w-5 text-emerald-600" />
                  <h3 className="font-semibold text-emerald-900">Skills Gap Analysis & Training Recommendations</h3>
                </div>
                <div className="grid md:grid-cols-2 gap-4">
                  {/* Common Skill Gaps */}
                  <div className="space-y-3">
                    <h4 className="text-sm font-medium text-emerald-800 flex items-center gap-2">
                      <AlertTriangle className="h-4 w-4" />
                      Common Skill Gaps
                    </h4>
                    <div className="flex flex-wrap gap-2">
                      {matches.flatMap((m: any) => m.skillGaps || []).slice(0, 8).map((gap: string, idx: number) => (
                        <Badge key={idx} variant="outline" className="text-xs bg-amber-50 text-amber-700 border-amber-200">
                          {gap}
                        </Badge>
                      ))}
                    </div>
                  </div>
                  {/* Training Resources */}
                  <div className="space-y-3">
                    <h4 className="text-sm font-medium text-emerald-800 flex items-center gap-2">
                      <Lightbulb className="h-4 w-4" />
                      Recommended Training
                    </h4>
                    <div className="space-y-2">
                      <a href="https://www.coursera.org" target="_blank" rel="noopener noreferrer" className="flex items-center justify-between p-2 bg-white rounded-lg border border-emerald-200 hover:border-emerald-300 transition-colors text-sm">
                        <span className="text-emerald-900">Coursera - Free courses from top universities</span>
                        <ExternalLink className="h-3.5 w-3.5 text-emerald-600" />
                      </a>
                      <a href="https://www.edx.org" target="_blank" rel="noopener noreferrer" className="flex items-center justify-between p-2 bg-white rounded-lg border border-emerald-200 hover:border-emerald-300 transition-colors text-sm">
                        <span className="text-emerald-900">edX - Professional certificates & degrees</span>
                        <ExternalLink className="h-3.5 w-3.5 text-emerald-600" />
                      </a>
                      <a href="https://www.khanacademy.org" target="_blank" rel="noopener noreferrer" className="flex items-center justify-between p-2 bg-white rounded-lg border border-emerald-200 hover:border-emerald-300 transition-colors text-sm">
                        <span className="text-emerald-900">Khan Academy - Free learning for all</span>
                        <ExternalLink className="h-3.5 w-3.5 text-emerald-600" />
                      </a>
                    </div>
                  </div>
                </div>
              </CardContent>
            </Card>
          )}

          {!isAuthenticated ? (
            <Card className="border-slate-200">
              <CardContent className="p-8 text-center space-y-4">
                <Briefcase className="h-12 w-12 text-slate-300 mx-auto" />
                <h3 className="text-lg font-semibold text-slate-900">Sign In to See Matches</h3>
                <p className="text-slate-600">Create a profile to get personalized opportunity recommendations.</p>
                <Button onClick={() => navigate("/login")} className="bg-indigo-600 hover:bg-indigo-700">
                  Sign In
                </Button>
              </CardContent>
            </Card>
          ) : matchLoading ? (
            <div className="space-y-4">
              <Skeleton className="h-32 w-full" />
              <Skeleton className="h-32 w-full" />
            </div>
          ) : !matches || matches.length === 0 ? (
            <Card className="border-slate-200">
              <CardContent className="p-8 text-center space-y-4">
                <Star className="h-12 w-12 text-slate-300 mx-auto" />
                <h3 className="text-lg font-semibold text-slate-900">No Matches Yet</h3>
                <p className="text-slate-600">Complete your profile and run the matching engine to see results.</p>
                <div className="flex gap-2 justify-center">
                  <Button onClick={() => navigate("/skills")} variant="outline" className="gap-2">
                    Build Profile <ArrowRight className="h-4 w-4" />
                  </Button>
                  <Button onClick={handleMatch} className="bg-indigo-600 hover:bg-indigo-700 gap-2">
                    <Zap className="h-4 w-4" /> Match Now
                  </Button>
                </div>
              </CardContent>
            </Card>
          ) : (
            <div className="grid gap-4">
              {matches.map((match: any, idx: number) => {
                const opp = match.opportunity;
                const TypeIcon = typeIcon[opp.type as keyof typeof typeIcon] ?? Briefcase;
                const growth = growthConfig[opp.sectorGrowth as keyof typeof growthConfig] ?? growthConfig.stable;
                const feasibility = feasibilityConfig[opp.entryFeasibility as keyof typeof feasibilityConfig] ?? feasibilityConfig.moderate;

                return (
                  <Card key={idx} className="border-slate-200 hover:shadow-md transition-shadow">
                    <CardContent className="p-5">
                      <div className="flex flex-col lg:flex-row gap-4">
                        <div className="flex-1 space-y-3">
                          <div className="flex items-center gap-2 flex-wrap">
                            <div className="h-8 w-8 rounded-lg bg-indigo-50 flex items-center justify-center">
                              <TypeIcon className="h-4 w-4 text-indigo-600" />
                            </div>
                            <h3 className="font-semibold text-slate-900">{opp.title}</h3>
                            <Badge variant="outline" className="text-xs">{typeLabel[opp.type as keyof typeof typeLabel]}</Badge>
                            <Badge className={`text-xs ${growth.color}`}>{growth.label}</Badge>
                          </div>

                          <p className="text-sm text-slate-600">{opp.description}</p>

                          <div className="flex flex-wrap items-center gap-3 text-sm">
                            {opp.sector && (
                              <span className="flex items-center gap-1 text-slate-600">
                                <Briefcase className="h-3.5 w-3.5" /> {opp.sector}
                              </span>
                            )}
                            {opp.location && (
                              <span className="flex items-center gap-1 text-slate-600">
                                <MapPin className="h-3.5 w-3.5" /> {opp.location}
                              </span>
                            )}
                            {(opp.wageMin || opp.wageMax) && (
                              <span className="flex items-center gap-1 text-slate-600">
                                <DollarSign className="h-3.5 w-3.5" />
                                {opp.wageMin && opp.wageMax
                                  ? `${opp.wageMin.toLocaleString()} - ${opp.wageMax.toLocaleString()}`
                                  : opp.wageMin?.toLocaleString() || opp.wageMax?.toLocaleString()}
                                {" "}{opp.wageCurrency}/{opp.wagePeriod}
                              </span>
                            )}
                            <Badge className={`text-xs ${feasibility.color}`}>{feasibility.label}</Badge>
                          </div>

                          {/* Match info */}
                          <div className="bg-slate-50 rounded-lg p-3 space-y-2">
                            <div className="flex items-center justify-between">
                              <span className="text-sm font-medium text-slate-700">Match Score</span>
                              <span className="text-sm font-bold text-indigo-700">{Math.round(match.matchScore * 100)}%</span>
                            </div>
                            <Progress value={match.matchScore * 100} className="h-2" />
                            {match.matchReasons && match.matchReasons.length > 0 && (
                              <ul className="space-y-1 mt-2">
                                {match.matchReasons.map((reason: string, ridx: number) => (
                                  <li key={ridx} className="flex items-start gap-1.5 text-xs text-slate-600">
                                    <CheckCircle2 className="h-3 w-3 text-emerald-500 mt-0.5 shrink-0" />
                                    {reason}
                                  </li>
                                ))}
                              </ul>
                            )}
                            {match.skillGaps && match.skillGaps.length > 0 && (
                              <div className="mt-2 pt-2 border-t border-slate-200">
                                <p className="text-xs font-medium text-amber-700 mb-1">Skill gaps to address:</p>
                                <div className="flex flex-wrap gap-1">
                                  {match.skillGaps.map((gap: string, gidx: number) => (
                                    <Badge key={gidx} variant="outline" className="text-xs text-amber-700 border-amber-200">
                                      {gap}
                                    </Badge>
                                  ))}
                                </div>
                              </div>
                            )}
                          </div>
                        </div>

                        <div className="flex lg:flex-col items-center lg:items-end gap-2 lg:min-w-[140px]">
                          <Button
                            variant="outline"
                            size="sm"
                            className="gap-1.5"
                            onClick={() => handleSave(match.id)}
                          >
                            <Star className="h-3.5 w-3.5" />
                            {match.status === "saved" ? "Saved" : "Save"}
                          </Button>
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                );
              })}
            </div>
          )}
        </TabsContent>

        <TabsContent value="all" className="mt-4">
          <div className="flex items-center gap-2 mb-4">
            <Filter className="h-4 w-4 text-slate-500" />
            <Select value={oppType} onValueChange={setOppType}>
              <SelectTrigger className="w-[180px]">
                <SelectValue placeholder="Filter by type" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Types</SelectItem>
                <SelectItem value="job">Jobs</SelectItem>
                <SelectItem value="self_employment">Self-Employment</SelectItem>
                <SelectItem value="training">Training</SelectItem>
                <SelectItem value="apprenticeship">Apprenticeship</SelectItem>
              </SelectContent>
            </Select>
          </div>

          {oppLoading ? (
            <div className="space-y-4">
              <Skeleton className="h-32 w-full" />
              <Skeleton className="h-32 w-full" />
            </div>
          ) : (
            <div className="grid gap-4">
              {allOpportunities?.map((opp: DemoOpportunity) => {
                const TypeIcon = typeIcon[opp.type as keyof typeof typeIcon] ?? Briefcase;
                const growth = growthConfig[opp.sectorGrowth as keyof typeof growthConfig] ?? growthConfig.stable;
                const feasibility = feasibilityConfig[opp.entryFeasibility as keyof typeof feasibilityConfig] ?? feasibilityConfig.moderate;

                return (
                  <Card key={opp.id} className="border-slate-200 hover:shadow-md transition-shadow">
                    <CardContent className="p-5">
                      <div className="flex items-center gap-2 flex-wrap mb-2">
                        <div className="h-8 w-8 rounded-lg bg-indigo-50 flex items-center justify-center">
                          <TypeIcon className="h-4 w-4 text-indigo-600" />
                        </div>
                        <h3 className="font-semibold text-slate-900">{opp.title}</h3>
                        <Badge variant="outline" className="text-xs">{typeLabel[opp.type as keyof typeof typeLabel]}</Badge>
                        <Badge className={`text-xs ${growth.color}`}>{growth.label}</Badge>
                      </div>
                      <p className="text-sm text-slate-600 mb-3">{opp.description}</p>
                      <div className="flex flex-wrap items-center gap-3 text-sm">
                        {opp.sector && (
                          <span className="flex items-center gap-1 text-slate-600">
                            <Briefcase className="h-3.5 w-3.5" /> {opp.sector}
                          </span>
                        )}
                        {opp.location && (
                          <span className="flex items-center gap-1 text-slate-600">
                            <MapPin className="h-3.5 w-3.5" /> {opp.location}
                          </span>
                        )}
                        {(opp.wageMin || opp.wageMax) && (
                          <span className="flex items-center gap-1 text-slate-600">
                            <DollarSign className="h-3.5 w-3.5" />
                            {opp.wageMin && opp.wageMax
                              ? `${opp.wageMin.toLocaleString()} - ${opp.wageMax.toLocaleString()}`
                              : opp.wageMin?.toLocaleString() || opp.wageMax?.toLocaleString()}
                            {" "}{opp.wageCurrency}/{opp.wagePeriod}
                          </span>
                        )}
                        <Badge className={`text-xs ${feasibility.color}`}>{feasibility.label}</Badge>
                      </div>
                    </CardContent>
                  </Card>
                );
              })}
            </div>
          )}
        </TabsContent>
      </Tabs>
    </div>
  );
}
