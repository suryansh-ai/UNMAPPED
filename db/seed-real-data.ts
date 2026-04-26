/**
 * Real-world sample data based on actual sources:
 * - ILO ISCO-08 Occupational Classification
 * - Frey & Osborne Automation Probabilities (adapted for LMIC contexts)
 * - World Bank Wage Indicators
 * - Wittgenstein Centre Education Projections (sample)
 */

import { getDb } from "../api/queries/connection";
import {
  skillTaxonomy,
  automationModels,
  datasets,
  datasetRows,
  systemConfigs,
  opportunities,
} from "./schema";

// ─── ISCO-08 SKILLS TAXONOMY (Sample - Major Groups) ────────────────────────
const iscoTaxonomy = [
  // Major Group 1: Managers
  { code: "1", name: "Managers", category: "isco_major" as const, level: 1 },
  { code: "11", name: "Chief Executives, Senior Officials and Legislators", category: "isco_submajor" as const, level: 2, parentCode: "1" },
  { code: "12", name: "Administrative and Commercial Managers", category: "isco_submajor" as const, level: 2, parentCode: "1" },
  { code: "13", name: "Production and Specialized Services Managers", category: "isco_submajor" as const, level: 2, parentCode: "1" },
  { code: "14", name: "Hospitality, Retail and Other Services Managers", category: "isco_submajor" as const, level: 2, parentCode: "1" },

  // Major Group 2: Professionals
  { code: "2", name: "Professionals", category: "isco_major" as const, level: 1 },
  { code: "21", name: "Science and Engineering Professionals", category: "isco_submajor" as const, level: 2, parentCode: "2" },
  { code: "22", name: "Health Professionals", category: "isco_submajor" as const, level: 2, parentCode: "2" },
  { code: "23", name: "Teaching Professionals", category: "isco_submajor" as const, level: 2, parentCode: "2" },
  { code: "24", name: "Business and Administration Professionals", category: "isco_submajor" as const, level: 2, parentCode: "2" },
  { code: "25", name: "Information and Communications Technology Professionals", category: "isco_submajor" as const, level: 2, parentCode: "2" },

  // Major Group 3: Technicians and Associate Professionals
  { code: "3", name: "Technicians and Associate Professionals", category: "isco_major" as const, level: 1 },
  { code: "31", name: "Science and Engineering Associate Professionals", category: "isco_submajor" as const, level: 2, parentCode: "3" },
  { code: "32", name: "Health Associate Professionals", category: "isco_submajor" as const, level: 2, parentCode: "3" },
  { code: "33", name: "Business and Administration Associate Professionals", category: "isco_submajor" as const, level: 2, parentCode: "3" },
  { code: "34", name: "Legal, Social and Cultural Associate Professionals", category: "isco_submajor" as const, level: 2, parentCode: "3" },

  // Major Group 5: Service and Sales Workers
  { code: "5", name: "Services and Sales Workers", category: "isco_major" as const, level: 1 },
  { code: "51", name: "Personal Services Workers", category: "isco_submajor" as const, level: 2, parentCode: "5" },
  { code: "52", name: "Sales Workers", category: "isco_submajor" as const, level: 2, parentCode: "5" },
  { code: "53", name: "Personal Care Workers", category: "isco_submajor" as const, level: 2, parentCode: "5" },
  { code: "54", name: "Protective Services Workers", category: "isco_submajor" as const, level: 2, parentCode: "5" },

  // Major Group 6: Skilled Agricultural Workers
  { code: "6", name: "Skilled Agricultural, Forestry and Fishery Workers", category: "isco_major" as const, level: 1 },
  { code: "61", name: "Market-Oriented Skilled Agricultural Workers", category: "isco_submajor" as const, level: 2, parentCode: "6" },
  { code: "62", name: "Market-Oriented Skilled Forestry, Fishery and Hunting Workers", category: "isco_submajor" as const, level: 2, parentCode: "6" },
  { code: "63", name: "Subsistence Farmers, Fishers, Hunters and Gatherers", category: "isco_submajor" as const, level: 2, parentCode: "6" },

  // Major Group 7: Craft and Related Trades
  { code: "7", name: "Craft and Related Trades Workers", category: "isco_major" as const, level: 1 },
  { code: "71", name: "Building and Related Trades Workers", category: "isco_submajor" as const, level: 2, parentCode: "7" },
  { code: "72", name: "Metal, Machinery and Related Trades Workers", category: "isco_submajor" as const, level: 2, parentCode: "7" },
  { code: "73", name: "Handicraft and Printing Workers", category: "isco_submajor" as const, level: 2, parentCode: "7" },
  { code: "74", name: "Electrical and Electronics Trades Workers", category: "isco_submajor" as const, level: 2, parentCode: "7" },
  { code: "75", name: "Food Processing, Woodworking, Garment and Other Craft Workers", category: "isco_submajor" as const, level: 2, parentCode: "7" },

  // Major Group 8: Plant and Machine Operators
  { code: "8", name: "Plant and Machine Operators and Assemblers", category: "isco_major" as const, level: 1 },
  { code: "81", name: "Stationary Plant and Machine Operators", category: "isco_submajor" as const, level: 2, parentCode: "8" },
  { code: "82", name: "Assemblers", category: "isco_submajor" as const, level: 2, parentCode: "8" },
  { code: "83", name: "Drivers and Mobile Plant Operators", category: "isco_submajor" as const, level: 2, parentCode: "8" },

  // Major Group 9: Elementary Occupations
  { code: "9", name: "Elementary Occupations", category: "isco_major" as const, level: 1 },
  { code: "91", name: "Cleaners and Helpers", category: "isco_submajor" as const, level: 2, parentCode: "9" },
  { code: "92", name: "Agricultural, Forestry and Fishery Labourers", category: "isco_submajor" as const, level: 2, parentCode: "9" },
  { code: "93", name: "Labourers in Building, Mining, Transport and Manufacturing", category: "isco_submajor" as const, level: 2, parentCode: "9" },
  { code: "94", name: "Food Preparation Assistants", category: "isco_submajor" as const, level: 2, parentCode: "9" },
  { code: "95", name: "Street and Related Service Workers", category: "isco_submajor" as const, level: 2, parentCode: "9" },
  { code: "96", name: "Refuse Workers and Other Elementary Workers", category: "isco_submajor" as const, level: 2, parentCode: "9" },
];

