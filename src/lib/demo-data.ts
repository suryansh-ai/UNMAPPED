export type DemoSkill = {
  id: number;
  rawSkill: string;
  taxonomyCode?: string | null;
  taxonomyName?: string | null;
  confidence: number;
  explanation: string;
};

type DemoProfile = {
  id: number;
  profileVersion: number;
  country?: string;
  region?: string;
  language: string;
  educationLevel?: string;
  yearsExperience: number;
  rawSkillsInput: string;
  skills: DemoSkill[];
};

export type DemoDataset = {
  id: number;
  name: string;
  type: string;
  format: "csv" | "json";
  status: "uploaded" | "mapped" | "validated" | "active" | "error";
  rowCount: number;
  country?: string;
  isActive: boolean;
  headers?: string[];
  previewRows?: Record<string, unknown>[];
};

export type DemoOpportunity = {
  id: number;
  title: string;
  description: string;
  type: "job" | "self_employment" | "training" | "apprenticeship";
  sector: string;
  location: string;
  country: string;
  wageMin?: number;
  wageMax?: number;
  wageCurrency: string;
  wagePeriod: "hourly" | "monthly" | "annual";
  entryFeasibility: "easy" | "moderate" | "hard" | "very_hard";
  sectorGrowth: "declining" | "stable" | "growing" | "fast_growing";
  requiredSkills: string[];
};

type DemoRiskAssessment = {
  overallRiskScore: number;
  riskLevel: "low" | "medium" | "high" | "critical";
  explanation: string;
  taskBreakdown: Array<{ task: string; riskScore: number; explanation: string }>;
  adjacentSkills: Array<{ skill: string; reason: string }>;
  recommendations: string[];
};

type DemoConfig = {
  country: string;
  language: string;
  datasets: {
    skillsTaxonomy: string;
    laborMarket: string;
    automationRisk: string;
  };
  opportunityTypes: string[];
};

const KEY_PROFILE = "demo-profile";
const KEY_DATASETS = "demo-datasets";
const KEY_RISK = "demo-risk";
const KEY_CONFIG = "demo-config";
const KEY_SAVED_MATCHES = "demo-saved-matches";

function safeParse<T>(value: string | null, fallback: T): T {
  if (!value) return fallback;
  try {
    return JSON.parse(value) as T;
  } catch {
    return fallback;
  }
}

function keywordsToSkills(text: string): DemoSkill[] {
  const lower = text.toLowerCase();
  const patterns = [
    [/(farming|agriculture|crop)/, "Agriculture & Farming", "AGR-101"],
    [/(construction|building|masonry|carpentry)/, "Construction & Building", "CON-204"],
    [/(sewing|tailoring|garment)/, "Textile & Garment Work", "TX-118"],
    [/(driving|transport|delivery|logistics)/, "Transport & Logistics", "LOG-302"],
    [/(sales|retail|customer service)/, "Sales & Customer Service", "SAL-230"],
    [/(computer|it|coding|software)/, "Information Technology", "IT-410"],
    [/(teaching|training|education)/, "Education & Training", "EDU-150"],
  ] as const;

  const found: DemoSkill[] = [];
  patterns.forEach((entry, idx) => {
    const [regex, skillName, code] = entry;
    if (regex.test(lower)) {
      found.push({
        id: idx + 1,
        rawSkill: skillName,
        taxonomyCode: code,
        taxonomyName: skillName,
        confidence: 0.72 + idx * 0.02,
        explanation: `Detected references related to ${skillName.toLowerCase()}.`,
      });
    }
  });

  if (found.length === 0) {
    found.push({
      id: 1,
      rawSkill: "General Work Readiness",
      taxonomyCode: "GEN-001",
      taxonomyName: "General Work Readiness",
      confidence: 0.64,
      explanation: "Added a baseline skill from the provided profile text.",
    });
  }

  return found;
}

export function extractDemoSkills(text: string) {
  return keywordsToSkills(text);
}

export function getDemoProfile(): DemoProfile | null {
  return safeParse<DemoProfile | null>(localStorage.getItem(KEY_PROFILE), null);
}

