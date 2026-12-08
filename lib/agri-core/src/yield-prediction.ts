export interface YieldPredictionInput {
  cropName: string;
  areaAcres: number;
  soilType: string;
  irrigation: "rainfed" | "limited" | "canal_borewell" | "drip";
  nutrientLevel: "low" | "balanced" | "high";
  weatherOutlook: "favorable" | "dry_stress" | "excess_rain";
  seedPractice: "standard" | "improved_certified";
  expectedPricePerQuintal?: number;
}

export interface YieldFactorDetail {
  factor: string;
  multiplier: number;
  impactPct: number;
  explanation: string;
}

export interface YieldPredictionResult {
  cropName: string;
  areaAcres: number;
  areaHectares: number;
  baselineQuintalsPerAcre: number;
  estimatedQuintalsPerAcre: number;
  lowQuintalsPerAcre: number;
  highQuintalsPerAcre: number;
  totalEstimatedQuintals: number;
  totalLowQuintals: number;
  totalHighQuintals: number;
  totalEstimatedKg: number;
  uncertaintyPct: number;
  estimatedGrossInr: { low: number; mid: number; high: number } | null;
  factors: YieldFactorDetail[];
  modelDocumentation: string;
  disclaimer: string;
}

interface CropYieldBaseline {
  quintalsPerAcre: number;
  idealSoils: string[];
  waterSensitivity: "low" | "moderate" | "high";
}

// Documented ICAR / Gujarat state reference yield bands (quintals per acre)
const CROP_BASELINES: Record<string, CropYieldBaseline> = {
  wheat: { quintalsPerAcre: 16.5, idealSoils: ["loamy", "clay", "silty"], waterSensitivity: "moderate" },
  groundnut: { quintalsPerAcre: 9.5, idealSoils: ["sandy", "loamy", "silty"], waterSensitivity: "moderate" },
  cotton: { quintalsPerAcre: 10.5, idealSoils: ["clay", "loamy", "silty"], waterSensitivity: "moderate" },
  onion: { quintalsPerAcre: 95, idealSoils: ["loamy", "sandy", "silty"], waterSensitivity: "high" },
  potato: { quintalsPerAcre: 105, idealSoils: ["sandy", "loamy"], waterSensitivity: "high" },
  tomato: { quintalsPerAcre: 115, idealSoils: ["loamy", "sandy", "silty"], waterSensitivity: "high" },
  cumin: { quintalsPerAcre: 3.8, idealSoils: ["sandy", "loamy"], waterSensitivity: "low" },
  bajra: { quintalsPerAcre: 9.0, idealSoils: ["sandy", "loamy"], waterSensitivity: "low" },
  mustard: { quintalsPerAcre: 7.5, idealSoils: ["loamy", "sandy", "silty"], waterSensitivity: "low" },
  paddy: { quintalsPerAcre: 20.0, idealSoils: ["clay", "loamy", "silty"], waterSensitivity: "high" },
  sugarcane: { quintalsPerAcre: 360, idealSoils: ["loamy", "clay"], waterSensitivity: "high" },
  castor: { quintalsPerAcre: 9.0, idealSoils: ["sandy", "loamy"], waterSensitivity: "low" },
};

function findBaseline(cropName: string): { key: string; baseline: CropYieldBaseline; known: boolean } {
  const normalized = cropName.trim().toLowerCase();
  for (const [key, baseline] of Object.entries(CROP_BASELINES)) {
    if (normalized.includes(key)) {
      return { key, baseline, known: true };
    }
  }
  return {
    key: "generic",
    baseline: { quintalsPerAcre: 12.0, idealSoils: ["loamy", "silty"], waterSensitivity: "moderate" },
    known: false,
  };
}

