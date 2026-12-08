import { Component, type ReactNode, useEffect, useRef } from "react";
import { ClerkProvider, SignIn, SignUp, Show, useAuth, useClerk } from '@clerk/react';
import { publishableKeyFromHost } from '@clerk/react/internal';
import { shadcn } from '@clerk/themes';
import { Link, useLocation, Router as WouterRouter, Redirect } from 'wouter';
import { QueryClient, QueryClientProvider, useQueryClient } from '@tanstack/react-query';
import { setAuthTokenGetter, setBaseUrl } from '@workspace/api-client-react';
import { ArrowLeft, CloudSun, ShieldAlert, Sprout } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Toaster } from '@/components/ui/toaster';
import { TooltipProvider } from '@/components/ui/tooltip';
import { Layout, PublicToolLayout } from '@/components/layout';
import Home from '@/pages/home';
import { AppRoutes } from '@/auth/routes';
import { useIdentity } from '@/auth/identity';
import { RuntimeConfigProvider } from '@/lib/runtime-config';

const explicitPubKey = import.meta.env.VITE_CLERK_PUBLISHABLE_KEY?.trim() || "";
const clerkProxyUrl = import.meta.env.VITE_CLERK_PROXY_URL?.trim() || undefined;
const clerkPubKey = clerkProxyUrl
  ? publishableKeyFromHost(window.location.hostname, explicitPubKey || undefined)
  : explicitPubKey;

const apiBaseUrl = import.meta.env.VITE_API_BASE_URL?.trim() || "";
const basePath = import.meta.env.BASE_URL.replace(/\/$/, "");

if (apiBaseUrl) {
  setBaseUrl(apiBaseUrl);
}

function stripBase(path: string): string {
  return basePath && path.startsWith(basePath)
    ? path.slice(basePath.length) || "/"
    : path;
}

function MissingClerkConfigScreen() {
  return (
    <div className="flex min-h-[100dvh] items-center justify-center bg-[#fdfbf7] px-4 py-10">
      <div className="w-full max-w-lg rounded-2xl border bg-white p-6 sm:p-8 shadow-md space-y-5">
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-amber-100 text-amber-800">
            <ShieldAlert className="h-6 w-6" />
          </div>
          <div>
            <h1 className="text-xl font-bold text-[#1a3821]">Authentication Setup Required</h1>
            <p className="text-sm text-[#526656]">
              Farmer accounts, saved farms, and admin controls require Clerk + the backend API server.
            </p>
          </div>
        </div>
        <div className="rounded-lg bg-muted/50 p-4 text-sm space-y-2 text-[#1a3821]">
          <p className="font-medium">To enable live Sign In &amp; Sign Up:</p>
          <ol className="list-decimal pl-5 space-y-1.5 text-xs sm:text-sm">
            <li>
              Deploy <code>artifacts/api-server</code> (via <code>render.yaml</code>) with{" "}
              <code>DATABASE_URL</code>, <code>CLERK_PUBLISHABLE_KEY</code>,{" "}
              <code>CLERK_SECRET_KEY</code>, <code>ADMIN_EMAILS</code>, and{" "}
              <code>DATA_GOV_IN_API_KEY</code>.
            </li>
            <li>
              In GitHub <strong>Settings → Secrets and variables → Actions → Variables</strong>, add{" "}
              <code>VITE_CLERK_PUBLISHABLE_KEY</code> and <code>VITE_API_BASE_URL</code>.
            </li>
            <li>
              In the <strong>Clerk Dashboard</strong>, add{" "}
              <code>{window.location.origin}</code> to allowed origins and configure redirect URLs (
              <code>/sign-in</code>, <code>/sign-up</code>, <code>/dashboard</code>).
            </li>
          </ol>
        </div>
        <div className="flex flex-wrap justify-between gap-2">
          <Button variant="default" asChild>
            <Link href="/weather">
              <CloudSun className="mr-2 h-4 w-4" />
              Open Live Weather &amp; Tools
            </Link>
          </Button>
          <Button variant="outline" asChild>
            <Link href="/">
              <ArrowLeft className="mr-2 h-4 w-4" />
              Back to Home
            </Link>
          </Button>
        </div>
      </div>
    </div>
  );
}

