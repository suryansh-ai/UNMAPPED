import { useNavigate } from "react-router";
import { toast } from "sonner";
import jsPDF from "jspdf";
import autoTable from "jspdf-autotable";
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
} from "recharts";
import {
  Users,
  Database,
  Shield,
  Briefcase,
  TrendingUp,
  AlertTriangle,
  CheckCircle2,
  ArrowRight,
  Loader2,
  Brain,
  Activity,
  Globe,
  Download,
  FileJson,
} from "lucide-react";

import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { Progress } from "@/components/ui/progress";
import { useAuth } from "@/hooks/useAuth";
import { getDemoAdminDashboard } from "@/lib/demo-data";
import { trpc } from "@/providers/trpc";

type DashboardCounts = {
  users: number;
  profiles: number;
  datasets: number;
  opportunities: number;
  riskAssessments: number;
};

type DashboardData = {
  counts: DashboardCounts;
  datasetTypes: Array<{ type: string; count: number }>;
  activeDatasets: Array<{
    id: number;
    name: string;
    type: string;
    status?: string;
    rowCount?: number;
    country?: string | null;
    isActive?: boolean;
  }>;
  recentProfiles: Array<{
    id: number;
    profileVersion: number;
    country?: string | null;
    region?: string | null;
    language: string;
    educationLevel?: string | null;
    yearsExperience: number;
    rawSkillsInput: string;
  }>;
};

type SkillGapsData = {
  topSkills: Array<{ rawSkill: string; count: number }>;
  riskDistribution: Array<{ riskLevel: string; count: number }>;
};

type DemandTrendsData = {
  bySector: Array<{ sector: string | null; count: number }>;
  byType: Array<{ type: string | null; count: number }>;
};

type DatasetHealthData = Array<{
  id: number;
  name: string;
  type: string;
  status: string;
  totalRows: number;
  invalidRows: number;
  isActive?: boolean;
}>;

const EMPTY_SKILL_GAPS: SkillGapsData = {
  topSkills: [],
  riskDistribution: [],
};

const EMPTY_DEMAND_TRENDS: DemandTrendsData = {
  bySector: [],
  byType: [],
};

function getTableStartY(doc: jsPDF) {
  const lastAutoTable = (doc as unknown as { lastAutoTable?: { finalY?: number } }).lastAutoTable;
  return (lastAutoTable?.finalY ?? 45) + 15;
}

function formatTypeLabel(value: string | null | undefined) {
  return value ? value.replaceAll("_", " ") : "Unspecified";
}

function normalizeDashboard(
  input?: unknown,
): DashboardData {
  const source = input as {
    counts?: Partial<DashboardCounts>;
    datasetTypes?: Array<{ type: string; count: number }>;
    activeDatasets?: Array<{
      id: number;
      name: string;
      type: string;
      status?: string | null;
      rowCount?: number | null;
      country?: string | null;
      isActive?: boolean | null;
    }>;
    recentProfiles?: Array<{
      id: number;
      profileVersion?: number | null;
      country?: string | null;
      region?: string | null;
      language?: string | null;
      educationLevel?: string | null;
      yearsExperience?: number | null;
      rawSkillsInput?: string | null;
    }>;
  } | null | undefined;

  const activeDatasets: DashboardData["activeDatasets"] = (source?.activeDatasets ?? []).map(
    (dataset) => ({
      id: dataset.id,
      name: dataset.name,
      type: dataset.type,
      status: dataset.status ?? undefined,
      rowCount: dataset.rowCount ?? undefined,
      country: dataset.country ?? undefined,
      isActive: dataset.isActive ?? undefined,
    }),
  );

  const recentProfiles: DashboardData["recentProfiles"] = (source?.recentProfiles ?? []).map(
    (profile) => ({
      id: profile.id,
      profileVersion: profile.profileVersion ?? 0,
      country: profile.country ?? undefined,
      region: profile.region ?? undefined,
      language: profile.language ?? "en",
      educationLevel: profile.educationLevel ?? undefined,
      yearsExperience: profile.yearsExperience ?? 0,
      rawSkillsInput: profile.rawSkillsInput ?? "",
    }),
  );

  return {
    counts: {
      users: source?.counts?.users ?? 0,
      profiles: source?.counts?.profiles ?? 0,
      datasets: source?.counts?.datasets ?? 0,
      opportunities: source?.counts?.opportunities ?? 0,
      riskAssessments: source?.counts?.riskAssessments ?? 0,
    },
    datasetTypes: source?.datasetTypes ?? [],
    activeDatasets,
    recentProfiles,
  };
}

