import { ArrowRight, Sparkles } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";

import { heroHighlights } from "./home-content";
import { HomeIcon } from "./home-icons";

type HomeHeroProps = {
  onStartJourney: () => void;
  onExploreOpportunities: () => void;
};

export function HomeHero({ onStartJourney, onExploreOpportunities }: HomeHeroProps) {
  return (
    <section className="relative overflow-hidden rounded-[2rem] border border-white/60 bg-[radial-gradient(circle_at_top_left,_rgba(34,211,238,0.18),_transparent_26%),radial-gradient(circle_at_top_right,_rgba(168,85,247,0.18),_transparent_28%),linear-gradient(135deg,_#07111f_0%,_#0f172a_35%,_#111827_100%)] px-6 py-10 text-white shadow-[0_30px_90px_-40px_rgba(2,6,23,0.9)] sm:px-10 sm:py-12">
      <div className="absolute inset-0 bg-[linear-gradient(120deg,rgba(255,255,255,0.06),transparent_28%,rgba(255,255,255,0.04)_68%,transparent_100%)] opacity-70" />
      <div className="absolute inset-x-0 bottom-0 h-px bg-gradient-to-r from-transparent via-cyan-300/70 to-transparent" />

      <div className="relative grid gap-10 lg:grid-cols-[1.1fr_0.9fr] lg:items-center">
        <div className="space-y-7">
          <div className="flex flex-wrap items-center gap-3">
            <Badge className="border border-cyan-400/40 bg-cyan-400/10 px-3 py-1 text-cyan-100 shadow-sm shadow-cyan-950/20 hover:bg-cyan-400/15">
              <Sparkles className="mr-2 h-3.5 w-3.5" />
              UNMAPPED Challenge 2025
            </Badge>
            <Badge className="border border-white/15 bg-white/10 px-3 py-1 text-white/80">
              Country-agnostic workforce intelligence
            </Badge>
          </div>

          <div className="space-y-4">
            <p className="inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.28em] text-cyan-200/80">
              <HomeIcon name="spark" className="h-4 w-4" />
              Skills-to-opportunity intelligence
            </p>
            <h1 className="max-w-3xl text-4xl font-bold tracking-tight text-white sm:text-5xl lg:text-6xl">
              Build a future that feels designed,
              <span className="mt-3 block bg-gradient-to-r from-cyan-200 via-white to-fuchsia-200 bg-clip-text text-transparent">
                not guessed.
              </span>
            </h1>
            <p className="max-w-2xl text-base leading-8 text-slate-200 sm:text-lg">
              DEV_SURF turns plain-language work history into structured skills, localized AI risk,
              and premium opportunity paths. The experience is built to feel fast, clear, and
              genuinely helpful across LMIC contexts.
            </p>
          </div>

          <div className="flex flex-col gap-3 sm:flex-row">
            <Button
              size="lg"
              onClick={onStartJourney}
              className="group bg-white px-6 text-slate-950 shadow-lg shadow-cyan-950/20 transition-all hover:-translate-y-0.5 hover:bg-cyan-50"
            >
              Start your journey
              <ArrowRight className="ml-2 h-4 w-4 transition-transform group-hover:translate-x-0.5" />
            </Button>
            <Button
              size="lg"
              variant="outline"
              onClick={onExploreOpportunities}
              className="border-white/20 bg-white/5 px-6 text-white backdrop-blur-sm transition-all hover:-translate-y-0.5 hover:bg-white/10"
            >
              Explore opportunities
            </Button>
          </div>

          <div className="flex flex-wrap gap-2 pt-2">
            {heroHighlights.map((highlight) => (
              <div
                key={highlight}
                className="rounded-full border border-white/10 bg-white/5 px-3 py-1.5 text-sm text-slate-100 backdrop-blur-sm transition-colors hover:border-cyan-300/30 hover:bg-white/10"
              >
                {highlight}
              </div>
            ))}
          </div>
        </div>

        <div className="relative">
          <div className="absolute -left-6 top-8 h-24 w-24 rounded-full bg-cyan-400/25 blur-3xl" />
          <div className="absolute -right-8 bottom-2 h-28 w-28 rounded-full bg-fuchsia-400/20 blur-3xl" />

          <div className="relative space-y-4 rounded-[1.75rem] border border-white/10 bg-white/8 p-4 shadow-[0_22px_80px_-30px_rgba(15,23,42,0.95)] backdrop-blur-xl">
            <div className="flex items-center justify-between rounded-2xl border border-white/10 bg-slate-950/45 px-4 py-3">
              <div>
                <p className="text-xs font-semibold uppercase tracking-[0.22em] text-cyan-200/75">Live product signal</p>
                <p className="mt-1 text-sm text-slate-200">A polished journey from skills to action</p>
              </div>
              <div className="rounded-full border border-emerald-400/25 bg-emerald-400/10 px-3 py-1 text-xs font-semibold text-emerald-200">
                Online
              </div>
            </div>

            <div className="grid gap-3 sm:grid-cols-2">
              <div className="rounded-2xl border border-white/10 bg-gradient-to-br from-cyan-400/15 to-transparent p-4">
                <p className="text-xs font-semibold uppercase tracking-[0.2em] text-cyan-200/75">Capture</p>
                <p className="mt-3 text-2xl font-bold text-white">Plain language</p>
                <p className="mt-1 text-sm leading-6 text-slate-300">Extract skills with confidence and clarity.</p>
              </div>
              <div className="rounded-2xl border border-white/10 bg-gradient-to-br from-violet-400/15 to-transparent p-4">
                <p className="text-xs font-semibold uppercase tracking-[0.2em] text-violet-200/75">Analyze</p>
                <p className="mt-3 text-2xl font-bold text-white">Localized risk</p>
                <p className="mt-1 text-sm leading-6 text-slate-300">Interpret automation exposure with context.</p>
              </div>
            </div>

            <div className="rounded-[1.5rem] border border-white/10 bg-slate-950/45 p-4">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-xs font-semibold uppercase tracking-[0.22em] text-amber-200/75">Act</p>
                  <p className="mt-1 text-lg font-semibold text-white">Opportunity matching</p>
                </div>
                <HomeIcon name="zap" className="h-6 w-6 text-amber-300" />
              </div>

              <div className="mt-4 space-y-3">
                {[
                  ["Skills extracted", "12 signals"],
                  ["Risk exposure", "Medium"],
                  ["Next best path", "Training + job match"],
                ].map(([label, value]) => (
                  <div key={label} className="flex items-center justify-between rounded-xl border border-white/8 bg-white/5 px-3 py-2.5">
                    <span className="text-sm text-slate-300">{label}</span>
                    <span className="text-sm font-semibold text-white">{value}</span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