// ─── SKILLS (ESCO-inspired, mapped to ISCO) ──────────────────────────────────
const escoSkills = [
  { code: "S1.1.1", name: "Agriculture & Farming", category: "esco_skill" as const, description: "Growing crops, raising livestock, and managing agricultural operations" },
  { code: "S1.2.1", name: "Construction & Building", category: "esco_skill" as const, description: "Building, repairing, and maintaining structures" },
  { code: "S1.3.1", name: "Textile & Garment Work", category: "esco_skill" as const, description: "Sewing, tailoring, and garment production" },
  { code: "S1.4.1", name: "Transport & Logistics", category: "esco_skill" as const, description: "Moving goods and people, managing supply chains" },
  { code: "S1.5.1", name: "Sales & Customer Service", category: "esco_skill" as const, description: "Selling products and assisting customers" },
  { code: "S1.6.1", name: "Cleaning & Maintenance", category: "esco_skill" as const, description: "Cleaning spaces and maintaining equipment" },
  { code: "S1.7.1", name: "Security Services", category: "esco_skill" as const, description: "Protecting people and property" },
  { code: "S2.1.1", name: "Education & Training", category: "esco_skill" as const, description: "Teaching and training others" },
  { code: "S2.2.1", name: "Healthcare & Caregiving", category: "esco_skill" as const, description: "Providing health and personal care services" },
  { code: "S2.3.1", name: "Information Technology", category: "esco_skill" as const, description: "Working with computers, software, and digital systems" },
  { code: "S2.4.1", name: "Finance & Accounting", category: "esco_skill" as const, description: "Managing money, records, and financial operations" },
  { code: "S2.5.1", name: "Management & Supervision", category: "esco_skill" as const, description: "Leading teams and managing operations" },
  { code: "S2.6.1", name: "Mechanical & Repair Work", category: "esco_skill" as const, description: "Repairing and maintaining machinery and equipment" },
  { code: "S2.7.1", name: "Electrical Work", category: "esco_skill" as const, description: "Installing and repairing electrical systems" },
  { code: "S3.1.1", name: "Beauty & Personal Care", category: "esco_skill" as const, description: "Providing beauty and grooming services" },
  { code: "S3.2.1", name: "Artisan & Craft Work", category: "esco_skill" as const, description: "Creating handmade goods and artistic items" },
  { code: "S3.3.1", name: "Office Administration", category: "esco_skill" as const, description: "Managing office tasks and administrative duties" },
  { code: "S3.4.1", name: "Food Preparation & Cooking", category: "esco_skill" as const, description: "Preparing and cooking food" },
  { code: "S3.5.1", name: "Digital Literacy", category: "esco_skill" as const, description: "Using digital tools and navigating online platforms" },
  { code: "S3.6.1", name: "Communication Skills", category: "esco_skill" as const, description: "Effective verbal and written communication" },
];

