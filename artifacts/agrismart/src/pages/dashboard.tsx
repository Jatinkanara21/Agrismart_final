import { useMemo } from 'react';
import { Link } from 'wouter';
import { useQuery } from '@tanstack/react-query';
import {
  customFetch,
  useGetDashboard,
  useGetExpenseSummary,
  useGetMe,
  useGetWeather,
  useListExpenses,
  useListFarms,
  useListFertilizerRecommendations,
} from '@workspace/api-client-react';
import { INDIA_LOCATION_PRESETS } from '@workspace/agri-core';
import {
  Tractor,
  Sprout,
  IndianRupee,
  TrendingUp,
  AlertTriangle,
  Leaf,
  Calendar,
  CloudSun,
  User,
  FileDown,
  Bell,
  Beaker,
  Compass,
  Scale,
  ArrowRight,
} from 'lucide-react';
import { useT } from '@/lib/i18n';
import { downloadExpenseReport } from '@/lib/expense-report';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { useToast } from '@/hooks/use-toast';
import { PieChart, Pie, Cell, ResponsiveContainer, Tooltip, Legend } from 'recharts';
import { format } from 'date-fns';

interface AdvisoryItem {
  id: number;
  title: string;
  message: string;
  region: string;
  severity: 'info' | 'warning' | 'urgent';
  createdAt: string;
}

interface OfficialMarketSnapshotFeed {
  status: 'available' | 'unavailable';
  message: string;
  records: Array<{
    id: string;
    cropName: string;
    market: string;
    currentPrice: number;
    marketDate: string;
  }>;
}

