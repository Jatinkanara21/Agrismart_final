const WMO_CODES: Record<number, string> = {
  0: "Clear sky",
  1: "Mainly clear",
  2: "Partly cloudy",
  3: "Overcast",
  45: "Fog",
  48: "Icy fog",
  51: "Light drizzle",
  53: "Moderate drizzle",
  55: "Dense drizzle",
  61: "Slight rain",
  63: "Moderate rain",
  65: "Heavy rain",
  71: "Slight snow",
  73: "Moderate snow",
  75: "Heavy snow",
  80: "Slight showers",
  81: "Moderate showers",
  82: "Violent showers",
  85: "Snow showers",
  95: "Thunderstorm",
  96: "Thunderstorm with hail",
  99: "Thunderstorm with heavy hail",
};

export function getWeatherDescription(code: number): string {
  return WMO_CODES[code] ?? "Unknown";
}

export interface CurrentConditions {
  temperature: number;
  humidity: number;
  windspeed?: number;
  precipitation: number;
  weatherCode: number;
}

export interface WeatherAlertItem {
  severity: "high" | "medium" | "low";
  title: string;
  message: string;
}

export interface SprayingWindowStatus {
  status: "favorable" | "caution" | "avoid";
  reason: string;
}

export function evaluateSprayingWindow(current: CurrentConditions): SprayingWindowStatus {
  const wind = current.windspeed ?? 0;
  if ([61, 63, 65, 80, 81, 82, 95, 96, 99].includes(current.weatherCode) || current.precipitation > 1) {
    return {
      status: "avoid",
      reason: "Active rain or storm conditions risk washing off foliar sprays.",
    };
  }
  if (wind > 18) {
    return {
      status: "avoid",
      reason: `High wind speed (${Math.round(wind)} km/h) increases spray drift.`,
    };
  }
  if (current.temperature > 35 || wind > 12 || [51, 53, 55].includes(current.weatherCode)) {
    return {
      status: "caution",
      reason: "Spray early morning or late evening to minimize evaporation and drift.",
    };
  }
  return {
    status: "favorable",
    reason: "Calm wind and dry conditions are suitable for planned spraying.",
  };
}

export function getFarmingAlerts(
  current: CurrentConditions,
  dailyMaxRain = 0,
): WeatherAlertItem[] {
  const alerts: WeatherAlertItem[] = [];
  if ([95, 96, 99].includes(current.weatherCode)) {
    alerts.push({
      severity: "high",
      title: "Thunderstorm Warning",
      message: "Secure farm equipment, protect harvested grain, and avoid open fields.",
    });
  }
  if (current.temperature > 38) {
    alerts.push({
      severity: "high",
      title: "Heat Stress Alert",
      message: `Temperature is ${Math.round(current.temperature)}°C. Irrigate in early morning or evening and apply light mulching.`,
    });
  } else if (current.temperature < 10) {
    alerts.push({
      severity: "medium",
      title: "Cold / Frost Advisory",
      message: "Protect tender seedlings with light irrigation or row covers.",
    });
  }
  if (current.precipitation > 20 || dailyMaxRain > 30) {
    alerts.push({
      severity: "high",
      title: "Heavy Rainfall & Drainage Alert",
      message: "Clear field drainage channels to prevent root rot and waterlogging.",
    });
  }
  if (current.humidity > 82) {
    alerts.push({
      severity: "medium",
      title: "High Humidity Fungal Risk",
      message: "Monitor crops (especially onion, cumin, tomato, and groundnut) for blight or mildew.",
    });
  }
  if (alerts.length === 0) {
    alerts.push({
      severity: "low",
      title: "Normal Field Conditions",
      message: "No severe weather hazards detected in the current window.",
    });
  }
  return alerts;
}

export function getFarmingAdvice(current: CurrentConditions): string[] {
  const advice: string[] = [];
  const { temperature, humidity, precipitation, weatherCode } = current;

  if (temperature > 38) {
    advice.push("Extreme heat alert: water crops early morning or evening to reduce evaporation and heat stress.");
  } else if (temperature < 10) {
    advice.push("Cold weather: protect frost-sensitive crops with covers. Delay sowing until temperatures improve.");
  }

  if (humidity > 80) {
    advice.push("High humidity increases fungal disease risk. Monitor crops closely and check leaves for early lesions.");
  } else if (humidity < 30) {
    advice.push("Low humidity: increase irrigation frequency. Mulch around plants to retain soil moisture.");
  }

  if (precipitation > 20) {
    advice.push("Heavy rain expected: ensure good field drainage to prevent waterlogging and root rot.");
  } else if (precipitation > 5) {
    advice.push("Moderate rainfall: good conditions for fertilizer top-dressing after excess water drains.");
  } else if (precipitation < 1) {
    advice.push("Dry conditions: check soil moisture and irrigate if needed, especially for growing crops.");
  }

  if ([61, 63, 65, 80, 81, 82].includes(weatherCode)) {
    advice.push("Rain in forecast: delay pesticide spraying — rain will wash away treatments.");
  }

  if ([95, 96, 99].includes(weatherCode)) {
    advice.push("Thunderstorm warning: secure equipment and stay indoors. Do not operate machinery.");
  }

  if (advice.length === 0) {
    advice.push("Weather conditions are favorable for routine farm operations.");
  }

  return advice;
}

