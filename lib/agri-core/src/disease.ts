<<<<<<< HEAD
import jpeg from "jpeg-js";

=======
>>>>>>> 68a7b26b46b9521bb390ffa41d5516464e05377a
export const DISEASE_DB: Record<string, { symptoms: string; treatment: string }> = {
  "Leaf Blight": {
    symptoms: "Brown lesions on leaves, yellowing around lesion margins, premature leaf drop",
    treatment: "Apply copper-based fungicide. Remove and destroy infected leaves. Improve air circulation.",
  },
  "Powdery Mildew": {
    symptoms: "White powdery coating on leaves, distorted growth, premature leaf drop",
    treatment: "Apply sulfur-based fungicide or neem oil. Avoid overhead watering. Prune affected areas.",
  },
  "Bacterial Wilt": {
    symptoms: "Sudden wilting of leaves, brown discoloration of stem tissue, sticky bacterial ooze",
    treatment: "Remove and destroy infected plants. Control cucumber beetles. Use disease-free seeds.",
  },
  "Rust Disease": {
    symptoms: "Orange-red pustules on leaf undersides, yellowing upper leaf surface, reduced yield",
    treatment: "Apply fungicide containing tebuconazole or propiconazole. Remove infected plant debris.",
  },
  Healthy: {
    symptoms: "No disease symptoms detected",
    treatment: "Continue regular monitoring and preventive care practices.",
  },
};

export interface DiseaseAnalysis {
  diseaseName: string;
  confidence: number;
  symptoms: string;
  treatment: string;
  isHealthy: boolean;
}

<<<<<<< HEAD
/** Thrown when the photo does not contain enough leaf to analyse. */
export class LeafNotFoundError extends Error {
  constructor(message = "No leaf could be found in the photo. Take a close-up of a single leaf on a plain background in good light.") {
    super(message);
    this.name = "LeafNotFoundError";
  }
}

export interface LeafColourStats {
  /** Share of sampled pixels that look like leaf tissue (green or diseased). */
  leafShare: number;
  green: number;
  yellow: number;
  brown: number;
  rust: number;
  white: number;
  /** Fraction of the leaf area that is discoloured (0 to 1). */
  affected: number;
}

function toHsv(r: number, g: number, b: number): [number, number, number] {
  const max = Math.max(r, g, b);
  const min = Math.min(r, g, b);
  const d = max - min;
  let h = 0;
  if (d !== 0) {
    if (max === r) h = ((g - b) / d) % 6;
    else if (max === g) h = (b - r) / d + 2;
    else h = (r - g) / d + 4;
    h *= 60;
    if (h < 0) h += 360;
  }
  return [h, max === 0 ? 0 : d / max, max / 255];
}

/**
 * Measures leaf colour from raw RGBA pixels. Pure function, so it can be unit
 * tested and used both in the browser and on the server.
 */
export function measureLeafColours(rgba: ArrayLike<number>, width: number, height: number): LeafColourStats {
  const total = width * height;
  const step = Math.max(1, Math.floor(Math.sqrt(total / 60000)));

  let sampled = 0;
  let green = 0, yellow = 0, brown = 0, rust = 0;
  // Per-row and per-column extent of the leaf-coloured pixels, so pale patches
  // can be tested for "is leaf on both sides of this pixel".
  const rowMin = new Array<number>(height).fill(width);
  const rowMax = new Array<number>(height).fill(-1);
  const colMin = new Array<number>(width).fill(height);
  const colMax = new Array<number>(width).fill(-1);
  const whiteCandidates: Array<[number, number]> = [];

  for (let y = 0; y < height; y += step) {
    for (let x = 0; x < width; x += step) {
      const i = (y * width + x) * 4;
      const [h, s, v] = toHsv(rgba[i]!, rgba[i + 1]!, rgba[i + 2]!);
      sampled++;
      let leaf = true;
      if (s > 0.25 && v > 0.2 && h >= 70 && h <= 165) green++;
      else if (s > 0.35 && v > 0.45 && h >= 45 && h < 70) yellow++;
      else if (s > 0.6 && v > 0.6 && h >= 8 && h < 38) rust++;
      else if (s > 0.28 && v > 0.12 && v <= 0.7 && h >= 8 && h < 45) brown++;
      else {
        leaf = false;
        if (s < 0.2 && v > 0.78) whiteCandidates.push([x, y]);
      }
      if (leaf) {
        if (x < rowMin[y]!) rowMin[y] = x;
        if (x > rowMax[y]!) rowMax[y] = x;
        if (y < colMin[x]!) colMin[x] = y;
        if (y > colMax[x]!) colMax[x] = y;
      }
    }
  }

  // Pale patches only count as mildew when leaf tissue lies on both sides of
  // them (left/right and above/below), so a white table or sheet of paper
  // behind or beside the leaf is ignored.
  let white = 0;
  for (const [x, y] of whiteCandidates) {
    if (x > rowMin[y]! && x < rowMax[y]! && y > colMin[x]! && y < colMax[x]!) white++;
  }

  const leafPixels = green + yellow + brown + rust + white;
  const leafShare = sampled === 0 ? 0 : (green + yellow + brown + rust) / sampled;
  const affected = leafPixels === 0 ? 0 : (yellow + brown + rust + white) / leafPixels;
  const share = (n: number) => (leafPixels === 0 ? 0 : n / leafPixels);
  return {
    leafShare,
    green: share(green),
    yellow: share(yellow),
    brown: share(brown),
    rust: share(rust),
    white: share(white),
    affected,
  };
}

