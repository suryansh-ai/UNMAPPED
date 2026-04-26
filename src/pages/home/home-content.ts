export type IconKey =
  | "target"
  | "shield"
  | "briefcase"
  | "brain"
  | "zap"
  | "globe"
  | "chart"
  | "users"
  | "check"
  | "map"
  | "spark"
  | "book"
  | "trend"
  | "lightbulb"
  | "quote"
  | "database";

export type HomeStat = {
  value: string;
  label: string;
  detail: string;
};

export type HomeCard = {
  eyebrow: string;
  title: string;
  description: string;
  iconKey: IconKey;
  accentClass: string;
  chipClass: string;
  bullets: string[];
};

export type HomeSource = {
  title: string;
  description: string;
  iconKey: IconKey;
  accentClass: string;
};

export type HomeStory = {
  quote: string;
  name: string;
  role: string;
  location: string;
  accentClass: string;
};

export type HomeJourneyStep = {
  step: string;
  title: string;
  description: string;
  iconKey: IconKey;
  accentClass: string;
};

export type HomeCountry = {
  country: string;
  status: "Active" | "Configuring";
  accentClass: string;
};

export const heroStats: HomeStat[] = [
  {
    value: "600M+",
    label: "unmapped youth",
    detail: "Young people in LMICs with real skills invisible to formal labor markets.",
  },
  {
    value: "19",
    label: "LMIC contexts",
    detail: "Designed to adapt across countries, institutions, and data ecosystems.",
  },
  {
    value: "3",
    label: "core modules",
    detail: "Skills signal engine, AI risk lens, and opportunity matching dashboard.",
  },
  {
    value: "100%",
    label: "country-agnostic",
    detail: "Configurable labor data, taxonomy, language, and risk calibration.",
  },
];

export const challengeCards: HomeCard[] = [
  {
    eyebrow: "Failure 01",
    title: "Broken signals",
    description:
      "Education credentials don't translate into labor market signals. Informal skills are invisible. A secondary certificate tells an employer almost nothing meaningful.",
    iconKey: "target",
    accentClass: "from-amber-500/20 via-orange-500/10 to-transparent",
    chipClass: "border-amber-200 bg-amber-50 text-amber-700",
    bullets: ["Natural language skill capture", "Portable profiles", "Confidence-based extraction"],
  },
  {
    eyebrow: "Failure 02",
    title: "AI disruption without readiness",
    description:
      "Automation is arriving unevenly. Jobs in routine and manual work — disproportionately held by young LMIC workers — face the highest disruption risk.",
    iconKey: "shield",
    accentClass: "from-rose-500/20 via-red-500/10 to-transparent",
    chipClass: "border-rose-200 bg-rose-50 text-rose-700",
    bullets: ["LMIC-adjusted scoring", "Task-level breakdowns", "Practical mitigation steps"],
  },
  {
    eyebrow: "Failure 03",
    title: "No matching infrastructure",
    description:
      "Even where skills and jobs exist in the same place, the connective tissue is absent. Matching happens through informal networks that exclude the most vulnerable.",
    iconKey: "briefcase",
    accentClass: "from-sky-500/20 via-cyan-500/10 to-transparent",
    chipClass: "border-sky-200 bg-sky-50 text-sky-700",
    bullets: ["Opportunity matching", "Skill gap insights", "Real-world transitions"],
  },
];

export const moduleCards: HomeCard[] = [
  {
    eyebrow: "Module 01",
    title: "Skills signal engine",
    description:
      "Convert natural language into structured skills, taxonomy codes, and confidence-weighted outputs that feel immediate and useful.",
    iconKey: "brain",
    accentClass: "from-cyan-500/20 via-sky-500/10 to-transparent",
    chipClass: "border-cyan-200 bg-cyan-50 text-cyan-700",
    bullets: ["Plain-language input", "ISCO / ESCO / O*NET alignment", "Confidence review"],
  },
  {
    eyebrow: "Module 02",
    title: "AI readiness & displacement risk lens",
    description:
      "Translate work tasks into automation exposure, with localized interpretation and adjacent skill suggestions.",
    iconKey: "shield",
    accentClass: "from-violet-500/20 via-indigo-500/10 to-transparent",
    chipClass: "border-violet-200 bg-violet-50 text-violet-700",
    bullets: ["Task-level analysis", "Risk thresholds", "Learning recommendations"],
  },
  {
    eyebrow: "Module 03",
    title: "Opportunity matching & econometric dashboard",
    description:
      "Surface jobs, training, apprenticeships, and self-employment paths with matching, feasibility, and demand signals.",
    iconKey: "briefcase",
    accentClass: "from-amber-500/20 via-yellow-500/10 to-transparent",
    chipClass: "border-amber-200 bg-amber-50 text-amber-700",
    bullets: ["Match scoring", "Skill gaps", "Growth outlook"],
  },
];