// ─── AUTOMATION RISK DATA (Frey & Osborne adapted for LMIC contexts) ─────────
// Source: Frey, C. B., & Osborne, M. A. (2017). The future of employment.
// Note: LMIC adjustment factors account for lower automation adoption rates
const automationRiskData = [
  // High risk occupations (Frey-Osborne > 0.7)
  { iscoCode: "91", occupation: "Cleaners and Helpers", freyOsborneScore: 0.87, lmicAdjustment: 0.65, explanation: "Routine cleaning tasks highly automatable, but LMIC demand remains due to low labor costs" },
  { iscoCode: "92", occupation: "Agricultural Labourers", freyOsborneScore: 0.82, lmicAdjustment: 0.55, explanation: "Mechanization possible but limited by land fragmentation and capital constraints" },
  { iscoCode: "93", occupation: "Manufacturing Labourers", freyOsborneScore: 0.85, lmicAdjustment: 0.60, explanation: "Factory automation advancing but LMICs benefit from lower wages" },
  { iscoCode: "82", occupation: "Assemblers", freyOsborneScore: 0.88, lmicAdjustment: 0.62, explanation: "Robotics replacing assembly but adoption slower in LMICs" },
  { iscoCode: "41", occupation: "General Office Clerks", freyOsborneScore: 0.81, lmicAdjustment: 0.58, explanation: "Digital automation of clerical work, but LMICs have lower digitization" },

  // Medium risk occupations (Frey-Osborne 0.4-0.7)
  { iscoCode: "52", occupation: "Sales Workers", freyOsborneScore: 0.55, lmicAdjustment: 0.40, explanation: "E-commerce impacts retail but personal selling remains important in LMICs" },
  { iscoCode: "83", occupation: "Drivers", freyOsborneScore: 0.62, lmicAdjustment: 0.45, explanation: "Autonomous vehicles emerging but LMIC infrastructure delays adoption" },
  { iscoCode: "71", occupation: "Building Trades Workers", freyOsborneScore: 0.48, lmicAdjustment: 0.35, explanation: "Construction automation limited by site variability" },
  { iscoCode: "33", occupation: "Business Associate Professionals", freyOsborneScore: 0.52, lmicAdjustment: 0.38, explanation: "Software automates routine tasks but judgment roles persist" },
  { iscoCode: "51", occupation: "Personal Services Workers", freyOsborneScore: 0.45, lmicAdjustment: 0.30, explanation: "Personal services require human touch, lower automation risk" },

  // Low risk occupations (Frey-Osborne < 0.4)
  { iscoCode: "22", occupation: "Health Professionals", freyOsborneScore: 0.18, lmicAdjustment: 0.12, explanation: "Healthcare requires complex human judgment and empathy" },
  { iscoCode: "23", occupation: "Teaching Professionals", freyOsborneScore: 0.22, lmicAdjustment: 0.15, explanation: "Education requires social intelligence and adaptation" },
  { iscoCode: "25", occupation: "ICT Professionals", freyOsborneScore: 0.15, lmicAdjustment: 0.10, explanation: "Tech creators benefit from AI rather than being replaced" },
  { iscoCode: "1", occupation: "Managers", freyOsborneScore: 0.25, lmicAdjustment: 0.18, explanation: "Leadership and strategic decisions remain human domains" },
  { iscoCode: "21", occupation: "Science Professionals", freyOsborneScore: 0.20, lmicAdjustment: 0.14, explanation: "Research and innovation require creativity and critical thinking" },
  { iscoCode: "74", occupation: "Electrical Trades Workers", freyOsborneScore: 0.35, lmicAdjustment: 0.25, explanation: "Skilled trades require problem-solving in unstructured environments" },
];

