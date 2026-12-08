export type CropSeason = "kharif" | "rabi" | "zaid";
export type IrrigationAvailability = "rainfed" | "limited" | "canal_borewell" | "drip";

export interface CropRecommendationInput {
  state: string;
  district?: string;
  soilType: string;
  season: CropSeason;
  irrigation: IrrigationAvailability;
  nitrogen?: number;
  phosphorus?: number;
  potassium?: number;
  ph?: number;
  temperatureC?: number;
  rainfallMm?: number;
}

export interface RecommendedCrop {
  cropName: string;
  localName: string;
  suitabilityScore: number; // 0-100
  matchLevel: "High" | "Moderate" | "Low";
  reasons: string[];
  cautions: string[];
  growingConditions: {
    seasons: CropSeason[];
    preferredSoils: string[];
    phRange: [number, number];
    tempRangeC: [number, number];
    rainfallMm: [number, number];
    waterNeed: string;
    durationDays: string;
    sowingWindow: string;
  };
}

export interface CropRecommendationResult {
  locationSummary: string;
  season: CropSeason;
  recommendations: RecommendedCrop[];
  methodologyNote: string;
  disclaimer: string;
}

interface CropKnowledgeEntry {
  cropName: string;
  localName: string;
  seasons: CropSeason[];
  preferredSoils: string[];
  phRange: [number, number];
  tempRangeC: [number, number];
  rainfallMm: [number, number];
  minIrrigation: IrrigationAvailability[];
  waterNeed: string;
  durationDays: string;
  sowingWindow: string;
  gujaratStrongholdDistricts: string[];
  highNPriority?: boolean;
  highKPriority?: boolean;
}

