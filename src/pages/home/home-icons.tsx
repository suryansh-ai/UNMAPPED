import type { LucideIcon } from "lucide-react";
import {
  BarChart3,
  BookOpen,
  Briefcase,
  Brain,
  CheckCircle2,
  Database,
  Globe,
  Lightbulb,
  MapPin,
  Quote,
  Shield,
  Sparkles,
  Target,
  TrendingUp,
  Users,
  WandSparkles,
  Zap,
} from "lucide-react";

import type { IconKey } from "./home-content";

const ICONS: Record<IconKey, LucideIcon> = {
  target: Target,
  shield: Shield,
  briefcase: Briefcase,
  brain: Brain,
  zap: Zap,
  globe: Globe,
  chart: BarChart3,
  users: Users,
  check: CheckCircle2,
  map: MapPin,
  spark: Sparkles,
  book: BookOpen,
  trend: TrendingUp,
  lightbulb: Lightbulb,
  quote: Quote,
  database: Database,
};

export function HomeIcon({
  name,
  className,
}: {
  name: IconKey;
  className?: string;
}) {
  const Icon = ICONS[name];
  return <Icon className={className} />;
}

export const homeIconKeys = Object.keys(ICONS) as IconKey[];

export function HomeSparkIcon({ className }: { className?: string }) {
  return <WandSparkles className={className} />;
}