/** Maps colour measurements to the most likely condition. */
export function classifyLeaf(stats: LeafColourStats): DiseaseAnalysis {
  if (stats.leafShare < 0.04) throw new LeafNotFoundError();

  const pct = Math.round(stats.affected * 100);
  const note = ` Estimated from colour analysis of the photo (${pct}% of the visible leaf looks affected). This is a screening aid, not a laboratory diagnosis.`;

  let diseaseName = "Healthy";
  if (stats.affected >= 0.08) {
    const candidates: Array<[string, number]> = [
      ["Rust Disease", stats.rust * 1.4],
      ["Leaf Blight", stats.brown],
      ["Powdery Mildew", stats.white * 1.2],
      ["Bacterial Wilt", stats.yellow * 0.9],
    ];
    candidates.sort((a, b) => b[1] - a[1]);
    diseaseName = candidates[0]![0];
  }

  const isHealthy = diseaseName === "Healthy";
  const confidence = isHealthy
    ? Math.min(0.95, 0.7 + (0.08 - stats.affected) * 3)
    : Math.min(0.9, 0.5 + stats.affected * 0.8);
  const info = DISEASE_DB[diseaseName]!;

  return {
    diseaseName,
    confidence: Math.round(confidence * 100) / 100,
    symptoms: info.symptoms + "." + note,
=======
/**
 * Placeholder, rule-based "detection". It derives a stable result from the
 * image data so the same photo always gives the same answer. It does NOT
 * look at the leaf — swap this for a real model (e.g. the FastAPI service
 * described in the project brief) before relying on it.
 */
export function analyzeImageForDisease(base64Image: string): DiseaseAnalysis {
  const hash = base64Image
    .slice(-10)
    .split("")
    .reduce((acc, c) => acc + c.charCodeAt(0), 0);
  const diseases = Object.keys(DISEASE_DB);
  const diseaseName = diseases[hash % diseases.length] ?? "Leaf Blight";
  const isHealthy = diseaseName === "Healthy";
  const confidence = isHealthy ? 0.92 : 0.65 + (hash % 30) / 100;
  const info = DISEASE_DB[diseaseName] ?? DISEASE_DB["Leaf Blight"]!;

  return {
    diseaseName,
    confidence: Math.min(confidence, 0.98),
    symptoms: info.symptoms,
>>>>>>> 68a7b26b46b9521bb390ffa41d5516464e05377a
    treatment: info.treatment,
    isHealthy,
  };
}
<<<<<<< HEAD

function decodeBase64(input: string): Uint8Array {
  const payload = input.startsWith("data:") ? input.slice(input.indexOf(",") + 1) : input;
  const binary = atob(payload);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) bytes[i] = binary.charCodeAt(i);
  return bytes;
}

/**
 * Analyses a JPEG photo (data URL or raw base64) of a crop leaf by measuring
 * its colours. Throws LeafNotFoundError when no leaf is visible, and a normal
 * Error when the image is not a readable JPEG.
 */
export function analyzeImageForDisease(base64Image: string): DiseaseAnalysis {
  let decoded: { width: number; height: number; data: ArrayLike<number> };
  try {
    decoded = jpeg.decode(decodeBase64(base64Image), { useTArray: true, maxMemoryUsageInMB: 128 });
  } catch {
    throw new Error("The image could not be read. Please upload a JPG or PNG photo.");
  }
  return classifyLeaf(measureLeafColours(decoded.data, decoded.width, decoded.height));
}
=======
>>>>>>> 68a7b26b46b9521bb390ffa41d5516464e05377a