export const dataSourceCards: HomeSource[] = [
  {
    title: "ILO ISCO-08",
    description: "Occupational classification backbone.",
    iconKey: "globe",
    accentClass: "from-cyan-500/20 via-sky-500/10 to-transparent",
  },
  {
    title: "Frey & Osborne",
    description: "Automation probability reference.",
    iconKey: "chart",
    accentClass: "from-violet-500/20 via-fuchsia-500/10 to-transparent",
  },
  {
    title: "World Bank WDI",
    description: "Wage and employment context.",
    iconKey: "database",
    accentClass: "from-emerald-500/20 via-teal-500/10 to-transparent",
  },
  {
    title: "Wittgenstein Centre",
    description: "Education and population projections.",
    iconKey: "users",
    accentClass: "from-amber-500/20 via-orange-500/10 to-transparent",
  },
];

export const journeySteps: HomeJourneyStep[] = [
  {
    step: "01",
    title: "Capture",
    description: "Collect skills in plain language with high context and low friction.",
    iconKey: "spark",
    accentClass: "from-cyan-500/20 via-sky-500/10 to-transparent",
  },
  {
    step: "02",
    title: "Analyze",
    description: "Convert input into structured skills, risk signals, and market-fit indicators.",
    iconKey: "trend",
    accentClass: "from-violet-500/20 via-indigo-500/10 to-transparent",
  },
  {
    step: "03",
    title: "Act",
    description: "Guide users toward the next best opportunity, training, or pathway.",
    iconKey: "zap",
    accentClass: "from-amber-500/20 via-yellow-500/10 to-transparent",
  },
];

export const successStories: HomeStory[] = [
  {
    quote:
      "I discovered that my farming skills could transfer to solar panel installation. After a short training course, I now earn three times my previous income.",
    name: "James M.",
    role: "Solar Technician",
    location: "Nairobi, Kenya",
    accentClass: "from-emerald-500/20 via-emerald-400/10 to-transparent",
  },
  {
    quote:
      "The risk assessment showed my textile work was vulnerable. I used the learning recommendations to move into digital marketing and launched my own business.",
    name: "Priya S.",
    role: "Digital Marketer",
    location: "Mumbai, India",
    accentClass: "from-fuchsia-500/20 via-violet-400/10 to-transparent",
  },
  {
    quote:
      "The opportunity matching helped me identify qualified workers faster. The skill gap view made it easy to decide what training to fund.",
    name: "Carlos R.",
    role: "Business Owner",
    location: "São Paulo, Brazil",
    accentClass: "from-sky-500/20 via-cyan-400/10 to-transparent",
  },
];

export const countryConfigs: HomeCountry[] = [
  {
    country: "Kenya",
    status: "Active",
    accentClass: "bg-emerald-50 text-emerald-700 border-emerald-200",
  },
  {
    country: "India",
    status: "Active",
    accentClass: "bg-sky-50 text-sky-700 border-sky-200",
  },
  {
    country: "Nigeria",
    status: "Active",
    accentClass: "bg-violet-50 text-violet-700 border-violet-200",
  },
  {
    country: "Brazil",
    status: "Configuring",
    accentClass: "bg-amber-50 text-amber-700 border-amber-200",
  },
];

export const heroHighlights = [
  "Plain language to portable profile",
  "Localized automation exposure",
  "Opportunity matching with confidence",
  "Built for LMIC realities",
];