class ClerkErrorBoundary extends Component<{ children: ReactNode }, { hasError: boolean }> {
  state = { hasError: false };
  static getDerivedStateFromError() {
    return { hasError: true };
  }
  render() {
    if (this.state.hasError) {
      return <MissingClerkConfigScreen />;
    }
    return this.props.children;
  }
}

const clerkAppearance = {
  theme: shadcn,
  cssLayerName: "clerk",
  options: {
    logoPlacement: "inside" as const,
    logoLinkUrl: basePath || "/",
    logoImageUrl: `${window.location.origin}${basePath}/logo.svg`,
  },
  variables: {
    colorPrimary: "hsl(142 60% 25%)",
    colorForeground: "hsl(142 40% 10%)",
    colorMutedForeground: "hsl(142 20% 40%)",
    colorDanger: "hsl(0 84% 45%)",
    colorBackground: "hsl(0 0% 100%)",
    colorInput: "hsl(0 0% 100%)",
    colorInputForeground: "hsl(142 40% 10%)",
    colorNeutral: "hsl(40 20% 85%)",
    fontFamily: "Inter, sans-serif",
    borderRadius: "0.5rem",
  },
  elements: {
    rootBox: "w-full flex justify-center",
    cardBox: "bg-white rounded-2xl w-[440px] max-w-full overflow-hidden shadow-md",
    card: "!shadow-none !border-0 !bg-transparent !rounded-none",
    footer: "!shadow-none !border-0 !bg-transparent !rounded-none",
    headerTitle: "text-2xl font-bold text-[#1a3821]",
    headerSubtitle: "text-sm text-[#526656]",
    socialButtonsBlockButtonText: "font-medium text-[#1a3821]",
    formFieldLabel: "text-sm font-medium text-[#1a3821]",
    footerActionLink: "font-medium text-[#1a6635] hover:text-[#134d28]",
    footerActionText: "text-[#526656]",
    dividerText: "text-[#526656] text-xs font-medium",
    identityPreviewEditButton: "text-[#1a6635] hover:text-[#134d28]",
    formFieldSuccessText: "text-[#1a6635]",
    alertText: "text-sm",
    formButtonPrimary: "bg-[#1a6635] hover:bg-[#134d28] text-white font-medium py-2 px-4 rounded-md",
    formFieldInput: "flex h-10 w-full rounded-md border border-[#dcd6c8] bg-white px-3 py-2 text-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1a6635] focus-visible:ring-offset-2",
  },
};

function SignInPage() {
  return (
    <div className="flex min-h-[100dvh] flex-col items-center justify-center bg-[#fdfbf7] px-4 py-8 gap-3">
      <SignIn
        routing="path"
        path={`${basePath}/sign-in`}
        signUpUrl={`${basePath}/sign-up`}
        fallbackRedirectUrl={`${basePath}/dashboard`}
      />
      <p className="text-xs text-[#526656] text-center max-w-md">
        Real Farmer &amp; Admin accounts secured via Clerk. Admin privileges are granted only to verified emails configured in server <code>ADMIN_EMAILS</code>.
      </p>
    </div>
  );
}

function SignUpPage() {
  return (
    <div className="flex min-h-[100dvh] flex-col items-center justify-center bg-[#fdfbf7] px-4 py-8 gap-3">
      <SignUp
        routing="path"
        path={`${basePath}/sign-up`}
        signInUrl={`${basePath}/sign-in`}
        fallbackRedirectUrl={`${basePath}/dashboard`}
      />
    </div>
  );
}

function AuthLoadingScreen() {
  return (
    <div className="flex min-h-[100dvh] items-center justify-center bg-background">
      <div className="flex flex-col items-center gap-3 text-muted-foreground">
        <Sprout className="h-8 w-8 animate-pulse text-primary" />
        <p className="text-sm font-medium">Verifying secure session…</p>
      </div>
    </div>
  );
}

function HomeRedirect() {
  const { isLoaded } = useIdentity();
  if (!isLoaded) return <Home />;
  return (
    <>
      <Show when="signed-in">
        <Redirect to="/dashboard" />
      </Show>
      <Show when="signed-out">
        <Home />
      </Show>
    </>
  );
}