export function saveDemoProfile(input: {
  country?: string;
  region?: string;
  language?: string;
  educationLevel?: string;
  yearsExperience?: number;
  rawSkillsInput: string;
  extractedSkills: Array<{
    rawSkill: string;
    taxonomyCode?: string;
    taxonomyName?: string;
    confidence: number;
    explanation: string;
  }>;
}) {
  const previous = getDemoProfile();
  const profile: DemoProfile = {
    id: 1,
    profileVersion: (previous?.profileVersion ?? 0) + 1,
    country: input.country,
    region: input.region,
    language: input.language ?? "en",
    educationLevel: input.educationLevel,
    yearsExperience: input.yearsExperience ?? 0,
    rawSkillsInput: input.rawSkillsInput,
    skills: input.extractedSkills.map((item, idx) => ({
      id: idx + 1,
      rawSkill: item.rawSkill,
      taxonomyCode: item.taxonomyCode,
      taxonomyName: item.taxonomyName,
      confidence: item.confidence,
      explanation: item.explanation,
    })),
  };
  localStorage.setItem(KEY_PROFILE, JSON.stringify(profile));
  return profile;
}

const defaultOpportunities: DemoOpportunity[] = [
  // Kenya Opportunities
  {
    id: 1,
    title: "Agricultural Extension Assistant",
    description: "Support local farmers with improved crop practices and reporting.",
    type: "job",
    sector: "Agriculture",
    location: "Nairobi/Rural",
    country: "Kenya",
    wageMin: 280,
    wageMax: 420,
    wageCurrency: "USD",
    wagePeriod: "monthly",
    entryFeasibility: "easy",
    sectorGrowth: "growing",
    requiredSkills: ["Agriculture & Farming", "Communication Skills"],
  },
  {
    id: 2,
    title: "Mobile Phone Repair Business",
    description: "Start a local service for smartphone diagnostics, repair, and accessories.",
    type: "self_employment",
    sector: "Technology",
    location: "Local Market",
    country: "Kenya",
    wageMin: 200,
    wageMax: 500,
    wageCurrency: "USD",
    wagePeriod: "monthly",
    entryFeasibility: "moderate",
    sectorGrowth: "fast_growing",
    requiredSkills: ["Mechanical & Repair Work", "Sales & Customer Service"],
  },
  {
    id: 3,
    title: "Solar Panel Installer",
    description: "Install and maintain solar energy systems for homes and small businesses.",
    type: "job",
    sector: "Energy",
    location: "Nationwide",
    country: "Kenya",
    wageMin: 400,
    wageMax: 700,
    wageCurrency: "USD",
    wagePeriod: "monthly",
    entryFeasibility: "moderate",
    sectorGrowth: "fast_growing",
    requiredSkills: ["Electrical Work", "Construction & Building"],
  },
  {
    id: 4,
    title: "Community Health Volunteer",
    description: "Provide basic health education and support in rural communities.",
    type: "job",
    sector: "Healthcare",
    location: "Rural Areas",
    country: "Kenya",
    wageMin: 150,
    wageMax: 250,
    wageCurrency: "USD",
    wagePeriod: "monthly",
    entryFeasibility: "easy",
    sectorGrowth: "growing",
    requiredSkills: ["Healthcare & Caregiving", "Communication Skills"],
  },
  {
    id: 5,
    title: "M-Pesa Agent Business",
    description: "Operate a mobile money agency providing financial services to your community.",
    type: "self_employment",
    sector: "Finance",
    location: "Shop/Kiosk",
    country: "Kenya",
    wageMin: 300,
    wageMax: 600,
    wageCurrency: "USD",
    wagePeriod: "monthly",
    entryFeasibility: "easy",
    sectorGrowth: "fast_growing",
    requiredSkills: ["Digital Literacy", "Finance & Accounting"],
  },
  
  // India Opportunities
  {
    id: 6,
    title: "E-commerce Delivery Partner",
    description: "Partner with Flipkart, Amazon to deliver packages in your area.",
    type: "self_employment",
    sector: "Logistics",
    location: "Urban/Semi-urban",
    country: "India",
    wageMin: 250,
    wageMax: 450,
    wageCurrency: "USD",
    wagePeriod: "monthly",
    entryFeasibility: "easy",
    sectorGrowth: "fast_growing",
    requiredSkills: ["Transport & Logistics", "Digital Literacy"],
  },
  {
    id: 7,
    title: "IT Support Technician",
    description: "Provide technical support for small businesses and individual clients.",
    type: "job",
    sector: "Technology",
    location: "Bangalore/Pune/Hyderabad",
    country: "India",
    wageMin: 400,
    wageMax: 800,
    wageCurrency: "USD",
    wagePeriod: "monthly",
    entryFeasibility: "moderate",
    sectorGrowth: "fast_growing",
    requiredSkills: ["Information Technology", "Communication Skills"],
  },
  {
    id: 8,
    title: "Handicraft Export Business",
    description: "Create and export traditional handicrafts to international markets.",
    type: "self_employment",
    sector: "Manufacturing",
    location: "Rajasthan/Gujarat",
    country: "India",
    wageMin: 200,
    wageMax: 600,
    wageCurrency: "USD",
    wagePeriod: "monthly",
    entryFeasibility: "moderate",
    sectorGrowth: "growing",
    requiredSkills: ["Artisan & Craft Work", "Sales & Customer Service"],
  },
  {
    id: 9,
    title: "Anganwadi Worker",
    description: "Support early childhood development and maternal health in your village.",
    type: "job",
    sector: "Education",
    location: "Rural Areas",
    country: "India",
    wageMin: 100,
    wageMax: 180,
    wageCurrency: "USD",
    wagePeriod: "monthly",
    entryFeasibility: "easy",
    sectorGrowth: "stable",
    requiredSkills: ["Education & Training", "Healthcare & Caregiving"],
  },
  
  // Nigeria Opportunities
  {
    id: 10,
    title: "Fintech Agent",
    description: "Provide digital financial services including transfers, bill payments, and savings.",
    type: "self_employment",
    sector: "Finance",
    location: "Lagos/Abuja/Port Harcourt",
    country: "Nigeria",
    wageMin: 300,
    wageMax: 600,
    wageCurrency: "USD",
    wagePeriod: "monthly",
    entryFeasibility: "moderate",
    sectorGrowth: "fast_growing",
    requiredSkills: ["Digital Literacy", "Finance & Accounting"],
  },
  {
    id: 11,
    title: "Solar System Technician",
    description: "Install and maintain solar power systems for homes and businesses.",
    type: "job",
    sector: "Energy",
    location: "Nationwide",
    country: "Nigeria",
    wageMin: 350,
    wageMax: 650,
    wageCurrency: "USD",
    wagePeriod: "monthly",
    entryFeasibility: "moderate",
    sectorGrowth: "fast_growing",
    requiredSkills: ["Electrical Work", "Mechanical & Repair Work"],
  },
  {
    id: 12,
    title: "Agro-Processing Business",
    description: "Process and package agricultural products like cassava, maize, or spices.",
    type: "self_employment",
    sector: "Agriculture",
    location: "Rural/Peri-urban",
    country: "Nigeria",
    wageMin: 200,
    wageMax: 500,
    wageCurrency: "USD",
    wagePeriod: "monthly",
    entryFeasibility: "easy",
    sectorGrowth: "growing",
    requiredSkills: ["Agriculture & Farming", "Food Preparation & Cooking"],
  },
  
  // Brazil Opportunities
  {
    id: 13,
    title: "Remote Customer Support",
    description: "Provide customer service for international companies from home.",
    type: "job",
    sector: "Services",
    location: "Remote",
    country: "Brazil",
    wageMin: 600,
    wageMax: 1000,
    wageCurrency: "USD",
    wagePeriod: "monthly",
    entryFeasibility: "easy",
    sectorGrowth: "growing",
    requiredSkills: ["Communication Skills", "Digital Literacy"],
  },
  {
    id: 14,
    title: "Renewable Energy Technician",
    description: "Install and maintain wind and solar energy systems.",
    type: "job",
    sector: "Energy",
    location: "São Paulo/Minas Gerais",
    country: "Brazil",
    wageMin: 800,
    wageMax: 1400,
    wageCurrency: "USD",
    wagePeriod: "monthly",
    entryFeasibility: "moderate",
    sectorGrowth: "fast_growing",
    requiredSkills: ["Electrical Work", "Mechanical & Repair Work"],
  },
  {
    id: 15,
    title: "Eco-Tourism Guide",
    description: "Lead tours in the Amazon, Pantanal, or coastal regions.",
    type: "self_employment",
    sector: "Tourism",
    location: "Amazon/Bahia/Rio",
    country: "Brazil",
    wageMin: 400,
    wageMax: 900,
    wageCurrency: "USD",
    wagePeriod: "monthly",
    entryFeasibility: "easy",
    sectorGrowth: "growing",
    requiredSkills: ["Communication Skills", "Sales & Customer Service"],
  },
  
  // Global/Training Opportunities
  {
    id: 16,
    title: "Digital Skills Bootcamp",
    description: "12-week intensive training in web development, digital marketing, or data analysis.",
    type: "training",
    sector: "Education",
    location: "Online/Hybrid",
    country: "Global",
    wageCurrency: "USD",
    wagePeriod: "monthly",
    entryFeasibility: "easy",
    sectorGrowth: "fast_growing",
    requiredSkills: ["Learning Agility"],
  },
  {
    id: 17,
    title: "Vocational Electrician Training",
    description: "Learn electrical installation, maintenance, and safety standards.",
    type: "training",
    sector: "Education",
    location: "In-person",
    country: "Global",
    wageCurrency: "USD",
    wagePeriod: "monthly",
    entryFeasibility: "moderate",
    sectorGrowth: "growing",
    requiredSkills: ["Basic Math"],
  },
  {
    id: 18,
    title: "Entrepreneurship Incubator",
    description: "6-month program to launch and scale your business idea.",
    type: "training",
    sector: "Education",
    location: "Hybrid",
    country: "Global",
    wageCurrency: "USD",
    wagePeriod: "monthly",
    entryFeasibility: "moderate",
    sectorGrowth: "growing",
    requiredSkills: ["Business Mindset"],
  },
  {
    id: 19,
    title: "Telemedicine Health Worker",
    description: "Support remote healthcare delivery through digital platforms.",
    type: "job",
    sector: "Healthcare",
    location: "Remote",
    country: "Global",
    wageMin: 400,
    wageMax: 800,
    wageCurrency: "USD",
    wagePeriod: "monthly",
    entryFeasibility: "moderate",
    sectorGrowth: "fast_growing",
    requiredSkills: ["Healthcare & Caregiving", "Digital Literacy"],
  },
  {
    id: 20,
    title: "Urban Farming Specialist",
    description: "Start vertical farms or rooftop gardens in urban areas.",
    type: "self_employment",
    sector: "Agriculture",
    location: "Urban",
    country: "Global",
    wageMin: 300,
    wageMax: 700,
    wageCurrency: "USD",
    wagePeriod: "monthly",
    entryFeasibility: "moderate",
    sectorGrowth: "fast_growing",
    requiredSkills: ["Agriculture & Farming", "Business Management"],
  },
];

