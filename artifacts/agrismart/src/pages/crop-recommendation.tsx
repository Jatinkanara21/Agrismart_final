import { useState } from "react";
import { useMutation } from "@tanstack/react-query";
import {
  GUJARAT_DISTRICTS,
  INDIAN_STATES,
  recommendCrops,
  type CropRecommendationResult,
  type CropSeason,
  type IrrigationAvailability,
} from "@workspace/agri-core";
import { customFetch } from "@workspace/api-client-react";
import { useHasAuthBackend } from "@/lib/runtime-config";
import {
  CheckCircle2,
  Compass,
  Droplets,
  Info,
  MapPin,
  Sprout,
  Sun,
  AlertTriangle,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Progress } from "@/components/ui/progress";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useToast } from "@/hooks/use-toast";

const SOIL_TYPES = ["loamy", "clay", "sandy", "silty", "peaty", "chalky"];

export default function CropRecommendation() {
  const { toast } = useToast();
  const hasAuthBackend = useHasAuthBackend();
  const [state, setState] = useState("Gujarat");
  const [district, setDistrict] = useState("Rajkot");
  const [soilType, setSoilType] = useState("loamy");
  const [season, setSeason] = useState<CropSeason>("kharif");
  const [irrigation, setIrrigation] = useState<IrrigationAvailability>("canal_borewell");
  const [ph, setPh] = useState("7.0");
  const [nitrogen, setNitrogen] = useState("");
  const [phosphorus, setPhosphorus] = useState("");
  const [potassium, setPotassium] = useState("");
  const [temperatureC, setTemperatureC] = useState("");
  const [rainfallMm, setRainfallMm] = useState("");

  const mutation = useMutation({
    mutationFn: async () => {
      const input = {
        state,
        district: district.trim() || undefined,
        soilType,
        season,
        irrigation,
        ph: ph ? Number(ph) : undefined,
        nitrogen: nitrogen ? Number(nitrogen) : undefined,
        phosphorus: phosphorus ? Number(phosphorus) : undefined,
        potassium: potassium ? Number(potassium) : undefined,
        temperatureC: temperatureC ? Number(temperatureC) : undefined,
        rainfallMm: rainfallMm ? Number(rainfallMm) : undefined,
      };
      if (!hasAuthBackend) {
        return recommendCrops(input);
      }
      return customFetch<CropRecommendationResult>("/api/crop-recommendations", {
        method: "POST",
        body: JSON.stringify(input),
      });
    },
    onError: (err) => {
      toast({
        title: "Could not compute crop recommendations",
        description: err instanceof Error ? err.message : undefined,
        variant: "destructive",
      });
    },
  });

  const result = mutation.data;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    mutation.mutate();
  };

  return (
    <div className="space-y-6 animate-in fade-in duration-500">
      <div>
        <h1 className="text-3xl font-bold tracking-tight text-foreground flex items-center gap-2">
          <Compass className="h-8 w-8 text-primary" />
          Crop Recommendation
        </h1>
        <p className="text-muted-foreground mt-1">
          Enter your Gujarat or Indian farm soil, season, and water resources to evaluate suitable crops and growing requirements.
        </p>
      </div>

      <div className="grid gap-6 lg:grid-cols-12">
        <Card className="lg:col-span-5 h-fit border-t-4 border-t-primary">
          <CardHeader>
            <CardTitle>Farm & Season Inputs</CardTitle>
            <CardDescription>
              Rule-scored agronomic guidance tailored for Gujarat & Indian cropping systems.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1.5">
                  <Label>State *</Label>
                  <Select value={state} onValueChange={setState}>
                    <SelectTrigger><SelectValue /></SelectTrigger>
                    <SelectContent>
                      {INDIAN_STATES.map((s) => (
                        <SelectItem key={s} value={s}>{s}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-1.5">
                  <Label>District</Label>
                  <Input
                    value={district}
                    onChange={(e) => setDistrict(e.target.value)}
                    placeholder="e.g. Rajkot, Banaskantha"
                    list="gujarat-districts-list"
                  />
                  <datalist id="gujarat-districts-list">
                    {GUJARAT_DISTRICTS.map((d) => (
                      <option key={d.name} value={d.district} />
                    ))}
                  </datalist>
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
                  <Label>Season *</Label>
                  <Select value={season} onValueChange={(v) => setSeason(v as CropSeason)}>
                    <SelectTrigger><SelectValue /></SelectTrigger>
                    <SelectContent>
                      <SelectItem value="kharif">Kharif (Monsoon)</SelectItem>
                      <SelectItem value="rabi">Rabi (Winter)</SelectItem>
                      <SelectItem value="zaid">Zaid (Summer)</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </div>

              <div className="space-y-1.5">
                <Label>Water / Irrigation Resource *</Label>
                <Select
                  value={irrigation}
                  onValueChange={(v) => setIrrigation(v as IrrigationAvailability)}
                >
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="rainfed">Rainfed only</SelectItem>
                    <SelectItem value="limited">Limited supplemental irrigation</SelectItem>
                    <SelectItem value="canal_borewell">Canal / Borewell assured</SelectItem>
                    <SelectItem value="drip">Drip / Micro-irrigation</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1.5">
                  <Label>Soil pH (Optional)</Label>
                  <Input
                    type="number"
                    step="0.1"
                    min="0"
                    max="14"
                    value={ph}
                    onChange={(e) => setPh(e.target.value)}
                    placeholder="7.0"
                  />
                </div>
                <div className="space-y-1.5">
                  <Label>Avg Temp °C (Optional)</Label>
                  <Input
                    type="number"
                    min="-5"
                    max="55"
                    value={temperatureC}
                    onChange={(e) => setTemperatureC(e.target.value)}
                    placeholder="e.g. 28"
                  />
                </div>
              </div>

              <div className="grid grid-cols-3 gap-2">
                <div className="space-y-1">
                  <Label className="text-xs">N (kg/ha)</Label>
                  <Input type="number" min="0" max="200" value={nitrogen} onChange={(e) => setNitrogen(e.target.value)} placeholder="40" />
                </div>
                <div className="space-y-1">
                  <Label className="text-xs">P (kg/ha)</Label>
                  <Input type="number" min="0" max="200" value={phosphorus} onChange={(e) => setPhosphorus(e.target.value)} placeholder="25" />
                </div>
                <div className="space-y-1">
                  <Label className="text-xs">K (kg/ha)</Label>
                  <Input type="number" min="0" max="300" value={potassium} onChange={(e) => setPotassium(e.target.value)} placeholder="45" />
                </div>
              </div>

              <div className="space-y-1.5">
                <Label>Expected Seasonal Rainfall mm (Optional)</Label>
                <Input
                  type="number"
                  min="0"
                  max="4000"
                  value={rainfallMm}
                  onChange={(e) => setRainfallMm(e.target.value)}
                  placeholder="e.g. 650"
                />
              </div>

              <Button type="submit" className="w-full" size="lg" disabled={mutation.isPending}>
                {mutation.isPending ? "Evaluating..." : "Get Crop Recommendations"}
              </Button>
            </form>
          </CardContent>
        </Card>

        <div className="lg:col-span-7 space-y-4">
          {!result ? (
            <Card className="border-dashed bg-muted/30">
              <CardContent className="flex flex-col items-center justify-center py-16 text-center">
                <Sprout className="h-12 w-12 text-muted-foreground/30 mb-4" />
                <h3 className="text-lg font-bold">Ready to evaluate suitable crops</h3>
                <p className="text-sm text-muted-foreground max-w-md mt-1">
                  Fill in your location, soil, season, and irrigation details to see ranked crops with reasons and required growing conditions.
                </p>
              </CardContent>
            </Card>
          ) : (
            <>
              <div className="rounded-lg border bg-primary/5 p-4 text-sm space-y-1">
                <p className="font-semibold flex items-center gap-2 text-primary">
                  <MapPin className="h-4 w-4" />
                  Recommendations for {result.locationSummary} ({result.season.toUpperCase()} season)
                </p>
                <p className="text-xs text-muted-foreground">{result.methodologyNote}</p>
              </div>

              <div className="space-y-4">
                {result.recommendations.map((rec, idx) => (
                  <Card key={rec.cropName} className="overflow-hidden">
                    <CardHeader className="pb-3">
                      <div className="flex flex-wrap items-start justify-between gap-2">
                        <div>
                          <CardTitle className="text-lg flex items-center gap-2">
                            <span>#{idx + 1} {rec.cropName}</span>
                            <span className="text-sm font-normal text-muted-foreground">({rec.localName})</span>
                          </CardTitle>
                        </div>
                        <Badge
                          variant={rec.matchLevel === "High" ? "default" : "secondary"}
                        >
                          {rec.matchLevel} Fit · {rec.suitabilityScore}%
                        </Badge>
                      </div>
                      <Progress value={rec.suitabilityScore} className="h-1.5 mt-2" />
                    </CardHeader>
                    <CardContent className="space-y-3 text-sm">
                      {rec.reasons.length > 0 && (
                        <div className="space-y-1">
                          <p className="text-xs font-semibold uppercase tracking-wider text-emerald-700 dark:text-emerald-400">
                            Why recommended
                          </p>
                          <ul className="space-y-1">
                            {rec.reasons.map((r, i) => (
                              <li key={i} className="flex items-start gap-2 text-muted-foreground">
                                <CheckCircle2 className="h-4 w-4 text-emerald-600 shrink-0 mt-0.5" />
                                <span>{r}</span>
                              </li>
                            ))}
                          </ul>
                        </div>
                      )}

                      {rec.cautions.length > 0 && (
                        <div className="rounded-md border border-amber-200 bg-amber-50/70 p-2.5 text-xs text-amber-950 space-y-1">
                          {rec.cautions.map((c, i) => (
                            <p key={i} className="flex items-start gap-1.5">
                              <AlertTriangle className="h-3.5 w-3.5 shrink-0 mt-0.5 text-amber-700" />
                              <span>{c}</span>
                            </p>
                          ))}
                        </div>
                      )}

                      <div className="grid sm:grid-cols-2 gap-2 rounded-md bg-muted/40 p-3 text-xs">
                        <div className="flex items-start gap-2">
                          <Sun className="h-4 w-4 text-amber-600 shrink-0 mt-0.5" />
                          <div>
                            <span className="font-semibold block">Sowing & Duration</span>
                            <span className="text-muted-foreground">
                              {rec.growingConditions.sowingWindow} ({rec.growingConditions.durationDays})
                            </span>
                          </div>
                        </div>
                        <div className="flex items-start gap-2">
                          <Droplets className="h-4 w-4 text-sky-600 shrink-0 mt-0.5" />
                          <div>
                            <span className="font-semibold block">Water Requirement</span>
                            <span className="text-muted-foreground">{rec.growingConditions.waterNeed}</span>
                          </div>
                        </div>
                        <div className="sm:col-span-2 text-muted-foreground pt-1 border-t">
                          Ideal pH {rec.growingConditions.phRange[0]}–{rec.growingConditions.phRange[1]} · Temp{" "}
                          {rec.growingConditions.tempRangeC[0]}–{rec.growingConditions.tempRangeC[1]}°C · Rainfall{" "}
                          {rec.growingConditions.rainfallMm[0]}–{rec.growingConditions.rainfallMm[1]} mm
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                ))}
              </div>

              <p className="flex items-start gap-2 text-xs text-muted-foreground">
                <Info className="h-4 w-4 shrink-0 mt-0.5" />
                <span>{result.disclaimer}</span>
              </p>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
