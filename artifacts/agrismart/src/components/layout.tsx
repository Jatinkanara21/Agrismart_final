import { Link, useLocation } from 'wouter';
import { useIdentity } from '@/auth/identity';
import { useIsAdmin } from '@/hooks/use-is-admin';
import { useT, type TKey } from '@/lib/i18n';
import {
  Tractor,
  Sprout,
  IndianRupee,
  Activity,
  Beaker,
  TrendingUp,
  CloudSun,
  Settings,
  Users,
  LogOut,
  LogIn,
  Languages,
  Menu,
  X,
  Compass,
  Scale,
  Home as HomeIcon,
} from 'lucide-react';
import { useState } from 'react';
import { AgriBot } from '@/components/agri-bot';

const allNavItems: Array<{
  name: string;
  key: TKey;
  path: string;
  icon: typeof Activity;
  publicTool?: boolean;
}> = [
  { name: 'Dashboard', key: 'nav.dashboard', path: '/dashboard', icon: Activity },
  { name: 'Farms', key: 'nav.farms', path: '/farms', icon: Tractor },
  { name: 'Crop Recommendation', key: 'nav.cropRec', path: '/crop-recommendation', icon: Compass, publicTool: true },
  { name: 'Yield Prediction', key: 'nav.yield', path: '/yield-prediction', icon: Scale, publicTool: true },
  { name: 'Market Prices', key: 'nav.market', path: '/market-prices', icon: TrendingUp, publicTool: true },
  { name: 'Weather', key: 'nav.weather', path: '/weather', icon: CloudSun, publicTool: true },
  { name: 'Disease Detection', key: 'nav.disease', path: '/disease-detection', icon: Sprout },
  { name: 'Fertilizer', key: 'nav.fertilizer', path: '/fertilizer', icon: Beaker, publicTool: true },
  { name: 'Expenses', key: 'nav.expenses', path: '/expenses', icon: IndianRupee },
];