export function listDemoOpportunities() {
  return defaultOpportunities;
}

function overlapCount(profileSkills: string[], required: string[]) {
  const lower = profileSkills.map((s) => s.toLowerCase());
  return required.filter((r) => lower.some((item) => item.includes(r.toLowerCase().split(" ")[0]))).length;
}

export function getSavedDemoMatches() {
  return safeParse<number[]>(localStorage.getItem(KEY_SAVED_MATCHES), []);
}

export function saveDemoMatchStatus(matchId: number) {
  const current = getSavedDemoMatches();
  if (!current.includes(matchId)) {
    localStorage.setItem(KEY_SAVED_MATCHES, JSON.stringify([...current, matchId]));
  }
}

export function matchDemoOpportunities(profile: DemoProfile | null) {
  const skills = profile?.skills.map((s) => s.rawSkill) ?? [];
  return defaultOpportunities.map((opportunity) => {
    const overlap = overlapCount(skills, opportunity.requiredSkills);
    const matchScore = Math.max(0.35, Math.min(0.95, 0.35 + overlap * 0.22));
    const matchedSkills = opportunity.requiredSkills.slice(0, Math.max(1, overlap));
    const missingSkills = opportunity.requiredSkills.filter((s) => !matchedSkills.includes(s));

    return {
      id: opportunity.id,
      opportunity,
      matchScore,
      status: getSavedDemoMatches().includes(opportunity.id) ? "saved" : "new",
      matchReasons: [
        overlap > 0
          ? `You already show ${overlap} relevant skill alignment(s).`
          : "Your profile indicates transferable baseline capabilities.",
        "Local market demand trend is favorable for this path.",
      ],
      skillGaps: missingSkills,
    };
  });
}