export default function Dashboard() {
  const { t } = useT();
  const { toast } = useToast();
  const { data: dashboard, isLoading } = useGetDashboard();
  const { data: me } = useGetMe();
  const { data: farms } = useListFarms();
  const { data: expenses } = useListExpenses();
  const { data: expenseSummary } = useGetExpenseSummary();
  const { data: recommendations } = useListFertilizerRecommendations();

  const weatherLocation = useMemo(() => {
    const state = me?.state?.toLowerCase() ?? 'gujarat';
    return (
      INDIA_LOCATION_PRESETS.find((p) => p.state.toLowerCase() === state) ??
      INDIA_LOCATION_PRESETS[0]!
    );
  }, [me?.state]);

  const { data: weather, isError: weatherError } = useGetWeather({
    latitude: weatherLocation.lat,
    longitude: weatherLocation.lon,
    location: `${weatherLocation.name}, ${weatherLocation.state}`,
  });

  const { data: advisories } = useQuery({
    queryKey: ['platform-advisories'],
    queryFn: () => customFetch<AdvisoryItem[]>('/api/advisories'),
  });

  const { data: mandiFeed } = useQuery({
    queryKey: ['dashboard-gujarat-mandi'],
    queryFn: () =>
      customFetch<OfficialMarketSnapshotFeed>('/api/market-prices?state=Gujarat'),
    retry: 1,
  });

  if (isLoading) {
    return (
      <div className="space-y-6">
        <div>
          <Skeleton className="h-8 w-64 mb-2" />
          <Skeleton className="h-4 w-96" />
        </div>
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
          {[1, 2, 3, 4].map((i) => (
            <Card key={i}>
              <CardHeader className="flex flex-row items-center justify-between pb-2">
                <Skeleton className="h-4 w-24" />
                <Skeleton className="h-4 w-4" />
              </CardHeader>
              <CardContent>
                <Skeleton className="h-8 w-16" />
              </CardContent>
            </Card>
          ))}
        </div>
        <div className="grid gap-4 md:grid-cols-2">
          <Skeleton className="h-[300px] w-full" />
          <Skeleton className="h-[300px] w-full" />
        </div>
      </div>
    );
  }

  if (!dashboard) return null;

  const CHART_COLORS = ['#1a6635', '#d98b0b', '#3b82f6', '#ef4444', '#8b5cf6', '#14b8a6'];
  const totalAreaAcres = (farms ?? []).reduce((sum, f) => sum + Number(f.area || 0), 0);

  function downloadFarmSummaryJson() {
    const payload = {
      exportedAt: new Date().toISOString(),
      farmer: me ? { name: me.name, email: me.email, state: me.state, role: me.role } : null,
      summary: dashboard,
      farms: farms ?? [],
      recommendations: recommendations ?? [],
    };
    const url = URL.createObjectURL(
      new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' }),
    );
    const a = document.createElement('a');
    a.href = url;
    a.download = `agrismart-farm-summary-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
  }

  return (
    <div className="space-y-6 animate-in fade-in slide-in-from-bottom-4 duration-500">
      {/* Header + Farmer Profile Strip */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold tracking-tight text-foreground">{t('dash.title')}</h1>
          <p className="text-muted-foreground mt-1">{t('dash.sub')}</p>
        </div>

        <Card className="bg-primary/5 border-primary/20">
          <CardContent className="flex flex-wrap items-center gap-4 py-3 px-4">
            <div className="flex h-9 w-9 items-center justify-center rounded-full bg-primary/15 text-primary">
              <User className="h-4 w-4" />
            </div>
            <div className="text-sm">
              <p className="font-semibold text-foreground">{me?.name || me?.email || 'Farmer'}</p>
              <p className="text-xs text-muted-foreground">
                {me?.state || 'Gujarat'} · {totalAreaAcres.toFixed(1)} acres across {dashboard.totalFarms} farms
              </p>
            </div>
            <Button variant="outline" size="sm" asChild>
              <Link href="/settings">Profile</Link>
            </Button>
          </CardContent>
        </Card>
      </div>

      {/* KPI Row */}
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
        <Card className="hover-elevate transition-all">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">{t('dash.farms')}</CardTitle>
            <Tractor className="h-4 w-4 text-primary" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-foreground">{dashboard.totalFarms}</div>
            <p className="text-xs text-muted-foreground mt-1">{totalAreaAcres.toFixed(1)} total acres</p>
          </CardContent>
        </Card>

        <Card className="hover-elevate transition-all">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">{t('dash.crops')}</CardTitle>
            <Sprout className="h-4 w-4 text-primary" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-foreground">{dashboard.activeCrops}</div>
            <p className="text-xs text-muted-foreground mt-1">Out of {dashboard.totalCrops} total planned</p>
          </CardContent>
        </Card>

        <Card className="hover-elevate transition-all">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">{t('dash.expenses')}</CardTitle>
            <IndianRupee className="h-4 w-4 text-destructive" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-foreground">₹{dashboard.totalExpenses.toLocaleString('en-IN')}</div>
            <p className="text-xs text-muted-foreground mt-1">Year to date</p>
          </CardContent>
        </Card>

        <Card className="hover-elevate transition-all">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">{t('dash.profit')}</CardTitle>
            <TrendingUp className="h-4 w-4 text-green-600" />
          </CardHeader>
          <CardContent>
            {dashboard.totalRevenue ? (
              <>
                <div className={`text-2xl font-bold ${dashboard.estimatedProfit < 0 ? 'text-destructive' : 'text-foreground'}`}>
                  ₹{dashboard.estimatedProfit.toLocaleString('en-IN')}
                </div>
                <p className="text-xs text-muted-foreground mt-1">
                  Revenue ₹{dashboard.totalRevenue.toLocaleString('en-IN')} − costs of sold crops
                </p>
              </>
            ) : (
              <>
                <div className="text-2xl font-bold text-muted-foreground">—</div>
                <p className="text-xs text-muted-foreground mt-1">
                  Record yield and sale price on a harvested crop
                </p>
              </>
            )}
          </CardContent>
        </Card>
      </div>

      {/* Weather Snapshot + Official Mandi Snapshot + Reports */}
      <div className="grid gap-4 lg:grid-cols-3">
        <Card>
          <CardHeader className="pb-2">
            <div className="flex items-center justify-between">
              <CardTitle className="text-base flex items-center gap-2">
                <CloudSun className="h-5 w-5 text-sky-600" /> Live Weather
              </CardTitle>
              <Link href="/weather" className="text-xs font-medium text-primary hover:underline flex items-center gap-1">
                Full 7-day <ArrowRight className="h-3 w-3" />
              </Link>
            </div>
            <CardDescription>{weather?.location ?? weatherLocation.name}</CardDescription>
          </CardHeader>
          <CardContent className="space-y-3">
            {weatherError ? (
              <p className="text-xs text-muted-foreground py-3">
                Live Open-Meteo weather is temporarily unreachable. Open Weather to retry.
              </p>
            ) : weather ? (
              <>
                <div className="flex items-baseline justify-between">
                  <span className="text-3xl font-bold">{Math.round(weather.current.temperature)}°C</span>
                  <span className="text-sm text-muted-foreground capitalize">{weather.current.description}</span>
                </div>
                <p className="text-xs text-muted-foreground">
                  Humidity {weather.current.humidity}% · Wind {weather.current.windspeed} km/h
                </p>
                {weather.farmingAdvice[0] && (
                  <p className="rounded-md bg-muted/50 p-2.5 text-xs text-foreground">
                    {weather.farmingAdvice[0]}
                  </p>
                )}
              </>
            ) : (
              <Skeleton className="h-24 w-full" />
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <div className="flex items-center justify-between">
              <CardTitle className="text-base flex items-center gap-2">
                <TrendingUp className="h-5 w-5 text-primary" /> Live Gujarat Mandi Prices
              </CardTitle>
              <Badge variant="secondary" className="text-[10px]">AGMARKNET</Badge>
            </div>
            <CardDescription>Official data.gov.in / AGMARKNET feed</CardDescription>
          </CardHeader>
          <CardContent className="space-y-2">
            {mandiFeed?.status === 'available' && mandiFeed.records.length > 0 ? (
              mandiFeed.records.slice(0, 4).map((row) => (
                <div key={row.id} className="flex items-center justify-between text-xs py-1 border-b last:border-b-0">
                  <div>
                    <span className="font-semibold">{row.cropName}</span>{' '}
                    <span className="text-muted-foreground">({row.market})</span>
                  </div>
                  <span className="font-semibold">₹{row.currentPrice.toLocaleString('en-IN')}/q</span>
                </div>
              ))
            ) : (
              <p className="text-xs text-muted-foreground py-3">
                {mandiFeed?.message ?? 'Live official prices require DATA_GOV_IN_API_KEY on the backend server.'}
              </p>
            )}
            <Button variant="outline" size="sm" className="w-full mt-2" asChild>
              <Link href="/market-prices">Open Mandi Analysis</Link>
            </Button>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-base flex items-center gap-2">
              <FileDown className="h-5 w-5 text-primary" /> Tools & Saved Reports
            </CardTitle>
            <CardDescription>Quick actions & downloadable farm summaries.</CardDescription>
          </CardHeader>
          <CardContent className="space-y-2">
            <div className="grid grid-cols-2 gap-2">
              <Button variant="outline" size="sm" className="justify-start" asChild>
                <Link href="/crop-recommendation"><Compass className="mr-1.5 h-3.5 w-3.5" /> Crop Advisor</Link>
              </Button>
              <Button variant="outline" size="sm" className="justify-start" asChild>
                <Link href="/yield-prediction"><Scale className="mr-1.5 h-3.5 w-3.5" /> Yield Est.</Link>
              </Button>
            </div>
            <Button
              variant="secondary"
              size="sm"
              className="w-full justify-start"
              disabled={!expenses || expenses.length === 0}
              onClick={() =>
                downloadExpenseReport({
                  expenses: expenses ?? [],
                  summary: expenseSummary,
                  farms: farms ?? [],
                  farmFilter: 'all',
                  ownerName: me?.name ?? undefined,
                }).catch(() => toast({ title: 'Could not generate PDF', variant: 'destructive' }))
              }
            >
              <FileDown className="mr-2 h-4 w-4" /> Export Expense Report (PDF)
            </Button>
            <Button
              variant="outline"
              size="sm"
              className="w-full justify-start"
              onClick={downloadFarmSummaryJson}
            >
              <FileDown className="mr-2 h-4 w-4" /> Download Farm & Advisory Report (JSON)
            </Button>
          </CardContent>
        </Card>
      </div>

      {/* Charts + Upcoming Harvests */}
      <div className="grid gap-4 md:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle>{t('dash.breakdown')}</CardTitle>
          </CardHeader>
          <CardContent className="h-[300px]">
            {dashboard.expenseByCategory.length > 0 ? (
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={dashboard.expenseByCategory}
                    cx="50%"
                    cy="50%"
                    innerRadius={60}
                    outerRadius={80}
                    paddingAngle={5}
                    dataKey="total"
                    nameKey="category"
                  >
                    {dashboard.expenseByCategory.map((_, index) => (
                      <Cell key={`cell-${index}`} fill={CHART_COLORS[index % CHART_COLORS.length]} />
                    ))}
                  </Pie>
                  <Tooltip
                    formatter={(value: number) => `₹${value.toLocaleString('en-IN')}`}
                    contentStyle={{ borderRadius: '8px', border: '1px solid var(--border)' }}
                  />
                  <Legend />
                </PieChart>
              </ResponsiveContainer>
            ) : (
              <div className="h-full flex items-center justify-center text-muted-foreground text-sm">
                No expense data available
              </div>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>{t('dash.harvests')}</CardTitle>
          </CardHeader>
          <CardContent>
            {dashboard.upcomingHarvests.length > 0 ? (
              <div className="space-y-4">
                {dashboard.upcomingHarvests.map((harvest) => (
                  <div key={harvest.cropId} className="flex items-center p-3 rounded-lg border bg-card hover-elevate transition-all">
                    <div className="w-10 h-10 rounded-full bg-secondary/20 flex items-center justify-center mr-4">
                      <Calendar className="h-5 w-5 text-secondary" />
                    </div>
                    <div className="flex-1">
                      <h4 className="font-semibold text-foreground">{harvest.cropName}</h4>
                      <p className="text-sm text-muted-foreground">{harvest.farmName}</p>
                    </div>
                    <div className="text-right">
                      <Badge variant="outline" className="bg-secondary/5 text-secondary border-secondary/20">
                        {format(new Date(harvest.harvestDate), 'MMM d, yyyy')}
                      </Badge>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <div className="py-8 flex flex-col items-center justify-center text-center">
                <Calendar className="h-10 w-10 text-muted-foreground/30 mb-3" />
                <p className="text-muted-foreground">No upcoming harvests planned.</p>
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      {/* Recommendations & Advisories */}
      <div className="grid gap-4 md:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-base">
              <Beaker className="h-5 w-5 text-primary" /> Recent Fertilizer Recommendations
            </CardTitle>
          </CardHeader>
          <CardContent>
            {recommendations && recommendations.length > 0 ? (
              <div className="space-y-3">
                {recommendations.slice(-3).reverse().map((rec) => (
                  <div key={rec.id} className="rounded-lg border p-3 text-sm">
                    <div className="flex justify-between items-center">
                      <span className="font-semibold text-primary">{rec.fertilizerName}</span>
                      <span className="text-xs text-muted-foreground">{rec.dosage}</span>
                    </div>
                    <p className="text-xs text-muted-foreground mt-1">
                      {rec.cropName ? `${rec.cropName} · ` : ''}N:{rec.nitrogen} P:{rec.phosphorus} K:{rec.potassium} pH:{rec.ph}
                    </p>
                  </div>
                ))}
              </div>
            ) : (
              <p className="text-sm text-muted-foreground py-4">No fertilizer recommendations yet.</p>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-base">
              <Bell className="h-5 w-5 text-primary" /> Regional Advisories
            </CardTitle>
          </CardHeader>
          <CardContent>
            {advisories && advisories.length > 0 ? (
              <div className="space-y-3">
                {advisories.slice(0, 3).map((adv) => (
                  <div key={adv.id} className="rounded-lg border p-3 text-sm">
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-semibold">{adv.title}</span>
                      <Badge variant="outline" className="text-[10px]">{adv.region}</Badge>
                    </div>
                    <p className="text-xs text-muted-foreground mt-1">{adv.message}</p>
                  </div>
                ))}
              </div>
            ) : (
              <p className="text-sm text-muted-foreground py-4">No active advisories.</p>
            )}
          </CardContent>
        </Card>
      </div>

      {/* Recent Disease Alerts */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <AlertTriangle className="h-5 w-5 text-amber-500" />
            Recent Disease Alerts
          </CardTitle>
        </CardHeader>
        <CardContent>
          {dashboard.recentAlerts.length > 0 ? (
            <div className="space-y-4">
              {dashboard.recentAlerts.map((alert) => (
                <div key={alert.id} className="flex items-start gap-4 p-4 rounded-lg border bg-card">
                  <div
                    className={`mt-0.5 rounded-full p-1.5 ${
                      alert.type === 'disease'
                        ? 'bg-red-100 text-red-600'
                        : alert.type === 'weather'
                          ? 'bg-amber-100 text-amber-600'
                          : 'bg-blue-100 text-blue-600'
                    }`}
                  >
                    {alert.type === 'disease' && <Leaf className="h-4 w-4" />}
                    {alert.type === 'weather' && <CloudSun className="h-4 w-4" />}
                    {alert.type === 'price' && <TrendingUp className="h-4 w-4" />}
                  </div>
                  <div className="flex-1">
                    <p className="text-sm font-medium text-foreground">{alert.message}</p>
                    <p className="text-xs text-muted-foreground mt-1">
                      {format(new Date(alert.createdAt), 'MMM d, yyyy HH:mm')}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className="py-8 text-center text-muted-foreground">
              <AlertTriangle className="h-8 w-8 mx-auto text-muted-foreground/30 mb-3" />
              No recent alerts.
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