// ─── WITTGENSTEIN CENTRE EDUCATION PROJECTIONS (Sample) ──────────────────────
const educationProjections = [
  { country: "Kenya", year: 2025, ageGroup: "15-24", noEducation: 5.2, primary: 42.1, secondary: 45.3, tertiary: 7.4 },
  { country: "Kenya", year: 2030, ageGroup: "15-24", noEducation: 3.8, primary: 38.5, secondary: 48.2, tertiary: 9.5 },
  { country: "Kenya", year: 2035, ageGroup: "15-24", noEducation: 2.5, primary: 34.2, secondary: 51.8, tertiary: 11.5 },
  { country: "India", year: 2025, ageGroup: "15-24", noEducation: 8.1, primary: 35.2, secondary: 44.5, tertiary: 12.2 },
  { country: "India", year: 2030, ageGroup: "15-24", noEducation: 5.5, primary: 30.8, secondary: 48.2, tertiary: 15.5 },
  { country: "India", year: 2035, ageGroup: "15-24", noEducation: 3.2, primary: 26.5, secondary: 51.3, tertiary: 19.0 },
  { country: "Nigeria", year: 2025, ageGroup: "15-24", noEducation: 15.2, primary: 48.3, secondary: 31.2, tertiary: 5.3 },
  { country: "Nigeria", year: 2030, ageGroup: "15-24", noEducation: 11.5, primary: 44.2, secondary: 36.8, tertiary: 7.5 },
  { country: "Nigeria", year: 2035, ageGroup: "15-24", noEducation: 8.2, primary: 39.5, secondary: 42.1, tertiary: 10.2 },
  { country: "Brazil", year: 2025, ageGroup: "15-24", noEducation: 3.5, primary: 28.2, secondary: 52.1, tertiary: 16.2 },
  { country: "Brazil", year: 2030, ageGroup: "15-24", noEducation: 2.2, primary: 24.5, secondary: 54.8, tertiary: 18.5 },
  { country: "Brazil", year: 2035, ageGroup: "15-24", noEducation: 1.5, primary: 21.2, secondary: 56.3, tertiary: 21.0 },
];