// LMIC-adjusted risk data based on Frey & Osborne (2017)
const LMIC_RISK_KEYWORDS = [
  { keywords: ["agriculture", "farming"], freyOsborne: 0.82, lmicAdjusted: 0.55, explanation: "Mechanization possible but limited by land fragmentation and capital constraints in LMICs" },
  { keywords: ["construction", "building", "masonry"], freyOsborne: 0.48, lmicAdjusted: 0.35, explanation: "Construction automation limited by site variability and informal work arrangements" },
  { keywords: ["textile", "sewing", "garment"], freyOsborne: 0.55, lmicAdjusted: 0.38, explanation: "Automated sewing exists but LMIC garment industry relies on low-cost labor" },
  { keywords: ["transport", "driving", "logistics"], freyOsborne: 0.62, lmicAdjusted: 0.45, explanation: "Autonomous vehicles emerging but LMIC infrastructure delays adoption" },
  { keywords: ["sales", "retail", "customer service"], freyOsborne: 0.55, lmicAdjusted: 0.40, explanation: "E-commerce impacts retail but personal selling remains important in LMICs" },
  { keywords: ["it", "coding", "software", "technology"], freyOsborne: 0.15, lmicAdjusted: 0.10, explanation: "Tech creators benefit from AI rather than being replaced; high growth potential in LMICs" },
  { keywords: ["education", "teaching", "training"], freyOsborne: 0.22, lmicAdjusted: 0.15, explanation: "Education requires social intelligence and adaptation, especially critical in LMIC contexts" },
  { keywords: ["mechanical", "repair"], freyOsborne: 0.45, lmicAdjusted: 0.30, explanation: "Diagnostic tools assist but repair work requires adaptability in unstructured environments" },
];

