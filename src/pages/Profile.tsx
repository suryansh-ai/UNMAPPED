import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { Skeleton } from "@/components/ui/skeleton";
import { useAuth } from "@/hooks/useAuth";
import { getDemoProfile } from "@/lib/demo-data";
import { trpc } from "@/providers/trpc";
import { useNavigate } from "react-router";
import {
  User,
  Brain,
  MapPin,
  GraduationCap,
  Clock,
  ArrowRight,
  Shield,
  Briefcase,
  Globe,
  Sparkles,
} from "lucide-react";

export default function Profile() {
  const navigate = useNavigate();
  const { isAuthenticated, isDemo } = useAuth();
  const { data: profileData, isLoading } = trpc.skills.getProfile.useQuery(undefined, {
    enabled: isAuthenticated && !isDemo,
  });

  const profile = isDemo ? getDemoProfile() : profileData;

  if (!isAuthenticated) {
    return (
      <div className="max-w-lg mx-auto text-center py-16 space-y-4">
        <User className="h-12 w-12 text-slate-300 mx-auto" />
        <h2 className="text-xl font-semibold text-slate-900">Sign In Required</h2>
        <p className="text-slate-600">Please sign in to view your skill profile.</p>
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
        <Skeleton className="h-64 w-full" />
      </div>
    );
  }

  if (!profile) {
    return (
      <div className="max-w-lg mx-auto text-center py-16 space-y-4">
        <Brain className="h-12 w-12 text-slate-300 mx-auto" />
        <h2 className="text-xl font-semibold text-slate-900">No Profile Yet</h2>
        <p className="text-slate-600">Complete the skills assessment to generate your profile.</p>
        <Button onClick={() => navigate("/skills")} className="bg-indigo-600 hover:bg-indigo-700 gap-2">
          Start Skills Input <ArrowRight className="h-4 w-4" />
        </Button>
      </div>
    );
  }


    return (
    <div className="max-w-3xl mx-auto space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold text-slate-900">Your Skill Profile</h1>
        <Badge variant="secondary">Version {profile.profileVersion}</Badge>
      </div>

      {/* Overview Card */}
      <Card className="border-slate-200">
        <CardContent className="p-6">
          <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="flex items-center gap-3">
              <div className="h-10 w-10 rounded-lg bg-sky-50 flex items-center justify-center">
                <Globe className="h-5 w-5 text-sky-600" />
              </div>
              <div>
                <p className="text-xs text-slate-500">Country</p>
                <p className="font-semibold text-slate-900">{profile.country || "Not set"}</p>
              </div>
            </div>
            <div className="flex items-center gap-3">
              <div className="h-10 w-10 rounded-lg bg-indigo-50 flex items-center justify-center">
                <MapPin className="h-5 w-5 text-indigo-600" />
              </div>
              <div>
                <p className="text-xs text-slate-500">Region</p>
                <p className="font-semibold text-slate-900">{profile.region || "Not set"}</p>
              </div>
            </div>
            <div className="flex items-center gap-3">
              <div className="h-10 w-10 rounded-lg bg-emerald-50 flex items-center justify-center">
                <GraduationCap className="h-5 w-5 text-emerald-600" />
              </div>
              <div>
                <p className="text-xs text-slate-500">Education</p>
                <p className="font-semibold text-slate-900">{profile.educationLevel || "Not set"}</p>
              </div>
            </div>
            <div className="flex items-center gap-3">
              <div className="h-10 w-10 rounded-lg bg-amber-50 flex items-center justify-center">
                <Clock className="h-5 w-5 text-amber-600" />
              </div>
              <div>
                <p className="text-xs text-slate-500">Experience</p>
                <p className="font-semibold text-slate-900">{profile.yearsExperience} years</p>
              </div>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Skills */}
      <Card className="border-slate-200">
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Brain className="h-5 w-5 text-indigo-600" />
            Extracted Skills ({profile.skills?.length ?? 0})
          </CardTitle>
          <CardDescription>
            Skills mapped from your input with confidence scores and taxonomy references.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-3">
          {profile.skills?.map((skill: any) => (
            <div
              key={skill.id}
              className="flex items-start gap-3 p-3 rounded-lg border border-slate-200"
            >
              <div className="h-8 w-8 rounded-full bg-indigo-50 flex items-center justify-center shrink-0">
                <Sparkles className="h-4 w-4 text-indigo-600" />
              </div>
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-2 flex-wrap">
                  <span className="font-semibold text-slate-900">{skill.rawSkill}</span>
                  <Badge variant="secondary" className="text-xs">
                    {Math.round((skill.confidence ?? 0) * 100)}%
                  </Badge>
                  {skill.taxonomyCode && (
                    <Badge variant="outline" className="text-xs text-emerald-700 border-emerald-200">
                      {skill.taxonomyCode}
                    </Badge>
                  )}
                </div>
                <Progress value={(skill.confidence ?? 0) * 100} className="h-1.5 mt-2" />
                <p className="text-xs text-slate-500 mt-1">{skill.explanation}</p>
              </div>
            </div>
          ))}
        </CardContent>
      </Card>

      {/* Actions */}
      <div className="flex flex-col sm:flex-row gap-3">
        <Button onClick={() => navigate("/risk")} className="bg-indigo-600 hover:bg-indigo-700 gap-2">
          <Shield className="h-4 w-4" />
          View AI Risk Assessment
        </Button>
        <Button variant="outline" onClick={() => navigate("/opportunities")} className="gap-2">
          <Briefcase className="h-4 w-4" />
          View Opportunities
        </Button>
        <Button variant="ghost" onClick={() => navigate("/skills")} className="gap-2 ml-auto">
          <ArrowRight className="h-4 w-4" />
          Update Skills
        </Button>
      </div>
    </div>
  );
}
