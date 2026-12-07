import { useEffect, useMemo, useState } from "react";
import {
  getListMarketPricesQueryKey,
  useListMarketPrices,
} from "@workspace/api-client-react";
import {
  AlertTriangle,
  CalendarDays,
  Clock3,
  ExternalLink,
  FileSpreadsheet,
  MapPin,
  RefreshCw,
  Search,
  Sprout,
  TrendingUp,
  Upload,
  Trash2,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";

const STORAGE_KEY = "agrismart.mandi-history.v1";
const currencyFormatter = new Intl.NumberFormat("en-IN", {
  style: "currency",
  currency: "INR",
  maximumFractionDigits: 0,
});

type HistoryRow = {
  crop: string; state: string; district: string; market: string; date: string; price: number;
  source?: "demo" | "imported";
};

function buildDemoHistory(): HistoryRow[] {
  // Synthetic records are for testing only, never official market observations.
  const series = [
    { crop: "Onion", district: "Rajkot", market: "Rajkot APMC", prices: [2450,2520,2480,2600,2570,2680,2710,2650,2790,2820] },
    { crop: "Wheat", district: "Gondal", market: "Gondal APMC", prices: [2670,2650,2690,2720,2700,2740,2760,2730,2790,2810] },
    { crop: "Groundnut", district: "Junagadh", market: "Junagadh APMC", prices: [6500,6620,6580,6700,6750,6680,6820,6900,6850,6980] },
  ];
  const offsets = [18,16,14,12,10,8,6,4,2,0];
  return series.flatMap((item) => item.prices.map((price,index) => {
    const now = new Date();
    const date = new Date(now.getFullYear(), now.getMonth(), now.getDate() - offsets[index]);
    const dateText = [date.getFullYear(), String(date.getMonth() + 1).padStart(2, "0"), String(date.getDate()).padStart(2, "0")].join("-");
    return { crop:item.crop,state:"Gujarat",district:item.district,market:item.market,date:dateText,price,source:"demo" as const };
  }));
}

type Forecast = {
  key: string;
  crop: string;
  location: string;
  samples: number;
  firstDate: string;
  lastDate: string;
  latestPrice: number;
  slopePerDay: number;
  rSquared: number;
  reliability: "Low" | "Moderate" | "Higher";
  predictions: Array<{ days: number; price: number; low: number; high: number }>;
  source: "demo" | "imported";
};

function formatMarketDate(value: string | Date): string {
  const dateText = value instanceof Date ? value.toISOString().slice(0, 10) : value.slice(0, 10);
  const [year, month, day] = dateText.split("-").map(Number);
  if (!year || !month || !day) return dateText;
  return new Intl.DateTimeFormat("en-IN", {
    day: "numeric",
    month: "short",
    year: "numeric",
    timeZone: "UTC",
  }).format(new Date(Date.UTC(year, month - 1, day)));
}

function formatCheckedAt(value: string): string {
  return `${new Intl.DateTimeFormat("en-IN", {
    dateStyle: "medium",
    timeStyle: "short",
    timeZone: "Asia/Kolkata",
  }).format(new Date(value))} IST`;
}

function parseDate(value: string): string | null {
  const input = value.trim();
  let match = /^(\d{4})-(\d{1,2})-(\d{1,2})/.exec(input);
  if (match) {
    const [, y, m, d] = match;
    const date = new Date(Date.UTC(Number(y), Number(m) - 1, Number(d)));
    return date.getUTCFullYear() === Number(y) && date.getUTCMonth() === Number(m) - 1 && date.getUTCDate() === Number(d)
      ? `${y}-${m.padStart(2, "0")}-${d.padStart(2, "0")}`
      : null;
  }
  match = /^(\d{1,2})[/-](\d{1,2})[/-](\d{4})$/.exec(input);
  if (match) {
    const [, d, m, y] = match;
    const date = new Date(Date.UTC(Number(y), Number(m) - 1, Number(d)));
    return date.getUTCFullYear() === Number(y) && date.getUTCMonth() === Number(m) - 1 && date.getUTCDate() === Number(d)
      ? `${y}-${m.padStart(2, "0")}-${d.padStart(2, "0")}`
      : null;
  }
  return null;
}

function parseCsvLine(line: string): string[] {
  const cells: string[] = [];
  let value = "";
  let quoted = false;
  for (let index = 0; index < line.length; index += 1) {
    const char = line[index];
    if (char === '"' && line[index + 1] === '"' && quoted) {
      value += '"';
      index += 1;
    } else if (char === '"') {
      quoted = !quoted;
    } else if (char === "," && !quoted) {
      cells.push(value.trim());
      value = "";
    } else {
      value += char;
    }
  }
  cells.push(value.trim());
  return cells;
}

function normalizeHeader(value: string): string {
  return value.toLowerCase().replace(/[^a-z0-9]/g, "");
}

function parseHistoryCsv(csv: string): { rows: HistoryRow[]; errors: number } {
  const lines = csv.replace(/^\uFEFF/, "").split(/\r?\n/).filter((line) => line.trim());
  if (lines.length < 2) return { rows: [], errors: 0 };
  const headers = parseCsvLine(lines[0]).map(normalizeHeader);
  const findColumn = (names: string[]) => headers.findIndex((header) => names.includes(header));
  const cropIndex = findColumn(["crop", "commodity", "cropname", "commodityname"]);
  const dateIndex = findColumn(["date", "arrivaldate", "marketdate", "reporteddate"]);
  const priceIndex = findColumn(["modalprice", "modal", "price", "modalpriceperquintal"]);
  const stateIndex = findColumn(["state", "statename"]);
  const districtIndex = findColumn(["district", "districtname"]);
  const marketIndex = findColumn(["market", "mandi", "marketname"]);
  if (cropIndex < 0 || dateIndex < 0 || priceIndex < 0) {
    throw new Error("CSV needs crop/commodity, date/arrival_date, and modal_price columns.");
  }

  const rows: HistoryRow[] = [];
  let errors = 0;
  for (const line of lines.slice(1)) {
    const cells = parseCsvLine(line);
    const crop = cells[cropIndex]?.trim();
    const date = parseDate(cells[dateIndex] ?? "");
    const rawPrice = (cells[priceIndex] ?? "").replace(/[₹,\s]/g, "");
    const price = Number(rawPrice);
    if (!crop || !date || !Number.isFinite(price) || price <= 0) {
      errors += 1;
      continue;
    }
    rows.push({
      crop,
      date,
      price,
      state: stateIndex >= 0 ? cells[stateIndex]?.trim() ?? "" : "",
      district: districtIndex >= 0 ? cells[districtIndex]?.trim() ?? "" : "",
      market: marketIndex >= 0 ? cells[marketIndex]?.trim() ?? "" : "",
      source: "imported",
    });
  }
  return { rows, errors };
}

function buildForecasts(history: HistoryRow[], search: string): Forecast[] {
  const filtered = history.filter((row) => row.crop.toLowerCase().includes(search.toLowerCase()));
  const groups = new Map<string, HistoryRow[]>();
  for (const row of filtered) {
    const source = row.source === "demo" ? "demo" : "imported";
    const key = [source, row.crop.toLowerCase(), row.state.toLowerCase(), row.district.toLowerCase(), row.market.toLowerCase()].join("|");
    const group = groups.get(key) ?? [];
    group.push(row);
    groups.set(key, group);
  }

  return [...groups.entries()].flatMap(([key, rows]) => {
    const ordered = [...rows].sort((a, b) => a.date.localeCompare(b.date));
    const uniqueDates = new Set(ordered.map((row) => row.date));
    if (ordered.length < 6 || uniqueDates.size < 3) return [];
    const first = Date.parse(`${ordered[0].date}T00:00:00Z`);
    const points = ordered.map((row) => ({
      x: (Date.parse(`${row.date}T00:00:00Z`) - first) / 86_400_000,
      y: row.price,
    }));
    const meanX = points.reduce((sum, point) => sum + point.x, 0) / points.length;
    const meanY = points.reduce((sum, point) => sum + point.y, 0) / points.length;
    const varianceX = points.reduce((sum, point) => sum + (point.x - meanX) ** 2, 0);
    if (varianceX === 0) return [];
    const slope = points.reduce((sum, point) => sum + (point.x - meanX) * (point.y - meanY), 0) / varianceX;
    const intercept = meanY - slope * meanX;
    const residuals = points.map((point) => point.y - (intercept + slope * point.x));
    const sse = residuals.reduce((sum, residual) => sum + residual ** 2, 0);
    const sst = points.reduce((sum, point) => sum + (point.y - meanY) ** 2, 0);
    const rmse = Math.sqrt(sse / Math.max(1, points.length - 2));
    const rSquared = sst === 0 ? 0 : Math.max(0, Math.min(1, 1 - sse / sst));
    const latest = ordered[ordered.length - 1];
    const latestX = points[points.length - 1].x;
    const reliability: Forecast["reliability"] =
      ordered.length >= 30 && uniqueDates.size >= 20 ? "Higher" :
      ordered.length >= 12 && uniqueDates.size >= 8 ? "Moderate" : "Low";
    const predictions = [7, 15, 30].map((days) => {
      const predicted = Math.max(0, intercept + slope * (latestX + days));
      const margin = Math.max(rmse * 1.28 * Math.sqrt(1 + days / 30), predicted * 0.03);
      return {
        days,
        price: predicted,
        low: Math.max(0, predicted - margin),
        high: predicted + margin,
      };
    });
    return [{
      key,
      crop: latest.crop,
      location: [latest.market, latest.district, latest.state].filter(Boolean).join(", ") || "Location not supplied",
      samples: ordered.length,
      firstDate: ordered[0].date,
      lastDate: latest.date,
      latestPrice: latest.price,
      slopePerDay: slope,
      rSquared,
      reliability,
      source: latest.source === "demo" ? "demo" : "imported",
      predictions,
    }];
  }).sort((a, b) => b.samples - a.samples);
}

export default function MarketPrices() {
  const [searchTerm, setSearchTerm] = useState("");
  const [cropFilter, setCropFilter] = useState("");
  const [history, setHistory] = useState<HistoryRow[]>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      if (!saved) return buildDemoHistory();
      const parsed = JSON.parse(saved) as HistoryRow[];
      const valid = Array.isArray(parsed) ? parsed.filter((row) =>
        row && typeof row.crop === "string" && typeof row.date === "string" &&
        typeof row.price === "number" && Number.isFinite(row.price) && row.price > 0
      ).map((row) => ({ ...row, source: row.source === "demo" ? "demo" as const : "imported" as const })) : [];
      return valid.length ? valid : buildDemoHistory();
    } catch {
      return buildDemoHistory();
    }
  });
  const [importMessage, setImportMessage] = useState("");
  const [importError, setImportError] = useState("");

  useEffect(() => {
    const timeout = window.setTimeout(() => setCropFilter(searchTerm.trim()), 300);
    return () => window.clearTimeout(timeout);
  }, [searchTerm]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(history));
    } catch {
      setImportError("Browser storage is full. Export your history and remove older rows.");
    }
  }, [history]);

  const {
    data: feed,
    isLoading,
    isFetching,
    isError,
    refetch,
  } = useListMarketPrices(
    { crop: cropFilter || undefined },
    {
      query: {
        queryKey: getListMarketPricesQueryKey({ crop: cropFilter || undefined }),
        refetchInterval: 5 * 60 * 1000,
        retry: 1,
      },
    },
  );

  const forecasts = useMemo(() => buildForecasts(history, cropFilter), [history, cropFilter]);
  const unavailableMessage = isError
    ? "The official mandi feed could not be checked. No prices are shown."
    : feed?.message;
  const records = !isError && feed?.status === "available" ? feed.records : [];

  async function importFile(file?: File) {
    if (!file) return;
    setImportError("");
    setImportMessage("");
    try {
      const parsed = parseHistoryCsv(await file.text());
      if (parsed.rows.length === 0) {
        throw new Error("No valid price rows found. Check the required columns and date/price values.");
      }
      const combined = new Map<string, HistoryRow>();
      for (const row of [...history, ...parsed.rows]) {
        const source = row.source === "demo" ? "demo" : "imported";
        const key = [source, row.crop, row.state, row.district, row.market, row.date].join("|").toLowerCase();
        combined.set(key, row);
      }
      const next = [...combined.values()].sort((a, b) => a.date.localeCompare(b.date)).slice(-20000);
      setHistory(next);
      setImportMessage(`Imported ${parsed.rows.length} rows. ${parsed.errors} invalid rows skipped. Demo records remain separately labelled.`);
    } catch (error) {
      setImportError(error instanceof Error ? error.message : "Could not read this CSV file.");
    }
  }

  function downloadTemplate() {
    const csv = "commodity,arrival_date,modal_price,state,district,market\n";
    const url = URL.createObjectURL(new Blob([csv], { type: "text/csv;charset=utf-8" }));
    const anchor = document.createElement("a");
    anchor.href = url;
    anchor.download = "agrismart-mandi-history-template.csv";
    anchor.click();
    URL.revokeObjectURL(url);
  }

  return (
    <div className="mx-auto max-w-7xl space-y-6 animate-in fade-in duration-500">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="flex items-center gap-3 text-3xl font-bold tracking-tight text-foreground">
            <Sprout className="h-8 w-8 text-primary" />
            Mandi Market Analysis
          </h1>
          <p className="mt-2 max-w-3xl text-muted-foreground">
            Review official reported prices and generate local, data-driven estimates from imported historical mandi records. No API key or paid AI service is used.
          </p>
        </div>
        <Button type="button" variant="outline" size="sm" onClick={() => void refetch()} disabled={isFetching}>
          <RefreshCw className={`mr-2 h-4 w-4 ${isFetching ? "animate-spin" : ""}`} />
          Refresh official feed
        </Button>
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2"><FileSpreadsheet className="h-5 w-5" /> Build your local price history</CardTitle>
          <CardDescription>
            Import an AGMARKNET/data.gov.in CSV or your own historical records. Required columns: commodity, arrival_date, modal_price. Prices must be in ₹ per quintal. Imported data stays in this browser and is not uploaded. Sample records are synthetic and clearly marked.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-3">
          <div className="flex flex-wrap gap-2">
            <label className="inline-flex cursor-pointer items-center rounded-md bg-primary px-4 py-2 text-sm font-medium text-primary-foreground hover:bg-primary/90">
              <Upload className="mr-2 h-4 w-4" /> Import CSV
              <input
                type="file"
                accept=".csv,text/csv"
                className="sr-only"
                onChange={(event) => {
                  void importFile(event.target.files?.[0]);
                  event.currentTarget.value = "";
                }}
              />
            </label>
            <Button type="button" variant="outline" onClick={downloadTemplate}>Download CSV template</Button>
            <a
              href="https://www.data.gov.in/resource/current-daily-price-various-commodities-various-markets-mandi"
              target="_blank"
              rel="noreferrer"
              className="inline-flex h-10 items-center justify-center gap-2 rounded-md border border-input bg-background px-4 py-2 text-sm font-medium hover:bg-accent hover:text-accent-foreground"
            >
              Open official AGMARKNET CSV <ExternalLink className="h-4 w-4" />
            </a>
            <Button type="button" variant="outline" onClick={() => {
              setHistory((current) => [...current.filter((row) => row.source !== "demo"), ...buildDemoHistory()]);
              setImportMessage("Illustrative Gujarat demo records restored. They are simulated, not official market observations.");
              setImportError("");
            }}>
              <Sprout className="mr-2 h-4 w-4" /> Restore demo data
            </Button>
            <Button type="button" variant="ghost" onClick={() => {
              if (window.confirm("Delete imported mandi history from this browser? The clearly labelled demo sample will remain.")) {
                setHistory((current) => current.filter((row) => row.source === "demo"));
                setImportMessage("Imported price history cleared. Demo sample records remain separate.");
                setImportError("");
              }
            }} disabled={!history.some((row) => row.source !== "demo")}>
              <Trash2 className="mr-2 h-4 w-4" /> Clear imported data
            </Button>
          </div>
          {importMessage && <p className="text-sm text-emerald-700 dark:text-emerald-400" role="status">{importMessage}</p>}
          {importError && <p className="text-sm text-destructive" role="alert">{importError}</p>}
          <p className="text-xs text-muted-foreground">
            {history.filter((row) => row.source !== "demo").length.toLocaleString("en-IN")} imported records and {history.filter((row) => row.source === "demo").length.toLocaleString("en-IN")} simulated demo records saved on this device. Demo rows only test the forecast workflow; import official dated records for real analysis.
          </p>
        </CardContent>
      </Card>

      <Card>
        <CardHeader className="gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <CardTitle className="flex items-center gap-2"><TrendingUp className="h-5 w-5" /> Price prediction</CardTitle>
            <CardDescription>
              A transparent linear-trend baseline estimates 7, 15 and 30-day prices from your imported history. It is not a guaranteed price or a trained AI model.
            </CardDescription>
          </div>
          <div className="relative w-full sm:max-w-xs">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
            <Input placeholder="Filter crop predictions..." className="pl-9" value={searchTerm} onChange={(event) => setSearchTerm(event.target.value)} />
          </div>
        </CardHeader>
        <CardContent>
          {forecasts.length === 0 ? (
            <div className="rounded-lg border border-dashed px-6 py-10 text-center">
              <p className="font-medium">Not enough historical data to predict yet</p>
              <p className="mt-1 text-sm text-muted-foreground">
                Restore the simulated Gujarat demo dataset to test forecasts immediately, or import at least 6 real records across 3 or more dates for the same crop and mandi. Demo values are never official market prices.
              </p>
            </div>
          ) : (
            <div className="grid gap-4 lg:grid-cols-2">
              {forecasts.slice(0, 12).map((forecast) => (
                <Card key={forecast.key} className="overflow-hidden">
                  <CardHeader className="pb-3">
                    <div className="flex flex-wrap items-start justify-between gap-2">
                      <div>
                        <CardTitle className="text-lg">{forecast.crop}</CardTitle>
                        <CardDescription className="mt-1 flex items-center gap-1"><MapPin className="h-3.5 w-3.5" />{forecast.location}</CardDescription>
                      </div>
                      <div className="flex flex-wrap gap-1.5">
                        <Badge variant="secondary">{forecast.reliability} reliability</Badge>
                        {forecast.source === "demo"
                          ? <Badge className="border-amber-300 bg-amber-100 text-amber-900 hover:bg-amber-100">Simulated demo · not official</Badge>
                          : <Badge variant="outline">Imported CSV</Badge>}
                      </div>
                    </div>
                    <p className="text-sm text-muted-foreground">
                      {forecast.samples} records · {formatMarketDate(forecast.firstDate)} to {formatMarketDate(forecast.lastDate)}
                    </p>
                  </CardHeader>
                  <CardContent className="space-y-4">
                    <div className="flex flex-wrap items-end justify-between gap-2 rounded-md bg-muted/50 p-3">
                      <div>
                        <p className="text-xs text-muted-foreground">Latest imported modal price</p>
                        <p className="text-xl font-semibold">{currencyFormatter.format(forecast.latestPrice)}<span className="ml-1 text-xs font-normal text-muted-foreground">/ quintal</span></p>
                      </div>
                      <Badge variant="outline" className={forecast.slopePerDay > 0 ? "text-emerald-700" : forecast.slopePerDay < 0 ? "text-rose-700" : ""}>
                        {forecast.slopePerDay > 0 ? "Rising trend" : forecast.slopePerDay < 0 ? "Falling trend" : "Flat trend"}
                      </Badge>
                    </div>
                    <div className="grid grid-cols-3 gap-2">
                      {forecast.predictions.map((prediction) => (
                        <div key={prediction.days} className="rounded-md border p-3">
                          <p className="text-xs font-medium text-muted-foreground">{prediction.days}-day estimate</p>
                          <p className="mt-1 text-base font-semibold">{currencyFormatter.format(prediction.price)}</p>
                          <p className="mt-1 text-[11px] text-muted-foreground">Range {currencyFormatter.format(prediction.low)}–{currencyFormatter.format(prediction.high)}</p>
                        </div>
                      ))}
                    </div>
                    <div className="flex flex-wrap justify-between gap-2 border-t pt-3 text-xs text-muted-foreground">
                      <span>Trend fit: {(forecast.rSquared * 100).toFixed(0)}% (R²)</span>
                      <span>Forecast based on imported data · ₹/quintal</span>
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          )}
        </CardContent>
      </Card>

      <Card>
        <CardContent className="flex flex-col gap-3 pt-6 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-start gap-3">
            <div className="mt-0.5 rounded-full bg-primary/10 p-2 text-primary"><CalendarDays className="h-4 w-4" /></div>
            <div>
              <p className="font-medium">Official source and reporting time</p>
              <p className="mt-1 text-sm text-muted-foreground">
                Government of India data.gov.in, generated through AGMARKNET. The source reports a market date, not a time of day. “Checked” is when AgriSmart queried the feed.
              </p>
              {feed?.retrievedAt && <p className="mt-2 text-xs text-muted-foreground">Last checked: {formatCheckedAt(feed.retrievedAt)}</p>}
            </div>
          </div>
          {feed && <a className="inline-flex shrink-0 items-center gap-1 text-sm font-medium text-primary hover:underline" href={feed.sourceUrl} target="_blank" rel="noreferrer">Official source <ExternalLink className="h-3.5 w-3.5" /></a>}
        </CardContent>
      </Card>

      <Card>
        <CardHeader className="gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <CardTitle>Latest official reported prices</CardTitle>
            <CardDescription>Only recent government-reported modal prices are shown here. Predictions above are separate estimates.</CardDescription>
          </div>
        </CardHeader>
        <CardContent>
          {isLoading ? (
            <div className="grid gap-4 md:grid-cols-2">{[0, 1, 2, 3].map((item) => <Skeleton key={item} className="h-40 w-full rounded-lg" />)}</div>
          ) : isError || feed?.status === "unavailable" ? (
            <div className="flex items-start gap-3 rounded-lg border border-amber-300/70 bg-amber-50/70 p-4 text-amber-950 dark:border-amber-900 dark:bg-amber-950/30 dark:text-amber-100" role="status">
              <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0" />
              <div>
                <p className="font-semibold">Live official prices unavailable in this public demo</p>
                <p className="mt-1 text-sm">{unavailableMessage ?? "The official feed has no recent reports. No prices are shown."}</p>
                {feed?.sourceUrl && <a className="mt-3 inline-flex items-center gap-1 text-sm font-medium underline underline-offset-4" href={feed.sourceUrl} target="_blank" rel="noreferrer">Check Government of India source <ExternalLink className="h-3.5 w-3.5" /></a>}
              </div>
            </div>
          ) : records.length === 0 ? (
            <div className="rounded-lg border border-dashed px-6 py-8 text-center"><p className="font-medium">No recent official reports found</p><p className="mt-1 text-sm text-muted-foreground">Historical CSV data can still be used for the local forecast above.</p></div>
          ) : (
            <div className="grid gap-4 md:grid-cols-2">
              {records.map((item) => (
                <Card key={item.id} className="overflow-hidden">
                  <CardHeader className="pb-3">
                    <div className="flex flex-wrap items-start justify-between gap-2"><div><CardTitle className="text-lg">{item.cropName}</CardTitle><CardDescription className="mt-1">{item.variety || "Variety not reported"}{item.grade ? ` · ${item.grade}` : ""}</CardDescription></div><Badge variant="secondary">Official daily report</Badge></div>
                    <p className="flex items-center gap-1.5 text-sm text-muted-foreground"><MapPin className="h-4 w-4 shrink-0" />{item.market}, {item.district}, {item.state}</p>
                  </CardHeader>
                  <CardContent className="space-y-3">
                    <div className="grid grid-cols-2 gap-3">
                      <div className="rounded-md bg-muted/50 p-3"><p className="text-xs font-medium text-muted-foreground">Original reported price</p><p className="mt-1 text-lg font-semibold">{currencyFormatter.format(item.originalMarketPrice)}</p><p className="text-xs text-muted-foreground">{formatMarketDate(String(item.originalMarketDate).slice(0, 10))}</p></div>
                      <div className="rounded-md bg-primary/5 p-3"><p className="text-xs font-medium text-muted-foreground">Latest reported price</p><p className="mt-1 text-lg font-semibold text-primary">{currencyFormatter.format(item.currentPrice)}</p><p className="text-xs text-muted-foreground">{formatMarketDate(String(item.marketDate).slice(0, 10))}</p></div>
                    </div>
                    <div className="flex flex-wrap items-center justify-between gap-2 border-t pt-3 text-xs text-muted-foreground"><span>Official range: {currencyFormatter.format(item.minPrice)}–{currencyFormatter.format(item.maxPrice)} / quintal</span><span className="inline-flex items-center gap-1"><Clock3 className="h-3.5 w-3.5" />Report time not provided</span></div>
                  </CardContent>
                </Card>
              ))}
            </div>
          )}
        </CardContent>
      </Card>
      <p className="text-xs text-muted-foreground">
        Forecasts are statistical estimates based only on the records imported into this browser. They do not include unobserved weather, arrivals, policy changes or demand shocks and must not be treated as guaranteed sale prices.
      </p>
    </div>
  );
}
