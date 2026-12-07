import type { DemoDb } from './db';

/** `YYYY-MM-DD`, `offsetDays` away from `now` (UTC, matching the API). */
function day(now: Date, offsetDays: number): string {
  const d = new Date(now.getTime() + offsetDays * 86_400_000);
  return d.toISOString().slice(0, 10);
}

function iso(now: Date, offsetDays: number): string {
  return new Date(now.getTime() + offsetDays * 86_400_000).toISOString();
}

// A small, neutral "leaf" picture so scan history has something to show.
function leafImage(fill: string, spot: string | null): string {
  const spots = spot
    ? `<circle cx="95" cy="110" r="14" fill="${spot}"/><circle cx="140" cy="140" r="10" fill="${spot}"/><circle cx="120" cy="80" r="8" fill="${spot}"/>`
    : '';
  const svg =
    `<svg xmlns="http://www.w3.org/2000/svg" width="240" height="240" viewBox="0 0 240 240">` +
    `<rect width="240" height="240" fill="#f1efe6"/>` +
    `<path d="M120 20C60 60 50 150 120 220C190 150 180 60 120 20Z" fill="${fill}"/>` +
    `<path d="M120 30V215" stroke="#ffffff55" stroke-width="4"/>${spots}</svg>`;
  return `data:image/svg+xml;utf8,${encodeURIComponent(svg)}`;
}