function getRiskForSkill(skillName: string, useLMIC: boolean = true): { riskScore: number; explanation: string; freyOsborne: number } {
  const skillLower = skillName.toLowerCase();
  for (const data of LMIC_RISK_KEYWORDS) {
    for (const keyword of data.keywords) {
      if (skillLower.includes(keyword)) {
        return {
          riskScore: useLMIC ? data.lmicAdjusted : data.freyOsborne,
          explanation: data.explanation,
          freyOsborne: data.freyOsborne,
        };
      }
    }
  }
  return {
    riskScore: useLMIC ? 0.45 : 0.55,
    explanation: "Moderate risk: Skills may be partially augmented by AI but require human oversight. LMIC context provides some protection through lower automation adoption.",
    freyOsborne: 0.55,
  };
}

export function assessDemoRisk(profile: DemoProfile | null): DemoRiskAssessment {
  const skills = profile?.skills ?? [];
  const useLMIC = !profile?.country || ["kenya", "nigeria", "india", "bangladesh", "ethiopia", "tanzania", "uganda", "ghana", "pakistan", "vietnam", "philippines", "indonesia", "brazil", "mexico", "colombia", "peru", "south africa", "egypt", "morocco"].includes((profile?.country || "").toLowerCase());
  
  let totalRisk = 0;
  let totalFreyOsborne = 0;
  const tasks = skills.slice(0, 5).map((skill) => {
    const riskData = getRiskForSkill(skill.rawSkill, useLMIC);
    totalRisk += riskData.riskScore * skill.confidence;
    totalFreyOsborne += riskData.freyOsborne * skill.confidence;
    return {
      task: skill.rawSkill,
      riskScore: riskData.riskScore,
      explanation: riskData.explanation,
    };
  });

  const score = skills.length > 0 ? totalRisk / skills.length : 0.5;
  const freyOsborneScore = skills.length > 0 ? totalFreyOsborne / skills.length : 0.5;

  const riskLevel: DemoRiskAssessment["riskLevel"] =
    score < 0.35 ? "low" : score < 0.55 ? "medium" : score < 0.75 ? "high" : "critical";

  const adjacentSkills = [
    { skill: "Digital Literacy & Tool Adaptation", reason: "Technology oversight and management of automated systems across all sectors" },
    { skill: "E-commerce & Digital Marketing", reason: "Online commerce is growing rapidly in LMICs; digital sales skills are highly valuable" },
    { skill: "Green Building & Solar Installation", reason: "Renewable energy and sustainable construction are fast-growing sectors" },
  ];

  const recommendations: string[] = [
    "Your risk is calibrated for LMIC context — automation adoption is slower but accelerating",
  ];
  
  if (riskLevel === "critical" || riskLevel === "high") {
    recommendations.push("Focus on skills that combine human judgment with technology adoption");
    recommendations.push("Consider sectors with strong LMIC growth: renewable energy, digital services, healthcare");
    recommendations.push("Build digital literacy to stay ahead of automation curves");
  } else if (riskLevel === "medium") {
    recommendations.push("Your skills have moderate automation exposure; LMIC labor cost advantages provide some protection");
    recommendations.push("Invest in adjacent digital skills to future-proof your career");
    recommendations.push("Target mixed human+digital roles for better resilience and income growth");
  } else {
    recommendations.push("Your skills are highly resilient to automation in any context");
    recommendations.push("Consider how technology can amplify your impact and reach");
    recommendations.push("Mentoring others in your field can create additional income streams");
  }

  const contextLabel = useLMIC ? "LMIC-adjusted" : "Global";
  
  const assessment: DemoRiskAssessment = {
    overallRiskScore: Math.round(score * 100) / 100,
    riskLevel,
    explanation: `Based on your ${skills.length} identified skills, your ${contextLabel} automation risk is ${Math.round(score * 100)}%. ${riskLevel === "low" ? "Your skill set emphasizes human-centric capabilities that are resilient to automation." : riskLevel === "critical" || riskLevel === "high" ? "Several of your skills face significant automation pressure. Reskilling is recommended." : "Your skills have a balanced risk profile with moderate exposure."} (Global baseline: ${Math.round(freyOsborneScore * 100)}%)`,
    taskBreakdown: tasks,
    adjacentSkills,
    recommendations,
  };

  localStorage.setItem(KEY_RISK, JSON.stringify(assessment));
  return assessment;
}

