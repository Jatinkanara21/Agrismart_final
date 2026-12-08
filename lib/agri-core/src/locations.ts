export interface LocationPreset {
  name: string;
  district: string;
  state: string;
  lat: number;
  lon: number;
}

export const GUJARAT_DISTRICTS: LocationPreset[] = [
  { name: "Ahmedabad", district: "Ahmedabad", state: "Gujarat", lat: 23.0225, lon: 72.5714 },
  { name: "Rajkot", district: "Rajkot", state: "Gujarat", lat: 22.3039, lon: 70.8022 },
  { name: "Gondal (Rajkot)", district: "Rajkot", state: "Gujarat", lat: 21.9612, lon: 70.7939 },
  { name: "Surat", district: "Surat", state: "Gujarat", lat: 21.1702, lon: 72.8311 },
  { name: "Vadodara", district: "Vadodara", state: "Gujarat", lat: 22.3072, lon: 73.1812 },
  { name: "Bhavnagar (Mahuva)", district: "Bhavnagar", state: "Gujarat", lat: 21.0922, lon: 71.7705 },
  { name: "Junagadh", district: "Junagadh", state: "Gujarat", lat: 21.5222, lon: 70.4579 },
  { name: "Amreli", district: "Amreli", state: "Gujarat", lat: 21.6015, lon: 71.2204 },
  { name: "Unjha (Mehsana)", district: "Mehsana", state: "Gujarat", lat: 23.8037, lon: 72.3905 },
  { name: "Deesa (Banaskantha)", district: "Banaskantha", state: "Gujarat", lat: 24.2586, lon: 72.1907 },
  { name: "Anand", district: "Anand", state: "Gujarat", lat: 22.5645, lon: 72.9289 },
  { name: "Jamnagar", district: "Jamnagar", state: "Gujarat", lat: 22.4707, lon: 70.0577 },
  { name: "Navsari", district: "Navsari", state: "Gujarat", lat: 20.9467, lon: 72.952 },
  { name: "Valsad", district: "Valsad", state: "Gujarat", lat: 20.5992, lon: 72.9342 },
  { name: "Kutch (Bhuj)", district: "Kachchh", state: "Gujarat", lat: 23.242, lon: 69.6669 },
];

export const INDIA_LOCATION_PRESETS: LocationPreset[] = [
  ...GUJARAT_DISTRICTS,
  { name: "Nashik (Lasalgaon)", district: "Nashik", state: "Maharashtra", lat: 20.1436, lon: 74.2297 },
  { name: "Indore", district: "Indore", state: "Madhya Pradesh", lat: 22.7196, lon: 75.8577 },
  { name: "Ludhiana", district: "Ludhiana", state: "Punjab", lat: 30.901, lon: 75.8573 },
  { name: "Jaipur", district: "Jaipur", state: "Rajasthan", lat: 26.9124, lon: 75.7873 },
  { name: "Lucknow", district: "Lucknow", state: "Uttar Pradesh", lat: 26.8467, lon: 80.9462 },
  { name: "Bengaluru", district: "Bengaluru Urban", state: "Karnataka", lat: 12.9716, lon: 77.5946 },
];

export const INDIAN_STATES = [
  "Gujarat",
  "Maharashtra",
  "Madhya Pradesh",
  "Rajasthan",
  "Punjab",
  "Haryana",
  "Uttar Pradesh",
  "Karnataka",
  "Andhra Pradesh",
  "Telangana",
  "Tamil Nadu",
  "Bihar",
  "West Bengal",
];