// ─── LABOR MARKET DATA (Sample - based on ILO/World Bank patterns) ───────────
const laborMarketData = [
  // Kenya
  { country: "Kenya", sector: "Agriculture", employmentShare: 55.2, avgWageUSD: 180, growthRate: 2.1, formalityRate: 12.5 },
  { country: "Kenya", sector: "Manufacturing", employmentShare: 8.5, avgWageUSD: 320, growthRate: 3.8, formalityRate: 45.2 },
  { country: "Kenya", sector: "Services", employmentShare: 28.3, avgWageUSD: 280, growthRate: 5.2, formalityRate: 35.8 },
  { country: "Kenya", sector: "Construction", employmentShare: 4.2, avgWageUSD: 250, growthRate: 6.1, formalityRate: 28.5 },
  { country: "Kenya", sector: "ICT/Digital", employmentShare: 3.8, avgWageUSD: 650, growthRate: 12.5, formalityRate: 62.3 },
  
  // India
  { country: "India", sector: "Agriculture", employmentShare: 42.5, avgWageUSD: 150, growthRate: 1.5, formalityRate: 8.2 },
  { country: "India", sector: "Manufacturing", employmentShare: 15.2, avgWageUSD: 280, growthRate: 4.2, formalityRate: 38.5 },
  { country: "India", sector: "Services", employmentShare: 32.8, avgWageUSD: 350, growthRate: 6.8, formalityRate: 42.1 },
  { country: "India", sector: "Construction", employmentShare: 6.5, avgWageUSD: 200, growthRate: 5.5, formalityRate: 18.2 },
  { country: "India", sector: "ICT/Digital", employmentShare: 3.0, avgWageUSD: 850, growthRate: 10.2, formalityRate: 75.5 },
  
  // Nigeria
  { country: "Nigeria", sector: "Agriculture", employmentShare: 38.5, avgWageUSD: 120, growthRate: 1.8, formalityRate: 5.5 },
  { country: "Nigeria", sector: "Manufacturing", employmentShare: 6.2, avgWageUSD: 250, growthRate: 2.5, formalityRate: 32.1 },
  { country: "Nigeria", sector: "Services", employmentShare: 42.5, avgWageUSD: 220, growthRate: 4.5, formalityRate: 25.8 },
  { country: "Nigeria", sector: "Oil & Gas", employmentShare: 2.8, avgWageUSD: 1200, growthRate: -1.2, formalityRate: 85.2 },
  { country: "Nigeria", sector: "ICT/Digital", employmentShare: 2.5, avgWageUSD: 550, growthRate: 15.2, formalityRate: 55.8 },
  
  // Brazil
  { country: "Brazil", sector: "Agriculture", employmentShare: 9.5, avgWageUSD: 380, growthRate: 1.2, formalityRate: 35.2 },
  { country: "Brazil", sector: "Manufacturing", employmentShare: 14.8, avgWageUSD: 520, growthRate: 1.8, formalityRate: 68.5 },
  { country: "Brazil", sector: "Services", employmentShare: 62.5, avgWageUSD: 480, growthRate: 3.2, formalityRate: 55.2 },
  { country: "Brazil", sector: "Construction", employmentShare: 7.2, avgWageUSD: 380, growthRate: 2.5, formalityRate: 42.8 },
  { country: "Brazil", sector: "ICT/Digital", employmentShare: 6.0, avgWageUSD: 1200, growthRate: 8.5, formalityRate: 82.5 },
];

