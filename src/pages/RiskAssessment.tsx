import { useState } from "react";
import { useNavigate } from "react-router";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { useAuth } from "@/hooks/useAuth";
import {
  assessDemoRisk,
  getDemoProfile,
  getDemoRiskAssessment,
} from "@/lib/demo-data";
import { trpc } from "@/providers/trpc";
import { toast } from "sonner";
import {
  Shield,
  AlertTriangle,
  AlertCircle,
  CheckCircle2,
  ArrowRight,
  Brain,
  Loader2,
  TrendingUp,
  TrendingDown,
  Lightbulb,
  Zap,
  GraduationCap,
  Users,
  Calendar,
} from "lucide-react";

export default function RiskAssessment() {
  const navigate = useNavigate();
  const { isAuthenticated, isDemo } = useAuth();
  const [isAssessing, setIsAssessing] = useState(false);

  const { data: assessmentData, isLoading, refetch } = trpc.risk.getAssessment.useQuery(undefined, {
    enabled: isAuthenticated && !isDemo,
  });

  const assessMutation = trpc.risk.assess.useMutation();

  const assessment = isDemo ? getDemoRiskAssessment() : assessmentData;

  const handleAssess = async () => {
    setIsAssessing(true);
    try {
      if (isDemo) {
        assessDemoRisk(getDemoProfile());
      } else {
        await assessMutation.mutateAsync({});
        refetch();
      }
      toast.success("Risk assessment complete!");
    } catch (err: any) {
      toast.error(err.message || "Assessment failed");
    } finally {
      setIsAssessing(false);
    }
  };

  if (!isAuthenticated) {
    return (
      <div className="max-w-lg mx-auto text-center py-16 space-y-4">
        <Shield className="h-12 w-12 text-slate-300 mx-auto" />
        <h2 className="text-xl font-semibold text-slate-900">Sign In Required</h2>
        <p className="text-slate-600">Please sign in to view your AI risk assessment.</p>
        <Button onClick={() => navigate("/login")} className="bg-indigo-600 hover:bg-indigo-700">
          Sign In
        </Button>
      </div>
    );
  }

  if (isLoading) {
    return (
      <div className="max-w-3xl mx-auto space-y-4">
        <Skeleton className="h-8 w-48" />
        <Skeleton className="h-48 w-full" />
      </div>
    );
  }

  if (!assessment) {
    return (
      <div className="max-w-lg mx-auto text-center py-16 space-y-6">
        <div className="h-16 w-16 bg-amber-50 rounded-full flex items-center justify-center mx-auto">
          <Shield className="h-8 w-8 text-amber-600" />
        </div>
        <div className="space-y-2">
          <h2 className="text-2xl font-bold text-slate-900">AI Readiness & Risk</h2>
          <p className="text-slate-600 max-w-md mx-auto">
            Assess your automation risk based on your skill profile. Get task-level breakdowns
            and recommendations for adjacent skills.
          </p>
        </div>
        <Button
          onClick={handleAssess}
          disabled={isAssessing}
          className="bg-indigo-600 hover:bg-indigo-700 gap-2 px-6"
        >
          {isAssessing ? <Loader2 className="h-4 w-4 animate-spin" /> : <Zap className="h-4 w-4" />}
          Run Risk Assessment
        </Button>
      </div>
    );
  }

  const riskScore = (assessment.overallRiskScore ?? 0) * 100;
  const riskLevel = assessment.riskLevel ?? "medium";
  const tasks = (assessment.taskBreakdown as any[]) ?? [];
  const adjacent = (assessment.adjacentSkills as any[]) ?? [];
  const recommendations = (assessment.recommendations as string[]) ?? [];

  const riskConfig = {
    low: { color: "bg-emerald-500", text: "text-emerald-700", bg: "bg-emerald-50", border: "border-emerald-200", icon: CheckCircle2, label: "Low Risk" },
    medium: { color: "bg-amber-500", text: "text-amber-700", bg: "bg-amber-50", border: "border-amber-200", icon: AlertCircle, label: "Medium Risk" },
    high: { color: "bg-orange-500", text: "text-orange-700", bg: "bg-orange-50", border: "border-orange-200", icon: AlertTriangle, label: "High Risk" },
    critical: { color: "bg-red-500", text: "text-red-700", bg: "bg-red-50", border: "border-red-200", icon: AlertTriangle, label: "Critical Risk" },
  };

  const config = riskConfig[riskLevel as keyof typeof riskConfig] ?? riskConfig.medium;
  const RiskIcon = config.icon;

  return (
    <div className="max-w-3xl mx-auto space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold text-slate-900">AI Readiness & Risk Engine</h1>
        <Button variant="outline" size="sm" onClick={handleAssess} disabled={isAssessing} className="gap-2">
          {isAssessing ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Shield className="h-3.5 w-3.5" />}
          Re-assess
        </Button>
      </div>

      {/* Overall Score */}
      <Card className={`border ${config.border} ${config.bg}`}>
        <CardContent className="p-6">
          <div className="flex items-start gap-4">
            <div className={`h-14 w-14 rounded-2xl ${config.bg} border ${config.border} flex items-center justify-center shrink-0`}>
              <RiskIcon className={`h-7 w-7 ${config.text}`} />
            </div>
            <div className="flex-1">
              <div className="flex items-center gap-2 mb-1">
                <h2 className="text-lg font-bold text-slate-900">{config.label}</h2>
                <Badge variant="secondary" className={`${config.text} ${config.bg}`}>
                  {Math.round(riskScore)}% automation exposure
                </Badge>
              </div>
              <p className="text-sm text-slate-600 leading-relaxed">{assessment.explanation}</p>
              <Progress value={riskScore} className="h-3 mt-3" />
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Task Breakdown */}
      <Card className="border-slate-200">
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Brain className="h-5 w-5 text-indigo-600" />
            Task-Level Breakdown
          </CardTitle>
          <CardDescription>
            Individual risk scores for each identified skill or task.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          {tasks.length === 0 ? (
            <p className="text-sm text-slate-500">No task breakdown available.</p>
          ) : (
            tasks.map((task: any, idx: number) => (
              <div key={idx} className="space-y-2">
                <div className="flex items-center justify-between">
                  <span className="font-medium text-slate-900">{task.task}</span>
                  <Badge
                    variant="secondary"
                    className={
                      task.riskScore > 0.7
                        ? "bg-red-50 text-red-700"
                        : task.riskScore > 0.4
                        ? "bg-amber-50 text-amber-700"
                        : "bg-emerald-50 text-emerald-700"
                    }
                  >
                    {Math.round(task.riskScore * 100)}%
                  </Badge>
                </div>
                <Progress
                  value={task.riskScore * 100}
                  className="h-2"
                />
                <p className="text-xs text-slate-500">{task.explanation}</p>
              </div>
            ))
          )}
        </CardContent>
      </Card>

      {/* Adjacent Skills */}
      <Card className="border-slate-200">
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <TrendingUp className="h-5 w-5 text-sky-600" />
            Suggested Adjacent Skills
          </CardTitle>
          <CardDescription>
            Skills that could reduce your automation risk and expand opportunities.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-3">
          {adjacent.length === 0 ? (
            <p className="text-sm text-slate-500">No adjacent skills suggested.</p>
          ) : (
            adjacent.map((skill: any, idx: number) => (
              <div
                key={idx}
                className="flex items-start gap-3 p-3 rounded-lg border border-slate-200 bg-white"
              >
                <div className="h-8 w-8 rounded-full bg-sky-50 flex items-center justify-center shrink-0">
                  <Lightbulb className="h-4 w-4 text-sky-600" />
                </div>
                <div>
                  <p className="font-semibold text-slate-900">{skill.skill}</p>
                  <p className="text-sm text-slate-600">{skill.reason}</p>
                </div>
              </div>
            ))
          )}
        </CardContent>
      </Card>

      {/* Recommendations */}
      <Card className="border-slate-200">
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Lightbulb className="h-5 w-5 text-amber-600" />
            Recommendations
          </CardTitle>
        </CardHeader>
        <CardContent>
          <ul className="space-y-2">
            {recommendations.map((rec: string, idx: number) => (
              <li key={idx} className="flex items-start gap-2 text-sm text-slate-700">
                <ArrowRight className="h-3.5 w-3.5 text-indigo-500 mt-1 shrink-0" />
                {rec}
              </li>
            ))}
          </ul>
        </CardContent>
      </Card>

      {/* Wittgenstein Centre Projections */}
      <Card className="border-violet-200 bg-violet-50/50">
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Calendar className="h-5 w-5 text-violet-600" />
            Future Landscape (2025–2035)
          </CardTitle>
          <CardDescription>
            Wittgenstein Centre education and labor market projections. How the landscape is shifting, not just where it stands today.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-6">
          {/* Education Projections */}
          <div className="space-y-3">
            <h4 className="text-sm font-semibold text-violet-900 flex items-center gap-2">
              <GraduationCap className="h-4 w-4" />
              Education Level Projections
            </h4>
            <div className="grid gap-3">
              {[
                { level: "No Formal Education", current: 18, projected: 12, change: -6 },
                { level: "Primary Education", current: 32, projected: 28, change: -4 },
                { level: "Secondary Education", current: 35, projected: 38, change: 3 },
                { level: "Higher Education", current: 15, projected: 22, change: 7 },
              ].map((edu) => (
                <div key={edu.level} className="space-y-1">
                  <div className="flex items-center justify-between text-sm">
                    <span className="text-slate-700">{edu.level}</span>
                    <div className="flex items-center gap-2">
                      <span className="text-slate-500">{edu.current}% → {edu.projected}%</span>
                      <Badge
                        variant="outline"
                        className={
                          edu.change > 0
                            ? "text-emerald-700 border-emerald-200 bg-emerald-50"
                            : "text-red-700 border-red-200 bg-red-50"
                        }
                      >
                        {edu.change > 0 ? "+" : ""}{edu.change}%
                      </Badge>
                    </div>
                  </div>
                  <div className="h-2 rounded-full bg-slate-100 overflow-hidden">
                    <div className="flex h-full">
                      <div
                        className="bg-slate-400 rounded-l-full"
                        style={{ width: `${edu.current}%` }}
                      />
                      <div
                        className={edu.change > 0 ? "bg-emerald-500" : "bg-red-500"}
                        style={{ width: `${Math.abs(edu.change)}%` }}
                      />
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Labor Market Shifts */}
          <div className="space-y-3">
            <h4 className="text-sm font-semibold text-violet-900 flex items-center gap-2">
              <Users className="h-4 w-4" />
              Labor Market Shifts
            </h4>
            <div className="grid gap-3 sm:grid-cols-2">
              {[
                { label: "Routine Cognitive Tasks", trend: "declining", value: -23, desc: "Data entry, basic accounting" },
                { label: "Manual Labor", trend: "declining", value: -15, desc: "Agriculture, manufacturing" },
                { label: "Digital Skills", trend: "growing", value: 45, desc: "Basic IT, digital marketing" },
                { label: "Social/Emotional Skills", trend: "growing", value: 32, desc: "Care work, teaching, services" },
              ].map((skill) => (
                <div
                  key={skill.label}
                  className="p-3 rounded-lg border border-violet-100 bg-white space-y-2"
                >
                  <div className="flex items-center justify-between">
                    <span className="text-sm font-medium text-slate-900">{skill.label}</span>
                    {skill.trend === "growing" ? (
                      <TrendingUp className="h-4 w-4 text-emerald-600" />
                    ) : (
                      <TrendingDown className="h-4 w-4 text-red-600" />
                    )}
                  </div>
                  <p className="text-xs text-slate-500">{skill.desc}</p>
                  <div className="flex items-center gap-2">
                    <Progress
                      value={Math.abs(skill.value)}
                      className="h-1.5 flex-1"
                    />
                    <span
                      className={`text-xs font-semibold ${
                        skill.trend === "growing" ? "text-emerald-700" : "text-red-700"
                      }`}
                    >
                      {skill.value > 0 ? "+" : ""}{skill.value}%
                    </span>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Key Insight */}
          <div className="rounded-lg border border-violet-200 bg-white p-4">
            <p className="text-sm text-violet-900 font-medium mb-1">Key Insight</p>
            <p className="text-sm text-slate-600">
              By 2035, the demand for digital and social-emotional skills will increase significantly,
              while routine cognitive and manual tasks face the highest automation risk. Youth with
              secondary education or higher will be better positioned, but the skills gap remains critical.
            </p>
          </div>
        </CardContent>
      </Card>

      <div className="flex justify-end">
        <Button onClick={() => navigate("/opportunities")} className="bg-indigo-600 hover:bg-indigo-700 gap-2">
          View Opportunities <ArrowRight className="h-4 w-4" />
        </Button>
      </div>
    </div>
  );
}