const CROP_KNOWLEDGE: CropKnowledgeEntry[] = [
  {
    cropName: "Groundnut",
    localName: "Magfali / મગફળી",
    seasons: ["kharif", "zaid"],
    preferredSoils: ["sandy", "loamy", "silty"],
    phRange: [6.0, 7.5],
    tempRangeC: [24, 35],
    rainfallMm: [500, 1000],
    minIrrigation: ["rainfed", "limited", "canal_borewell", "drip"],
    waterNeed: "Moderate (450–650 mm); critical at pegging & pod filling",
    durationDays: "105–125 days",
    sowingWindow: "June–July (Kharif) or Feb–March (Summer)",
    gujaratStrongholdDistricts: ["rajkot", "junagadh", "amreli", "jamnagar", "bhavnagar"],
  },
  {
    cropName: "Cotton",
    localName: "Kapas / કપાસ",
    seasons: ["kharif"],
    preferredSoils: ["clay", "loamy", "silty"],
    phRange: [6.0, 8.2],
    tempRangeC: [22, 36],
    rainfallMm: [550, 1100],
    minIrrigation: ["limited", "canal_borewell", "drip"],
    waterNeed: "Moderate–High (650–900 mm); responds strongly to drip fertigation",
    durationDays: "150–180 days",
    sowingWindow: "Mid-May to July",
    gujaratStrongholdDistricts: ["rajkot", "amreli", "bhavnagar", "surendranagar", "surat", "vadodara"],
    highKPriority: true,
  },
  {
    cropName: "Cumin (Jeera)",
    localName: "Jeeru / જીરું",
    seasons: ["rabi"],
    preferredSoils: ["sandy", "loamy"],
    phRange: [6.5, 8.0],
    tempRangeC: [15, 28],
    rainfallMm: [100, 350],
    minIrrigation: ["limited", "canal_borewell", "drip"],
    waterNeed: "Low (3–5 light irrigations; sensitive to excess moisture)",
    durationDays: "105–120 days",
    sowingWindow: "November to early December",
    gujaratStrongholdDistricts: ["mehsana", "banaskantha", "kachchh", "rajkot", "patna", "surendranagar"],
  },
  {
    cropName: "Wheat",
    localName: "Ghau / ઘઉં",
    seasons: ["rabi"],
    preferredSoils: ["loamy", "clay", "silty"],
    phRange: [6.0, 7.8],
    tempRangeC: [12, 26],
    rainfallMm: [250, 750],
    minIrrigation: ["canal_borewell", "drip", "limited"],
    waterNeed: "Moderate (4–6 irrigations at CRI, tillering, flowering, grain filling)",
    durationDays: "110–130 days",
    sowingWindow: "Mid-November to mid-December",
    gujaratStrongholdDistricts: ["ahmedabad", "junagadh", "rajkot", "anand", "surat", "vadodara"],
    highNPriority: true,
  },
  {
    cropName: "Onion",
    localName: "Dungri / ડુંગળી",
    seasons: ["rabi", "kharif"],
    preferredSoils: ["loamy", "sandy", "silty"],
    phRange: [6.0, 7.5],
    tempRangeC: [16, 32],
    rainfallMm: [300, 750],
    minIrrigation: ["canal_borewell", "drip"],
    waterNeed: "Moderate–High (frequent shallow irrigations; avoid waterlogging)",
    durationDays: "110–140 days",
    sowingWindow: "Oct–Nov (Rabi) or July–Aug (Kharif)",
    gujaratStrongholdDistricts: ["bhavnagar", "rajkot", "amreli", "junagadh"],
    highKPriority: true,
  },
  {
    cropName: "Potato",
    localName: "Bataka / બટાકા",
    seasons: ["rabi"],
    preferredSoils: ["sandy", "loamy"],
    phRange: [5.5, 7.2],
    tempRangeC: [14, 25],
    rainfallMm: [250, 600],
    minIrrigation: ["canal_borewell", "drip"],
    waterNeed: "Moderate–High (regular moisture for tuber bulking)",
    durationDays: "85–110 days",
    sowingWindow: "Mid-October to November",
    gujaratStrongholdDistricts: ["banaskantha", "sabarkantha", "anand", "ahmedabad"],
    highKPriority: true,
  },
  {
    cropName: "Bajra (Pearl Millet)",
    localName: "Bajri / બાજરી",
    seasons: ["kharif", "zaid"],
    preferredSoils: ["sandy", "loamy"],
    phRange: [6.0, 8.2],
    tempRangeC: [25, 38],
    rainfallMm: [250, 650],
    minIrrigation: ["rainfed", "limited", "canal_borewell", "drip"],
    waterNeed: "Low (drought-tolerant; 1–2 supplemental irrigations in dry spells)",
    durationDays: "75–90 days",
    sowingWindow: "June–July (Kharif) or Feb–March (Summer)",
    gujaratStrongholdDistricts: ["banaskantha", "kachchh", "mehsana", "anand"],
  },
  {
    cropName: "Mustard",
    localName: "Raydo / રાયડો",
    seasons: ["rabi"],
    preferredSoils: ["loamy", "sandy", "silty"],
    phRange: [6.0, 7.8],
    tempRangeC: [14, 27],
    rainfallMm: [200, 500],
    minIrrigation: ["limited", "canal_borewell", "rainfed"],
    waterNeed: "Low–Moderate (2–3 irrigations at branching & pod formation)",
    durationDays: "105–125 days",
    sowingWindow: "October to mid-November",
    gujaratStrongholdDistricts: ["banaskantha", "mehsana", "patan"],
  },
  {
    cropName: "Tomato",
    localName: "Tameta / ટામેટા",
    seasons: ["rabi", "zaid", "kharif"],
    preferredSoils: ["loamy", "sandy", "silty"],
    phRange: [5.8, 7.2],
    tempRangeC: [18, 32],
    rainfallMm: [400, 850],
    minIrrigation: ["drip", "canal_borewell"],
    waterNeed: "Moderate–High (drip irrigation with mulching recommended)",
    durationDays: "95–120 days",
    sowingWindow: "Aug–Oct (main) or Jan–Feb (summer)",
    gujaratStrongholdDistricts: ["ahmedabad", "anand", "surat", "vadodara"],
    highKPriority: true,
  },
  {
    cropName: "Paddy (Rice)",
    localName: "Dangar / ડાંગર",
    seasons: ["kharif"],
    preferredSoils: ["clay", "loamy", "silty"],
    phRange: [5.5, 7.5],
    tempRangeC: [22, 35],
    rainfallMm: [950, 1800],
    minIrrigation: ["canal_borewell"],
    waterNeed: "High (standing water / reliable canal or borewell supply needed)",
    durationDays: "115–140 days",
    sowingWindow: "June–July",
    gujaratStrongholdDistricts: ["anand", "kheda", "surat", "navsari", "valsad", "ahmedabad"],
    highNPriority: true,
  },
  {
    cropName: "Castor",
    localName: "Aranda / એરંડા",
    seasons: ["kharif"],
    preferredSoils: ["sandy", "loamy"],
    phRange: [6.0, 8.0],
    tempRangeC: [22, 36],
    rainfallMm: [400, 850],
    minIrrigation: ["rainfed", "limited", "canal_borewell", "drip"],
    waterNeed: "Low–Moderate (deep taproot handles dry spells well)",
    durationDays: "150–180 days",
    sowingWindow: "July–August",
    gujaratStrongholdDistricts: ["banaskantha", "mehsana", "kachchh", "rajkot"],
  },
  {
    cropName: "Green Gram (Moong)",
    localName: "Mag / મગ",
    seasons: ["zaid", "kharif"],
    preferredSoils: ["loamy", "sandy", "silty"],
    phRange: [6.2, 7.8],
    tempRangeC: [25, 38],
    rainfallMm: [300, 700],
    minIrrigation: ["limited", "canal_borewell", "drip", "rainfed"],
    waterNeed: "Low–Moderate (short-duration summer pulse; fixes atmospheric nitrogen)",
    durationDays: "60–70 days",
    sowingWindow: "Feb–March (Summer/Zaid) or June–July (Kharif)",
    gujaratStrongholdDistricts: ["kachchh", "banaskantha", "bhavnagar", "anand"],
  },
];

