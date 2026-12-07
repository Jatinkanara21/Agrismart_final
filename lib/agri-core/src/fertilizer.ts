export type SoilType = "sandy" | "clay" | "loamy" | "silt" | "peaty" | "chalky" | "black" | "red" | (string & {});

export interface FertilizerInput {
  soilType: string;
  nitrogen: number;
  phosphorus: number;
  potassium: number;
  ph: number;
  cropName?: string | null;
}

export interface FertilizerResult {
  fertilizerName: string;
  dosage: string;
  schedule: string;
  notes: string;
}

/** Rule-based fertilizer recommendation engine. */
export function recommendFertilizer(input: FertilizerInput): FertilizerResult {
  const { nitrogen, phosphorus, potassium, ph, soilType, cropName } = input;

  // Determine NPK deficiencies
  const lowN = nitrogen < 40;
  const lowP = phosphorus < 25;
  const lowK = potassium < 40;

  let fertilizerName: string;
  let dosage: string;
  let schedule: string;

  if (lowN && lowP && lowK) {
    fertilizerName = "NPK 10-26-26 Complex Fertilizer";
    dosage = "100-150 kg/acre";
    schedule = "Apply at planting as basal dose. Top dress with urea at 30 and 60 days.";
  } else if (lowN && lowP) {
    fertilizerName = "DAP (Di-Ammonium Phosphate)";
    dosage = "50-75 kg/acre";
    schedule = "Apply 50% at sowing as basal dose, remaining 50% at 30-40 days after sowing.";
  } else if (lowN && lowK) {
    fertilizerName = "NPK 20-0-20 + Urea";
    dosage = "75-100 kg/acre";
    schedule = "Split into 3 equal doses: at planting, 30 days, and 60 days after sowing.";
  } else if (lowP && lowK) {
    fertilizerName = "SSP (Single Super Phosphate) + MOP";
    dosage = "SSP 50 kg + MOP 30 kg per acre";
    schedule = "Apply as basal dose before sowing. Incorporate into soil.";
  } else if (lowN) {
    fertilizerName = "Urea (46% Nitrogen)";
    dosage = "35-50 kg/acre";
    schedule = "Split application: 50% at sowing, 25% at 30 days, 25% at 60 days.";
  } else if (lowP) {
    fertilizerName = "SSP (Single Super Phosphate)";
    dosage = "60-80 kg/acre";
    schedule = "Apply as basal dose before planting. Mix well into top 15 cm of soil.";
  } else if (lowK) {
    fertilizerName = "MOP (Muriate of Potash)";
    dosage = "30-40 kg/acre";
    schedule = "Apply 50% as basal dose, 50% at first top dressing (30 days after sowing).";
  } else {
    fertilizerName = "Vermicompost / Organic Matter";
    dosage = "500-1000 kg/acre";
    schedule = "Apply 2-3 weeks before sowing. Mix thoroughly with soil.";
  }

  const notes: string[] = [];

  // pH adjustments
  if (ph < 5.5) {
    notes.push("Apply agricultural lime (250-500 kg/acre) to raise pH before fertilizing.");
  } else if (ph > 8.0) {
    notes.push("Apply gypsum (100-200 kg/acre) to lower pH. Avoid ammonium-based fertilizers.");
  }

  // Soil-specific notes
  if (soilType === "sandy") {
    notes.push("Sandy soil has low water retention. Apply fertilizers in split doses to minimize leaching.");
  } else if (soilType === "clay") {
    notes.push("Clay soil has high nutrient retention. Ensure good drainage before applying.");
  }

  if (cropName) {
    notes.push(`Recommendation optimized for ${cropName} cultivation.`);
  }

  return {
    fertilizerName,
    dosage,
    schedule,
    notes: notes.join(" ") || "Ensure adequate soil moisture before applying fertilizers.",
  };
}