export function getDemoRiskAssessment(): DemoRiskAssessment | null {
  return safeParse<DemoRiskAssessment | null>(localStorage.getItem(KEY_RISK), null);
}

const defaultDatasets: DemoDataset[] = [
  {
    id: 1,
    name: "Demo Skills Taxonomy",
    type: "skills_taxonomy",
    format: "csv",
    status: "active",
    rowCount: 120,
    country: "Global",
    isActive: true,
    headers: ["code", "name", "category"],
    previewRows: [
      { code: "IT-410", name: "Information Technology", category: "isco_unit" },
      { code: "AGR-101", name: "Agriculture & Farming", category: "isco_unit" },
    ],
  },
  {
    id: 2,
    name: "Demo Labor Market",
    type: "labor_market",
    format: "csv",
    status: "active",
    rowCount: 340,
    country: "Kenya",
    isActive: true,
    headers: ["title", "sector", "wage_min", "wage_max"],
    previewRows: [
      { title: "Sales Associate", sector: "Retail", wage_min: 300, wage_max: 650 },
      { title: "Extension Assistant", sector: "Agriculture", wage_min: 280, wage_max: 420 },
    ],
  },
];

export function getDemoDatasets(): DemoDataset[] {
  const stored = safeParse<DemoDataset[] | null>(localStorage.getItem(KEY_DATASETS), null);
  if (stored && stored.length > 0) return stored;
  localStorage.setItem(KEY_DATASETS, JSON.stringify(defaultDatasets));
  return defaultDatasets;
}

