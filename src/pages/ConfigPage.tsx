import { useState } from "react";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { Switch } from "@/components/ui/switch";
import { useAuth } from "@/hooks/useAuth";
import { getDemoConfig, getDemoDatasets, saveDemoConfig } from "@/lib/demo-data";
import { trpc } from "@/providers/trpc";
import { toast } from "sonner";
import {
  Settings,
  Globe,
  Languages,
  Database,
  Save,
  Loader2,
  CheckCircle2,
  AlertTriangle,
  Briefcase,
  Wrench,
  GraduationCap,
} from "lucide-react";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

import type { Dataset } from "@db/schema";

const NONE_VALUE = "__none__";

export default function ConfigPage() {
  const { user, isDemo } = useAuth();
  const isAdmin = user?.role === "admin";

  const { data: configData, isLoading } = trpc.config.activeConfig.useQuery(undefined, {
    enabled: isAdmin && !isDemo,
  });
  const { data: datasetsData } = trpc.dataset.list.useQuery(undefined, {
    enabled: isAdmin && !isDemo,
  });

  const config = isDemo ? getDemoConfig() : configData;
  const datasets = isDemo ? getDemoDatasets() : datasetsData;
  const bulkSet = trpc.config.bulkSet.useMutation();

  const [country, setCountry] = useState(config?.country ?? "global");
  const [language, setLanguage] = useState(config?.language ?? "en");
  const [activeSkillsDataset, setActiveSkillsDataset] = useState(config?.datasets?.skillsTaxonomy || NONE_VALUE);
  const [activeLaborDataset, setActiveLaborDataset] = useState(config?.datasets?.laborMarket || NONE_VALUE);
  const [activeRiskDataset, setActiveRiskDataset] = useState(config?.datasets?.automationRisk || NONE_VALUE);
  const [oppJobs, setOppJobs] = useState(config?.opportunityTypes?.includes("job") ?? true);
  const [oppSelf, setOppSelf] = useState(config?.opportunityTypes?.includes("self_employment") ?? true);
  const [oppTraining, setOppTraining] = useState(config?.opportunityTypes?.includes("training") ?? true);

  const handleSave = async () => {
    const oppTypes: string[] = [];
    if (oppJobs) oppTypes.push("job");
    if (oppSelf) oppTypes.push("self_employment");
    if (oppTraining) oppTypes.push("training");

    const normalizedSkills = activeSkillsDataset === NONE_VALUE ? "" : activeSkillsDataset;
    const normalizedLabor = activeLaborDataset === NONE_VALUE ? "" : activeLaborDataset;
    const normalizedRisk = activeRiskDataset === NONE_VALUE ? "" : activeRiskDataset;

    try {
      if (isDemo) {
        saveDemoConfig({
          country,
          language,
          datasets: {
            skillsTaxonomy: normalizedSkills,
            laborMarket: normalizedLabor,
            automationRisk: normalizedRisk,
          },
          opportunityTypes: oppTypes,
        });
      } else {
        await bulkSet.mutateAsync([
          { key: "active_country", value: country },
          { key: "active_language", value: language },
          { key: "active_skills_taxonomy_dataset_id", value: normalizedSkills },
          { key: "active_labor_market_dataset_id", value: normalizedLabor },
          { key: "active_automation_risk_dataset_id", value: normalizedRisk },
          { key: "active_opportunity_types", value: JSON.stringify(oppTypes) },
        ]);
      }
      toast.success("Configuration saved");
    } catch (err: any) {
      toast.error(err.message || "Failed to save");
    }
  };

  if (!isAdmin) {
    return (
      <div className="max-w-lg mx-auto text-center py-16 space-y-4">
        <AlertTriangle className="h-12 w-12 text-amber-400 mx-auto" />
        <h2 className="text-xl font-semibold text-slate-900">Admin Access Required</h2>
        <p className="text-slate-600">System configuration is restricted to administrators.</p>
      </div>
    );
  }

  if (isLoading && !isDemo) {
    return (
      <div className="max-w-3xl mx-auto space-y-4">
        <Skeleton className="h-8 w-48" />
        <Skeleton className="h-64 w-full" />
      </div>
    );
  }

  const datasetOptions: { value: string; label: string }[] = datasets?.map((ds: Dataset) => ({ value: String(ds.id), label: `${ds.name} (${ds.type})` })) ?? [];

  return (
    <div className="max-w-3xl mx-auto space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">System Configuration</h1>
        <p className="text-sm text-slate-600 mt-1">
          Configure country, language, active datasets, and opportunity types.
        </p>
      </div>

      {/* Localization */}
      <Card className="border-slate-200">
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Globe className="h-5 w-5 text-indigo-600" />
            Localization
          </CardTitle>
          <CardDescription>Set the default country and language for the platform.</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid sm:grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label className="flex items-center gap-1.5">
                <Globe className="h-3.5 w-3.5" />
                Default Country
              </Label>
              <Input
                placeholder="e.g. global, Kenya, India"
                value={country}
                onChange={(e) => setCountry(e.target.value)}
              />
            </div>
            <div className="space-y-2">
              <Label className="flex items-center gap-1.5">
                <Languages className="h-3.5 w-3.5" />
                Default Language
              </Label>
              <Select value={language} onValueChange={setLanguage}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="en">English</SelectItem>
                  <SelectItem value="es">Spanish</SelectItem>
                  <SelectItem value="fr">French</SelectItem>
                  <SelectItem value="pt">Portuguese</SelectItem>
                  <SelectItem value="sw">Swahili</SelectItem>
                  <SelectItem value="hi">Hindi</SelectItem>
                  <SelectItem value="ar">Arabic</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Dataset Selection */}
      <Card className="border-slate-200">
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Database className="h-5 w-5 text-sky-600" />
            Active Datasets
          </CardTitle>
          <CardDescription>Choose which datasets power each engine.</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid sm:grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label className="flex items-center gap-1.5">
                <Settings className="h-3.5 w-3.5" />
                Skills Taxonomy Dataset
              </Label>
              <Select value={activeSkillsDataset} onValueChange={setActiveSkillsDataset}>
                <SelectTrigger>
                  <SelectValue placeholder="Select dataset" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value={NONE_VALUE}>None</SelectItem>
                  {datasetOptions.map((opt) => (
                    <SelectItem key={opt.value} value={opt.value}>
                      {opt.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <Label className="flex items-center gap-1.5">
                <Briefcase className="h-3.5 w-3.5" />
                Labor Market Dataset
              </Label>
              <Select value={activeLaborDataset} onValueChange={setActiveLaborDataset}>
                <SelectTrigger>
                  <SelectValue placeholder="Select dataset" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value={NONE_VALUE}>None</SelectItem>
                  {datasetOptions.map((opt) => (
                    <SelectItem key={opt.value} value={opt.value}>
                      {opt.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <Label className="flex items-center gap-1.5">
                <AlertTriangle className="h-3.5 w-3.5" />
                Automation Risk Dataset
              </Label>
              <Select value={activeRiskDataset} onValueChange={setActiveRiskDataset}>
                <SelectTrigger>
                  <SelectValue placeholder="Select dataset" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value={NONE_VALUE}>None</SelectItem>
                  {datasetOptions.map((opt) => (
                    <SelectItem key={opt.value} value={opt.value}>
                      {opt.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Opportunity Types */}
      <Card className="border-slate-200">
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Briefcase className="h-5 w-5 text-amber-600" />
            Opportunity Types
          </CardTitle>
          <CardDescription>Which types of opportunities should be shown to users?</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="flex items-center justify-between p-3 rounded-lg border border-slate-200">
            <div className="flex items-center gap-3">
              <Briefcase className="h-5 w-5 text-indigo-600" />
              <div>
                <p className="font-medium text-slate-900">Jobs</p>
                <p className="text-xs text-slate-500">Formal employment opportunities</p>
              </div>
            </div>
            <Switch checked={oppJobs} onCheckedChange={setOppJobs} />
          </div>
          <div className="flex items-center justify-between p-3 rounded-lg border border-slate-200">
            <div className="flex items-center gap-3">
              <Wrench className="h-5 w-5 text-sky-600" />
              <div>
                <p className="font-medium text-slate-900">Self-Employment</p>
                <p className="text-xs text-slate-500">Entrepreneurship and gig work</p>
              </div>
            </div>
            <Switch checked={oppSelf} onCheckedChange={setOppSelf} />
          </div>
          <div className="flex items-center justify-between p-3 rounded-lg border border-slate-200">
            <div className="flex items-center gap-3">
              <GraduationCap className="h-5 w-5 text-emerald-600" />
              <div>
                <p className="font-medium text-slate-900">Training</p>
                <p className="text-xs text-slate-500">Skills development programs</p>
              </div>
            </div>
            <Switch checked={oppTraining} onCheckedChange={setOppTraining} />
          </div>
        </CardContent>
      </Card>

      {/* Current Config Summary */}
      <Card className="border-slate-200">
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <CheckCircle2 className="h-5 w-5 text-emerald-600" />
            Current Configuration
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-2">
          <div className="grid sm:grid-cols-2 gap-2 text-sm">
            <div className="flex justify-between p-2 rounded bg-slate-50">
              <span className="text-slate-500">Country</span>
              <span className="font-medium text-slate-900">{config?.country ?? "global"}</span>
            </div>
            <div className="flex justify-between p-2 rounded bg-slate-50">
              <span className="text-slate-500">Language</span>
              <span className="font-medium text-slate-900">{config?.language ?? "en"}</span>
            </div>
            <div className="flex justify-between p-2 rounded bg-slate-50">
              <span className="text-slate-500">Skills Dataset</span>
              <span className="font-medium text-slate-900">{config?.datasets?.skillsTaxonomy || "None"}</span>
            </div>
            <div className="flex justify-between p-2 rounded bg-slate-50">
              <span className="text-slate-500">Labor Dataset</span>
              <span className="font-medium text-slate-900">{config?.datasets?.laborMarket || "None"}</span>
            </div>
            <div className="flex justify-between p-2 rounded bg-slate-50 sm:col-span-2">
              <span className="text-slate-500">Opportunity Types</span>
              <div className="flex gap-1">
                {(config?.opportunityTypes as string[] | undefined)?.map((t: string) => (
                  <Badge key={t} variant="secondary" className="text-xs capitalize">{t.replace("_", " ")}</Badge>
                )) ?? <span className="text-slate-400">Not set</span>}
              </div>
            </div>
          </div>
        </CardContent>
      </Card>

      <div className="flex justify-end">
        <Button
          onClick={handleSave}
          disabled={bulkSet.isPending}
          className="bg-indigo-600 hover:bg-indigo-700 gap-2 px-6"
        >
          {bulkSet.isPending ? <Loader2 className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />}
          Save Configuration
        </Button>
      </div>
    </div>
  );
}

