import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { customFetch } from '@workspace/api-client-react';
import {
  buildWeatherForecast,
  INDIA_LOCATION_PRESETS,
  openMeteoGeocodeUrl,
  openMeteoUrl,
  type OpenMeteoResponse,
} from '@workspace/agri-core';
import { useHasAuthBackend } from '@/lib/runtime-config';
import { format } from 'date-fns';
import {
  CloudSun,
  CloudRain,
  Sun,
  Cloud,
  Wind,
  Droplets,
  MapPin,
  Navigation,
  Leaf,
  Search,
  AlertTriangle,
  Clock3,
  ShieldCheck,
} from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Skeleton } from '@/components/ui/skeleton';
import { useToast } from '@/hooks/use-toast';
import { AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts';

interface ExtendedWeather {
  location: string;
  source?: string;
  retrievedAt?: string;
  current: {
    temperature: number;
    humidity: number;
    windspeed: number;
    weatherCode: number;
    description: string;
  };
  daily: Array<{
    date: string;
    tempMax: number;
    tempMin: number;
    precipitation: number;
    weatherCode: number;
    description: string;
  }>;
  farmingAdvice: string[];
  alerts?: Array<{
    severity: 'high' | 'medium' | 'low';
    title: string;
    message: string;
  }>;
  sprayingWindow?: {
    status: 'favorable' | 'caution' | 'avoid';
    reason: string;
  };
}

interface GeocodeMatch {
  name: string;
  district: string;
  state: string;
  lat: number;
  lon: number;
}

const DEFAULT_PRESET = INDIA_LOCATION_PRESETS[0]!; // Ahmedabad, Gujarat

export default function Weather() {
  const { toast } = useToast();

  const [coords, setCoords] = useState<{ lat: number; lng: number; label: string }>({
    lat: DEFAULT_PRESET.lat,
    lng: DEFAULT_PRESET.lon,
    label: `${DEFAULT_PRESET.name}, ${DEFAULT_PRESET.state}`,
  });
  const [isLocating, setIsLocating] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [searchResults, setSearchResults] = useState<GeocodeMatch[]>([]);
  const [searching, setSearching] = useState(false);

  const hasAuthBackend = useHasAuthBackend();

  const { data: weather, isLoading, isError, refetch, isFetching } = useQuery<ExtendedWeather>({
    queryKey: ['weather', hasAuthBackend, coords.lat, coords.lng, coords.label],
    queryFn: async () => {
      if (hasAuthBackend) {
        return customFetch<ExtendedWeather>(
          `/api/weather?latitude=${coords.lat}&longitude=${coords.lng}&location=${encodeURIComponent(coords.label)}`,
        );
      }
      const res = await fetch(openMeteoUrl(coords.lat, coords.lng), {
        signal: AbortSignal.timeout(15_000),
      });
      if (!res.ok) throw new Error(`Open-Meteo HTTP ${res.status}`);
      const payload = (await res.json()) as OpenMeteoResponse;
      return buildWeatherForecast(payload, coords.lat, coords.lng, coords.label);
    },
    retry: 1,
  });

  const getLocation = () => {
    setIsLocating(true);
    if (!navigator.geolocation) {
      toast({ title: 'Geolocation is not supported by your browser', variant: 'destructive' });
      setIsLocating(false);
      return;
    }

    navigator.geolocation.getCurrentPosition(
      (position) => {
        setCoords({
          lat: position.coords.latitude,
          lng: position.coords.longitude,
          label: `Device GPS (${position.coords.latitude.toFixed(2)}, ${position.coords.longitude.toFixed(2)})`,
        });
        setIsLocating(false);
        toast({ title: 'Updated weather to your GPS coordinates' });
      },
      () => {
        toast({ title: 'Unable to retrieve GPS location. Using selected district.', variant: 'destructive' });
        setIsLocating(false);
      },
    );
  };

  const handlePresetChange = (name: string) => {
    const preset = INDIA_LOCATION_PRESETS.find((p) => p.name === name);
    if (!preset) return;
    setCoords({ lat: preset.lat, lng: preset.lon, label: `${preset.name}, ${preset.state}` });
    setSearchResults([]);
  };

  const handleSearch = async (e: React.FormEvent) => {
    e.preventDefault();
    if (searchQuery.trim().length < 2) return;
    setSearching(true);
    try {
      let results: GeocodeMatch[] = [];
      if (hasAuthBackend) {
        const data = await customFetch<{ results: GeocodeMatch[] }>(
          `/api/weather/geocode?q=${encodeURIComponent(searchQuery.trim())}`,
        );
        results = data.results ?? [];
      } else {
        const res = await fetch(openMeteoGeocodeUrl(searchQuery.trim()), {
          signal: AbortSignal.timeout(10_000),
        });
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        const data = (await res.json()) as {
          results?: Array<{ name: string; admin1?: string; admin2?: string; latitude: number; longitude: number }>;
        };
        results = (data.results ?? []).map((item) => ({
          name: item.name,
          district: item.admin2 ?? item.name,
          state: item.admin1 ?? 'India',
          lat: item.latitude,
          lon: item.longitude,
        }));
      }
      setSearchResults(results);
      if (!results.length) {
        toast({ title: 'No matching Indian towns found' });
      }
    } catch {
      toast({ title: 'Location search unavailable right now', variant: 'destructive' });
    } finally {
      setSearching(false);
    }
  };

  const getWeatherIcon = (code: number, className = 'w-6 h-6') => {
    if (code === 0) return <Sun className={`${className} text-amber-500`} />;
    if (code >= 1 && code <= 3) return <CloudSun className={`${className} text-sky-500`} />;
    if (code >= 45 && code <= 48) return <Cloud className={`${className} text-slate-400`} />;
    if (code >= 51 && code <= 99) return <CloudRain className={`${className} text-blue-500`} />;
    return <Sun className={`${className} text-amber-500`} />;
  };

  const tempChartData =
    weather?.daily?.map((d) => ({
      date: format(new Date(d.date), 'MMM d'),
      max: d.tempMax,
      min: d.tempMin,
      rain: d.precipitation,
    })) || [];

  return (
    <div className="space-y-6 animate-in fade-in duration-500">
      <div className="flex flex-col lg:flex-row justify-between items-start lg:items-center gap-4">
        <div>
          <h1 className="text-3xl font-bold tracking-tight text-foreground flex items-center gap-2">
            <CloudSun className="h-8 w-8 text-primary" />
            Hyperlocal Weather & Farming Alerts
          </h1>
          <p className="text-muted-foreground mt-1">
            7-day forecast, spraying window check, and farming advisories powered by Open-Meteo.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Select onValueChange={handlePresetChange} defaultValue={DEFAULT_PRESET.name}>
            <SelectTrigger className="w-[210px] bg-background">
              <SelectValue placeholder="Gujarat / India District" />
            </SelectTrigger>
            <SelectContent>
              {INDIA_LOCATION_PRESETS.map((p) => (
                <SelectItem key={p.name} value={p.name}>
                  {p.name} ({p.state})
                </SelectItem>
              ))}
            </SelectContent>
          </Select>

          <Button variant="outline" onClick={getLocation} disabled={isLocating} className="bg-background">
            {isLocating ? (
              <span className="flex items-center"><Navigation className="mr-2 h-4 w-4 animate-spin" /> Locating...</span>
            ) : (
              <span className="flex items-center"><MapPin className="mr-2 h-4 w-4 text-primary" /> Use My GPS</span>
            )}
          </Button>
        </div>
      </div>

      {/* Town Search */}
      <form onSubmit={handleSearch} className="flex flex-wrap gap-2 max-w-lg">
        <div className="relative flex-1 min-w-[200px]">
          <Search className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-muted-foreground" />
          <Input
            placeholder="Search Gujarat or Indian town (e.g. Unjha, Mahuva, Gondal)..."
            className="pl-9 bg-background"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
          />
        </div>
        <Button type="submit" variant="secondary" disabled={searching || searchQuery.trim().length < 2}>
          {searching ? 'Searching...' : 'Find Town'}
        </Button>
      </form>

      {searchResults.length > 0 && (
        <div className="flex flex-wrap gap-2">
          {searchResults.map((match, idx) => (
            <Button
              key={`${match.name}-${idx}`}
              type="button"
              size="sm"
              variant="outline"
              onClick={() => {
                setCoords({
                  lat: match.lat,
                  lng: match.lon,
                  label: `${match.name}, ${match.state}`,
                });
                setSearchResults([]);
              }}
            >
              <MapPin className="mr-1.5 h-3.5 w-3.5 text-primary" />
              {match.name}, {match.district}, {match.state}
            </Button>
          ))}
        </div>
      )}

      {isError && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-red-300 bg-red-50 p-4 text-sm text-red-950" role="alert">
          <div className="flex items-start gap-2">
            <AlertTriangle className="h-5 w-5 shrink-0 text-red-700 mt-0.5" />
            <div>
              <p className="font-semibold">Live Open-Meteo weather unavailable</p>
              <p className="text-xs mt-0.5">Could not reach Open-Meteo. No synthetic fallback weather is shown.</p>
            </div>
          </div>
          <Button type="button" size="sm" variant="outline" onClick={() => void refetch()} disabled={isFetching}>
            Retry Live Weather
          </Button>
        </div>
      )}

      {isLoading ? (
        <div className="grid gap-6 md:grid-cols-3">
          <Skeleton className="h-64 md:col-span-1" />
          <Skeleton className="h-64 md:col-span-2" />
          <Skeleton className="h-48 md:col-span-3" />
        </div>
      ) : !weather ? (
        <Card className="py-12 flex items-center justify-center text-muted-foreground">
          Live weather data could not be loaded.
        </Card>
      ) : (
        <div className="grid gap-6 md:grid-cols-3">
          {/* Current Weather */}
          <Card className="md:col-span-1 bg-gradient-to-br from-sky-500 to-blue-600 text-white border-none shadow-md">
            <CardContent className="p-6">
              <div className="flex justify-between items-start mb-6">
                <div>
                  <h3 className="font-medium text-sky-100 flex items-center">
                    <MapPin className="h-4 w-4 mr-1" /> {weather.location}
                  </h3>
                  <p className="text-xs text-sky-200 mt-1">Live Conditions</p>
                </div>
                <div className="bg-white/20 p-2 rounded-xl backdrop-blur-sm">
                  {getWeatherIcon(weather.current.weatherCode, 'h-10 w-10 text-white')}
                </div>
              </div>

              <div className="mb-8">
                <div className="text-6xl font-bold tracking-tighter">
                  {Math.round(weather.current.temperature)}°
                </div>
                <p className="text-xl font-medium text-sky-100 mt-1 capitalize">
                  {weather.current.description}
                </p>
              </div>

              <div className="grid grid-cols-2 gap-4 border-t border-white/20 pt-4">
                <div className="flex items-center gap-2">
                  <Wind className="h-5 w-5 text-sky-200" />
                  <div>
                    <p className="text-xs text-sky-200">Wind</p>
                    <p className="font-medium">{weather.current.windspeed} km/h</p>
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <Droplets className="h-5 w-5 text-sky-200" />
                  <div>
                    <p className="text-xs text-sky-200">Humidity</p>
                    <p className="font-medium">{weather.current.humidity}%</p>
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Farming Alerts & Spraying Window */}
          <Card className="md:col-span-2 bg-primary/5 border-primary/20">
            <CardHeader>
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <CardTitle className="flex items-center text-primary">
                    <Leaf className="h-5 w-5 mr-2" /> Farming Alerts & Advice
                  </CardTitle>
                  <CardDescription>
                    Source: {weather.source ?? 'Open-Meteo'}
                    {weather.retrievedAt ? ` · Updated ${new Date(weather.retrievedAt).toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' })}` : ''}
                  </CardDescription>
                </div>
                {weather.sprayingWindow && (
                  <Badge
                    variant={weather.sprayingWindow.status === 'favorable' ? 'default' : 'outline'}
                    className={
                      weather.sprayingWindow.status === 'avoid'
                        ? 'border-red-300 bg-red-50 text-red-800'
                        : weather.sprayingWindow.status === 'caution'
                          ? 'border-amber-300 bg-amber-50 text-amber-900'
                          : ''
                    }
                  >
                    <ShieldCheck className="mr-1 h-3.5 w-3.5" />
                    Spray Window: {weather.sprayingWindow.status.toUpperCase()}
                  </Badge>
                )}
              </div>
            </CardHeader>
            <CardContent className="space-y-4">
              {weather.sprayingWindow && (
                <div className="rounded-md border bg-background/80 p-3 text-xs text-muted-foreground">
                  <strong className="text-foreground">Spraying Guidance:</strong> {weather.sprayingWindow.reason}
                </div>
              )}

              {weather.alerts && weather.alerts.length > 0 && (
                <div className="grid sm:grid-cols-2 gap-2">
                  {weather.alerts.map((al, idx) => (
                    <div
                      key={idx}
                      className={`rounded-md border p-3 text-xs ${
                        al.severity === 'high'
                          ? 'border-red-200 bg-red-50/70 text-red-950'
                          : al.severity === 'medium'
                            ? 'border-amber-200 bg-amber-50/70 text-amber-950'
                            : 'border-emerald-200 bg-emerald-50/70 text-emerald-950'
                      }`}
                    >
                      <p className="font-semibold">{al.title}</p>
                      <p className="mt-0.5 opacity-90">{al.message}</p>
                    </div>
                  ))}
                </div>
              )}

              <ul className="space-y-2.5">
                {weather.farmingAdvice.map((advice, i) => (
                  <li key={i} className="flex items-start text-sm">
                    <div className="h-5 w-5 rounded-full bg-primary/20 text-primary flex items-center justify-center shrink-0 mr-2.5 mt-0.5">
                      <span className="text-[11px] font-bold">{i + 1}</span>
                    </div>
                    <p className="text-foreground leading-relaxed">{advice}</p>
                  </li>
                ))}
              </ul>
            </CardContent>
          </Card>

          {/* 7-Day Forecast */}
          <Card className="md:col-span-3">
            <CardHeader className="flex flex-row items-center justify-between">
              <CardTitle>7-Day Forecast</CardTitle>
              <span className="text-xs text-muted-foreground flex items-center gap-1">
                <Clock3 className="h-3.5 w-3.5" />
                Open-Meteo Forecast
              </span>
            </CardHeader>
            <CardContent>
              <div className="grid grid-cols-2 sm:grid-cols-4 md:grid-cols-7 gap-4 mb-8">
                {weather.daily.map((day, i) => (
                  <div key={i} className="flex flex-col items-center p-3 rounded-lg border hover:bg-muted/50 transition-colors">
                    <p className="text-sm font-medium text-muted-foreground mb-2">
                      {i === 0 ? 'Today' : format(new Date(day.date), 'EEE')}
                    </p>
                    {getWeatherIcon(day.weatherCode, 'h-8 w-8 mb-3')}
                    <div className="flex gap-3 text-sm font-bold">
                      <span className="text-foreground">{Math.round(day.tempMax)}°</span>
                      <span className="text-muted-foreground">{Math.round(day.tempMin)}°</span>
                    </div>
                    {day.precipitation > 0 && (
                      <div className="flex items-center text-xs text-blue-500 mt-2 font-medium">
                        <Droplets className="h-3 w-3 mr-0.5" /> {day.precipitation}mm
                      </div>
                    )}
                  </div>
                ))}
              </div>

              <div className="h-[250px] w-full mt-4">
                <ResponsiveContainer width="100%" height="100%">
                  <AreaChart data={tempChartData} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                    <defs>
                      <linearGradient id="colorMax" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor="#f59e0b" stopOpacity={0.3} />
                        <stop offset="95%" stopColor="#f59e0b" stopOpacity={0} />
                      </linearGradient>
                      <linearGradient id="colorMin" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor="#3b82f6" stopOpacity={0.3} />
                        <stop offset="95%" stopColor="#3b82f6" stopOpacity={0} />
                      </linearGradient>
                    </defs>
                    <CartesianGrid strokeDasharray="3 3" vertical={false} />
                    <XAxis dataKey="date" fontSize={12} tickLine={false} axisLine={false} />
                    <YAxis fontSize={12} tickLine={false} axisLine={false} tickFormatter={(val) => `${val}°`} domain={['dataMin - 2', 'dataMax + 2']} />
                    <Tooltip formatter={(val) => `${val}°C`} />
                    <Area type="monotone" dataKey="max" stroke="#f59e0b" fillOpacity={1} fill="url(#colorMax)" name="High" />
                    <Area type="monotone" dataKey="min" stroke="#3b82f6" fillOpacity={1} fill="url(#colorMin)" name="Low" />
                  </AreaChart>
                </ResponsiveContainer>
              </div>
            </CardContent>
          </Card>
        </div>
      )}
    </div>
  );
}