/** Sample agricultural data for the static demo. Dates are relative to today. */
export function createSeedDb(now: Date): DemoDb {
  const year = now.getUTCFullYear();
  const month = now.getUTCMonth(); // 0-based

  const users: DemoDb['users'] = [
    { id: 1, clerkId: 'demo_user_1', email: 'farmer@agrismart.demo', name: 'Demo Farmer', phone: '+91 98250 00001', state: 'Gujarat', role: 'farmer', createdAt: iso(now, -200) },
    { id: 2, clerkId: 'demo_user_2', email: 'admin@agrismart.demo', name: 'Demo Admin', phone: null, state: 'Gujarat', role: 'admin', createdAt: iso(now, -220) },
    { id: 3, clerkId: 'demo_user_3', email: 'hiral.desai@example.com', name: 'Hiral Desai', phone: null, state: 'Maharashtra', role: 'farmer', createdAt: iso(now, -90) },
    { id: 4, clerkId: 'demo_user_4', email: 'kiran.singh@example.com', name: 'Kiran Singh', phone: null, state: 'Punjab', role: 'farmer', createdAt: iso(now, -45) },
    { id: 5, clerkId: 'demo_user_5', email: 'meena.yadav@example.com', name: 'Meena Yadav', phone: null, state: 'Uttar Pradesh', role: 'farmer', createdAt: iso(now, -12) },
<<<<<<< HEAD
    { id: 6, clerkId: 'demo_user_6', email: 'jatinkanara2006@gmail.com', name: 'Jatin Kanara', phone: null, state: 'Gujarat', role: 'admin', createdAt: iso(now, -60) },
=======
>>>>>>> 68a7b26b46b9521bb390ffa41d5516464e05377a
  ];

  const farms: DemoDb['farms'] = [
    { id: 1, userId: 1, name: 'Green Valley Farm', location: 'Navsari, Gujarat', area: 12.5, soilType: 'loamy', description: 'Main family farm near the Purna river. Drip irrigation on the sugarcane block.', createdAt: iso(now, -190) },
    { id: 2, userId: 1, name: 'River Bank Plot', location: 'Surat, Gujarat', area: 6, soilType: 'silty', description: 'Rented plot, rotated between cotton and groundnut.', createdAt: iso(now, -150) },
    { id: 3, userId: 3, name: 'Desai Orchard', location: 'Nashik, Maharashtra', area: 8, soilType: 'clay', description: null, createdAt: iso(now, -80) },
<<<<<<< HEAD
    { id: 5, userId: 6, name: 'Kanara Family Farm', location: 'Navsari, Gujarat', area: 9, soilType: 'loamy', description: 'Paddy in kharif, groundnut in summer. Borewell plus canal water.', createdAt: iso(now, -58) },
    { id: 6, userId: 6, name: 'Mango Orchard', location: 'Valsad, Gujarat', area: 5, soilType: 'clay', description: 'Kesar mango and chikoo trees.', createdAt: iso(now, -55) },
=======
>>>>>>> 68a7b26b46b9521bb390ffa41d5516464e05377a
    { id: 4, userId: 4, name: 'Singh Wheat Fields', location: 'Ludhiana, Punjab', area: 20, soilType: 'loamy', description: null, createdAt: iso(now, -40) },
  ];

  const crops: DemoDb['crops'] = [
<<<<<<< HEAD
    { id: 1, farmId: 1, name: 'Sugarcane', variety: 'Co 86032', status: 'growing', plantingDate: day(now, -150), harvestDate: day(now, 110), expectedYield: 45000, actualYield: null, salePricePerKg: null, notes: 'Drip irrigation. Next top dressing due in 3 weeks.', createdAt: iso(now, -150) },
    { id: 2, farmId: 1, name: 'Banana', variety: 'Grand Naine', status: 'growing', plantingDate: day(now, -200), harvestDate: day(now, 25), expectedYield: 12000, actualYield: null, salePricePerKg: null, notes: null, createdAt: iso(now, -200) },
    { id: 3, farmId: 2, name: 'Cotton', variety: 'Bt Hybrid', status: 'growing', plantingDate: day(now, -70), harvestDate: day(now, 60), expectedYield: 2400, actualYield: null, salePricePerKg: null, notes: 'Watch for pink bollworm after flowering.', createdAt: iso(now, -70) },
    { id: 4, farmId: 2, name: 'Wheat', variety: 'GW 496', status: 'harvested', plantingDate: day(now, -300), harvestDate: day(now, -190), expectedYield: 2800, actualYield: 3100, salePricePerKg: 26, notes: 'Good season. Yield above expectation.', createdAt: iso(now, -300) },
    { id: 5, farmId: 2, name: 'Groundnut', variety: 'GG 20', status: 'planned', plantingDate: day(now, 30), harvestDate: null, expectedYield: 1800, actualYield: null, salePricePerKg: null, notes: 'Plan to sow after cotton harvest.', createdAt: iso(now, -5) },
    { id: 6, farmId: 5, name: 'Paddy', variety: 'GR 11', status: 'harvested', plantingDate: day(now, -240), harvestDate: day(now, -120), expectedYield: 5000, actualYield: 5400, salePricePerKg: 23, notes: 'Sold to the local mandi.', createdAt: iso(now, -240) },
    { id: 7, farmId: 5, name: 'Groundnut', variety: 'GG 20', status: 'growing', plantingDate: day(now, -50), harvestDate: day(now, 55), expectedYield: 1500, actualYield: null, salePricePerKg: null, notes: null, createdAt: iso(now, -50) },
    { id: 8, farmId: 6, name: 'Mango', variety: 'Kesar', status: 'growing', plantingDate: day(now, -1500), harvestDate: day(now, 120), expectedYield: 6000, actualYield: null, salePricePerKg: null, notes: 'Flowering expected in 6 to 8 weeks.', createdAt: iso(now, -55) },
    { id: 9, farmId: 6, name: 'Chikoo', variety: 'Kalipatti', status: 'harvested', plantingDate: day(now, -1800), harvestDate: day(now, -40), expectedYield: 2500, actualYield: 2700, salePricePerKg: 34, notes: null, createdAt: iso(now, -54) },
=======
    { id: 1, farmId: 1, name: 'Sugarcane', variety: 'Co 86032', status: 'growing', plantingDate: day(now, -150), harvestDate: day(now, 110), expectedYield: 900, actualYield: null, notes: 'Drip irrigation. Next top dressing due in 3 weeks.', createdAt: iso(now, -150) },
    { id: 2, farmId: 1, name: 'Banana', variety: 'Grand Naine', status: 'growing', plantingDate: day(now, -200), harvestDate: day(now, 25), expectedYield: 300, actualYield: null, notes: null, createdAt: iso(now, -200) },
    { id: 3, farmId: 2, name: 'Cotton', variety: 'Bt Hybrid', status: 'growing', plantingDate: day(now, -70), harvestDate: day(now, 60), expectedYield: 40, actualYield: null, notes: 'Watch for pink bollworm after flowering.', createdAt: iso(now, -70) },
    { id: 4, farmId: 2, name: 'Wheat', variety: 'GW 496', status: 'harvested', plantingDate: day(now, -300), harvestDate: day(now, -190), expectedYield: 28, actualYield: 31, notes: 'Good season. Yield above expectation.', createdAt: iso(now, -300) },
    { id: 5, farmId: 2, name: 'Groundnut', variety: 'GG 20', status: 'planned', plantingDate: day(now, 30), harvestDate: null, expectedYield: 18, actualYield: null, notes: 'Plan to sow after cotton harvest.', createdAt: iso(now, -5) },
>>>>>>> 68a7b26b46b9521bb390ffa41d5516464e05377a
  ];

  // One or two expenses per month so far this year.
  const catalog: Array<[DemoDb['expenses'][number]['category'], number, string, number]> = [
    ['seeds', 8500, 'Certified seed purchase', 1],
    ['fertilizers', 14200, 'Urea and DAP, basal dose', 1],
    ['labor', 9800, 'Sowing and weeding labour', 2],
    ['irrigation', 6400, 'Drip line repair and electricity', 1],
    ['pesticides', 5200, 'Fungicide and neem oil', 2],
    ['equipment', 11000, 'Sprayer and tools', 1],
    ['labor', 12500, 'Harvest labour', 1],
    ['fertilizers', 9100, 'MOP top dressing', 2],
    ['other', 3200, 'Transport', 1],
  ];
  const expenses: DemoDb['expenses'] = [];
  let expenseId = 0;
  for (let m = 0; m <= month; m++) {
    const picks = [catalog[(m * 2) % catalog.length]!, catalog[(m * 2 + 1) % catalog.length]!];
    picks.forEach(([category, amount, description, farmId], i) => {
      expenseId += 1;
      const date = new Date(Date.UTC(year, m, 4 + i * 11));
      expenses.push({
        id: expenseId,
        farmId,
        cropId: farmId === 1 ? 1 : 3,
        category,
        amount: amount + ((m * 37 + i * 91) % 900),
        description,
        date: date.toISOString().slice(0, 10),
        createdAt: date.toISOString(),
      });
    });
  }

<<<<<<< HEAD
  const extra: Array<[number, number | null, DemoDb['expenses'][number]['category'], number, string, number]> = [
    // farmId, cropId, category, amount, description, daysAgo
    [2, 4, 'seeds', 5200, 'Wheat seed', 295],
    [2, 4, 'fertilizers', 7600, 'Urea and DAP for wheat', 270],
    [2, 4, 'labor', 9000, 'Wheat harvesting labour', 195],
    [5, 6, 'seeds', 4800, 'Paddy seed GR 11', 235],
    [5, 6, 'fertilizers', 11200, 'Urea, DAP and potash', 200],
    [5, 6, 'labor', 14500, 'Transplanting and harvest labour', 130],
    [5, 6, 'irrigation', 6200, 'Pump electricity', 160],
    [5, 7, 'seeds', 9800, 'Groundnut seed', 48],
    [5, 7, 'pesticides', 3100, 'Neem spray', 20],
    [6, 9, 'labor', 7800, 'Chikoo picking', 45],
    [6, 8, 'fertilizers', 8400, 'Orchard manure', 25],
    [6, 8, 'irrigation', 4300, 'Drip maintenance', 10],
  ];
  extra.forEach(([farmId, cropId, category, amount, description, ago]) => {
    expenseId += 1;
    expenses.push({ id: expenseId, farmId, cropId, category, amount, description, date: day(now, -ago), createdAt: iso(now, -ago) });
  });

=======
>>>>>>> 68a7b26b46b9521bb390ffa41d5516464e05377a
  const detections: DemoDb['detections'] = [
    { id: 1, farmId: 2, cropId: 3, imageUrl: leafImage('#4d8f3a', '#8a4b1f'), diseaseName: 'Leaf Blight', confidence: 0.81, symptoms: 'Brown lesions on leaves, yellowing around lesion margins, premature leaf drop', treatment: 'Apply copper-based fungicide. Remove and destroy infected leaves. Improve air circulation.', isHealthy: false, createdAt: iso(now, -9) },
    { id: 2, farmId: 1, cropId: 1, imageUrl: leafImage('#3f9a47', null), diseaseName: 'Healthy', confidence: 0.92, symptoms: 'No disease symptoms detected', treatment: 'Continue regular monitoring and preventive care practices.', isHealthy: true, createdAt: iso(now, -4) },
    { id: 3, farmId: 1, cropId: 2, imageUrl: leafImage('#6aa84f', '#e8e2d0'), diseaseName: 'Powdery Mildew', confidence: 0.74, symptoms: 'White powdery coating on leaves, distorted growth, premature leaf drop', treatment: 'Apply sulfur-based fungicide or neem oil. Avoid overhead watering. Prune affected areas.', isHealthy: false, createdAt: iso(now, -1) },
<<<<<<< HEAD
    { id: 4, farmId: 5, cropId: 7, imageUrl: leafImage('#4a9a3f', '#7a4a1c'), diseaseName: 'Leaf Blight', confidence: 0.77, symptoms: 'Brown lesions on leaves, yellowing around lesion margins, premature leaf drop', treatment: 'Apply copper-based fungicide. Remove and destroy infected leaves. Improve air circulation.', isHealthy: false, createdAt: iso(now, -3) },
=======
>>>>>>> 68a7b26b46b9521bb390ffa41d5516464e05377a
  ];

  const recommendations: DemoDb['recommendations'] = [
    { id: 1, farmId: 1, soilType: 'loamy', nitrogen: 32, phosphorus: 30, potassium: 55, ph: 6.8, cropName: 'Sugarcane', fertilizerName: 'Urea (46% Nitrogen)', dosage: '35-50 kg/acre', schedule: 'Split application: 50% at sowing, 25% at 30 days, 25% at 60 days.', notes: 'Recommendation optimized for Sugarcane cultivation.', createdAt: iso(now, -30) },
    { id: 2, farmId: 2, soilType: 'silty', nitrogen: 28, phosphorus: 18, potassium: 62, ph: 7.2, cropName: 'Cotton', fertilizerName: 'DAP (Di-Ammonium Phosphate)', dosage: '50-75 kg/acre', schedule: 'Apply 50% at sowing as basal dose, remaining 50% at 30-40 days after sowing.', notes: 'Recommendation optimized for Cotton cultivation.', createdAt: iso(now, -12) },
<<<<<<< HEAD
    { id: 3, farmId: 5, soilType: 'loamy', nitrogen: 30, phosphorus: 20, potassium: 48, ph: 6.4, cropName: 'Groundnut', fertilizerName: 'DAP (Di-Ammonium Phosphate)', dosage: '50-75 kg/acre', schedule: 'Apply 50% at sowing as basal dose, remaining 50% at 30-40 days after sowing.', notes: 'Recommendation optimized for Groundnut cultivation.', createdAt: iso(now, -45) },
  ];

  return {
    version: 2,
=======
  ];

  return {
    version: 1,
>>>>>>> 68a7b26b46b9521bb390ffa41d5516464e05377a
    seq: {
      users: users.length,
      farms: farms.length,
      crops: crops.length,
      expenses: expenses.length,
      detections: detections.length,
      recommendations: recommendations.length,
    },
    users,
    farms,
    crops,
    expenses,
    detections,
    recommendations,
    sessionUserId: null,
  };
}
