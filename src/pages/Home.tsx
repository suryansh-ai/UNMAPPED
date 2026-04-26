import { useEffect } from "react";
import { useNavigate } from "react-router";
import {
  ArrowRight, Globe, Sparkles, Activity, Server,
  Code2, Braces, Cpu, Brain, Briefcase, Zap,
  Users, Radio, MapPin, Languages, Settings2,
  WifiOff, Smartphone, FileX, Shield,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { DASHBOARD_PATH } from "@/const";
import { useAuth } from "@/hooks/useAuth";
import { moduleCards, journeySteps, countryConfigs } from "./home/home-content";

export default function Home() {
  const navigate = useNavigate();
  const { user, isAuthenticated } = useAuth();
  const isAdmin = user?.role === "admin";

  useEffect(() => {
    if (isAuthenticated) {
      navigate(DASHBOARD_PATH, { replace: true });
    }
  }, [isAuthenticated, navigate]);

  const moduleIcons = [Brain, Shield, Briefcase];
  const journeyIcons = [Sparkles, Activity, Zap];

  return (
    <div className="mx-auto max-w-7xl space-y-7 px-4 pb-8 pt-4 sm:px-6">
      {/* HERO */}
      <section className="grid gap-6 lg:grid-cols-[1fr_1.35fr] lg:items-center">
        <div className="space-y-5">
          <div className="flex flex-wrap items-center gap-2">
            <Badge className="rounded-full px-3">
              <Sparkles className="h-3.5 w-3.5" />
              UNMAPPED Challenge 05 — 2025
            </Badge>
            <Badge variant="outline" className="rounded-full px-3 text-slate-500">
              <Globe className="mr-1 h-3 w-3" />
              The World Bank — Youth Summit
            </Badge>
          </div>
          <div className="space-y-3">
            <h1 className="text-3xl font-bold text-slate-900 sm:text-4xl">
              Closing the distance between real skills and economic opportunity
            </h1>
            <p className="max-w-md text-sm leading-relaxed text-slate-600 sm:text-base">
              600M+ young people in LMICs hold real skills that broken credentialing systems
              render economically invisible. UNMAPPED is an open, localizable infrastructure
              layer that turns plain-language work history into structured profiles, localized
              AI risk, and honest opportunity paths.
            </p>
          </div>
          <div className="flex flex-wrap gap-3">
            <Button onClick={() => navigate("/skills")}>Start your journey</Button>
            <Button variant="outline" onClick={() => navigate("/opportunities")}>
              Explore opportunities
            </Button>
          </div>
        </div>

        <Card className="relative overflow-hidden p-1">
          <div className="rounded-[20px] border border-indigo-100 bg-white p-4 shadow-[0_22px_40px_-34px_rgba(67,56,202,0.45)] sm:p-5">
            <div className="grid gap-4 sm:grid-cols-[170px_1fr]">
              <div className="space-y-3">
                <div>
                  <p className="text-[11px] uppercase tracking-[0.16em] text-slate-400">Skills Mapped</p>
                  <p className="text-2xl font-semibold text-indigo-700">600M+</p>
                </div>
                <div>
                  <p className="text-[11px] uppercase tracking-[0.16em] text-slate-400">Match Quality</p>
                  <p className="text-2xl font-semibold text-slate-900">Honest</p>
                </div>
                <div>
                  <p className="text-[11px] uppercase tracking-[0.16em] text-slate-400">Countries Active</p>
                  <p className="text-2xl font-semibold text-slate-900">4</p>
                </div>
              </div>

              <div className="space-y-3">
                <div className="rounded-2xl border border-slate-200 bg-slate-50 p-4">
                  <div className="mb-3 flex items-center justify-between">
                    <p className="text-sm font-medium text-slate-700">Opportunity Fit</p>
                    <span className="text-xs text-slate-400">Live</span>
                  </div>
                  <div className="flex h-32 items-end gap-2">
                    {[38, 52, 46, 58, 64].map((height, idx) => (
                      <div
                        key={idx}
                        className="flex-1 rounded-t-md bg-gradient-to-t from-indigo-700 to-indigo-300 transition-all duration-300 hover:translate-y-[-3px]"
                        style={{ height: `${height}%` }}
                      />
                    ))}
                  </div>
                </div>
                <div className="grid gap-3 sm:grid-cols-2">
                  <div className="rounded-xl border border-slate-200 bg-white px-3 py-2">
                    <p className="text-xs text-slate-500">Skill Confidence</p>
                    <p className="text-sm font-semibold text-slate-900">92%</p>
                  </div>
                  <div className="rounded-xl border border-slate-200 bg-white px-3 py-2">
                    <p className="text-xs text-slate-500">Risk Calibration</p>
                    <p className="text-sm font-semibold text-indigo-700">LMIC-adjusted</p>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </Card>
      </section>

      {/* MEET AMARA */}
      <section className="rounded-3xl border border-amber-200 bg-gradient-to-br from-amber-50 via-orange-50 to-white p-6 sm:p-8">
        <div className="flex items-center gap-2 mb-4">
          <Badge className="bg-amber-100 text-amber-800 border-amber-200">
            <Users className="mr-1 h-3 w-3" />
            Goals &amp; Motivation
          </Badge>
        </div>
        <div className="grid gap-6 lg:grid-cols-[1fr_1.2fr]">
          <div className="space-y-4">
            <h2 className="text-2xl font-bold text-slate-900">Meet Amara</h2>
            <p className="text-sm leading-relaxed text-slate-700">
              She is 22, lives outside Accra, and holds a secondary school certificate.
              She speaks three languages, has been running a phone repair business since she was 17,
              and taught herself basic coding from YouTube videos on a shared mobile connection.
            </p>
            <p className="text-sm leading-relaxed text-slate-700">
              By any reasonable measure, <strong>Amara has skills</strong>. But no employer in her city knows she exists.
              No training program has assessed what she already knows. No labor market system has a record of her.
            </p>
            <p className="text-sm leading-relaxed text-slate-700">
              To the formal economy, Amara is <strong>unmapped</strong>. She is not the exception — she is the rule.
            </p>
          </div>
          <Card className="rounded-2xl border-slate-200">
            <CardContent className="p-5 space-y-3">
              <p className="text-xs font-semibold uppercase tracking-[0.18em] text-slate-400">Amara&apos;s Profile</p>
              <div className="space-y-2">
                {[
                  ["Education", "Secondary school certificate"],
                  ["Languages", "Three languages"],
                  ["Experience", "Phone repair business since 17"],
                  ["Self-taught", "Basic coding from YouTube"],
                  ["Connection", "Shared mobile connection"],
                ].map(([label, value]) => (
                  <div key={label} className="flex justify-between rounded-lg border border-slate-100 bg-white px-3 py-2">
                    <span className="text-sm text-slate-500">{label}</span>
                    <span className="text-sm font-medium text-slate-900">{value}</span>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        </div>
      </section>

      {/* THREE FAILURES */}
      <section className="space-y-4">
        <div className="text-center space-y-2">
          <Badge variant="outline" className="text-slate-500">
            <Radio className="mr-1 h-3 w-3" />
            Three Failures. One Challenge.
          </Badge>
          <p className="text-sm text-slate-500 max-w-2xl mx-auto">
            No existing tool adequately addresses all three of these structural breakdowns at once.
          </p>
        </div>
        <div className="grid gap-4 md:grid-cols-3">
          {[
            {
              icon: FileX,
              title: "Broken Signals",
              text: "Education credentials don't translate into labor market signals. A secondary school certificate tells an employer almost nothing meaningful. Informal skills are invisible.",
            },
            {
              icon: Activity,
              title: "AI Disruption Without Readiness",
              text: "Automation is arriving unevenly. Jobs in routine and manual work — disproportionately held by young LMIC workers — face the highest disruption risk. Youth have no tools to understand or navigate this.",
            },
            {
              icon: MapPin,
              title: "No Matching Infrastructure",
              text: "Even where skills and jobs exist in the same place, the connective tissue is absent. Matching happens through informal networks that systematically exclude the most vulnerable youth.",
            },
          ].map((item) => {
            const Icon = item.icon;
            return (
              <Card key={item.title} className="group rounded-2xl border-l-4 border-l-indigo-500">
                <CardContent className="space-y-3 p-5">
                  <Icon className="h-4 w-4 text-indigo-700 transition-transform group-hover:scale-110" />
                  <p className="font-semibold text-slate-900">{item.title}</p>
                  <p className="text-sm text-slate-600">{item.text}</p>
                </CardContent>
              </Card>
            );
          })}
        </div>
      </section>

      {/* MODULES */}
      <section className="space-y-4">
        <div className="text-center space-y-2">
          <Badge variant="outline" className="text-slate-500">Build at least two of these three modules</Badge>
        </div>
        <div className="grid gap-4 md:grid-cols-3">
          {moduleCards.map((item, idx) => {
            const Icon = moduleIcons[idx];
            return (
              <Card key={item.title} className="group rounded-2xl">
                <CardContent className="space-y-3 p-5">
                  <div className="flex items-center gap-2">
                    <Icon className="h-4 w-4 text-indigo-700 transition-transform group-hover:scale-110" />
                    <span className="text-xs font-semibold uppercase tracking-wider text-slate-400">{item.eyebrow}</span>
                  </div>
                  <p className="font-semibold text-slate-900">{item.title}</p>
                  <p className="text-sm text-slate-600">{item.description}</p>
                  <ul className="space-y-1">
                    {item.bullets.map((bullet) => (
                      <li key={bullet} className="text-xs text-slate-500 flex items-center gap-1">
                        <Sparkles className="h-3 w-3 text-indigo-400" />
                        {bullet}
                      </li>
                    ))}
                  </ul>
                </CardContent>
              </Card>
            );
          })}
        </div>
      </section>

      {/* INFRASTRUCTURE */}
      <section className="rounded-3xl bg-slate-900 text-white p-6 sm:p-8">
        <div className="grid gap-6 lg:grid-cols-[1fr_1fr]">
          <div className="space-y-4">
            <Badge className="bg-white/10 text-white border-white/20">
              <Server className="mr-1 h-3 w-3" />
              Infrastructure, not just an app
            </Badge>
            <h2 className="text-2xl font-bold">Think protocol, not product.</h2>
            <p className="text-sm leading-relaxed text-slate-300">
              Your tool must work as a layer that any government, NGO, training provider, or employer
              could plug into and configure with local data — without rebuilding from scratch.
              Country-specific parameters should be inputs to your system, not hardcoded assumptions.
            </p>
          </div>
          <div className="grid gap-3 sm:grid-cols-2">
            {[
              { icon: Globe, label: "Labor market data source", desc: "Wage indices, sector classifications" },
              { icon: Languages, label: "Education taxonomy", desc: "Credential mapping, ISCO/ESCO/O*NET" },
              { icon: Settings2, label: "Language & script", desc: "UI localization without code changes" },
              { icon: Activity, label: "Automation calibration", desc: "Risk profiles by infrastructure context" },
              { icon: Briefcase, label: "Opportunity types", desc: "Formal, self-employment, gig, training" },
            ].map((cfg) => {
              const Icon = cfg.icon;
              return (
                <Card key={cfg.label} className="rounded-xl bg-white/5 border-white/10">
                  <CardContent className="p-4 space-y-1">
                    <Icon className="h-4 w-4 text-indigo-300" />
                    <p className="text-sm font-semibold text-white">{cfg.label}</p>
                    <p className="text-xs text-slate-400">{cfg.desc}</p>
                  </CardContent>
                </Card>
              );
            })}
          </div>
        </div>
      </section>

      {/* COUNTRY-AGNOSTIC */}
      <section className="grid gap-4 lg:grid-cols-[0.8fr_1.7fr]">
        <Card className="rounded-3xl">
          <CardContent className="space-y-3 p-6">
            <Globe className="h-4 w-4 text-indigo-700" />
            <p className="font-semibold text-slate-900">Country-Agnostic</p>
            <p className="text-sm text-slate-600">
              Not hardcoded to one country. Configure for Sub-Saharan Africa&apos;s urban informal economy,
              then reconfigure for South Asia&apos;s rural agricultural context.
            </p>
            <div className="flex flex-wrap gap-2 pt-2">
              {countryConfigs.map((c) => (
                <Badge
                  key={c.country}
                  variant="outline"
                  className={c.accentClass}
                >
                  {c.country} — {c.status}
                </Badge>
              ))}
            </div>
          </CardContent>
        </Card>

        <Card className="rounded-3xl">
          <CardContent className="flex h-full flex-col justify-between gap-4 p-6 sm:flex-row sm:items-center">
            <div className="space-y-3">
              <p className="text-sm text-slate-500">Ready for Deployment?</p>
              <Button onClick={() => navigate("/api-docs")}>
                Start Integration <ArrowRight className="h-4 w-4" />
              </Button>
            </div>
            <div className="flex flex-wrap gap-2">
              {[
                { label: "ISCO-08", icon: Code2 },
                { label: "World Bank", icon: Activity },
                { label: "Frey-Osborne", icon: Braces },
                { label: "Wittgenstein", icon: Server },
                { label: "ESCO", icon: Cpu },
              ].map((pill) => {
                const Icon = pill.icon;
                return (
                  <span
                    key={pill.label}
                    className="inline-flex items-center gap-1 rounded-full border border-slate-200 bg-slate-100 px-3 py-1 text-xs text-slate-600 transition-colors hover:border-indigo-200 hover:bg-indigo-50 hover:text-indigo-700"
                  >
                    <Icon className="h-3 w-3" />
                    {pill.label}
                  </span>
                );
              })}
            </div>
          </CardContent>
        </Card>
      </section>

      {/* DESIGN FOR CONSTRAINTS */}
      <section className="rounded-3xl border border-emerald-200 bg-gradient-to-br from-emerald-50 via-teal-50 to-white p-6 sm:p-8">
        <div className="flex items-center gap-2 mb-4">
          <Badge className="bg-emerald-100 text-emerald-800 border-emerald-200">
            <Smartphone className="mr-1 h-3 w-3" />
            Design for Constraint
          </Badge>
        </div>
        <div className="grid gap-4 sm:grid-cols-3">
          {[
            {
              icon: WifiOff,
              title: "Low Bandwidth",
              text: "Built to perform on shared mobile connections and limited data plans.",
            },
            {
              icon: Smartphone,
              title: "Shared Devices",
              text: "Optimized for the phones that youth actually have, not ideal hardware.",
            },
            {
              icon: FileX,
              title: "Incomplete Credentials",
              text: "Works without formal degrees. Plain language and demonstrated competency matter more.",
            },
          ].map((item) => {
            const Icon = item.icon;
            return (
              <Card key={item.title} className="rounded-2xl border-emerald-100 bg-white/70">
                <CardContent className="space-y-2 p-4">
                  <Icon className="h-4 w-4 text-emerald-600" />
                  <p className="font-semibold text-slate-900">{item.title}</p>
                  <p className="text-sm text-slate-600">{item.text}</p>
                </CardContent>
              </Card>
            );
          })}
        </div>
      </section>

      {/* WHY THIS MATTERS */}
      <section className="rounded-3xl bg-gradient-to-br from-indigo-700 via-indigo-600 to-violet-700 text-white p-6 sm:p-8">
        <div className="max-w-3xl space-y-4">
          <Badge className="bg-white/10 text-white border-white/20">
            <Sparkles className="mr-1 h-3 w-3" />
            Why This Matters
          </Badge>
          <h2 className="text-2xl font-bold">
            The most capable generation in history is also the most structurally excluded.
          </h2>
          <p className="text-sm leading-relaxed text-indigo-100">
            Youth unemployment in low- and middle-income countries represents one of the defining
            structural failures of our time — with over 600 million young people holding real,
            unrecognised skills that broken credentialing systems and absent matching infrastructure
            render economically invisible.
          </p>
          <p className="text-sm leading-relaxed text-indigo-100">
            As AI accelerates occupational disruption faster than any institution can absorb,
            the countries and communities that build open skills infrastructure today will determine
            whether the coming decade becomes one of shared economic mobility — or one in which
            the most capable generation in history is also the most structurally excluded.
          </p>
        </div>
      </section>

      {/* DATA SOURCES */}
      <section className="space-y-4">
        <div className="text-center space-y-2">
          <Badge variant="outline" className="text-slate-500">Grounded in Real Economic Data</Badge>
          <p className="text-sm text-slate-500">Incorporate and surface at least two econometric signal categories</p>
        </div>
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {[
            { title: "ILO ILOSTAT", desc: "Wage, employment, labor force participation", color: "border-cyan-200 bg-cyan-50" },
            { title: "World Bank WDI", desc: "Education, employment, poverty across LMICs", color: "border-emerald-200 bg-emerald-50" },
            { title: "Frey & Osborne", desc: "Automation probability by occupation", color: "border-violet-200 bg-violet-50" },
            { title: "Wittgenstein Centre", desc: "Education projections to 2035+", color: "border-amber-200 bg-amber-50" },
          ].map((ds) => (
            <Card key={ds.title} className={`rounded-2xl ${ds.color}`}>
              <CardContent className="p-4 space-y-1">
                <p className="text-sm font-semibold text-slate-900">{ds.title}</p>
                <p className="text-xs text-slate-600">{ds.desc}</p>
              </CardContent>
            </Card>
          ))}
        </div>
      </section>

      {/* JOURNEY */}
      <section className="space-y-4">
        <div className="text-center space-y-2">
          <Badge variant="outline" className="text-slate-500">The Journey</Badge>
        </div>
        <div className="grid gap-4 md:grid-cols-3">
          {journeySteps.map((step, idx) => {
            const Icon = journeyIcons[idx];
            return (
              <Card key={step.title} className="rounded-2xl">
                <CardContent className="p-5 space-y-3">
                  <div className="flex items-center gap-2">
                    <span className="text-xs font-bold text-indigo-400">{step.step}</span>
                    <Icon className="h-4 w-4 text-indigo-700" />
                  </div>
                  <p className="font-semibold text-slate-900">{step.title}</p>
                  <p className="text-sm text-slate-600">{step.description}</p>
                </CardContent>
              </Card>
            );
          })}
        </div>
      </section>

      {/* FOOTER */}
      <section className="grid gap-6 border-t border-slate-200 pt-8 sm:grid-cols-2 lg:grid-cols-4">
        <div className="space-y-3">
          <p className="text-lg font-semibold text-slate-900">UNMAPPED</p>
          <p className="text-sm text-slate-600">
            Closing the distance between real skills and economic opportunity in the age of AI.
          </p>
        </div>
        <div className="space-y-2 text-sm text-slate-500">
          <p className="font-semibold uppercase tracking-wide text-slate-700">Product</p>
          <p>Skills Signal Engine</p>
          <p>AI Risk Lens</p>
          <p>Opportunity Matching</p>
        </div>
        <div className="space-y-2 text-sm text-slate-500">
          <p className="font-semibold uppercase tracking-wide text-slate-700">Infrastructure</p>
          <p>Global Network</p>
          <p>Data Sources</p>
          <p>Country Configs</p>
        </div>
        <div className="space-y-2 text-sm text-slate-500">
          <p className="font-semibold uppercase tracking-wide text-slate-700">Legal</p>
          <p>Privacy Policy</p>
          <p>Terms of Service</p>
        </div>
      </section>

      <section className="pb-2 text-center space-y-2">
        <p className="text-xs uppercase tracking-[0.16em] text-slate-400">
          &copy; 2025 UNMAPPED Challenge 05
        </p>
        <p className="text-xs text-slate-400">
          In collaboration with MIT Club of Northern California and MIT Club of Germany
        </p>
        <p className="text-xs font-semibold text-indigo-600">
          Powered by The World Bank — Youth Summit
        </p>
        {isAdmin ? (
          <div className="pt-4">
            <Button size="sm" variant="outline" onClick={() => navigate("/admin")}>
              Open Admin Dashboard
            </Button>
          </div>
        ) : null}
      </section>
    </div>
  );
}
