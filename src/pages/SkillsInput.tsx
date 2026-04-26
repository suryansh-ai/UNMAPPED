import { useMemo, useState } from "react";
import { useNavigate } from "react-router";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import { Badge } from "@/components/ui/badge";
import { useAuth } from "@/hooks/useAuth";
import { extractDemoSkills, saveDemoProfile } from "@/lib/demo-data";
import { trpc } from "@/providers/trpc";
import {
  Brain,
  ArrowRight,
  ArrowLeft,
  Sparkles,
  Info,
  Loader2,
  CheckCircle2,
  GraduationCap,
  Clock,
  Shield,
  Briefcase,
  WandSparkles,
  X,
  CircleCheck,
  Gauge,
  ListChecks,
} from "lucide-react";
import { toast } from "sonner";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

type ExtractedSkill = {
  skill: string;
  taxonomyCode?: string;
  taxonomyName?: string;
  confidence: number;
  explanation: string;
};

const WRITING_PROMPTS = [
  "Daily tasks I do",
  "Tools and machines I use",
  "Years of experience",
  "Type of work environment",
  "Training or education completed",
  "Services I provide to people",
];

const EXPERIENCE_PRESETS = ["0", "1", "2", "3", "5", "8", "10+"];

export default function SkillsInput() {
  const navigate = useNavigate();
  const { isAuthenticated, isDemo } = useAuth();
  const [step, setStep] = useState(1);
  const [skillsText, setSkillsText] = useState("");
  const [country, setCountry] = useState("");
  const [region, setRegion] = useState("");
  const [educationLevel, setEducationLevel] = useState("");
  const [yearsExperience, setYearsExperience] = useState("0");
  const [extracted, setExtracted] = useState<ExtractedSkill[]>([]);
  const [isExtracting, setIsExtracting] = useState(false);
  const [confidenceThreshold, setConfidenceThreshold] = useState(55);

  const extractMutation = trpc.skills.extract.useMutation();
  const saveProfileMutation = trpc.skills.saveProfile.useMutation();

  const totalSteps = 3;

  const wordsCount = useMemo(() => {
    return skillsText
      .trim()
      .split(/\s+/)
      .filter(Boolean).length;
  }, [skillsText]);

  const hasExperienceMention = useMemo(() => /\d+\s*years?/i.test(skillsText), [skillsText]);
  const hasToolsMention = useMemo(
    () => /tool|machine|software|tractor|computer|equipment|device|platform/i.test(skillsText),
    [skillsText],
  );

  const completionScore = useMemo(() => {
    let score = 0;
    if (wordsCount >= 35) score += 45;
    if (hasExperienceMention) score += 30;
    if (hasToolsMention) score += 25;
    return score;
  }, [wordsCount, hasExperienceMention, hasToolsMention]);

  const filteredSkills = useMemo(
    () => extracted.filter((skill) => Math.round(skill.confidence * 100) >= confidenceThreshold),
    [extracted, confidenceThreshold],
  );

  const bestSkill = useMemo(() => {
    if (extracted.length === 0) return null;
    return [...extracted].sort((a, b) => b.confidence - a.confidence)[0];
  }, [extracted]);

  const addPromptToInput = (prompt: string) => {
    setSkillsText((current) => {
      if (!current.trim()) {
        return `- ${prompt}: `;
      }
      return `${current.trim()}\n- ${prompt}: `;
    });
  };

  const removeSkill = (skillName: string) => {
    setExtracted((current) => current.filter((skill) => skill.skill !== skillName));
    toast.success(`Removed ${skillName}`);
  };

  const handleExtract = async () => {
    if (!skillsText.trim()) {
      toast.error("Please describe your skills and experience");
      return;
    }
    setIsExtracting(true);
    try {
      if (isDemo) {
        const demoSkills = extractDemoSkills(skillsText);
        setExtracted(
          demoSkills.map((item) => ({
            skill: item.rawSkill,
            taxonomyCode: item.taxonomyCode ?? undefined,
            taxonomyName: item.taxonomyName ?? undefined,
            confidence: item.confidence,
            explanation: item.explanation,
          })),
        );
      } else {
        const result = await extractMutation.mutateAsync({ text: skillsText });
        setExtracted(result.skills as ExtractedSkill[]);
      }
      setStep(2);
    } catch (err) {
      toast.error("Extraction failed: " + String(err));
    } finally {
      setIsExtracting(false);
    }
  };

  const handleSave = async () => {
    if (!isAuthenticated) {
      toast.error("Please sign in to save your profile");
      navigate("/login");
      return;
    }
    try {
      const payload = {
        country,
        region,
        language: "en",
        educationLevel,
        yearsExperience: parseInt(yearsExperience) || 0,
        rawSkillsInput: skillsText,
        extractedSkills: filteredSkills.map((s) => ({
          rawSkill: s.skill,
          taxonomyCode: s.taxonomyCode ?? undefined,
          taxonomyName: s.taxonomyName ?? undefined,
          confidence: s.confidence,
          explanation: s.explanation,
        })),
      };

      if (isDemo) {
        saveDemoProfile(payload);
      } else {
        await saveProfileMutation.mutateAsync(payload);
      }

      toast.success("Profile saved successfully!");
      setStep(3);
    } catch (err) {
      toast.error("Failed to save: " + String(err));
    }
  };

  return (
    <div className="max-w-6xl mx-auto space-y-6">
      {/* Progress Header */}
      <div className="rounded-2xl border border-cyan-100/70 bg-white/85 p-5 sm:p-6 shadow-sm">
        <div className="flex flex-col gap-5 sm:flex-row sm:items-center sm:justify-between">
          <div className="space-y-1">
            <p className="text-xs font-semibold uppercase tracking-[0.16em] text-cyan-700">Profile Builder</p>
            <h1 className="text-2xl sm:text-3xl font-bold text-slate-900">Skills Signal Engine</h1>
            <p className="text-sm text-slate-600">Simple input, advanced extraction, and confidence-based review.</p>
          </div>
          <div className="rounded-xl border border-cyan-100 bg-cyan-50/70 px-4 py-3 text-sm font-medium text-cyan-800">
            Step {step} of {totalSteps}
          </div>
        </div>

        <div className="mt-4 space-y-3">
          <Progress value={(step / totalSteps) * 100} className="h-2" />
          <div className="grid grid-cols-3 gap-2 text-xs sm:text-sm">
            {["Input", "Review", "Complete"].map((label, index) => {
              const currentStep = index + 1;
              const isDone = currentStep < step;
              const isCurrent = currentStep === step;
              return (
                <div
                  key={label}
                  className={`rounded-lg border px-3 py-2 text-center font-medium ${isCurrent ? "border-cyan-200 bg-cyan-50 text-cyan-800" : isDone ? "border-emerald-200 bg-emerald-50 text-emerald-700" : "border-slate-200 bg-white text-slate-500"}`}
                >
                  {label}
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {/* Step 1: Input */}
      {step === 1 && (
        <div className="grid lg:grid-cols-[1.35fr_1fr] gap-4">
          <Card className="border-cyan-100/70">
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Brain className="h-5 w-5 text-cyan-700" />
                Describe Your Skills & Experience
              </CardTitle>
              <CardDescription>
                Keep it natural. The model detects roles, tasks, tools, and transfer-ready abilities.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <Textarea
                placeholder="Example: I have been farming maize and vegetables for 5 years. I also do basic sewing and repair clothes for my community. I can drive a motorcycle and have done some delivery work. I completed secondary school and speak the local language fluently."
                value={skillsText}
                onChange={(e) => setSkillsText(e.target.value)}
                className="min-h-[240px] text-base leading-relaxed"
              />

              <div className="flex items-center justify-between text-xs text-slate-500">
                <span>{wordsCount} words</span>
                <span>Target: 35+ words for better extraction</span>
              </div>

              <div className="space-y-2">
                <p className="text-xs font-semibold uppercase tracking-[0.12em] text-slate-500">Quick prompts</p>
                <div className="flex flex-wrap gap-2">
                  {WRITING_PROMPTS.map((prompt) => (
                    <Button
                      key={prompt}
                      type="button"
                      size="sm"
                      variant="outline"
                      className="rounded-full"
                      onClick={() => addPromptToInput(prompt)}
                    >
                      {prompt}
                    </Button>
                  ))}
                </div>
              </div>

              <div className="flex items-start gap-2 text-sm text-slate-600 bg-cyan-50/70 p-3 rounded-lg border border-cyan-100">
                <Info className="h-4 w-4 mt-0.5 shrink-0 text-cyan-600" />
                <p>
                  Tip: mention specific tasks, tools, years, and people you serve. The richer the context,
                  the better your opportunity matching quality.
                </p>
              </div>

              <div className="flex justify-end">
                <Button
                  onClick={handleExtract}
                  disabled={isExtracting || !skillsText.trim()}
                  className="bg-cyan-700 hover:bg-cyan-800 gap-2"
                >
                  {isExtracting ? <Loader2 className="h-4 w-4 animate-spin" /> : <Sparkles className="h-4 w-4" />}
                  Extract Skills
                </Button>
              </div>
            </CardContent>
          </Card>

          <Card className="border-cyan-100/70">
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Gauge className="h-5 w-5 text-cyan-700" />
                Input Readiness
              </CardTitle>
              <CardDescription>
                Real-time checks before extraction.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="rounded-xl border border-cyan-100 bg-cyan-50/70 p-4">
                <p className="text-xs uppercase tracking-[0.12em] text-cyan-800 font-semibold">Completeness Score</p>
                <p className="text-3xl font-bold text-cyan-900 mt-1">{completionScore}%</p>
                <Progress value={completionScore} className="h-2 mt-3" />
              </div>

              <div className="space-y-2">
                <p className="text-xs uppercase tracking-[0.12em] text-slate-500 font-semibold">Checklist</p>
                <div className="space-y-2 text-sm">
                  <div className={`flex items-center gap-2 ${wordsCount >= 35 ? "text-emerald-700" : "text-slate-500"}`}>
                    <CircleCheck className="h-4 w-4" />
                    At least 35 words ({wordsCount})
                  </div>
                  <div className={`flex items-center gap-2 ${hasExperienceMention ? "text-emerald-700" : "text-slate-500"}`}>
                    <CircleCheck className="h-4 w-4" />
                    Mentions years of experience
                  </div>
                  <div className={`flex items-center gap-2 ${hasToolsMention ? "text-emerald-700" : "text-slate-500"}`}>
                    <CircleCheck className="h-4 w-4" />
                    Includes tools or work methods
                  </div>
                </div>
              </div>

              <div className="rounded-xl border border-slate-200 bg-white p-4">
                <div className="flex items-center gap-2 text-sm font-semibold text-slate-800">
                  <WandSparkles className="h-4 w-4 text-cyan-700" />
                  Why this helps
                </div>
                <p className="mt-2 text-sm text-slate-600">
                  Better input quality improves skill confidence, taxonomy alignment, and downstream risk/opportunity outputs.
                </p>
              </div>
            </CardContent>
          </Card>
        </div>
      )}

      {/* Step 2: Review & Context */}
      {step === 2 && (
        <div className="grid lg:grid-cols-[1.25fr_1fr] gap-4">
          <Card className="border-cyan-100/70">
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <CheckCircle2 className="h-5 w-5 text-emerald-600" />
                Extracted Skills ({filteredSkills.length}/{extracted.length})
              </CardTitle>
              <CardDescription>
                Filter by confidence and remove irrelevant items before saving.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-3">
                <div className="flex items-center justify-between text-sm mb-2">
                  <span className="font-medium text-slate-700">Confidence Filter</span>
                  <span className="text-cyan-800 font-semibold">{confidenceThreshold}%+</span>
                </div>
                <input
                  type="range"
                  min={0}
                  max={100}
                  step={5}
                  value={confidenceThreshold}
                  onChange={(event) => setConfidenceThreshold(parseInt(event.target.value, 10))}
                  className="w-full accent-cyan-700"
                />
              </div>

              <div className="grid gap-3">
                {filteredSkills.length === 0 ? (
                  <div className="rounded-xl border border-dashed border-slate-300 p-6 text-center text-sm text-slate-500">
                    No skills match the selected threshold.
                  </div>
                ) : (
                  filteredSkills.map((skill) => (
                    <div
                      key={skill.skill}
                      className="p-4 rounded-xl border border-slate-200 bg-white"
                    >
                      <div className="flex items-start justify-between gap-3">
                        <div className="space-y-1 flex-1">
                          <div className="flex items-center gap-2 flex-wrap">
                            <span className="font-semibold text-slate-900">{skill.skill}</span>
                            <Badge variant="secondary" className="text-xs">
                              {Math.round(skill.confidence * 100)}% match
                            </Badge>
                            {skill.taxonomyCode && (
                              <Badge variant="outline" className="text-xs text-emerald-700 border-emerald-200">
                                {skill.taxonomyCode}
                              </Badge>
                            )}
                          </div>
                          <p className="text-sm text-slate-600">{skill.explanation}</p>
                          <Progress value={Math.round(skill.confidence * 100)} className="h-1.5" />
                        </div>

                        <Button
                          type="button"
                          size="icon-sm"
                          variant="ghost"
                          onClick={() => removeSkill(skill.skill)}
                          className="text-slate-500 hover:text-red-600"
                        >
                          <X className="h-4 w-4" />
                        </Button>
                      </div>
                    </div>
                  ))
                )}
              </div>
            </CardContent>
          </Card>

          <div className="space-y-4">
            <Card className="border-cyan-100/70">
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <ListChecks className="h-5 w-5 text-cyan-700" />
                  Profile Context
                </CardTitle>
                <CardDescription>
                  Add context to improve recommendation quality.
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="space-y-2">
                  <Label>Country</Label>
                  <Input
                    placeholder="e.g. Kenya, India, Brazil"
                    value={country}
                    onChange={(e) => setCountry(e.target.value)}
                  />
                </div>

                <div className="space-y-2">
                  <Label>Region / City</Label>
                  <Input
                    placeholder="e.g. Nairobi, Mumbai, Sao Paulo"
                    value={region}
                    onChange={(e) => setRegion(e.target.value)}
                  />
                </div>

                <div className="space-y-2">
                  <Label className="flex items-center gap-1.5">
                    <GraduationCap className="h-3.5 w-3.5" />
                    Education Level
                  </Label>
                  <Select value={educationLevel} onValueChange={setEducationLevel}>
                    <SelectTrigger>
                      <SelectValue placeholder="Select level" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="primary">Primary Education</SelectItem>
                      <SelectItem value="secondary">Secondary Education</SelectItem>
                      <SelectItem value="vocational">Vocational Training</SelectItem>
                      <SelectItem value="higher">Higher Education</SelectItem>
                      <SelectItem value="none">No Formal Education</SelectItem>
                    </SelectContent>
                  </Select>
                </div>

                <div className="space-y-2">
                  <Label className="flex items-center gap-1.5">
                    <Clock className="h-3.5 w-3.5" />
                    Years of Experience
                  </Label>
                  <Input
                    type="number"
                    min="0"
                    value={yearsExperience}
                    onChange={(e) => setYearsExperience(e.target.value)}
                  />
                  <div className="flex flex-wrap gap-2">
                    {EXPERIENCE_PRESETS.map((preset) => (
                      <Button
                        key={preset}
                        type="button"
                        size="sm"
                        variant="outline"
                        className="rounded-full"
                        onClick={() => setYearsExperience(preset.replace("+", ""))}
                      >
                        {preset} yrs
                      </Button>
                    ))}
                  </div>
                </div>
              </CardContent>
            </Card>

            <Card className="border-cyan-100/70">
              <CardContent className="p-4 space-y-2">
                <p className="text-xs uppercase tracking-[0.12em] text-slate-500 font-semibold">Highlights</p>
                {bestSkill ? (
                  <div className="rounded-lg border border-cyan-100 bg-cyan-50/70 p-3">
                    <p className="text-sm font-semibold text-cyan-900">Top Skill Signal</p>
                    <p className="text-sm text-cyan-800">{bestSkill.skill}</p>
                    <p className="text-xs text-cyan-700 mt-1">{Math.round(bestSkill.confidence * 100)}% confidence</p>
                  </div>
                ) : (
                  <p className="text-sm text-slate-500">No skill insights yet.</p>
                )}
              </CardContent>
            </Card>

            <div className="flex gap-2 justify-between">
              <Button variant="outline" onClick={() => setStep(1)} className="gap-2">
                <ArrowLeft className="h-4 w-4" />
                Back
              </Button>
              <Button
                onClick={handleSave}
                disabled={saveProfileMutation.isPending || filteredSkills.length === 0}
                className="bg-cyan-700 hover:bg-cyan-800 gap-2"
              >
                {saveProfileMutation.isPending ? <Loader2 className="h-4 w-4 animate-spin" /> : <ArrowRight className="h-4 w-4" />}
                Save & Continue
              </Button>
            </div>
          </div>
        </div>
      )}

      {/* Step 3: Complete */}
      {step === 3 && (
        <Card className="border-emerald-100/80 bg-white/90">
          <CardContent className="p-8 text-center space-y-6">
            <div className="h-16 w-16 bg-emerald-50 rounded-full flex items-center justify-center mx-auto border border-emerald-100">
              <CheckCircle2 className="h-8 w-8 text-emerald-600" />
            </div>
            <div className="space-y-2">
              <h2 className="text-2xl font-bold text-slate-900">Profile Created!</h2>
              <p className="text-slate-600 max-w-md mx-auto">
                Your skills have been extracted, mapped to international standards, and saved.
                Continue to risk and opportunity analysis.
              </p>
            </div>
            <div className="flex flex-col sm:flex-row gap-3 justify-center">
              <Button
                onClick={() => navigate("/risk")}
                className="bg-cyan-700 hover:bg-cyan-800 gap-2"
              >
                <Shield className="h-4 w-4" />
                View AI Risk
              </Button>
              <Button
                variant="outline"
                onClick={() => navigate("/opportunities")}
                className="gap-2"
              >
                <Briefcase className="h-4 w-4" />
                Explore Opportunities
              </Button>
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
