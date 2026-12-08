import { useEffect, useMemo, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import {
  buildMandiForecasts,
  compareMandiMarkets,
  filterMandiHistory,
  generateDemoMandiHistory,
  parseMandiCsv,
  type MandiForecast,
  type MandiHistoryRow,
} from "@workspace/agri-core";
import { customFetch } from "@workspace/api-client-react";
import {
  AlertTriangle,
  ArrowDownRight,
  ArrowUpRight,
  BarChart3,
  CalendarDays,
  Clock3,
  ExternalLink,
  FileSpreadsheet,
  Filter,
  FlaskConical,
  MapPin,
  Minus,
  RefreshCw,
  RotateCcw,
  Search,
  Sprout,
  Trash2,
  TrendingUp,
  Upload,
} from "lucide-react";
import {
  CartesianGrid,
  Legend,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
  Bar,
  BarChart,
} from "recharts";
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
import { Label } from "@/components/ui/label";
import { Skeleton } from "@/components/ui/skeleton";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";

const CSV_STORAGE_KEY = "agrismart.mandi-csv-history.v2";
const DEMO_ENABLED_KEY = "agrismart.mandi-demo-enabled.v2";

const currencyFormatter = new Intl.NumberFormat("en-IN", {
  style: "currency",
  currency: "INR",
  maximumFractionDigits: 0,
});

const QUICK_CROPS = ["Onion", "Groundnut", "Cotton", "Cumin", "Wheat", "Potato", "Tomato"];

interface OfficialMarketPrice {
  id: string;
  cropName: string;
  variety: string | null;
  grade: string | null;
  state: string;
  district: string;
  market: string;
  originalMarketPrice: number;
  originalMarketDate: string;
  currentPrice: number;
  minPrice: number;
  maxPrice: number;
  unit: string;
  marketDate: string;
  source: string;
}

interface OfficialMarketFeed {
  status: "available" | "unavailable";
  source: string;
  sourceUrl: string;
  retrievedAt: string | null;
  message: string;
  records: OfficialMarketPrice[];
}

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

function loadSavedCsvHistory(): MandiHistoryRow[] {
  try {
    const saved = localStorage.getItem(CSV_STORAGE_KEY);
    if (!saved) return [];
    const parsed = JSON.parse(saved) as MandiHistoryRow[];
    return Array.isArray(parsed)
      ? parsed.filter(
          (row) =>
            row &&
            typeof row.crop === "string" &&
            typeof row.date === "string" &&
            typeof row.price === "number" &&
            Number.isFinite(row.price) &&
            row.price > 0,
        )
      : [];
  } catch {
    return [];
  }
}

export default function MarketPrices() {
  const [cropFilter, setCropFilter] = useState("");
  const [stateFilter, setStateFilter] = useState("Gujarat");
  const [districtFilter, setDistrictFilter] = useState("");
  const [marketFilter, setMarketFilter] = useState("");
  const [dateFilter, setDateFilter] = useState("");
  const [dataDatasetTab, setDataDatasetTab] = useState<"demo" | "csv">("demo");
  const [selectedForecastKey, setSelectedForecastKey] = useState<string>("");

  const [demoEnabled, setDemoEnabled] = useState<boolean>(() => {
    try {
      return localStorage.getItem(DEMO_ENABLED_KEY) !== "false";
    } catch {
      return true;
    }
  });
  const [demoSeedNonce, setDemoSeedNonce] = useState(0);
  const [csvHistory, setCsvHistory] = useState<MandiHistoryRow[]>(loadSavedCsvHistory);
  const [importMessage, setImportMessage] = useState("");
  const [importError, setImportError] = useState("");

  useEffect(() => {
    try {
      localStorage.setItem(DEMO_ENABLED_KEY, String(demoEnabled));
    } catch {
      // ignore storage errors
    }
  }, [demoEnabled]);

  useEffect(() => {
    try {
      localStorage.setItem(CSV_STORAGE_KEY, JSON.stringify(csvHistory));
    } catch {
      setImportError("Browser storage is full. Clear older CSV rows before importing more.");
    }
  }, [csvHistory]);

  const demoRows = useMemo(
    () => (demoEnabled ? generateDemoMandiHistory(new Date()) : []),
    [demoEnabled, demoSeedNonce],
  );

  // Strictly separated: Demo records vs User CSV records never mix silently
  const activeDataset = dataDatasetTab === "demo" ? demoRows : csvHistory;

  const filters = useMemo(
    () => ({
      crop: cropFilter.trim() || undefined,
      state: stateFilter.trim() || undefined,
      district: districtFilter.trim() || undefined,
      market: marketFilter.trim() || undefined,
      date: dateFilter.trim() || undefined,
    }),
    [cropFilter, stateFilter, districtFilter, marketFilter, dateFilter],
  );

  const forecasts = useMemo(
    () => buildMandiForecasts(activeDataset, filters),
    [activeDataset, filters],
  );

  const comparisons = useMemo(
    () => compareMandiMarkets(activeDataset, filters),
    [activeDataset, filters],
  );

  const filteredLatestRows = useMemo(() => {
    return filterMandiHistory(activeDataset, filters)
      .slice()
      .sort((a, b) => b.date.localeCompare(a.date))
      .slice(0, 60);
  }, [activeDataset, filters]);

  const activeForecast: MandiForecast | undefined = useMemo(() => {
    return forecasts.find((f) => f.key === selectedForecastKey) ?? forecasts[0];
  }, [forecasts, selectedForecastKey]);

  const officialQueryParams = useMemo(() => {
    const sp = new URLSearchParams();
    if (filters.crop) sp.set("crop", filters.crop);
    if (filters.state) sp.set("state", filters.state);
    if (filters.district) sp.set("district", filters.district);
    if (filters.market) sp.set("market", filters.market);
    if (filters.date) sp.set("date", filters.date);
    const qs = sp.toString();
    return qs ? `/api/market-prices?${qs}` : "/api/market-prices";
  }, [filters]);

  const {
    data: feed,
    isLoading: officialLoading,
    isFetching: officialFetching,
    isError: officialError,
    refetch: refetchOfficial,
  } = useQuery({
    queryKey: ["official-market-prices", officialQueryParams],
    queryFn: () => customFetch<OfficialMarketFeed>(officialQueryParams),
    refetchInterval: 5 * 60 * 1000,
    retry: 1,
  });

  const officialRecords = !officialError && feed?.status === "available" ? feed.records : [];

  async function importFile(file?: File) {
    if (!file) return;
    setImportError("");
    setImportMessage("");
    try {
      const parsed = parseMandiCsv(await file.text());
      if (parsed.rows.length === 0) {
        throw new Error(
          "No valid price rows found. Required columns: commodity/crop, arrival_date/date, modal_price/price.",
        );
      }
      const combined = new Map<string, MandiHistoryRow>();
      for (const row of [...csvHistory, ...parsed.rows]) {
        const key = [row.crop, row.state, row.district, row.market, row.date].join("|").toLowerCase();
        combined.set(key, row);
      }
      const next = [...combined.values()].sort((a, b) => a.date.localeCompare(b.date)).slice(-20_000);
      setCsvHistory(next);
      setDataDatasetTab("csv");
      setImportMessage(
        `Imported ${parsed.rows.length} verified CSV rows (${parsed.errors} invalid rows skipped). ${next.length} CSV records stored on this device.`,
      );
    } catch (error) {
      setImportError(error instanceof Error ? error.message : "Could not read this CSV file.");
    }
  }

  function downloadTemplate() {
    const csv =
      "commodity,arrival_date,min_price,max_price,modal_price,state,district,market\n" +
      "Onion,2026-11-20,1900,2350,2150,Gujarat,Bhavnagar,Mahuva APMC\n";
    const url = URL.createObjectURL(new Blob([csv], { type: "text/csv;charset=utf-8" }));
    const anchor = document.createElement("a");
    anchor.href = url;
    anchor.download = "agrismart-mandi-history-template.csv";
    anchor.click();
    URL.revokeObjectURL(url);
  }

  function restoreDemoData() {
    setDemoEnabled(true);
    setDemoSeedNonce((n) => n + 1);
    setDataDatasetTab("demo");
    setImportMessage("DEMO / SIMULATED Gujarat & India APMC dataset restored.");
    setImportError("");
  }

  const comparisonChartData = useMemo(() => {
    return comparisons.slice(0, 10).map((row) => ({
      label: `${row.crop} (${row.market.replace(" APMC", "")})`,
      modal: row.latestModalPrice,
      min: row.minPrice,
      max: row.maxPrice,
    }));
  }, [comparisons]);

  return (
    <div className="mx-auto max-w-7xl space-y-6 animate-in fade-in duration-500">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="flex items-center gap-3 text-3xl font-bold tracking-tight text-foreground">
            <Sprout className="h-8 w-8 text-primary" />
            Gujarat & India Mandi Market System
          </h1>
          <p className="mt-2 max-w-3xl text-muted-foreground">
            Compare APMC mandi rates, inspect historical charts, import verified AGMARKNET CSVs, and compute transparent 7-, 15-, and 30-day statistical forecasts. Real government data and demo data are strictly separated.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button type="button" variant="outline" size="sm" onClick={restoreDemoData}>
            <RotateCcw className="mr-2 h-4 w-4" />
            Restore Demo Data
          </Button>
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => void refetchOfficial()}
            disabled={officialFetching}
          >
            <RefreshCw className={`mr-2 h-4 w-4 ${officialFetching ? "animate-spin" : ""}`} />
            Refresh Official Feed
          </Button>
        </div>
      </div>

      {/* Filters Bar */}
      <Card>
        <CardHeader className="pb-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <CardTitle className="text-base flex items-center gap-2">
              <Filter className="h-4 w-4 text-primary" /> Market Filters
            </CardTitle>
            <div className="flex flex-wrap gap-1.5">
              <Button
                type="button"
                size="sm"
                variant={stateFilter === "Gujarat" ? "default" : "outline"}
                onClick={() => setStateFilter(stateFilter === "Gujarat" ? "" : "Gujarat")}
              >
                Gujarat Markets Only
              </Button>
              <Button
                type="button"
                size="sm"
                variant={stateFilter === "" ? "default" : "outline"}
                onClick={() => {
                  setCropFilter("");
                  setStateFilter("");
                  setDistrictFilter("");
                  setMarketFilter("");
                  setDateFilter("");
                }}
              >
                All India / Reset
              </Button>
            </div>
          </div>
        </CardHeader>
        <CardContent className="space-y-3">
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
            <div className="space-y-1">
              <Label className="text-xs">Commodity / Crop</Label>
              <div className="relative">
                <Search className="pointer-events-none absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
                <Input
                  placeholder="Onion, Groundnut, Cumin..."
                  className="pl-8"
                  value={cropFilter}
                  onChange={(e) => setCropFilter(e.target.value)}
                />
              </div>
            </div>
            <div className="space-y-1">
              <Label className="text-xs">State</Label>
              <Input
                placeholder="Gujarat"
                value={stateFilter}
                onChange={(e) => setStateFilter(e.target.value)}
              />
            </div>
            <div className="space-y-1">
              <Label className="text-xs">District</Label>
              <Input
                placeholder="Rajkot, Bhavnagar, Mehsana..."
                value={districtFilter}
                onChange={(e) => setDistrictFilter(e.target.value)}
              />
            </div>
            <div className="space-y-1">
              <Label className="text-xs">Mandi / APMC</Label>
              <Input
                placeholder="Gondal, Unjha, Mahuva..."
                value={marketFilter}
                onChange={(e) => setMarketFilter(e.target.value)}
              />
            </div>
            <div className="space-y-1">
              <Label className="text-xs">Arrival Date (Optional)</Label>
              <Input
                type="date"
                value={dateFilter}
                onChange={(e) => setDateFilter(e.target.value)}
              />
            </div>
          </div>
          <div className="flex flex-wrap items-center gap-1.5 pt-1">
            <span className="text-xs text-muted-foreground mr-1">Quick crops:</span>
            {QUICK_CROPS.map((crop) => (
              <button
                key={crop}
                type="button"
                onClick={() => setCropFilter(cropFilter === crop ? "" : crop)}
                className={`rounded-full border px-2.5 py-0.5 text-xs transition-colors ${
                  cropFilter.toLowerCase() === crop.toLowerCase()
                    ? "border-primary bg-primary text-primary-foreground"
                    : "bg-background hover:border-primary"
                }`}
              >
                {crop}
              </button>
            ))}
          </div>
        </CardContent>
      </Card>

      <Tabs defaultValue="analysis" className="space-y-6">
        <TabsList className="grid w-full grid-cols-2 max-w-xl">
          <TabsTrigger value="analysis">
            Demo & CSV Analysis / Forecasts
          </TabsTrigger>
          <TabsTrigger value="official">
            Official Live AGMARKNET Feed
          </TabsTrigger>
        </TabsList>

        {/* ─── TAB 1: DEMO & CSV ANALYSIS + FORECASTS ─────────────────────── */}
        <TabsContent value="analysis" className="space-y-6">
          <Card>
            <CardHeader>
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <CardTitle className="flex items-center gap-2">
                    <FileSpreadsheet className="h-5 w-5 text-primary" />
                    Dataset Source (Demo vs Imported CSV)
                  </CardTitle>
                  <CardDescription>
                    Demo records are synthetic sample data for testing and are always labeled{" "}
                    <strong>DEMO / SIMULATED</strong>. Verified CSV imports are stored separately in this browser.
                  </CardDescription>
                </div>
                <div className="flex gap-2">
                  <Button
                    type="button"
                    size="sm"
                    variant={dataDatasetTab === "demo" ? "default" : "outline"}
                    onClick={() => setDataDatasetTab("demo")}
                  >
                    <FlaskConical className="mr-1.5 h-4 w-4" />
                    Demo Dataset ({demoRows.length})
                  </Button>
                  <Button
                    type="button"
                    size="sm"
                    variant={dataDatasetTab === "csv" ? "default" : "outline"}
                    onClick={() => setDataDatasetTab("csv")}
                  >
                    <Upload className="mr-1.5 h-4 w-4" />
                    Imported CSV ({csvHistory.length})
                  </Button>
                </div>
              </div>
            </CardHeader>
            <CardContent className="space-y-3">
              {dataDatasetTab === "demo" && (
                <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-amber-300 bg-amber-50/70 px-3 py-2 text-xs text-amber-950">
                  <span className="flex items-center gap-2 font-medium">
                    <FlaskConical className="h-4 w-4 shrink-0 text-amber-700" />
                    <span>
                      <strong>DEMO / SIMULATED DATASET ACTIVE:</strong> Sample 45-day Gujarat & India APMC prices (Onion, Wheat, Groundnut, Cotton, Cumin, Potato, Tomato, Mustard, Bajra) — NOT real government prices.
                    </span>
                  </span>
                  {demoEnabled ? (
                    <Button
                      type="button"
                      size="sm"
                      variant="ghost"
                      className="h-7 text-xs"
                      onClick={() => setDemoEnabled(false)}
                    >
                      Clear Demo View
                    </Button>
                  ) : (
                    <Button
                      type="button"
                      size="sm"
                      variant="outline"
                      className="h-7 text-xs"
                      onClick={restoreDemoData}
                    >
                      Restore Demo Data
                    </Button>
                  )}
                </div>
              )}

              <div className="flex flex-wrap gap-2">
                <label className="inline-flex cursor-pointer items-center rounded-md bg-primary px-4 py-2 text-sm font-medium text-primary-foreground hover:bg-primary/90">
                  <Upload className="mr-2 h-4 w-4" /> Import AGMARKNET CSV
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
                <Button type="button" variant="outline" onClick={downloadTemplate}>
                  Download CSV Template
                </Button>
                <Button
                  type="button"
                  variant="ghost"
                  disabled={csvHistory.length === 0}
                  onClick={() => {
                    if (window.confirm("Delete all imported CSV mandi history saved in this browser?")) {
                      setCsvHistory([]);
                      setImportMessage("Imported CSV history cleared.");
                      setImportError("");
                    }
                  }}
                >
                  <Trash2 className="mr-2 h-4 w-4" /> Clear Imported CSV
                </Button>
              </div>
              {importMessage && (
                <p className="text-sm text-emerald-700 dark:text-emerald-400" role="status">
                  {importMessage}
                </p>
              )}
              {importError && (
                <p className="text-sm text-destructive" role="alert">
                  {importError}
                </p>
              )}
            </CardContent>
          </Card>

          {/* Historical Chart & Actual vs Predicted Comparison */}
          {activeForecast && (
            <div className="grid gap-6 lg:grid-cols-12">
              <Card className="lg:col-span-8">
                <CardHeader className="pb-2">
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div>
                      <CardTitle className="flex items-center gap-2">
                        <TrendingUp className="h-5 w-5 text-primary" />
                        {activeForecast.crop} — {activeForecast.market} ({activeForecast.district})
                      </CardTitle>
                      <CardDescription>
                        Historical modal prices vs 7-day Simple Moving Average (₹/quintal) ·{" "}
                        {activeForecast.samples} records ({formatMarketDate(activeForecast.firstDate)} –{" "}
                        {formatMarketDate(activeForecast.lastDate)})
                      </CardDescription>
                    </div>
                    <Badge
                      variant={activeForecast.isDemo ? "outline" : "secondary"}
                      className={activeForecast.isDemo ? "border-amber-400 bg-amber-50 text-amber-900" : ""}
                    >
                      {activeForecast.isDemo ? "DEMO / SIMULATED" : "VERIFIED CSV"}
                    </Badge>
                  </div>
                </CardHeader>
                <CardContent className="h-[300px]">
                  <ResponsiveContainer width="100%" height="100%">
                    <LineChart data={activeForecast.series} margin={{ top: 10, right: 16, left: 4, bottom: 0 }}>
                      <CartesianGrid strokeDasharray="3 3" vertical={false} />
                      <XAxis
                        dataKey="date"
                        fontSize={11}
                        tickFormatter={(d: string) => d.slice(5)}
                        tickLine={false}
                      />
                      <YAxis
                        fontSize={11}
                        tickFormatter={(v: number) => `₹${v}`}
                        domain={["auto", "auto"]}
                        tickLine={false}
                      />
                      <Tooltip
                        formatter={(val: number, name: string) => [
                          currencyFormatter.format(val),
                          name,
                        ]}
                      />
                      <Legend />
                      <Line
                        type="monotone"
                        dataKey="modalPrice"
                        name="Modal Price"
                        stroke="#1a6635"
                        strokeWidth={2.5}
                        dot={false}
                      />
                      <Line
                        type="monotone"
                        dataKey="sma7"
                        name="7-Day Moving Avg"
                        stroke="#d98b0b"
                        strokeWidth={2}
                        strokeDasharray="4 4"
                        dot={false}
                      />
                    </LineChart>
                  </ResponsiveContainer>
                </CardContent>
              </Card>

              <Card className="lg:col-span-4">
                <CardHeader className="pb-2">
                  <CardTitle className="text-base">Recent Actual vs Predicted Check</CardTitle>
                  <CardDescription>
                    Holdout backtest comparing statistical trend predictions against recent actual dates.
                  </CardDescription>
                </CardHeader>
                <CardContent className="space-y-3">
                  {activeForecast.backtest ? (
                    <>
                      <div className="grid grid-cols-2 gap-2">
                        <div className="rounded-md bg-muted/50 p-2.5">
                          <p className="text-xs text-muted-foreground">Mean Abs Error</p>
                          <p className="text-base font-bold">
                            {currencyFormatter.format(activeForecast.backtest.mae)}
                          </p>
                        </div>
                        <div className="rounded-md bg-muted/50 p-2.5">
                          <p className="text-xs text-muted-foreground">Error % (MAPE)</p>
                          <p className="text-base font-bold">{activeForecast.backtest.mapePct}%</p>
                        </div>
                      </div>
                      <div className="divide-y text-xs">
                        {activeForecast.backtest.points.map((pt) => (
                          <div key={pt.date} className="flex items-center justify-between py-1.5">
                            <span className="text-muted-foreground">{formatMarketDate(pt.date)}</span>
                            <span>
                              Actual: <strong>{currencyFormatter.format(pt.actualPrice)}</strong>
                            </span>
                            <span className="text-primary">
                              Est: {currencyFormatter.format(pt.predictedPrice)}
                            </span>
                          </div>
                        ))}
                      </div>
                    </>
                  ) : (
                    <p className="text-sm text-muted-foreground py-6 text-center">
                      At least 12 observations across 8+ dates are needed to compute holdout backtest accuracy.
                    </p>
                  )}
                </CardContent>
              </Card>
            </div>
          )}

          {/* 7 / 15 / 30-day Forecasts Grid */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <TrendingUp className="h-5 w-5" />
                7-, 15-, and 30-Day Price Forecasts (Statistical Estimates)
              </CardTitle>
              <CardDescription>
                Uses 7-day & 14-day Simple Moving Averages, 7-day EMA, and damped linear trend extrapolation. Estimates are NOT guaranteed market prices or a trained neural ML model. Click a card to chart it above.
              </CardDescription>
            </CardHeader>
            <CardContent>
              {forecasts.length === 0 ? (
                <div className="rounded-lg border border-dashed px-6 py-10 text-center">
                  <p className="font-medium">Not enough historical data matching current filters</p>
                  <p className="mt-1 text-sm text-muted-foreground">
                    Each crop + mandi needs at least 6 valid observations across 3 or more dates. Restore demo data, widen your filters, or import a CSV file.
                  </p>
                </div>
              ) : (
                <div className="grid gap-4 lg:grid-cols-2">
                  {forecasts.slice(0, 12).map((forecast) => {
                    const isSelected = activeForecast?.key === forecast.key;
                    const TrendIcon =
                      forecast.trendDirection === "rising"
                        ? ArrowUpRight
                        : forecast.trendDirection === "falling"
                          ? ArrowDownRight
                          : Minus;
                    return (
                      <Card
                        key={forecast.key}
                        onClick={() => setSelectedForecastKey(forecast.key)}
                        className={`cursor-pointer overflow-hidden transition-all ${
                          isSelected ? "ring-2 ring-primary" : "hover:border-primary/40"
                        }`}
                      >
                        <CardHeader className="pb-3">
                          <div className="flex flex-wrap items-start justify-between gap-2">
                            <div>
                              <CardTitle className="text-lg flex items-center gap-2">
                                {forecast.crop}
                                <Badge
                                  variant="outline"
                                  className={
                                    forecast.isDemo
                                      ? "border-amber-400 bg-amber-50 text-amber-900 text-[10px]"
                                      : "text-[10px]"
                                  }
                                >
                                  {forecast.isDemo ? "DEMO / SIMULATED" : "CSV"}
                                </Badge>
                              </CardTitle>
                              <CardDescription className="mt-1 flex items-center gap-1">
                                <MapPin className="h-3.5 w-3.5" />
                                {forecast.location}
                              </CardDescription>
                            </div>
                            <Badge variant="secondary">{forecast.reliability} reliability</Badge>
                          </div>
                        </CardHeader>
                        <CardContent className="space-y-4">
                          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 rounded-md bg-muted/50 p-3 text-xs">
                            <div>
                              <p className="text-muted-foreground">Latest Modal</p>
                              <p className="text-base font-bold">
                                {currencyFormatter.format(forecast.latestPrice)}
                              </p>
                            </div>
                            <div>
                              <p className="text-muted-foreground">7d SMA / EMA</p>
                              <p className="font-semibold">
                                {forecast.sma7 ? currencyFormatter.format(forecast.sma7) : "—"} /{" "}
                                {forecast.ema7 ? currencyFormatter.format(forecast.ema7) : "—"}
                              </p>
                            </div>
                            <div>
                              <p className="text-muted-foreground">7d / 30d Change</p>
                              <p className="font-semibold">
                                {forecast.change7dPct !== null ? `${forecast.change7dPct > 0 ? "+" : ""}${forecast.change7dPct}%` : "—"} /{" "}
                                {forecast.change30dPct !== null ? `${forecast.change30dPct > 0 ? "+" : ""}${forecast.change30dPct}%` : "—"}
                              </p>
                            </div>
                            <div className="flex flex-col justify-center">
                              <Badge
                                variant="outline"
                                className={`w-fit ${
                                  forecast.trendDirection === "rising"
                                    ? "text-emerald-700 border-emerald-300"
                                    : forecast.trendDirection === "falling"
                                      ? "text-rose-700 border-rose-300"
                                      : ""
                                }`}
                              >
                                <TrendIcon className="mr-1 h-3.5 w-3.5" />
                                {forecast.trendDirection}
                              </Badge>
                            </div>
                          </div>

                          <div className="grid grid-cols-3 gap-2">
                            {forecast.predictions.map((prediction) => (
                              <div key={prediction.days} className="rounded-md border p-2.5">
                                <p className="text-xs font-medium text-muted-foreground">
                                  {prediction.days}-day est.
                                </p>
                                <p className="mt-1 text-base font-semibold">
                                  {currencyFormatter.format(prediction.price)}
                                </p>
                                <p className="mt-0.5 text-[11px] text-muted-foreground">
                                  {currencyFormatter.format(prediction.low)}–
                                  {currencyFormatter.format(prediction.high)}
                                </p>
                              </div>
                            ))}
                          </div>

                          <div className="flex flex-wrap justify-between gap-2 border-t pt-2.5 text-xs text-muted-foreground">
                            <span>
                              Fit: {(forecast.rSquared * 100).toFixed(0)}% R² · {forecast.samples} pts
                            </span>
                            <span>Estimate only · ₹/quintal</span>
                          </div>
                        </CardContent>
                      </Card>
                    );
                  })}
                </div>
              )}
            </CardContent>
          </Card>

          {/* Market Comparison Chart & Table */}
          {comparisons.length > 0 && (
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <BarChart3 className="h-5 w-5 text-primary" />
                  Mandi Price Comparison ({dataDatasetTab === "demo" ? "DEMO / SIMULATED" : "Imported CSV"})
                </CardTitle>
                <CardDescription>
                  Compare latest modal prices and 7-day changes across APMCs for your active filters.
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-6">
                <div className="h-[240px] w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={comparisonChartData} margin={{ top: 10, right: 16, left: 4, bottom: 20 }}>
                      <CartesianGrid strokeDasharray="3 3" vertical={false} />
                      <XAxis dataKey="label" fontSize={11} interval={0} angle={-15} textAnchor="end" height={55} />
                      <YAxis fontSize={11} tickFormatter={(v: number) => `₹${v}`} />
                      <Tooltip formatter={(val: number) => currencyFormatter.format(val)} />
                      <Bar dataKey="modal" name="Modal Price (₹/q)" fill="#1a6635" radius={[4, 4, 0, 0]} />
                    </BarChart>
                  </ResponsiveContainer>
                </div>

                <div className="overflow-x-auto">
                  <table className="w-full text-sm">
                    <thead>
                      <tr className="border-b text-left text-xs text-muted-foreground">
                        <th className="py-2 pr-3">Commodity</th>
                        <th className="py-2 pr-3">Mandi / APMC</th>
                        <th className="py-2 pr-3">District, State</th>
                        <th className="py-2 pr-3">Date</th>
                        <th className="py-2 pr-3 text-right">Min–Max (₹/q)</th>
                        <th className="py-2 pr-3 text-right">Modal (₹/q)</th>
                        <th className="py-2 pr-3 text-right">7d Change</th>
                        <th className="py-2">Tag</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y">
                      {comparisons.slice(0, 20).map((row, idx) => (
                        <tr key={`${row.crop}-${row.market}-${idx}`} className="hover:bg-muted/30">
                          <td className="py-2 pr-3 font-medium">{row.crop}</td>
                          <td className="py-2 pr-3">{row.market || "—"}</td>
                          <td className="py-2 pr-3 text-muted-foreground">
                            {[row.district, row.state].filter(Boolean).join(", ") || "—"}
                          </td>
                          <td className="py-2 pr-3 text-muted-foreground">{formatMarketDate(row.latestDate)}</td>
                          <td className="py-2 pr-3 text-right text-muted-foreground">
                            {currencyFormatter.format(row.minPrice)}–{currencyFormatter.format(row.maxPrice)}
                          </td>
                          <td className="py-2 pr-3 text-right font-semibold">
                            {currencyFormatter.format(row.latestModalPrice)}
                          </td>
                          <td className="py-2 pr-3 text-right">
                            {row.change7dPct !== null ? `${row.change7dPct > 0 ? "+" : ""}${row.change7dPct}%` : "—"}
                          </td>
                          <td className="py-2">
                            <Badge variant="outline" className={row.isDemo ? "border-amber-400 bg-amber-50 text-amber-900 text-[10px]" : "text-[10px]"}>
                              {row.isDemo ? "DEMO / SIMULATED" : "CSV"}
                            </Badge>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>

                {filteredLatestRows.length > 0 && (
                  <p className="text-xs text-muted-foreground">
                    Showing top {Math.min(20, comparisons.length)} market summaries from{" "}
                    {filteredLatestRows.length}+ matching daily records.
                  </p>
                )}
              </CardContent>
            </Card>
          )}
        </TabsContent>

        {/* ─── TAB 2: OFFICIAL LIVE DATA.GOV.IN / AGMARKNET FEED ──────────── */}
        <TabsContent value="official" className="space-y-6">
          <Card>
            <CardContent className="flex flex-col gap-3 pt-6 sm:flex-row sm:items-center sm:justify-between">
              <div className="flex items-start gap-3">
                <div className="mt-0.5 rounded-full bg-primary/10 p-2 text-primary">
                  <CalendarDays className="h-4 w-4" />
                </div>
                <div>
                  <p className="font-medium">Official Government Market Data Source</p>
                  <p className="mt-1 text-sm text-muted-foreground">
                    Government of India data.gov.in / AGMARKNET (Resource 9ef84268). Reports arrival date and min/max/modal prices in ₹/quintal without intraday time-of-day. Multi-month historical archives are imported via CSV in the Analysis tab.
                  </p>
                  {feed?.retrievedAt && (
                    <p className="mt-2 text-xs text-muted-foreground">
                      Last checked: {formatCheckedAt(feed.retrievedAt)}
                    </p>
                  )}
                </div>
              </div>
              {feed?.sourceUrl && (
                <a
                  className="inline-flex shrink-0 items-center gap-1 text-sm font-medium text-primary hover:underline"
                  href={feed.sourceUrl}
                  target="_blank"
                  rel="noreferrer"
                >
                  Official source <ExternalLink className="h-3.5 w-3.5" />
                </a>
              )}
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Live AGMARKNET Reported Prices</CardTitle>
              <CardDescription>
                Only genuine government-reported records within the latest 7-day freshness window appear here. Demo data is never mixed into this view.
              </CardDescription>
            </CardHeader>
            <CardContent>
              {officialLoading ? (
                <div className="grid gap-4 md:grid-cols-2">
                  {[0, 1, 2, 3].map((item) => (
                    <Skeleton key={item} className="h-40 w-full rounded-lg" />
                  ))}
                </div>
              ) : officialError || feed?.status === "unavailable" ? (
                <div
                  className="flex items-start gap-3 rounded-lg border border-amber-300/70 bg-amber-50/70 p-4 text-amber-950 dark:border-amber-900 dark:bg-amber-950/30 dark:text-amber-100"
                  role="status"
                >
                  <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0" />
                  <div>
                    <p className="font-semibold">Live official mandi prices currently unavailable</p>
                    <p className="mt-1 text-sm">
                      {officialError
                        ? "Could not contact the official mandi endpoint. No prices are invented."
                        : feed?.message}
                    </p>
                    {feed?.sourceUrl && (
                      <a
                        className="mt-3 inline-flex items-center gap-1 text-sm font-medium underline underline-offset-4"
                        href={feed.sourceUrl}
                        target="_blank"
                        rel="noreferrer"
                      >
                        Check Government of India data.gov.in catalog{" "}
                        <ExternalLink className="h-3.5 w-3.5" />
                      </a>
                    )}
                  </div>
                </div>
              ) : officialRecords.length === 0 ? (
                <div className="rounded-lg border border-dashed px-6 py-8 text-center">
                  <p className="font-medium">No recent official reports match these filters</p>
                  <p className="mt-1 text-sm text-muted-foreground">
                    Try clearing the district/mandi/date filters, or use the Demo & CSV Analysis tab for historical forecasting.
                  </p>
                </div>
              ) : (
                <div className="grid gap-4 md:grid-cols-2">
                  {officialRecords.map((item) => (
                    <Card key={item.id} className="overflow-hidden">
                      <CardHeader className="pb-3">
                        <div className="flex flex-wrap items-start justify-between gap-2">
                          <div>
                            <CardTitle className="text-lg">{item.cropName}</CardTitle>
                            <CardDescription className="mt-1">
                              {item.variety || "Variety not reported"}
                              {item.grade ? ` · ${item.grade}` : ""}
                            </CardDescription>
                          </div>
                          <Badge variant="secondary">Official AGMARKNET</Badge>
                        </div>
                        <p className="flex items-center gap-1.5 text-sm text-muted-foreground">
                          <MapPin className="h-4 w-4 shrink-0" />
                          {item.market}, {item.district}, {item.state}
                        </p>
                      </CardHeader>
                      <CardContent className="space-y-3">
                        <div className="grid grid-cols-3 gap-2 text-center">
                          <div className="rounded-md bg-muted/50 p-2.5">
                            <p className="text-[11px] text-muted-foreground">Min Price</p>
                            <p className="text-base font-semibold">
                              {currencyFormatter.format(item.minPrice)}
                            </p>
                          </div>
                          <div className="rounded-md bg-primary/10 p-2.5">
                            <p className="text-[11px] text-primary font-medium">Modal Price</p>
                            <p className="text-base font-bold text-primary">
                              {currencyFormatter.format(item.currentPrice)}
                            </p>
                          </div>
                          <div className="rounded-md bg-muted/50 p-2.5">
                            <p className="text-[11px] text-muted-foreground">Max Price</p>
                            <p className="text-base font-semibold">
                              {currencyFormatter.format(item.maxPrice)}
                            </p>
                          </div>
                        </div>
                        <div className="flex flex-wrap items-center justify-between gap-2 border-t pt-2.5 text-xs text-muted-foreground">
                          <span>Arrival: {formatMarketDate(String(item.marketDate).slice(0, 10))} · ₹/quintal</span>
                          <span className="inline-flex items-center gap-1">
                            <Clock3 className="h-3.5 w-3.5" />
                            {item.source}
                          </span>
                        </div>
                      </CardContent>
                    </Card>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
}