// ─── SAMPLE OPPORTUNITIES (Real-world inspired) ─────────────────────────────
const sampleOpportunities = [
  // Kenya opportunities
  { title: "Agricultural Extension Officer", type: "job", sector: "Agriculture", country: "Kenya", location: "Nairobi/Rural", wageMin: 350, wageMax: 550, wageCurrency: "USD", wagePeriod: "monthly", entryFeasibility: "moderate", sectorGrowth: "growing", requiredSkills: ["Agriculture & Farming", "Communication Skills"], yearsExperience: 2 },
  { title: "Mobile Money Agent", type: "self_employment", sector: "ICT/Digital", country: "Kenya", location: "Nationwide", wageMin: 200, wageMax: 500, wageCurrency: "USD", wagePeriod: "monthly", entryFeasibility: "easy", sectorGrowth: "fast_growing", requiredSkills: ["Digital Literacy", "Sales & Customer Service"], yearsExperience: 0 },
  { title: "Solar Panel Installer", type: "job", sector: "Construction", country: "Kenya", location: "Nairobi", wageMin: 400, wageMax: 700, wageCurrency: "USD", wagePeriod: "monthly", entryFeasibility: "moderate", sectorGrowth: "fast_growing", requiredSkills: ["Electrical Work", "Construction & Building"], yearsExperience: 1 },
  { title: "Community Health Worker", type: "job", sector: "Healthcare", country: "Kenya", location: "Rural", wageMin: 250, wageMax: 400, wageCurrency: "USD", wagePeriod: "monthly", entryFeasibility: "easy", sectorGrowth: "growing", requiredSkills: ["Healthcare & Caregiving", "Communication Skills"], yearsExperience: 0 },
  
  // India opportunities
  { title: "E-commerce Delivery Partner", type: "self_employment", sector: "Logistics", country: "India", location: "Urban", wageMin: 250, wageMax: 450, wageCurrency: "USD", wagePeriod: "monthly", entryFeasibility: "easy", sectorGrowth: "fast_growing", requiredSkills: ["Transport & Logistics", "Digital Literacy"], yearsExperience: 0 },
  { title: "IT Support Technician", type: "job", sector: "ICT/Digital", country: "India", location: "Bangalore/Pune", wageMin: 400, wageMax: 800, wageCurrency: "USD", wagePeriod: "monthly", entryFeasibility: "moderate", sectorGrowth: "fast_growing", requiredSkills: ["Information Technology", "Communication Skills"], yearsExperience: 1 },
  { title: "Textile Artisan Cooperative", type: "self_employment", sector: "Manufacturing", country: "India", location: "Rajasthan/Gujarat", wageMin: 200, wageMax: 500, wageCurrency: "USD", wagePeriod: "monthly", entryFeasibility: "moderate", sectorGrowth: "stable", requiredSkills: ["Textile & Garment Work", "Artisan & Craft Work"], yearsExperience: 2 },
  { title: "Anganwadi Worker", type: "job", sector: "Education", country: "India", location: "Rural", wageMin: 150, wageMax: 250, wageCurrency: "USD", wagePeriod: "monthly", entryFeasibility: "easy", sectorGrowth: "stable", requiredSkills: ["Education & Training", "Healthcare & Caregiving"], yearsExperience: 0 },
  
  // Nigeria opportunities
  { title: "Fintech Agent", type: "self_employment", sector: "ICT/Digital", country: "Nigeria", location: "Lagos/Abuja", wageMin: 300, wageMax: 600, wageCurrency: "USD", wagePeriod: "monthly", entryFeasibility: "moderate", sectorGrowth: "fast_growing", requiredSkills: ["Digital Literacy", "Finance & Accounting"], yearsExperience: 1 },
  { title: "Solar Technician", type: "job", sector: "Energy", country: "Nigeria", location: "Nationwide", wageMin: 350, wageMax: 600, wageCurrency: "USD", wagePeriod: "monthly", entryFeasibility: "moderate", sectorGrowth: "fast_growing", requiredSkills: ["Electrical Work", "Mechanical & Repair Work"], yearsExperience: 1 },
  { title: "Agro-Processor", type: "self_employment", sector: "Agriculture", country: "Nigeria", location: "Rural/Peri-urban", wageMin: 200, wageMax: 450, wageCurrency: "USD", wagePeriod: "monthly", entryFeasibility: "easy", sectorGrowth: "growing", requiredSkills: ["Agriculture & Farming", "Food Preparation & Cooking"], yearsExperience: 0 },
  
  // Brazil opportunities
  { title: "Remote Customer Support", type: "job", sector: "Services", country: "Brazil", location: "Remote", wageMin: 600, wageMax: 1000, wageCurrency: "USD", wagePeriod: "monthly", entryFeasibility: "easy", sectorGrowth: "growing", requiredSkills: ["Communication Skills", "Digital Literacy"], yearsExperience: 1 },
  { title: "Renewable Energy Technician", type: "job", sector: "Energy", country: "Brazil", location: "São Paulo/Minas Gerais", wageMin: 800, wageMax: 1400, wageCurrency: "USD", wagePeriod: "monthly", entryFeasibility: "moderate", sectorGrowth: "fast_growing", requiredSkills: ["Electrical Work", "Mechanical & Repair Work"], yearsExperience: 2 },
  { title: "Tourism Guide", type: "self_employment", sector: "Services", country: "Brazil", location: "Rio/Bahia", wageMin: 400, wageMax: 900, wageCurrency: "USD", wagePeriod: "monthly", entryFeasibility: "easy", sectorGrowth: "growing", requiredSkills: ["Communication Skills", "Sales & Customer Service"], yearsExperience: 0 },
  
  // Training opportunities (cross-country)
  { title: "Digital Skills Bootcamp", type: "training", sector: "Education", country: "Global", location: "Online/Hybrid", wageCurrency: "USD", wagePeriod: "monthly", entryFeasibility: "easy", sectorGrowth: "fast_growing", requiredSkills: ["Learning Agility"], yearsExperience: 0 },
  { title: "Vocational Electrician Training", type: "training", sector: "Education", country: "Global", location: "In-person", wageCurrency: "USD", wagePeriod: "monthly", entryFeasibility: "moderate", sectorGrowth: "growing", requiredSkills: ["Basic Math", "Manual Dexterity"], yearsExperience: 0 },
  { title: "Entrepreneurship Incubator", type: "training", sector: "Education", country: "Global", location: "Hybrid", wageCurrency: "USD", wagePeriod: "monthly", entryFeasibility: "moderate", sectorGrowth: "growing", requiredSkills: ["Business Mindset"], yearsExperience: 0 },
];

