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
    treatment: info.treatment,
    isHealthy,
  };
}