function ProtectedRoute({ component: Component }: { component: React.ComponentType }) {
  const { isLoaded } = useIdentity();
  if (!isLoaded) return <AuthLoadingScreen />;
  return (
    <>
      <Show when="signed-in">
        <Layout>
          <Component />
        </Layout>
      </Show>
      <Show when="signed-out">
        <Redirect to="/sign-in" />
      </Show>
    </>
  );
}

function ClerkPublicToolRoute({ component: Component }: { component: React.ComponentType }) {
  const { isLoaded } = useIdentity();
  if (!isLoaded) return <AuthLoadingScreen />;
  return (
    <>
      <Show when="signed-in">
        <Layout>
          <Component />
        </Layout>
      </Show>
      <Show when="signed-out">
        <PublicToolLayout>
          <Component />
        </PublicToolLayout>
      </Show>
    </>
  );
}

function StandalonePublicToolRoute({ component: Component }: { component: React.ComponentType }) {
  return (
    <PublicToolLayout>
      <Component />
    </PublicToolLayout>
  );
}

function ClerkApiTokenBridge() {
  const { getToken } = useAuth();
  const { addListener } = useClerk();
  const queryClient = useQueryClient();
  const prevUserIdRef = useRef<string | null | undefined>(undefined);

  useEffect(() => {
    if (apiBaseUrl) {
      setAuthTokenGetter(() => getToken());
    }
    return () => setAuthTokenGetter(null);
  }, [getToken]);

  useEffect(() => {
    const unsubscribe = addListener(({ user }) => {
      const userId = user?.id ?? null;
      if (
        prevUserIdRef.current !== undefined &&
        prevUserIdRef.current !== userId
      ) {
        queryClient.clear();
      }
      prevUserIdRef.current = userId;
    });
    return unsubscribe;
  }, [addListener, queryClient]);

  return null;
}

const queryClient = new QueryClient();

function ClerkProviderWithRoutes() {
  const [, setLocation] = useLocation();

  if (!clerkPubKey) {
    return (
      <RuntimeConfigProvider value={{ hasAuthBackend: false }}>
        <QueryClientProvider client={queryClient}>
          <TooltipProvider>
            <AppRoutes
              Home={Home}
              SignIn={MissingClerkConfigScreen}
              SignUp={MissingClerkConfigScreen}
              Protected={MissingClerkConfigScreen}
              PublicTool={StandalonePublicToolRoute}
            />
            <Toaster />
          </TooltipProvider>
        </QueryClientProvider>
      </RuntimeConfigProvider>
    );
  }

  return (
    <RuntimeConfigProvider value={{ hasAuthBackend: true }}>
      <ClerkErrorBoundary>
        <ClerkProvider
          publishableKey={clerkPubKey}
          proxyUrl={clerkProxyUrl}
          appearance={clerkAppearance}
          signInUrl={`${basePath}/sign-in`}
          signUpUrl={`${basePath}/sign-up`}
          localization={{
            signIn: {
              start: {
                title: "Welcome to AgriSmart",
                subtitle: "Sign in to access your farm dashboard",
              },
            },
            signUp: {
              start: {
                title: "Join AgriSmart",
                subtitle: "Create a farmer account to manage your farms",
              },
            },
          }}
          routerPush={(to) => setLocation(stripBase(to))}
          routerReplace={(to) => setLocation(stripBase(to), { replace: true })}
        >
          <QueryClientProvider client={queryClient}>
            <ClerkApiTokenBridge />
            <TooltipProvider>
              <AppRoutes
                Home={HomeRedirect}
                SignIn={SignInPage}
                SignUp={SignUpPage}
                Protected={ProtectedRoute}
                PublicTool={ClerkPublicToolRoute}
              />
              <Toaster />
            </TooltipProvider>
          </QueryClientProvider>
        </ClerkProvider>
      </ClerkErrorBoundary>
    </RuntimeConfigProvider>
  );
}

export default function AuthRoot() {
  return (
    <WouterRouter base={basePath}>
      <ClerkProviderWithRoutes />
    </WouterRouter>
  );
}
