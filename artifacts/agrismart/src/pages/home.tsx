import { Link } from "wouter";
import { Languages, Tractor } from "lucide-react";
import { useT } from "@/lib/i18n";
import { ArrowRight, Leaf, Sprout, ShieldCheck, BarChart3, CloudSun, Target, Beaker, TrendingUp } from "lucide-react";
import { Button } from "@/components/ui/button";
import { AgriBot } from "@/components/agri-bot";

export default function Home() {
  const { t, toggle, lang } = useT();
  return (
    <div className="min-h-screen bg-background flex flex-col font-sans selection:bg-primary/20 overflow-x-hidden">
      <header className="border-b bg-card/80 backdrop-blur-md sticky top-0 z-50">
        <div className="container mx-auto px-3 sm:px-4 h-14 flex items-center justify-between gap-2">
          <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
            <div className="w-7 h-7 sm:w-8 sm:h-8 bg-primary rounded-md flex items-center justify-center text-primary-foreground">
              <Sprout className="h-4 w-4 sm:h-5 sm:w-5" />
            </div>
            <span className="font-bold text-base sm:text-xl tracking-tight text-foreground">AgriSmart</span>
          </div>
          <div className="flex items-center gap-1 sm:gap-3 shrink-0">
            <Button
              variant="ghost"
              size="sm"
              onClick={toggle}
              className="px-1.5 sm:px-3 text-xs sm:text-sm h-8"
              aria-label="Switch language"
            >
              <Languages className="h-4 w-4 sm:mr-1.5" />
              <span className="hidden sm:inline">{t('lang.switch')}</span>
              <span className="sm:hidden uppercase ml-1">{lang}</span>
            </Button>
            <Button variant="ghost" size="sm" className="px-2 sm:px-3 text-xs sm:text-sm h-8" asChild>
              <Link href="/sign-in">{t('home.signin')}</Link>
            </Button>
            <Button size="sm" className="bg-primary hover:bg-primary/90 text-primary-foreground px-2 sm:px-4 text-xs sm:text-sm h-8" asChild>
              <Link href="/sign-up">{t('home.start')}</Link>
            </Button>
          </div>
        </div>
      </header>

      <main className="flex-1">
        {/* Hero Section */}
        <section className="relative overflow-hidden px-4 pt-14 pb-20 sm:pt-16 sm:pb-24 md:pt-18 xl:pt-24 xl:pb-32">
          <div className="absolute inset-0 z-0 bg-[radial-gradient(circle_at_top_right,var(--color-primary)_0%,transparent_40%)] opacity-[0.05]" />

          <div className="container mx-auto max-w-5xl relative z-10 text-center">
            <div className="inline-flex items-center rounded-full border border-primary/20 bg-primary/5 px-3 py-1 text-xs sm:text-sm font-medium text-primary mb-6">
              <Leaf className="mr-2 h-4 w-4 shrink-0" />
              <span>{t('home.badge')}</span>
            </div>

            <h1 className="mx-auto mb-8 max-w-4xl text-4xl font-bold leading-none tracking-tight text-foreground sm:text-5xl xl:text-7xl">
              {t('home.title1')}{" "}
              <span className="hero-gradient-text block">{t('home.title2')}</span>
            </h1>

            <p className="mx-auto mb-6 max-w-2xl text-base leading-relaxed text-muted-foreground sm:mb-8 sm:text-lg xl:text-xl">
              {t('home.sub')}
            </p>

            <div className="flex flex-col sm:flex-row justify-center gap-3 sm:gap-4">
              <Button size="lg" className="h-11 px-6 text-sm bg-primary hover:bg-primary/90 shadow-lg shadow-primary/20 sm:px-8 sm:text-base xl:h-14" asChild>
                <Link href="/weather">
                  Live Weather &amp; Farming Tools <ArrowRight className="ml-2 h-5 w-5" />
                </Link>
              </Button>
              <Button size="lg" variant="outline" className="h-11 px-6 text-sm border-border hover:bg-accent hover:text-accent-foreground sm:px-8 sm:text-base xl:h-14" asChild>
                <Link href="/market-prices">
                  Gujarat Mandi &amp; CSV Forecast
                </Link>
              </Button>
              <Button size="lg" variant="ghost" className="h-11 px-6 text-sm sm:px-8 sm:text-base xl:h-14" asChild>
                <Link href="/sign-in">
                  {t('home.cta2')}
                </Link>
              </Button>
            </div>
          </div>
        </section>

        {/* Features Section */}
        <section className="py-20 sm:py-24 bg-card border-t border-b">
          <div className="container mx-auto px-4 max-w-6xl">
            <div className="text-center mb-14">
              <h2 className="text-3xl md:text-4xl font-bold mb-4">Everything you need to grow better.</h2>
              <p className="text-lg text-muted-foreground">Data-driven tools designed specifically for the challenges of modern agriculture.</p>
            </div>

            <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-6">
              {[
                {
                  title: "Farm & Harvest Records",
                  href: "/farms",
                  desc: "Manage plots, soils, sowing dates, and actual harvest profit across Gujarat and India.",
                  icon: Tractor,
                  color: "text-emerald-700",
                  bg: "bg-emerald-700/10"
                },
                {
                  title: "Crop & Yield Advisor",
                  href: "/crop-recommendation",
                  desc: "Evaluate Kharif, Rabi & Zaid crops and estimate harvest yield ranges with transparent uncertainty.",
                  icon: Target,
                  color: "text-blue-600",
                  bg: "bg-blue-600/10"
                },
                {
                  title: "Expense & PDF Reports",
                  href: "/expenses",
                  desc: "Monitor costs for seeds, fertilizers, labor, and irrigation with category charts and PDF exports.",
                  icon: BarChart3,
                  color: "text-amber-600",
                  bg: "bg-amber-600/10"
                },
                {
                  title: "Leaf Disease Detection",
                  href: "/disease-detection",
                  desc: "Upload a leaf photo for verified external vision model analysis when configured on the backend.",
                  icon: ShieldCheck,
                  color: "text-red-600",
                  bg: "bg-red-600/10"
                },
                {
                  title: "Fertilizer Guidance",
                  href: "/fertilizer",
                  desc: "Enter Soil Health Card NPK & pH values to receive rule-based nutrient and dosage guidance.",
                  icon: Beaker,
                  color: "text-green-600",
                  bg: "bg-green-600/10"
                },
                {
                  title: "Gujarat Mandi Prices",
                  href: "/market-prices",
                  desc: "View official live AGMARKNET / data.gov.in prices and import verified CSV archives for 7/15/30-day forecasts.",
                  icon: TrendingUp,
                  color: "text-purple-600",
                  bg: "bg-purple-600/10"
                },
                {
                  title: "Hyperlocal Weather",
                  href: "/weather",
                  desc: "7-day Open-Meteo forecasts for Gujarat & India districts with spraying-window and rainfall alerts.",
                  icon: CloudSun,
                  color: "text-sky-600",
                  bg: "bg-sky-600/10"
                },
                {
                  title: "Trilingual AgriBot",
                  href: "/yield-prediction",
                  desc: "Friendly farmer help in English, हिंदी (Hindi), and ગુજરાતી (Gujarati), plus yield estimation.",
                  icon: Sprout,
                  color: "text-emerald-600",
                  bg: "bg-emerald-600/10"
                }
              ].map((feature, i) => (
                <Link key={i} href={feature.href} className="block p-6 rounded-2xl border bg-background hover:border-primary/40 hover-elevate transition-all duration-300">
                  <div className={`w-12 h-12 rounded-xl flex items-center justify-center mb-5 ${feature.bg} ${feature.color}`}>
                    <feature.icon className="w-6 h-6" />
                  </div>
                  <h3 className="text-lg font-bold mb-2">{feature.title}</h3>
                  <p className="text-sm text-muted-foreground leading-relaxed">
                    {feature.desc}
                  </p>
                </Link>
              ))}
            </div>
          </div>
        </section>

        {/* CTA */}
        <section className="py-20 sm:py-24 bg-primary text-primary-foreground text-center px-4 relative overflow-hidden">
          <div className="absolute inset-0 z-0 bg-[radial-gradient(circle_at_center,rgba(255,255,255,0.1)_0%,transparent_60%)]" />
          <div className="container mx-auto max-w-3xl relative z-10">
            <h2 className="text-3xl md:text-5xl font-bold mb-6">Ready to transform your farm?</h2>
            <p className="text-lg text-primary-foreground/80 mb-10 max-w-xl mx-auto">
              Keep farm records organised and make more informed decisions with practical tools for everyday farm management.
            </p>
            <Button size="lg" className="h-14 px-10 text-lg bg-white text-primary hover:bg-white/90 shadow-xl" asChild>
              <Link href="/sign-up">Create Free Account</Link>
            </Button>
          </div>
        </section>
      </main>

      <footer className="pt-8 pb-24 sm:pb-10 text-center text-sm text-muted-foreground border-t bg-card">
        <p>© {new Date().getFullYear()} AgriSmart. All rights reserved.</p>
      </footer>
      <AgriBot />
    </div>
  );
}