export function recommendCrops(input: CropRecommendationInput): CropRecommendationResult {
  const soil = input.soilType.trim().toLowerCase();
  const districtLower = (input.district ?? "").trim().toLowerCase();
  const stateLower = input.state.trim().toLowerCase();

  const scored: RecommendedCrop[] = CROP_KNOWLEDGE.map((crop) => {
    let score = 40;
    const reasons: string[] = [];
    const cautions: string[] = [];

    // 1. Season compatibility (strongest signal)
    if (crop.seasons.includes(input.season)) {
      score += 24;
      reasons.push(`Suited for the ${input.season.toUpperCase()} season (${crop.sowingWindow}).`);
    } else {
      score -= 26;
      cautions.push(`Typically grown in ${crop.seasons.join(" / ").toUpperCase()}, not ${input.season.toUpperCase()}.`);
    }

    // 2. Soil match
    if (crop.preferredSoils.includes(soil)) {
      score += 16;
      reasons.push(`Performs well in ${soil} soil.`);
    } else {
      score -= 6;
      cautions.push(`Prefers ${crop.preferredSoils.join(", ")} soils over ${soil}.`);
    }

    // 3. Irrigation match
    if (crop.minIrrigation.includes(input.irrigation)) {
      score += 14;
      reasons.push(`Compatible with your ${input.irrigation.replace("_", "/")} water availability.`);
    } else {
      score -= 18;
      cautions.push(`Requires higher/more reliable water (${crop.waterNeed}).`);
    }

    // 4. Gujarat / regional alignment
    if (
      stateLower.includes("gujarat") &&
      districtLower &&
      crop.gujaratStrongholdDistricts.some((d) => districtLower.includes(d))
    ) {
      score += 8;
      reasons.push(`Widely cultivated in ${input.district}, Gujarat with established APMC market demand.`);
    } else if (stateLower.includes("gujarat")) {
      score += 3;
    }

    // 5. Soil pH check
    if (typeof input.ph === "number" && Number.isFinite(input.ph)) {
      const [minPh, maxPh] = crop.phRange;
      if (input.ph >= minPh && input.ph <= maxPh) {
        score += 6;
        reasons.push(`Soil pH ${input.ph.toFixed(1)} is within optimal ${minPh}–${maxPh} band.`);
      } else {
        score -= 10;
        cautions.push(`Soil pH ${input.ph.toFixed(1)} is outside preferred ${minPh}–${maxPh} range.`);
      }
    }

    // 6. Optional temperature / rainfall fit
    if (typeof input.temperatureC === "number" && Number.isFinite(input.temperatureC)) {
      const [minT, maxT] = crop.tempRangeC;
      if (input.temperatureC >= minT && input.temperatureC <= maxT) {
        score += 4;
        reasons.push(`Current/expected temperature (${input.temperatureC}°C) fits crop range (${minT}–${maxT}°C).`);
      } else {
        score -= 8;
        cautions.push(`Temperature ${input.temperatureC}°C falls outside ideal ${minT}–${maxT}°C.`);
      }
    }

    if (typeof input.rainfallMm === "number" && Number.isFinite(input.rainfallMm)) {
      const [minR, maxR] = crop.rainfallMm;
      if (input.rainfallMm >= minR * 0.8 && input.rainfallMm <= maxR * 1.2) {
        score += 3;
      } else if (input.rainfallMm < minR * 0.6 && input.irrigation === "rainfed") {
        score -= 12;
        cautions.push(`Seasonal rainfall (${input.rainfallMm} mm) may be too low without supplemental irrigation.`);
      }
    }

    // 7. Nutrient note
    if (crop.highNPriority && typeof input.nitrogen === "number" && input.nitrogen < 35) {
      cautions.push("Low nitrogen recorded: plan basal + split nitrogen top-dressing.");
    }
    if (crop.highKPriority && typeof input.potassium === "number" && input.potassium < 35) {
      cautions.push("Low potassium recorded: potash supplementation improves quality & weight.");
    }

    const boundedScore = Math.max(10, Math.min(98, Math.round(score)));
    const matchLevel: RecommendedCrop["matchLevel"] =
      boundedScore >= 75 ? "High" : boundedScore >= 55 ? "Moderate" : "Low";

    return {
      cropName: crop.cropName,
      localName: crop.localName,
      suitabilityScore: boundedScore,
      matchLevel,
      reasons,
      cautions,
      growingConditions: {
        seasons: crop.seasons,
        preferredSoils: crop.preferredSoils,
        phRange: crop.phRange,
        tempRangeC: crop.tempRangeC,
        rainfallMm: crop.rainfallMm,
        waterNeed: crop.waterNeed,
        durationDays: crop.durationDays,
        sowingWindow: crop.sowingWindow,
      },
    };
  });

  scored.sort((a, b) => b.suitabilityScore - a.suitabilityScore);

  return {
    locationSummary: [input.district, input.state].filter(Boolean).join(", "),
    season: input.season,
    recommendations: scored.slice(0, 6),
    methodologyNote:
      "Deterministic agronomic rule-scoring across season, soil texture, water availability, pH, temperature, and regional Gujarat/India crop suitability tables.",
    disclaimer:
      "Advisory guidance only — verify variety selection, seed rate, and sowing window with your local Krishi Vigyan Kendra (KVK) or soil-testing lab before sowing.",
  };
}