function normalizeDatasetHealth(
  input?: unknown,
): DatasetHealthData {
  const source = (input ?? []) as Array<{
    id: number;
    name: string;
    type: string;
    status?: string | null;
    totalRows?: number | null;
    invalidRows?: number | null;
    isActive?: boolean | null;
  }>;

  return source.map((dataset) => ({
    id: dataset.id,
    name: dataset.name,
    type: dataset.type,
    status: dataset.status ?? "unknown",
    totalRows: dataset.totalRows ?? 0,
    invalidRows: dataset.invalidRows ?? 0,
    isActive: dataset.isActive ?? undefined,
  }));
}

export default function AdminDashboard() {
  const navigate = useNavigate();
  const { user, isAuthenticated, isDemo } = useAuth();
  const isAdmin = user?.role === "admin";
  const utils = trpc.useUtils();

  const dashboardQuery = trpc.admin.dashboard.useQuery(undefined, {
    enabled: isAdmin && !isDemo,
    retry: false,
  });
  const skillGapsQuery = trpc.admin.skillGaps.useQuery(undefined, {
    enabled: isAdmin && !isDemo,
    retry: false,
  });
  const demandTrendsQuery = trpc.admin.demandTrends.useQuery(undefined, {
    enabled: isAdmin && !isDemo,
    retry: false,
  });
  const datasetHealthQuery = trpc.admin.datasetHealth.useQuery(undefined, {
    enabled: isAdmin && !isDemo,
    retry: false,
  });

  const seedMutation = trpc.admin.seedData.useMutation({
    retry: false,
    onSuccess: async () => {
      await Promise.all([
        utils.admin.dashboard.invalidate(),
        utils.admin.skillGaps.invalidate(),
        utils.admin.demandTrends.invalidate(),
        utils.admin.datasetHealth.invalidate(),
      ]);
      toast.success("Demo data seeded successfully");
    },
  });

  const demoDashboard = isDemo ? getDemoAdminDashboard() : null;

  const dashboard = normalizeDashboard(
    isDemo ? demoDashboard?.dashboard : dashboardQuery.data,
  );

  const skillGaps: SkillGapsData = isDemo
    ? (demoDashboard?.skillGaps as SkillGapsData) ?? EMPTY_SKILL_GAPS
    : skillGapsQuery.data ?? EMPTY_SKILL_GAPS;

  const demandTrends: DemandTrendsData = isDemo
    ? (demoDashboard?.demandTrends as DemandTrendsData) ?? EMPTY_DEMAND_TRENDS
    : demandTrendsQuery.data ?? EMPTY_DEMAND_TRENDS;

  const datasetHealth = normalizeDatasetHealth(
    isDemo ? demoDashboard?.datasetHealth : datasetHealthQuery.data,
  );

  const isLoading =
    !isDemo &&
    (dashboardQuery.isLoading ||
      skillGapsQuery.isLoading ||
      demandTrendsQuery.isLoading ||
      datasetHealthQuery.isLoading);

  const exportToPDF = () => {
    const doc = new jsPDF();

    doc.setFontSize(18);
    doc.text("UNMAPPED Admin Dashboard Report", 14, 20);

    doc.setFontSize(10);
    doc.text(`Generated: ${new Date().toLocaleString()}`, 14, 28);

    doc.setFontSize(12);
    doc.text("System Overview", 14, 40);

    const statsData = [
      ["Users", String(dashboard.counts.users)],
      ["Profiles", String(dashboard.counts.profiles)],
      ["Datasets", String(dashboard.counts.datasets)],
      ["Opportunities", String(dashboard.counts.opportunities)],
      ["Risk Assessments", String(dashboard.counts.riskAssessments)],
    ];

    autoTable(doc, {
      startY: 45,
      head: [["Metric", "Count"]],
      body: statsData,
      theme: "striped",
      headStyles: { fillColor: [99, 102, 241] },
    });

    if (skillGaps.riskDistribution.length > 0) {
      const riskData = skillGaps.riskDistribution.map((item) => [
        item.riskLevel,
        String(item.count),
      ]);

      autoTable(doc, {
        startY: getTableStartY(doc),
        head: [["Risk Level", "Count"]],
        body: riskData,
        theme: "striped",
        headStyles: { fillColor: [99, 102, 241] },
      });
    }

    if (datasetHealth.length > 0) {
      const healthData = datasetHealth.map((ds) => [
        ds.name,
        ds.type,
        ds.status,
        String(ds.totalRows),
        String(ds.invalidRows),
      ]);

      autoTable(doc, {
        startY: getTableStartY(doc),
        head: [["Name", "Type", "Status", "Rows", "Invalid"]],
        body: healthData,
        theme: "striped",
        headStyles: { fillColor: [99, 102, 241] },
      });
    }

    doc.save("unmapped-dashboard-report.pdf");
    toast.success("PDF report exported successfully");
  };

  const exportToJSON = () => {
    const reportData = {
      generatedAt: new Date().toISOString(),
      dashboard,
      skillGaps,
      demandTrends,
      datasetHealth,
    };

    const blob = new Blob([JSON.stringify(reportData, null, 2)], {
      type: "application/json",
    });
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement("a");
    anchor.href = url;
    anchor.download = "unmapped-dashboard-report.json";
    anchor.click();
    URL.revokeObjectURL(url);

    toast.success("JSON report exported successfully");
  };

  const handleSeed = async () => {
    try {
      if (isDemo) {
        toast.success("Demo mode is already pre-seeded with sample data");
        return;
      }

      await seedMutation.mutateAsync();
    } catch (error) {
      toast.error(
        error instanceof Error ? error.message : "Failed to seed data",
      );
    }
  };

  if (!isAuthenticated) {
    return (
      <div className="max-w-lg mx-auto text-center py-16 space-y-4">
        <Shield className="h-12 w-12 text-slate-300 mx-auto" />
        <h2 className="text-xl font-semibold text-slate-900">Admin Access Required</h2>
        <p className="text-slate-600">Please sign in with admin privileges.</p>
        <Button onClick={() => navigate("/login")} className="bg-indigo-600 hover:bg-indigo-700">
          Sign In
        </Button>
      </div>
    );
  }

  if (!isAdmin) {
    return (
      <div className="max-w-lg mx-auto text-center py-16 space-y-4">
        <AlertTriangle className="h-12 w-12 text-amber-400 mx-auto" />
        <h2 className="text-xl font-semibold text-slate-900">Access Denied</h2>
        <p className="text-slate-600">You need admin permissions to view this dashboard.</p>
      </div>
    );
  }

  return (
    <div className="max-w-6xl mx-auto space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Admin Dashboard</h1>
          <p className="text-sm text-slate-600">System overview, insights, and dataset health.</p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button
            variant="outline"
            onClick={handleSeed}
            disabled={seedMutation.isPending}
            className="gap-2"
          >
            {seedMutation.isPending ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <Database className="h-4 w-4" />
            )}
            Seed Demo Data
          </Button>
          <Button onClick={() => navigate("/data-upload")} className="bg-indigo-600 hover:bg-indigo-700 gap-2">
            <ArrowRight className="h-4 w-4" />
            Data Management
          </Button>
        </div>
      </div>

      {isLoading ? (
        <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {Array.from({ length: 4 }).map((_, index) => (
            <Skeleton key={index} className="h-28 w-full" />
          ))}
        </div>
      ) : (
        <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {[
            { label: "Users", value: dashboard.counts.users, icon: Users, color: "bg-indigo-50 text-indigo-600" },
            { label: "Profiles", value: dashboard.counts.profiles, icon: Brain, color: "bg-emerald-50 text-emerald-600" },
            { label: "Datasets", value: dashboard.counts.datasets, icon: Database, color: "bg-sky-50 text-sky-600" },
            { label: "Opportunities", value: dashboard.counts.opportunities, icon: Briefcase, color: "bg-amber-50 text-amber-600" },
          ].map((stat) => (
            <Card key={stat.label} className="border-slate-200">
              <CardContent className="p-4 flex items-center gap-3">
                <div className={`h-12 w-12 rounded-xl ${stat.color} flex items-center justify-center`}>
                  <stat.icon className="h-6 w-6" />
                </div>
                <div>
                  <p className="text-2xl font-bold text-slate-900">{stat.value}</p>
                  <p className="text-xs text-slate-500">{stat.label}</p>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      <div className="flex gap-2">
        <Button variant="outline" onClick={exportToPDF} className="gap-2">
          <Download className="h-4 w-4" />
          Export PDF
        </Button>
        <Button variant="outline" onClick={exportToJSON} className="gap-2">
          <FileJson className="h-4 w-4" />
          Export JSON
        </Button>
      </div>

      <div className="grid lg:grid-cols-2 gap-4">
        <Card className="border-slate-200">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Activity className="h-5 w-5 text-indigo-600" />
              Risk Distribution
            </CardTitle>
            <CardDescription>Automation risk levels across all assessed profiles.</CardDescription>
          </CardHeader>
          <CardContent>
            {skillGaps.riskDistribution.length > 0 ? (
              <div className="h-[250px]">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart
                    data={skillGaps.riskDistribution.map((item) => ({
                      name: item.riskLevel,
                      count: item.count,
                    }))}
                    layout="vertical"
                    margin={{ top: 5, right: 30, left: 80, bottom: 5 }}
                  >
                    <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                    <XAxis type="number" stroke="#64748b" fontSize={12} />
                    <YAxis type="category" dataKey="name" stroke="#64748b" fontSize={12} />
                    <Tooltip
                      contentStyle={{
                        backgroundColor: "#fff",
                        border: "1px solid #e2e8f0",
                        borderRadius: "8px",
                      }}
                    />
                    <Bar dataKey="count" fill="#6366f1" radius={[0, 4, 4, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            ) : (
              <p className="text-sm text-slate-500 text-center py-8">No risk assessments yet.</p>
            )}
          </CardContent>
        </Card>

        <Card className="border-slate-200">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Brain className="h-5 w-5 text-emerald-600" />
              Top Extracted Skills
            </CardTitle>
            <CardDescription>Most commonly reported skills across users.</CardDescription>
          </CardHeader>
          <CardContent>
            {skillGaps.topSkills.length > 0 ? (
              <div className="h-[250px]">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart
                    data={skillGaps.topSkills.slice(0, 8).map((skill) => ({
                      name: skill.rawSkill.length > 15 ? `${skill.rawSkill.slice(0, 15)}...` : skill.rawSkill,
                      count: skill.count,
                    }))}
                    layout="vertical"
                    margin={{ top: 5, right: 30, left: 80, bottom: 5 }}
                  >
                    <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                    <XAxis type="number" stroke="#64748b" fontSize={12} />
                    <YAxis type="category" dataKey="name" stroke="#64748b" fontSize={12} />
                    <Tooltip
                      contentStyle={{
                        backgroundColor: "#fff",
                        border: "1px solid #e2e8f0",
                        borderRadius: "8px",
                      }}
                    />
                    <Bar dataKey="count" fill="#10b981" radius={[0, 4, 4, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            ) : (
              <p className="text-sm text-slate-500 text-center py-8">No skills data yet.</p>
            )}
          </CardContent>
        </Card>
      </div>

      <Card className="border-slate-200">
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <TrendingUp className="h-5 w-5 text-sky-600" />
            Demand Trends
          </CardTitle>
          <CardDescription>Opportunity distribution by sector and type.</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="grid sm:grid-cols-2 gap-6">
            <div className="space-y-3">
              <h4 className="text-sm font-semibold text-slate-700">By Sector</h4>
              {demandTrends.bySector.length > 0 ? (
                demandTrends.bySector.map((item) => (
                  <div key={item.sector ?? "unspecified"} className="space-y-1">
                    <div className="flex items-center justify-between text-sm">
                      <span className="text-slate-600">{formatTypeLabel(item.sector)}</span>
                      <span className="font-medium text-slate-900">{item.count}</span>
                    </div>
                    <Progress
                      value={item.count}
                      max={Math.max(...demandTrends.bySector.map((sector) => sector.count))}
                      className="h-1.5"
                    />
                  </div>
                ))
              ) : (
                <p className="text-sm text-slate-500">No sector data.</p>
              )}
            </div>
            <div className="space-y-3">
              <h4 className="text-sm font-semibold text-slate-700">By Type</h4>
              {demandTrends.byType.length > 0 ? (
                demandTrends.byType.map((item) => (
                  <div
                    key={item.type ?? "unspecified"}
                    className="flex items-center justify-between p-2 rounded-lg border border-slate-100"
                  >
                    <span className="text-sm text-slate-700 capitalize">{formatTypeLabel(item.type)}</span>
                    <Badge variant="secondary" className="text-xs">
                      {item.count}
                    </Badge>
                  </div>
                ))
              ) : (
                <p className="text-sm text-slate-500">No type data.</p>
              )}
            </div>
          </div>
        </CardContent>
      </Card>

      <Card className="border-slate-200">
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Database className="h-5 w-5 text-amber-600" />
            Dataset Health
          </CardTitle>
          <CardDescription>Status and validation of all uploaded datasets.</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-slate-200">
                  <th className="text-left py-2 px-3 font-medium text-slate-500">Name</th>
                  <th className="text-left py-2 px-3 font-medium text-slate-500">Type</th>
                  <th className="text-left py-2 px-3 font-medium text-slate-500">Status</th>
                  <th className="text-left py-2 px-3 font-medium text-slate-500">Rows</th>
                  <th className="text-left py-2 px-3 font-medium text-slate-500">Invalid</th>
                  <th className="text-left py-2 px-3 font-medium text-slate-500">Active</th>
                </tr>
              </thead>
              <tbody>
                {datasetHealth.length > 0 ? (
                  datasetHealth.map((ds) => (
                    <tr key={ds.id} className="border-b border-slate-100 hover:bg-slate-50">
                      <td className="py-2 px-3 font-medium text-slate-700">{ds.name}</td>
                      <td className="py-2 px-3 text-slate-600 capitalize">{formatTypeLabel(ds.type)}</td>
                      <td className="py-2 px-3">
                        <Badge
                          variant="outline"
                          className={
                            ds.status === "active"
                              ? "text-emerald-700 border-emerald-200"
                              : ds.status === "error"
                              ? "text-red-700 border-red-200"
                              : "text-amber-700 border-amber-200"
                          }
                        >
                          {ds.status}
                        </Badge>
                      </td>
                      <td className="py-2 px-3 text-slate-600">{ds.totalRows}</td>
                      <td className="py-2 px-3">
                        {ds.invalidRows > 0 ? (
                          <span className="text-red-600 font-medium">{ds.invalidRows}</span>
                        ) : (
                          <CheckCircle2 className="h-4 w-4 text-emerald-500" />
                        )}
                      </td>
                      <td className="py-2 px-3">
                        {ds.isActive ? (
                          <CheckCircle2 className="h-4 w-4 text-emerald-500" />
                        ) : (
                          <span className="text-slate-400">—</span>
                        )}
                      </td>
                    </tr>
                  ))
                ) : (
                  <tr>
                    <td className="py-6 px-3 text-slate-500" colSpan={6}>
                      No datasets available yet.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </CardContent>
      </Card>

      {dashboard.activeDatasets.length > 0 && (
        <Card className="border-slate-200">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Globe className="h-5 w-5 text-indigo-600" />
              Currently Active Datasets
            </CardTitle>
          </CardHeader>
          <CardContent className="grid sm:grid-cols-2 lg:grid-cols-3 gap-3">
            {dashboard.activeDatasets.map((ds) => (
              <div key={ds.id} className="p-3 rounded-lg border border-slate-200 bg-slate-50">
                <p className="font-medium text-slate-900">{ds.name}</p>
                <p className="text-xs text-slate-500 capitalize">{formatTypeLabel(ds.type)}</p>
                <p className="text-xs text-slate-400 mt-1">
                  {ds.rowCount ?? 0} rows • {ds.country || "Global"}
                </p>
              </div>
            ))}
          </CardContent>
        </Card>
      )}

      {dashboard.recentProfiles.length > 0 && (
        <Card className="border-slate-200">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Users className="h-5 w-5 text-cyan-600" />
              Recent Profiles
            </CardTitle>
            <CardDescription>Latest profile submissions captured by the platform.</CardDescription>
          </CardHeader>
          <CardContent className="space-y-2">
            {dashboard.recentProfiles.slice(0, 5).map((profile) => (
              <div
                key={profile.id}
                className="flex items-center justify-between rounded-lg border border-slate-100 p-3"
              >
                <div>
                  <p className="font-medium text-slate-900">
                    {profile.country || "Global"} • {profile.language.toUpperCase()}
                  </p>
                  <p className="text-xs text-slate-500">
                    {profile.educationLevel || "No education level"} • {profile.yearsExperience} years experience
                  </p>
                </div>
                <Badge variant="secondary">v{profile.profileVersion}</Badge>
              </div>
            ))}
          </CardContent>
        </Card>
      )}
    </div>
  );
}