function AppShell({
  children,
  items,
  isAdmin,
  footer,
  homeHref,
}: {
  children: React.ReactNode;
  items: typeof allNavItems;
  isAdmin: boolean;
  footer: React.ReactNode;
  homeHref: string;
}) {
  const [location] = useLocation();
  const { t, toggle } = useT();
  const [mobileOpen, setMobileOpen] = useState(false);

  return (
    <div className="flex h-screen bg-background overflow-hidden">
      {mobileOpen && (
        <div
          className="fixed inset-0 z-40 bg-black/50 md:hidden"
          onClick={() => setMobileOpen(false)}
        />
      )}

      <aside
        className={`fixed inset-y-0 left-0 z-50 w-64 bg-card border-r flex flex-col transform transition-transform duration-200 ease-in-out md:static md:translate-x-0 ${
          mobileOpen ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        <div className="h-16 flex items-center px-6 border-b">
          <Link href={homeHref} className="flex items-center gap-2 group">
            <div className="w-8 h-8 bg-primary rounded-md flex items-center justify-center text-primary-foreground group-hover:scale-105 transition-transform">
              <Sprout className="h-5 w-5" />
            </div>
            <span className="font-bold text-lg text-foreground tracking-tight">AgriSmart</span>
          </Link>
          <button
            className="ml-auto md:hidden text-muted-foreground hover:text-foreground"
            onClick={() => setMobileOpen(false)}
            aria-label="Close menu"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto overflow-x-hidden">
          <nav className="space-y-1 mt-6 px-3">
            {items.map((item) => {
              const Icon = item.icon;
              const isActive =
                location === item.path ||
                (item.path !== '/dashboard' && item.path !== '/' && location.startsWith(item.path));
              return (
                <Link
                  key={item.name}
                  href={item.path}
                  className={`flex items-center gap-3 px-3 py-2.5 rounded-md text-sm font-medium transition-colors ${
                    isActive
                      ? 'bg-primary/10 text-primary'
                      : 'text-muted-foreground hover:bg-muted/50 hover:text-foreground'
                  }`}
                  onClick={() => setMobileOpen(false)}
                >
                  <Icon className="h-5 w-5" />
                  {t(item.key)}
                </Link>
              );
            })}

            {isAdmin && (
              <Link
                href="/admin"
                className={`flex items-center gap-3 px-3 py-2.5 rounded-md text-sm font-medium transition-colors ${
                  location.startsWith('/admin')
                    ? 'bg-primary/10 text-primary'
                    : 'text-muted-foreground hover:bg-muted/50 hover:text-foreground'
                }`}
                onClick={() => setMobileOpen(false)}
              >
                <Users className="h-5 w-5" />
                {t('nav.admin')}
              </Link>
            )}
          </nav>
        </div>

        <div className="p-4 border-t border-border/50">
          {footer}
          <button
            onClick={toggle}
            className="flex w-full items-center gap-3 px-3 py-2.5 rounded-md text-sm font-medium text-muted-foreground hover:bg-muted/50 hover:text-foreground transition-colors"
          >
            <Languages className="h-5 w-5" />
            {t('lang.switch')}
          </button>
        </div>
      </aside>

      <div className="flex-1 flex flex-col h-screen overflow-hidden">
        <header className="h-16 bg-card border-b flex items-center px-4 md:hidden shrink-0">
          <button
            onClick={() => setMobileOpen(true)}
            className="p-2 -ml-2 text-muted-foreground hover:text-foreground"
            aria-label="Open menu"
          >
            <Menu className="h-6 w-6" />
          </button>
          <span className="font-bold text-lg text-foreground ml-2">AgriSmart</span>
        </header>

        <main className="flex-1 overflow-y-auto bg-muted/20">
          <div className="container mx-auto p-4 md:p-8 max-w-7xl">{children}</div>
        </main>
      </div>
      <AgriBot />
    </div>
  );
}

export function Layout({ children }: { children: React.ReactNode }) {
  const [location] = useLocation();
  const { t } = useT();
  const { signOut } = useIdentity();
  const { isAdmin } = useIsAdmin();

  return (
    <AppShell
      items={allNavItems}
      isAdmin={isAdmin}
      homeHref="/dashboard"
      footer={
        <>
          <Link
            href="/settings"
            className={`flex items-center gap-3 px-3 py-2.5 rounded-md text-sm font-medium transition-colors mb-1 ${
              location === '/settings'
                ? 'bg-primary/10 text-primary'
                : 'text-muted-foreground hover:bg-muted/50 hover:text-foreground'
            }`}
          >
            <Settings className="h-5 w-5" />
            {t('nav.settings')}
          </Link>
          <button
            onClick={signOut}
            className="flex w-full items-center gap-3 px-3 py-2.5 rounded-md text-sm font-medium text-muted-foreground hover:bg-destructive/10 hover:text-destructive transition-colors"
          >
            <LogOut className="h-5 w-5" />
            {t('nav.signout')}
          </button>
        </>
      }
    >
      {children}
    </AppShell>
  );
}

/** Layout for public real-data agricultural tools when no Clerk session is active. */
export function PublicToolLayout({ children }: { children: React.ReactNode }) {
  const { t } = useT();
  const publicItems = allNavItems.filter((item) => item.publicTool);

  return (
    <AppShell
      items={publicItems}
      isAdmin={false}
      homeHref="/"
      footer={
        <>
          <Link
            href="/"
            className="flex items-center gap-3 px-3 py-2.5 rounded-md text-sm font-medium text-muted-foreground hover:bg-muted/50 hover:text-foreground transition-colors mb-1"
          >
            <HomeIcon className="h-5 w-5" />
            Home
          </Link>
          <Link
            href="/sign-in"
            className="flex items-center gap-3 px-3 py-2.5 rounded-md text-sm font-medium text-primary hover:bg-primary/10 transition-colors mb-1"
          >
            <LogIn className="h-5 w-5" />
            {t('home.signin')}
          </Link>
        </>
      }
    >
      {children}
    </AppShell>
  );
}