function setDemoDatasets(next: DemoDataset[]) {
  localStorage.setItem(KEY_DATASETS, JSON.stringify(next));
}

export function createDemoDataset(input: { name: string; type: string; country?: string }) {
  const all = getDemoDatasets();
  const nextId = all.length > 0 ? Math.max(...all.map((d) => d.id)) + 1 : 1;
  const created: DemoDataset = {
    id: nextId,
    name: input.name,
    type: input.type,
    format: "csv",
    status: "uploaded",
    rowCount: 0,
    country: input.country,
    isActive: false,
  };
  setDemoDatasets([created, ...all]);
  return created;
}

export function updateDemoDataset(id: number, patch: Partial<DemoDataset>) {
  const all = getDemoDatasets();
  setDemoDatasets(all.map((item) => (item.id === id ? { ...item, ...patch } : item)));
}

export function deleteDemoDataset(id: number) {
  const all = getDemoDatasets();
  setDemoDatasets(all.filter((item) => item.id !== id));
}

export function activateDemoDataset(id: number) {
  const all = getDemoDatasets();
  const target = all.find((item) => item.id === id);
  if (!target) return;

  const next = all.map((item) => {
    if (item.type === target.type && item.country === target.country) {
      return { ...item, isActive: false };
    }
    return item;
  });

  setDemoDatasets(
    next.map((item) =>
      item.id === id ? { ...item, status: "active", isActive: true } : item,
    ),
  );
}

export function getDemoDatasetById(id: number) {
  return getDemoDatasets().find((item) => item.id === id) ?? null;
}

export function getDemoActiveSummary() {
  return getDemoDatasets().filter((ds) => ds.isActive).reduce((acc, ds) => {
    acc[ds.type] = ds;
    return acc;
  }, {} as Record<string, DemoDataset>);
}

const defaultConfig: DemoConfig = {
  country: "global",
  language: "en",
  datasets: {
    skillsTaxonomy: "1",
    laborMarket: "2",
    automationRisk: "",
  },
  opportunityTypes: ["job", "self_employment", "training"],
};

export function getDemoConfig(): DemoConfig {
  const stored = safeParse<DemoConfig | null>(localStorage.getItem(KEY_CONFIG), null);
  return stored ?? defaultConfig;
}

export function saveDemoConfig(config: DemoConfig) {
  localStorage.setItem(KEY_CONFIG, JSON.stringify(config));
}

export function getDemoAdminDashboard() {
  const profile = getDemoProfile();
  const datasets = getDemoDatasets();
  const opportunities = listDemoOpportunities();
  const risk = getDemoRiskAssessment();

  const counts = {
    users: 1,
    profiles: profile ? 1 : 0,
    datasets: datasets.length,
    opportunities: opportunities.length,
  };

  const topSkills = (profile?.skills ?? []).map((skill) => ({
    rawSkill: skill.rawSkill,
    count: 1,
  }));

  const riskDistribution = risk
    ? [{ riskLevel: risk.riskLevel, count: 1 }]
    : [{ riskLevel: "medium", count: 1 }];

  const bySectorMap = opportunities.reduce((acc, item) => {
    acc[item.sector] = (acc[item.sector] ?? 0) + 1;
    return acc;
  }, {} as Record<string, number>);

  const byTypeMap = opportunities.reduce((acc, item) => {
    acc[item.type] = (acc[item.type] ?? 0) + 1;
    return acc;
  }, {} as Record<string, number>);

  return {
    dashboard: {
      counts,
      activeDatasets: datasets.filter((d) => d.isActive),
    },
    skillGaps: {
      riskDistribution,
      topSkills,
    },
    demandTrends: {
      bySector: Object.entries(bySectorMap).map(([sector, count]) => ({ sector, count })),
      byType: Object.entries(byTypeMap).map(([type, count]) => ({ type, count })),
    },
    datasetHealth: datasets.map((ds) => ({
      id: ds.id,
      name: ds.name,
      type: ds.type,
      status: ds.status,
      totalRows: ds.rowCount,
      invalidRows: 0,
      isActive: ds.isActive,
    })),
  };
}