/** Open-Meteo forecast URL used by both the API server and the static demo. */
export function openMeteoUrl(latitude: number, longitude: number): string {
  return (
    `https://api.open-meteo.com/v1/forecast` +
    `?latitude=${latitude}&longitude=${longitude}` +
    `&current=temperature_2m,relative_humidity_2m,wind_speed_10m,weather_code,precipitation` +
    `&daily=temperature_2m_max,temperature_2m_min,precipitation_sum,weather_code` +
    `&timezone=auto&forecast_days=7`
  );
}

export function openMeteoGeocodeUrl(query: string): string {
  return (
    `https://geocoding-api.open-meteo.com/v1/search` +
    `?name=${encodeURIComponent(query.trim())}&count=6&language=en&format=json&countryCode=IN`
  );
}

export interface OpenMeteoResponse {
  current: {
    temperature_2m: number;
    relative_humidity_2m: number;
    wind_speed_10m: number;
    weather_code: number;
    precipitation: number;
  };
  daily: {
    time: string[];
    temperature_2m_max: number[];
    temperature_2m_min: number[];
    precipitation_sum: number[];
    weather_code: number[];
  };
}

/** Convert an Open-Meteo payload into the shape the AgriSmart API returns. */
export function buildWeatherForecast(
  data: OpenMeteoResponse,
  latitude: number,
  longitude: number,
  location?: string,
) {
  const current = {
    temperature: data.current.temperature_2m,
    humidity: data.current.relative_humidity_2m,
    windspeed: data.current.wind_speed_10m,
    weatherCode: data.current.weather_code,
    description: getWeatherDescription(data.current.weather_code),
  };

  const daily = data.daily.time.map((date, i) => ({
    date,
    tempMax: data.daily.temperature_2m_max[i] ?? 0,
    tempMin: data.daily.temperature_2m_min[i] ?? 0,
    precipitation: data.daily.precipitation_sum[i] ?? 0,
    weatherCode: data.daily.weather_code[i] ?? 0,
    description: getWeatherDescription(data.daily.weather_code[i] ?? 0),
  }));

  const currentWithRain: CurrentConditions = {
    temperature: current.temperature,
    humidity: current.humidity,
    windspeed: current.windspeed,
    precipitation: data.current.precipitation,
    weatherCode: current.weatherCode,
  };

  const dailyMaxRain = daily.reduce((max, d) => Math.max(max, d.precipitation), 0);

  return {
    location: location ?? `${latitude.toFixed(2)}, ${longitude.toFixed(2)}`,
    source: "Open-Meteo Live Forecast API",
    retrievedAt: new Date().toISOString(),
    isFallback: false,
    current,
    daily,
    farmingAdvice: getFarmingAdvice(currentWithRain),
    alerts: getFarmingAlerts(currentWithRain, dailyMaxRain),
    sprayingWindow: evaluateSprayingWindow(currentWithRain),
  };
}

/** Explicit offline/fallback weather indicator when Open-Meteo is unreachable. */
export function buildFallbackWeatherForecast(
  latitude: number,
  longitude: number,
  location?: string,
  reason = "Live Open-Meteo service could not be reached. Displaying clearly marked fallback sample forecast.",
) {
  const today = new Date();
  const daily = Array.from({ length: 7 }, (_, i) => {
    const d = new Date(today.getTime() + i * 86_400_000);
    return {
      date: d.toISOString().slice(0, 10),
      tempMax: 33 + (i % 3),
      tempMin: 22 + (i % 2),
      precipitation: i === 4 ? 4.5 : 0,
      weatherCode: i === 4 ? 61 : 1,
      description: i === 4 ? "Slight rain" : "Mainly clear",
    };
  });

  const currentCond: CurrentConditions = {
    temperature: 31,
    humidity: 52,
    windspeed: 10,
    precipitation: 0,
    weatherCode: 1,
  };

  return {
    location: location ?? `${latitude.toFixed(2)}, ${longitude.toFixed(2)}`,
    source: "DEMO / FALLBACK WEATHER (Open-Meteo Unreachable)",
    retrievedAt: new Date().toISOString(),
    isFallback: true,
    fallbackReason: reason,
    current: {
      temperature: currentCond.temperature,
      humidity: currentCond.humidity,
      windspeed: currentCond.windspeed ?? 10,
      weatherCode: currentCond.weatherCode,
      description: getWeatherDescription(currentCond.weatherCode),
    },
    daily,
    farmingAdvice: [
      "Fallback sample data shown because live Open-Meteo weather could not be loaded. Reconnect and retry before scheduling spraying or irrigation.",
    ],
    alerts: [
      {
        severity: "medium" as const,
        title: "Offline / Fallback Weather Mode",
        message: reason,
      },
    ],
    sprayingWindow: evaluateSprayingWindow(currentCond),
  };
}