export function predictCropYield(input: YieldPredictionInput): YieldPredictionResult {
  const areaAcres = Math.max(0.1, input.areaAcres);
  const areaHectares = Math.round(areaAcres * 0.404686 * 100) / 100;
  const { baseline, known } = findBaseline(input.cropName);
  const soil = input.soilType.trim().toLowerCase();

  const factors: YieldFactorDetail[] = [];

  // 1. Soil compatibility
  const soilMult = baseline.idealSoils.includes(soil) ? 1.04 : 0.88;
  factors.push({
    factor: "Soil suitability",
    multiplier: soilMult,
    impactPct: Math.round((soilMult - 1) * 100),
    explanation: baseline.idealSoils.includes(soil)
      ? `${soil} soil aligns with ${input.cropName}'s root and drainage profile.`
      : `${soil} soil is suboptimal compared to ${baseline.idealSoils.join(", ")}.`,
  });

  // 2. Irrigation factor
  const irrigationMap: Record<YieldPredictionInput["irrigation"], Record<CropYieldBaseline["waterSensitivity"], number>> = {
    rainfed: { low: 0.92, moderate: 0.78, high: 0.62 },
    limited: { low: 1.0, moderate: 0.9, high: 0.8 },
    canal_borewell: { low: 1.02, moderate: 1.05, high: 1.05 },
    drip: { low: 1.05, moderate: 1.12, high: 1.15 },
  };
  const irrMult = irrigationMap[input.irrigation][baseline.waterSensitivity];
  factors.push({
    factor: "Water & irrigation",
    multiplier: irrMult,
    impactPct: Math.round((irrMult - 1) * 100),
    explanation: `${input.irrigation.replace("_", "/")} irrigation for a ${baseline.waterSensitivity} water-sensitivity crop.`,
  });

  // 3. Nutrient / Fertilizer adequacy
  const nutrientMult =
    input.nutrientLevel === "high" ? 1.08 : input.nutrientLevel === "balanced" ? 1.0 : 0.82;
  factors.push({
    factor: "Nutrient management",
    multiplier: nutrientMult,
    impactPct: Math.round((nutrientMult - 1) * 100),
    explanation:
      input.nutrientLevel === "balanced"
        ? "Soil-test aligned NPK schedule."
        : input.nutrientLevel === "high"
          ? "Optimal basal + split fertigation."
          : "Nutrient deficit reduces potential biomass and grain filling.",
  });

  // 4. Weather outlook
  const weatherMult =
    input.weatherOutlook === "favorable"
      ? 1.03
      : input.weatherOutlook === "dry_stress"
        ? 0.84
        : 0.82;
  factors.push({
    factor: "Seasonal weather outlook",
    multiplier: weatherMult,
    impactPct: Math.round((weatherMult - 1) * 100),
    explanation:
      input.weatherOutlook === "favorable"
        ? "Normal temperature and moisture window."
        : input.weatherOutlook === "dry_stress"
          ? "Heat/moisture deficit risk increases yield variability."
          : "Excess rainfall increases waterlogging and fungal risk.",
  });

  // 5. Seed & agronomic practice
  const seedMult = input.seedPractice === "improved_certified" ? 1.07 : 0.96;
  factors.push({
    factor: "Seed & crop management",
    multiplier: seedMult,
    impactPct: Math.round((seedMult - 1) * 100),
    explanation:
      input.seedPractice === "improved_certified"
        ? "Certified variety + timely weeding/pest scouting."
        : "Standard farm-saved seed and conventional management.",
  });

  const combinedMult = factors.reduce((prod, f) => prod * f.multiplier, 1);
  const estPerAcre = Math.round(baseline.quintalsPerAcre * combinedMult * 10) / 10;

  // Uncertainty widens if weather stress, rainfed, or generic fallback crop
  let uncertaintyPct = known ? 14 : 25;
  if (input.irrigation === "rainfed") uncertaintyPct += 6;
  if (input.weatherOutlook !== "favorable") uncertaintyPct += 5;

  const lowPerAcre = Math.round(estPerAcre * (1 - uncertaintyPct / 100) * 10) / 10;
  const highPerAcre = Math.round(estPerAcre * (1 + uncertaintyPct / 100) * 10) / 10;

  const totalEst = Math.round(estPerAcre * areaAcres * 10) / 10;
  const totalLow = Math.round(lowPerAcre * areaAcres * 10) / 10;
  const totalHigh = Math.round(highPerAcre * areaAcres * 10) / 10;

  const price =
    typeof input.expectedPricePerQuintal === "number" &&
    Number.isFinite(input.expectedPricePerQuintal) &&
    input.expectedPricePerQuintal > 0
      ? input.expectedPricePerQuintal
      : null;

  const estimatedGrossInr = price
    ? {
        low: Math.round(totalLow * price),
        mid: Math.round(totalEst * price),
        high: Math.round(totalHigh * price),
      }
    : null;

  return {
    cropName: input.cropName.trim(),
    areaAcres,
    areaHectares,
    baselineQuintalsPerAcre: baseline.quintalsPerAcre,
    estimatedQuintalsPerAcre: estPerAcre,
    lowQuintalsPerAcre: lowPerAcre,
    highQuintalsPerAcre: highPerAcre,
    totalEstimatedQuintals: totalEst,
    totalLowQuintals: totalLow,
    totalHighQuintals: totalHigh,
    totalEstimatedKg: Math.round(totalEst * 100),
    uncertaintyPct,
    estimatedGrossInr,
    factors,
    modelDocumentation:
      "Multiplicative Agronomic Baseline Model (v1): Yield = Crop Reference Baseline × Soil Factor × Irrigation Factor × Nutrient Factor × Weather Factor × Seed Practice Factor, bounded by a ±" +
      uncertaintyPct +
      "% uncertainty interval.",
    disclaimer:
      "This is a planning estimate, not a guaranteed harvest outcome or insurance benchmark. Actual yields depend on pest pressure, extreme weather, and timely field operations.",
  };
}