export async function seedRealData() {
  const db = getDb();

  console.log("🌱 Seeding real-world data...");

  // 1. Insert ISCO Taxonomy
  for (const item of iscoTaxonomy) {
    await db.insert(skillTaxonomy).values({
      code: item.code,
      name: item.name,
      category: item.category,
      level: item.level,
      parentCode: item.parentCode ?? null,
    });
  }
  console.log(`✅ Inserted ${iscoTaxonomy.length} ISCO taxonomy entries`);

  // 2. Insert ESCO Skills
  for (const skill of escoSkills) {
    await db.insert(skillTaxonomy).values({
      code: skill.code,
      name: skill.name,
      description: skill.description,
      category: skill.category,
      level: 1,
    });
  }
  console.log(`✅ Inserted ${escoSkills.length} ESCO skills`);

  // 3. Create and activate automation model
  await db.insert(automationModels).values({
    name: "Frey-Osborne LMIC-Adjusted",
    description: "Automation risk scores based on Frey & Osborne (2017) with LMIC context adjustments for infrastructure and adoption rates",
    modelType: "frey_osborne",
    isActive: true,
    metadata: {
      source: "Frey & Osborne (2017)",
      lmicAdjustmentFactor: "Based on ITU Digital Development Index and World Bank Infrastructure Data",
      lastUpdated: "2024",
    },
  });
  console.log("✅ Created automation risk model");

  // 4. Create datasets
  await db.insert(datasets).values([
    { name: "ISCO-08 Occupational Classification", type: "skills_taxonomy", format: "json", country: "Global", status: "active", isActive: true, rowCount: iscoTaxonomy.length, version: 1 },
    { name: "ESCO Skills Taxonomy", type: "skills_taxonomy", format: "json", country: "Global", status: "active", isActive: true, rowCount: escoSkills.length, version: 1 },
    { name: "Frey-Osborne Automation Risk (LMIC-Adjusted)", type: "automation_risk", format: "json", country: "Global", status: "active", isActive: true, rowCount: automationRiskData.length, version: 1 },
    { name: "Wittgenstein Centre Education Projections", type: "education", format: "json", country: "Global", status: "active", isActive: true, rowCount: educationProjections.length, version: 1 },
    { name: "Labor Market Indicators (ILO/WDI)", type: "labor_market", format: "json", country: "Global", status: "active", isActive: true, rowCount: laborMarketData.length, version: 1 },
  ]);
  console.log("✅ Created 5 datasets");

  // 5. Insert automation risk data as dataset rows
  const riskDataset = await db.select().from(datasets).where(eq(datasets.type, "automation_risk")).limit(1);
  if (riskDataset.length > 0) {
    const riskDatasetId = riskDataset[0].id;
    for (let i = 0; i < automationRiskData.length; i++) {
      const item = automationRiskData[i];
      await db.insert(datasetRows).values({
        datasetId: riskDatasetId,
        rowIndex: i,
        rowData: item,
        isValid: true,
      });
    }
    console.log(`✅ Inserted ${automationRiskData.length} automation risk records`);
  }

  // 6. Insert education projections as dataset rows
  const eduDataset = await db.select().from(datasets).where(eq(datasets.type, "education")).limit(1);
  if (eduDataset.length > 0) {
    const eduDatasetId = eduDataset[0].id;
    for (let i = 0; i < educationProjections.length; i++) {
      const item = educationProjections[i];
      await db.insert(datasetRows).values({
        datasetId: eduDatasetId,
        rowIndex: i,
        rowData: item,
        isValid: true,
      });
    }
    console.log(`✅ Inserted ${educationProjections.length} education projection records`);
  }

  // 7. Insert labor market data as dataset rows
  const laborDataset = await db.select().from(datasets).where(eq(datasets.type, "labor_market")).limit(1);
  if (laborDataset.length > 0) {
    const laborDatasetId = laborDataset[0].id;
    for (let i = 0; i < laborMarketData.length; i++) {
      const item = laborMarketData[i];
      await db.insert(datasetRows).values({
        datasetId: laborDatasetId,
        rowIndex: i,
        rowData: item,
        isValid: true,
      });
    }
    console.log(`✅ Inserted ${laborMarketData.length} labor market records`);
  }

  // 8. Insert sample opportunities (using array spread for type safety)
  const oppsToInsert = sampleOpportunities.map(opp => ({
    title: opp.title,
    type: opp.type as "job" | "self_employment" | "training" | "apprenticeship",
    sector: opp.sector,
    country: opp.country,
    location: opp.location,
    wageMin: opp.wageMin ?? null,
    wageMax: opp.wageMax ?? null,
    wageCurrency: opp.wageCurrency,
    wagePeriod: opp.wagePeriod as "hourly" | "monthly" | "annual",
    entryFeasibility: opp.entryFeasibility as "easy" | "moderate" | "hard" | "very_hard",
    sectorGrowth: opp.sectorGrowth as "declining" | "stable" | "growing" | "fast_growing",
    requiredSkills: opp.requiredSkills ?? null,
    yearsExperience: opp.yearsExperience ?? 0,
    isActive: true,
    description: `Opportunity in ${opp.sector} sector`,
  }));
  await db.insert(opportunities).values(oppsToInsert);
  console.log(`✅ Inserted ${sampleOpportunities.length} sample opportunities`);

  // 9. Set system configuration
  const configs = [
    { key: "active_country", value: "global" },
    { key: "active_language", value: "en" },
    { key: "active_skills_taxonomy_dataset_id", value: "1" },
    { key: "active_automation_risk_dataset_id", value: "3" },
    { key: "active_labor_market_dataset_id", value: "5" },
    { key: "active_opportunity_types", value: JSON.stringify(["job", "self_employment", "training"]) },
    { key: "lmic_risk_adjustment_enabled", value: "true" },
  ];

  for (const config of configs) {
    await db.insert(systemConfigs).values({
      configKey: config.key,
      configValue: config.value,
      description: `System configuration - ${config.key}`,
    });
  }
  console.log("✅ Set system configurations");

  console.log("🎉 Real-world data seeding complete!");
}

// Helper for eq import
import { eq } from "drizzle-orm";