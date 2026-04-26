import { useMemo, useState } from "react";
import { toast } from "sonner";
import { useNavigate } from "react-router";
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import {
  AlertTriangle,
  ArrowRight,
  BarChart3,
  Briefcase,
  Download,
  Globe,
  GraduationCap,
  Loader2,
  Users,
  Wallet,
} from "lucide-react";

import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { Skeleton } from "@/components/ui/skeleton";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useAuth } from "@/hooks/useAuth";
import { trpc } from "@/providers/trpc";

type CountryOption = {
  value: string;
  label: string;
  region: string;
};

type CountryProfileResponse = {
  source: string;
  country: {
    name: string;
    officialName: string;
    iso2: string;
    iso3: string;
    region: string;
    subregion: string;
    population: number;
    capital: string | null;
    languages: string[];
    currencies: string[];
    flag: string | null;
    mapUrl: string | null;
  } | null;
};

type WorldBankIndicators = {
  source: string[];
  countryCode: string;
  year: string;
  laborMarket: {
    unemployment: number | null;
    informalEmployment: number | null;
    wageSalaried: number | null;
  };
  education: {
    secondaryEnrollment: number | null;
    tertiaryEnrollment: number | null;
    youthLiteracy: number | null;
  };
  economic: {
    gdpPerCapita: number | null;
    gdpGrowth: number | null;
    povertyRate: number | null;
  };
};

type EducationSignalRow = {
  country: string;
  year: number;
  noEducation: number;
  primary: number;
  secondary: number;
  tertiary: number;
};

type LaborSignalRow = {
  country: string;
  sector: string;
  employmentShare: number;
  avgWageUSD: number;
  growthRate: number;
  formalityRate: number;
};

const COUNTRIES: CountryOption[] = [
  { value: "kenya", label: "Kenya", region: "Sub-Saharan Africa" },
  { value: "india", label: "India", region: "South Asia" },
  { value: "nigeria", label: "Nigeria", region: "Sub-Saharan Africa" },
  { value: "brazil", label: "Brazil", region: "Latin America" },
  { value: "ghana", label: "Ghana", region: "Sub-Saharan Africa" },
];

function formatPercent(value: number | null | undefined) {
  if (value === null || value === undefined || Number.isNaN(value)) return "—";
  return `${value.toFixed(1)}%`;
}

function formatMoney(value: number | null | undefined) {
  if (value === null || value === undefined || Number.isNaN(value)) return "—";
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
    maximumFractionDigits: 0,
    notation: value >= 100000 ? "compact" : "standard",
  }).format(value);
}


function MetricCard({
  title,
  value,
  hint,
  icon: Icon,
  tone,
  progressValue,
}: {
  title: string;
  value: string;
  hint: string;
  icon: typeof Users;
  tone: string;
  progressValue?: number | null;
}) {
  return (
    <Card className="border-slate-200">
      <CardContent className="p-4 space-y-3">
        <div className="flex items-center gap-3">
          <div className={`h-11 w-11 rounded-xl ${tone} flex items-center justify-center`}>
            <Icon className="h-5 w-5" />
          </div>
          <div className="min-w-0">
            <p className="text-xs uppercase tracking-[0.14em] text-slate-500">{title}</p>
            <p className="text-2xl font-bold text-slate-900">{value}</p>
          </div>
        </div>
        <p className="text-xs text-slate-500">{hint}</p>
        {typeof progressValue === "number" ? <Progress value={progressValue} className="h-1.5" /> : null}
      </CardContent>
    </Card>
  );
}

