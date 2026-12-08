import { useState } from "react";
import { useMutation } from "@tanstack/react-query";
import { predictCropYield, type IrrigationAvailability, type YieldPredictionResult } from "@workspace/agri-core";
import { customFetch, getListFarmsQueryKey, useListFarms } from "@workspace/api-client-react";
import { useHasAuthBackend } from "@/lib/runtime-config";
import {
  AlertTriangle,
  BarChart3,
  Calculator,
  Info,
  Scale,
  Sprout,
} from "lucide-react";
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useToast } from "@/hooks/use-toast";

const COMMON_CROPS = [
  "Groundnut",
  "Cotton",
  "Wheat",
  "Onion",
  "Cumin",
  "Potato",
  "Tomato",
  "Paddy",
  "Bajra",
  "Mustard",
  "Sugarcane",
  "Castor",
];

const SOIL_TYPES = ["loamy", "clay", "sandy", "silty", "peaty", "chalky"];

export default function YieldPrediction() {
  const { toast } = useToast();
  const hasAuthBackend = useHasAuthBackend();
  const { data: farms } = useListFarms({
    query: { enabled: hasAuthBackend, queryKey: getListFarmsQueryKey() },
  });

  const [cropName, setCropName] = useState("Groundnut");
  const [areaAcres, setAreaAcres] = useState("5");
  const [soilType, setSoilType] = useState("loamy");
  const [irrigation, setIrrigation] = useState<IrrigationAvailability>("canal_borewell");
  const [nutrientLevel, setNutrientLevel] = useState<"low" | "balanced" | "high">("balanced");
  const [weatherOutlook, setWeatherOutlook] = useState<"favorable" | "dry_stress" | "excess_rain">("favorable");
  const [seedPractice, setSeedPractice] = useState<"standard" | "improved_certified">("improved_certified");
  const [expectedPrice, setExpectedPrice] = useState("6300");

  const mutation = useMutation({
    mutationFn: async () => {
      const input = {
        cropName,
        areaAcres: Number(areaAcres),
        soilType,
        irrigation,
        nutrientLevel,
        weatherOutlook,
        seedPractice,
        expectedPricePerQuintal: expectedPrice ? Number(expectedPrice) : undefined,
      };
      if (!hasAuthBackend) {
        return predictCropYield(input);
      }
      return customFetch<YieldPredictionResult>("/api/yield-predictions", {
        method: "POST",
        body: JSON.stringify(input),
      });
    },
    onError: (err) => {
      toast({
        title: "Could not calculate yield estimate",
        description: err instanceof Error ? err.message : undefined,
        variant: "destructive",
      });
    },
  });

  const result = mutation.data;

  const handleFarmPreset = (farmId: string) => {
    const farm = farms?.find((f) => String(f.id) === farmId);
    if (!farm) return;
    setAreaAcres(String(farm.area));
    setSoilType(farm.soilType);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!Number(areaAcres) || Number(areaAcres) <= 0) {
      toast({ title: "Enter a positive acreage", variant: "destructive" });
      return;
    }
    mutation.mutate();
  };

  const chartData = result
    ? [
        { label: "Conservative (Low)", quintals: result.totalLowQuintals },
        { label: "Expected Mid", quintals: result.totalEstimatedQuintals },
        { label: "Favorable (High)", quintals: result.totalHighQuintals },
      ]
    : [];

  return (
    <div className="space-y-6 animate-in fade-in duration-500">
      <div>
        <h1 className="text-3xl font-bold tracking-tight text-foreground flex items-center gap-2">
          <Scale className="h-8 w-8 text-primary" />
          Crop Yield Prediction
        </h1>
        <p className="text-muted-foreground mt-1">
          Estimate expected harvest volume (quintals & kg) and uncertainty bounds using a documented multiplicative agronomic baseline model.
        </p>
      </div>

      <div className="grid gap-6 lg:grid-cols-12">
        <Card className="lg:col-span-5 h-fit border-t-4 border-t-primary">
          <CardHeader>
            <CardTitle>Crop & Farming Inputs</CardTitle>
            <CardDescription>Optionally pre-fill area and soil type from one of your saved farms.</CardDescription>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleSubmit} className="space-y-4">
              {farms && farms.length > 0 && (
                <div className="space-y-1.5">
                  <Label>Pre-fill from Saved Farm (Optional)</Label>
                  <Select onValueChange={handleFarmPreset}>
                    <SelectTrigger><SelectValue placeholder="Choose a farm..." /></SelectTrigger>
                    <SelectContent>
                      {farms.map((f) => (
                        <SelectItem key={f.id} value={String(f.id)}>
                          {f.name} ({f.area} acres, {f.soilType})
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              )}

              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1.5">
                  <Label>Crop *</Label>
                  <Input
                    value={cropName}
                    onChange={(e) => setCropName(e.target.value)}
                    required
                    list="yield-crops-list"
                    placeholder="Groundnut"
                  />
                  <datalist id="yield-crops-list">
                    {COMMON_CROPS.map((c) => (
                      <option key={c} value={c} />
                    ))}
                  </datalist>
                </div>
                <div className="space-y-1.5">
                  <Label>Area (Acres) *</Label>
                  <Input
                    type="number"
                    step="0.1"
                    min="0.1"
                    required
                    value={areaAcres}
                    onChange={(e) => setAreaAcres(e.target.value)}
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1.5">
                  <Label>Soil Type *</Label>
                  <Select value={soilType} onValueChange={setSoilType}>
                    <SelectTrigger><SelectValue /></SelectTrigger>
                    <SelectContent>
                      {SOIL_TYPES.map((s) => (
                        <SelectItem key={s} value={s} className="capitalize">
                          {s.charAt(0).toUpperCase() + s.slice(1)}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-1.5">
                  <Label>Irrigation *</Label>
                  <Select value={irrigation} onValueChange={(v) => setIrrigation(v as IrrigationAvailability)}>
                    <SelectTrigger><SelectValue /></SelectTrigger>
                    <SelectContent>
                      <SelectItem value="rainfed">Rainfed</SelectItem>
                      <SelectItem value="limited">Limited supplemental</SelectItem>
                      <SelectItem value="canal_borewell">Canal / Borewell</SelectItem>
                      <SelectItem value="drip">Drip irrigation</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1.5">
                  <Label>Fertilizer / Nutrients</Label>
                  <Select value={nutrientLevel} onValueChange={(v) => setNutrientLevel(v as "low" | "balanced" | "high")}>
                    <SelectTrigger><SelectValue /></SelectTrigger>
                    <SelectContent>
                      <SelectItem value="low">Low / Deficit</SelectItem>
                      <SelectItem value="balanced">Balanced (Soil-tested)</SelectItem>
                      <SelectItem value="high">Optimal / Fertigation</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-1.5">
                  <Label>Weather Outlook</Label>
                  <Select value={weatherOutlook} onValueChange={(v) => setWeatherOutlook(v as "favorable" | "dry_stress" | "excess_rain")}>
                    <SelectTrigger><SelectValue /></SelectTrigger>
                    <SelectContent>
                      <SelectItem value="favorable">Normal / Favorable</SelectItem>
                      <SelectItem value="dry_stress">Heat / Dry Stress</SelectItem>
                      <SelectItem value="excess_rain">Excess Rain / Waterlogging</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1.5">
                  <Label>Seed & Practice</Label>
                  <Select value={seedPractice} onValueChange={(v) => setSeedPractice(v as "standard" | "improved_certified")}>
                    <SelectTrigger><SelectValue /></SelectTrigger>
                    <SelectContent>
                      <SelectItem value="standard">Standard farm-saved</SelectItem>
                      <SelectItem value="improved_certified">Certified variety + IPM</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-1.5">
                  <Label>Expected Price (₹/q Optional)</Label>
                  <Input
                    type="number"
                    min="0"
                    value={expectedPrice}
                    onChange={(e) => setExpectedPrice(e.target.value)}
                    placeholder="e.g. 6300"
                  />
                </div>
              </div>

              <Button type="submit" className="w-full" size="lg" disabled={mutation.isPending}>
                <Calculator className="mr-2 h-4 w-4" />
                {mutation.isPending ? "Calculating..." : "Calculate Yield Estimate"}
              </Button>
            </form>
          </CardContent>
        </Card>

        <div className="lg:col-span-7 space-y-4">
          {!result ? (
            <Card className="border-dashed bg-muted/30">
              <CardContent className="flex flex-col items-center justify-center py-16 text-center">
                <Sprout className="h-12 w-12 text-muted-foreground/30 mb-4" />
                <h3 className="text-lg font-bold">No yield estimate calculated yet</h3>
                <p className="text-sm text-muted-foreground max-w-md mt-1">
                  Enter your crop and field conditions on the left to compute an estimated yield range with transparent uncertainty and factor adjustments.
                </p>
              </CardContent>
            </Card>
          ) : (
            <>
              <Card>
                <CardHeader className="pb-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <CardTitle>{result.cropName} Yield Estimate</CardTitle>
                      <CardDescription>
                        {result.areaAcres} acres ({result.areaHectares} ha) · Reference baseline {result.baselineQuintalsPerAcre} q/acre
                      </CardDescription>
                    </div>
                    <Badge variant="outline" className="border-amber-400 bg-amber-50 text-amber-900">
                      ESTIMATE (±{result.uncertaintyPct}% UNCERTAINTY)
                    </Badge>
                  </div>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="grid sm:grid-cols-3 gap-3">
                    <div className="rounded-lg bg-primary/10 p-3">
                      <p className="text-xs font-medium text-primary">Estimated Yield / Acre</p>
                      <p className="text-2xl font-bold text-primary">
                        {result.estimatedQuintalsPerAcre} <span className="text-sm font-normal">q/acre</span>
                      </p>
                      <p className="text-xs text-muted-foreground mt-1">
                        Range: {result.lowQuintalsPerAcre}–{result.highQuintalsPerAcre} q/acre
                      </p>
                    </div>
                    <div className="rounded-lg bg-muted/50 p-3">
                      <p className="text-xs font-medium text-muted-foreground">Total Harvest Volume</p>
                      <p className="text-2xl font-bold">
                        {result.totalEstimatedQuintals.toLocaleString("en-IN")}{" "}
                        <span className="text-sm font-normal">quintals</span>
                      </p>
                      <p className="text-xs text-muted-foreground mt-1">
                        ≈ {result.totalEstimatedKg.toLocaleString("en-IN")} kg
                      </p>
                    </div>
                    <div className="rounded-lg bg-muted/50 p-3">
                      <p className="text-xs font-medium text-muted-foreground">Est. Gross Value (Optional)</p>
                      {result.estimatedGrossInr ? (
                        <>
                          <p className="text-2xl font-bold">
                            ₹{result.estimatedGrossInr.mid.toLocaleString("en-IN")}
                          </p>
                          <p className="text-xs text-muted-foreground mt-1">
                            ₹{result.estimatedGrossInr.low.toLocaleString("en-IN")}–₹
                            {result.estimatedGrossInr.high.toLocaleString("en-IN")}
                          </p>
                        </>
                      ) : (
                        <p className="text-sm text-muted-foreground mt-2">Enter expected ₹/q to estimate</p>
                      )}
                    </div>
                  </div>

                  <div className="h-[200px] w-full">
                    <ResponsiveContainer width="100%" height="100%">
                      <BarChart data={chartData}>
                        <CartesianGrid strokeDasharray="3 3" vertical={false} />
                        <XAxis dataKey="label" fontSize={12} />
                        <YAxis fontSize={12} tickFormatter={(v: number) => `${v} q`} />
                        <Tooltip formatter={(v: number) => `${v} quintals`} />
                        <Bar dataKey="quintals" name="Total Quintals" fill="#1a6635" radius={[4, 4, 0, 0]} />
                      </BarChart>
                    </ResponsiveContainer>
                  </div>
                </CardContent>
              </Card>

              <Card>
                <CardHeader className="pb-2">
                  <CardTitle className="text-base flex items-center gap-2">
                    <BarChart3 className="h-4 w-4 text-primary" /> Factor Breakdown & Model Documentation
                  </CardTitle>
                </CardHeader>
                <CardContent className="space-y-3">
                  <div className="divide-y text-sm">
                    {result.factors.map((f) => (
                      <div key={f.factor} className="flex items-start justify-between gap-4 py-2">
                        <div>
                          <p className="font-medium">{f.factor}</p>
                          <p className="text-xs text-muted-foreground">{f.explanation}</p>
                        </div>
                        <Badge
                          variant="outline"
                          className={
                            f.impactPct > 0
                              ? "text-emerald-700 border-emerald-300"
                              : f.impactPct < 0
                                ? "text-rose-700 border-rose-300"
                                : ""
                          }
                        >
                          {f.impactPct > 0 ? `+${f.impactPct}%` : `${f.impactPct}%`} (×{f.multiplier})
                        </Badge>
                      </div>
                    ))}
                  </div>
                  <p className="text-xs text-muted-foreground border-t pt-3 flex items-start gap-2">
                    <Info className="h-4 w-4 shrink-0 mt-0.5" />
                    <span>{result.modelDocumentation}</span>
                  </p>
                  <p className="text-xs text-amber-800 dark:text-amber-300 flex items-start gap-2">
                    <AlertTriangle className="h-4 w-4 shrink-0 mt-0.5" />
                    <span>{result.disclaimer}</span>
                  </p>
                </CardContent>
              </Card>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