export default function PolicymakerDashboard() {
  const navigate = useNavigate();
  const { user, isAuthenticated } = useAuth();
  const isAdmin = user?.role === "admin";
  const [selectedCountry, setSelectedCountry] = useState("kenya");
  const [isExporting, setIsExporting] = useState(false);

  const countryQuery = trpc.resources.countryProfile.useQuery(
    { country: selectedCountry },
    { enabled: isAdmin, retry: false },
  );
  const indicatorsQuery = trpc.worldbank.allIndicators.useQuery(
    { country: selectedCountry },
    { enabled: isAdmin, retry: false },
  );
  const educationQuery = trpc.resources.educationSignals.useQuery(
    { country: selectedCountry },
    { enabled: isAdmin, retry: false },
  );
  const laborQuery = trpc.resources.laborSignals.useQuery(
    { country: selectedCountry },
    { enabled: isAdmin, retry: false },
  );

  const countryProfile = (countryQuery.data as CountryProfileResponse | undefined)?.country ?? null;
  const indicators = indicatorsQuery.data as WorldBankIndicators | undefined;
  const educationSignals = (educationQuery.data?.data ?? []) as EducationSignalRow[];
  const laborSignals = (laborQuery.data?.data ?? []) as LaborSignalRow[];

  const selectedCountryInfo = COUNTRIES.find((country) => country.value === selectedCountry);

  const dashboardSignals = useMemo(() => {
    const latestEducation = educationSignals.length > 0 ? educationSignals[educationSignals.length - 1] : null;
    const firstEducation = educationSignals.length > 0 ? educationSignals[0] : null;
    const bestGrowthSector = [...laborSignals].sort((left, right) => right.growthRate - left.growthRate)[0] ?? null;
    const mostFormalSector = [...laborSignals].sort((left, right) => right.formalityRate - left.formalityRate)[0] ?? null;

    return {
      latestEducation,
      firstEducation,
      bestGrowthSector,
      mostFormalSector,
    };
  }, [educationSignals, laborSignals]);

  const exportReport = () => {
    setIsExporting(true);

    try {
      const report = {
        generatedAt: new Date().toISOString(),
        country: selectedCountry,
        countryProfile,
        indicators,
        educationSignals,
        laborSignals,
      };

      const blob = new Blob([JSON.stringify(report, null, 2)], { type: "application/json" });
      const url = URL.createObjectURL(blob);
      const anchor = document.createElement("a");
      anchor.href = url;
      anchor.download = `unmapped-${selectedCountry}-policy-report.json`;
      anchor.click();
      URL.revokeObjectURL(url);

      toast.success("Policy report exported");
    } catch {
      toast.error("Export failed");
    } finally {
      setIsExporting(false);
    }
  };

  const handleRefresh = async () => {
    try {
      await Promise.all([
        countryQuery.refetch(),
        indicatorsQuery.refetch(),
        educationQuery.refetch(),
        laborQuery.refetch(),
      ]);
      toast.success("Live data refreshed");
    } catch {
      toast.error("Failed to refresh live data");
    }
  };

  if (!isAuthenticated) {
    return (
      <div className="max-w-lg mx-auto text-center py-16 space-y-4">
        <BarChart3 className="h-12 w-12 text-slate-300 mx-auto" />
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
        <p className="text-slate-600">The policymaker dashboard is restricted to administrators.</p>
      </div>
    );
  }

  const isLoading =
    countryQuery.isLoading || indicatorsQuery.isLoading || educationQuery.isLoading || laborQuery.isLoading;

  const signalCards = [
        {
          title: "GDP growth",
          value: formatPercent(indicators?.economic.gdpGrowth),
          hint: "Macroeconomic growth and labor demand momentum",
          icon: BarChart3,
          tone: "bg-fuchsia-50 text-fuchsia-700",
          progressValue: indicators?.economic.gdpGrowth,
        },
    {
      title: "Informal employment",
      value: formatPercent(indicators?.laborMarket.informalEmployment),
      hint: "Share of employment outside the formal sector",
      icon: Briefcase,
      tone: "bg-amber-50 text-amber-700",
      progressValue: indicators?.laborMarket.informalEmployment,
    },
    {
      title: "Secondary enrollment",
      value: formatPercent(indicators?.education.secondaryEnrollment),
      hint: "Education pipeline / labor market readiness",
      icon: GraduationCap,
      tone: "bg-emerald-50 text-emerald-700",
      progressValue: indicators?.education.secondaryEnrollment,
    },
    {
      title: "GDP per capita",
      value: formatMoney(indicators?.economic.gdpPerCapita),
      hint: "Purchasing power and market depth",
      icon: Wallet,
      tone: "bg-sky-50 text-sky-700",
    },
  ];

  const laborChartData = laborSignals.map((item) => ({
    sector: item.sector,
    employmentShare: item.employmentShare,
    avgWageUSD: item.avgWageUSD,
    formalityRate: item.formalityRate,
  }));

  const latestEducation = dashboardSignals.latestEducation;
  const firstEducation = dashboardSignals.firstEducation;
  const educationChange =
    latestEducation && firstEducation
      ? {
          secondary: latestEducation.secondary - firstEducation.secondary,
          tertiary: latestEducation.tertiary - firstEducation.tertiary,
          noEducation: latestEducation.noEducation - firstEducation.noEducation,
        }
      : null;

  return (
    <div className="max-w-6xl mx-auto space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Policymaker Dashboard</h1>
          <p className="text-sm text-slate-600 mt-1">
            Live labor-market, education, and macro signals powered by the configured country context.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Select value={selectedCountry} onValueChange={setSelectedCountry}>
            <SelectTrigger className="w-[180px]">
              <SelectValue placeholder="Select country" />
            </SelectTrigger>
            <SelectContent>
              {COUNTRIES.map((country) => (
                <SelectItem key={country.value} value={country.value}>
                  {country.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>

          <Button variant="outline" onClick={handleRefresh} className="gap-2">
            <Loader2 className="h-4 w-4" />
            Refresh
          </Button>

          <Button
            variant="outline"
            onClick={exportReport}
            disabled={isExporting}
            className="gap-2"
          >
            {isExporting ? <Loader2 className="h-4 w-4 animate-spin" /> : <Download className="h-4 w-4" />}
            Export
          </Button>
        </div>
      </div>

      <Card className="border-indigo-200 bg-indigo-50/50">
        <CardContent className="p-4">
          <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-center gap-2">
              <Globe className="h-4 w-4 text-indigo-600" />
              <span className="font-semibold text-indigo-900">
                {countryProfile?.name ?? selectedCountryInfo?.label ?? selectedCountry}
              </span>
              <Badge variant="outline" className="text-xs">
                {selectedCountryInfo?.region ?? countryProfile?.region ?? "Global"}
              </Badge>
              {countryProfile?.capital ? (
                <Badge variant="secondary" className="text-xs">
                  Capital: {countryProfile.capital}
                </Badge>
              ) : null}
            </div>

            <div className="text-xs text-slate-500">
              Source stack: {countryQuery.data?.source ?? "REST Countries"} • {indicators?.source.join(", ") ?? "World Bank"}
            </div>
          </div>

          {countryProfile?.languages?.length ? (
            <p className="mt-2 text-sm text-slate-600">
              Languages: {countryProfile.languages.slice(0, 3).join(", ")}
            </p>
          ) : null}
        </CardContent>
      </Card>

      {isLoading ? (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {Array.from({ length: 4 }).map((_, index) => (
            <Skeleton key={index} className="h-28 w-full" />
          ))}
        </div>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {signalCards.map((card) => (
            <MetricCard key={card.title} {...card} />
          ))}
        </div>
      )}

      <div className="grid gap-4 sm:grid-cols-3">
        <MetricCard
          title="Poverty rate"
          value={formatPercent(indicators?.economic.povertyRate)}
          hint="World Bank extreme poverty proxy"
          icon={AlertTriangle}
          tone="bg-rose-50 text-rose-700"
          progressValue={indicators?.economic.povertyRate}
        />
        <MetricCard
          title="Tertiary enrollment"
          value={formatPercent(indicators?.education.tertiaryEnrollment)}
          hint="Advanced education pipeline for formal and technical roles"
          icon={GraduationCap}
          tone="bg-fuchsia-50 text-fuchsia-700"
          progressValue={indicators?.education.tertiaryEnrollment}
        />
        <MetricCard
          title="Wage salaried"
          value={formatPercent(indicators?.laborMarket.wageSalaried)}
          hint="Share of salaried work in the labor market"
          icon={Briefcase}
          tone="bg-cyan-50 text-cyan-700"
          progressValue={indicators?.laborMarket.wageSalaried}
        />
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <Card className="border-slate-200">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <BarChart3 className="h-5 w-5 text-indigo-600" />
              Sector Employment and Wage Structure
            </CardTitle>
            <CardDescription>Live country data derived from World Bank indicators.</CardDescription>
          </CardHeader>
          <CardContent>
            {laborChartData.length > 0 ? (
              <div className="h-[300px]">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={laborChartData} margin={{ top: 10, right: 20, left: 0, bottom: 5 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                    <XAxis dataKey="sector" stroke="#64748b" fontSize={12} />
                    <YAxis stroke="#64748b" fontSize={12} />
                    <Tooltip
                      contentStyle={{
                        backgroundColor: "#fff",
                        border: "1px solid #e2e8f0",
                        borderRadius: "8px",
                      }}
                      formatter={(value: number | string, name: string) => {
                        if (name === "employmentShare" || name === "formalityRate") {
                          return [`${Number(value).toFixed(1)}%`, name];
                        }
                        if (name === "avgWageUSD") {
                          return [formatMoney(Number(value)), name];
                        }
                        return [value, name];
                      }}
                    />
                    <Bar dataKey="employmentShare" fill="#6366f1" radius={[4, 4, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            ) : (
              <p className="text-sm text-slate-500">No sector data available for this country.</p>
            )}
          </CardContent>
        </Card>

        <Card className="border-slate-200">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <GraduationCap className="h-5 w-5 text-emerald-600" />
              Education Projection Snapshot
            </CardTitle>
            <CardDescription>Observed trends from the configured education signals source.</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            {latestEducation ? (
              <>
                <div className="rounded-xl border border-emerald-100 bg-emerald-50/60 p-4">
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-xs uppercase tracking-[0.14em] text-emerald-700">Latest year</p>
                      <p className="text-lg font-semibold text-emerald-950">{latestEducation.year}</p>
                    </div>
                    {educationChange ? (
                      <Badge variant="outline" className="text-xs border-emerald-200 text-emerald-700">
                        Secondary {educationChange.secondary >= 0 ? "+" : ""}
                        {educationChange.secondary.toFixed(1)} pts since first sample
                      </Badge>
                    ) : null}
                  </div>
                </div>

                <div className="space-y-2">
                  <div className="flex items-center justify-between text-sm">
                    <span className="text-slate-600">No education</span>
                    <span className="font-medium text-slate-900">{formatPercent(latestEducation.noEducation)}</span>
                  </div>
                  <Progress value={latestEducation.noEducation} className="h-2" />
                  <div className="flex items-center justify-between text-sm">
                    <span className="text-slate-600">Secondary</span>
                    <span className="font-medium text-slate-900">{formatPercent(latestEducation.secondary)}</span>
                  </div>
                  <Progress value={latestEducation.secondary} className="h-2" />
                  <div className="flex items-center justify-between text-sm">
                    <span className="text-slate-600">Tertiary</span>
                    <span className="font-medium text-slate-900">{formatPercent(latestEducation.tertiary)}</span>
                  </div>
                  <Progress value={latestEducation.tertiary} className="h-2" />
                </div>

                <div className="rounded-xl border border-slate-200 bg-white p-4 text-sm text-slate-600">
                  <p className="font-medium text-slate-900">Interpretation</p>
                  <p className="mt-1">
                    {educationChange?.secondary && educationChange.secondary > 0
                      ? "Secondary attainment is rising, which expands the pool of candidates for mid-skill formal work."
                      : "Education attainment is still uneven, so pathways that value demonstrated skills remain important."}
                  </p>
                </div>
              </>
            ) : (
              <p className="text-sm text-slate-500">No education signals available for this country.</p>
            )}
          </CardContent>
        </Card>
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <Card className="border-slate-200">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Briefcase className="h-5 w-5 text-sky-600" />
              Labor Market Signals
            </CardTitle>
            <CardDescription>Real sector signals for wage, growth, and formality.</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            {laborSignals.length > 0 ? (
              laborSignals.map((sector) => (
                <div key={sector.sector} className="rounded-lg border border-slate-200 bg-white p-3 space-y-2">
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="font-medium text-slate-900">{sector.sector}</p>
                      <p className="text-xs text-slate-500">Avg wage {formatMoney(sector.avgWageUSD)}</p>
                    </div>
                    <Badge
                      variant="outline"
                      className={
                        sector.growthRate >= 0
                          ? "text-emerald-700 border-emerald-200 bg-emerald-50"
                          : "text-red-700 border-red-200 bg-red-50"
                      }
                    >
                      {sector.growthRate >= 0 ? "+" : ""}
                      {sector.growthRate.toFixed(1)}% growth
                    </Badge>
                  </div>

                  <div className="grid gap-2 text-xs text-slate-500 sm:grid-cols-2">
                    <span>Employment share: {formatPercent(sector.employmentShare)}</span>
                    <span>Formality rate: {formatPercent(sector.formalityRate)}</span>
                  </div>
                  <Progress value={sector.employmentShare} className="h-2" />
                </div>
              ))
            ) : (
              <p className="text-sm text-slate-500">No labor market signals available for this country.</p>
            )}
          </CardContent>
        </Card>

        <Card className="border-slate-200">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <ArrowRight className="h-5 w-5 text-indigo-600" />
              Policy Interpretation
            </CardTitle>
            <CardDescription>Honest, evidence-backed signals surfaced for planning.</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="rounded-xl border border-slate-200 bg-slate-50 p-4 space-y-2">
              <p className="text-sm font-semibold text-slate-900">What the current data says</p>
              <ul className="space-y-2 text-sm text-slate-600">
                <li>
                  • Informality is{" "}
                  {typeof indicators?.laborMarket.informalEmployment === "number" &&
                  indicators.laborMarket.informalEmployment >= 50
                    ? "a dominant labor-market feature"
                    : "present but less dominant than in many LMIC contexts"}.
                </li>
                <li>
                  • Youth unemployment is{" "}
                  {typeof indicators?.laborMarket.unemployment === "number" && indicators.laborMarket.unemployment >= 10
                    ? "high enough to require active matching and training pathways"
                    : "relatively contained, but still worth monitoring"}.
                </li>
                <li>
                  • The strongest growth opportunity is{" "}
                  {dashboardSignals.bestGrowthSector?.sector ?? "unavailable"}.
                </li>
                <li>
                  • The most formalized sector is{" "}
                  {dashboardSignals.mostFormalSector?.sector ?? "unavailable"}.
                </li>
              </ul>
            </div>

            <div className="rounded-xl border border-indigo-100 bg-indigo-50/60 p-4 space-y-2">
              <p className="text-sm font-semibold text-indigo-950">Reconfiguration check</p>
              <p className="text-sm text-indigo-900">
                Switch the country selector to re-run the same infrastructure against a different local labor market,
                without changing the application code.
              </p>
            </div>

            <Button onClick={() => navigate("/api-docs")} variant="outline" className="w-full gap-2">
              View integration details
              <ArrowRight className="h-4 w-4" />
            </Button>
          </CardContent>
        </Card>
      </div>

      <Card className="border-slate-200">
        <CardHeader>
          <CardTitle className="text-sm">Data sources used on this page</CardTitle>
        </CardHeader>
        <CardContent className="flex flex-wrap gap-2 text-xs text-slate-500">
          <Badge variant="outline">REST Countries</Badge>
          <Badge variant="outline">World Bank Open Data</Badge>
          <Badge variant="outline">ILO ILOSTAT</Badge>
          <Badge variant="outline">World Bank WDI</Badge>
          <Badge variant="outline">UNESCO Institute for Statistics</Badge>
        </CardContent>
      </Card>
    </div>
  );
}
