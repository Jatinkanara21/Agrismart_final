import { useEffect, useRef } from "react";
import { ClerkProvider, SignIn, SignUp, Show, useClerk } from '@clerk/react';
import { publishableKeyFromHost } from '@clerk/react/internal';
import { shadcn } from '@clerk/themes';
import { useLocation, Router as WouterRouter, Redirect } from 'wouter';
import { QueryClient, QueryClientProvider, useQueryClient } from '@tanstack/react-query';
import { ShieldAlert, Sprout } from 'lucide-react';
import { Toaster } from '@/components/ui/toaster';
import { TooltipProvider } from '@/components/ui/tooltip';
import { Layout } from '@/components/layout';
import Home from '@/pages/home';
import { AppRoutes } from '@/auth/routes';
import { useIdentity } from '@/auth/identity';

const clerkPubKey = publishableKeyFromHost(
  window.location.hostname,
  import.meta.env.VITE_CLERK_PUBLISHABLE_KEY,
);

const clerkProxyUrl = import.meta.env.VITE_CLERK_PROXY_URL;
const basePath = import.meta.env.BASE_URL.replace(/\/$/, "");

function stripBase(path: string): string {
  return basePath && path.startsWith(basePath)
    ? path.slice(basePath.length) || "/"
    : path;
}

function MissingClerkConfigScreen() {
  return (
    <div className="flex min-h-[100dvh] items-center justify-center bg-[#fdfbf7] px-4 py-10">
      <div className="w-full max-w-lg rounded-2xl border bg-white p-8 shadow-md space-y-4">
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-amber-100 text-amber-800">
            <ShieldAlert className="h-6 w-6" />
          </div>
          <div>
            <h1 className="text-xl font-bold text-[#1a3821]">Clerk Authentication Not Configured</h1>
            <p className="text-sm text-[#526656]">Production auth requires a valid Clerk Publishable Key.</p>
          </div>
        </div>
        <div className="rounded-lg bg-muted/50 p-4 text-sm space-y-2 text-[#1a3821]">
          <p className="font-medium">To enable real Farmer & Admin authentication:</p>
          <ol className="list-decimal pl-5 space-y-1 text-xs sm:text-sm">
            <li>Create a Clerk application and copy your Publishable Key and Secret Key.</li>
            <li>Set <code>VITE_CLERK_PUBLISHABLE_KEY</code> and <code>CLERK_PUBLISHABLE_KEY</code> + <code>CLERK_SECRET_KEY</code> in your server <code>.env</code>.</li>
            <li>Add your frontend URL and redirect paths (<code>/sign-in</code>, <code>/sign-up</code>, <code>/dashboard</code>) in the Clerk Dashboard.</li>
            <li>Or build with <code>VITE_DEMO_MODE=true</code> (`pnpm --filter @workspace/agrismart run build:pages`) for the public static demo.</li>
          </ol>
        </div>
      </div>
    </div>
  );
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
        Real Farmer & Admin accounts are secured via Clerk (including password hashing, session tokens, and password reset). Admin role is granted only to verified emails listed in server <code>ADMIN_EMAILS</code>.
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
      <p className="text-xs text-[#526656] text-center max-w-md">
        New registrations start with the Farmer role. Passwords are never stored by AgriSmart directly.
      </p>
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

function ClerkQueryClientCacheInvalidator() {
  const { addListener } = useClerk();
  const queryClient = useQueryClient();
  const prevUserIdRef = useRef<string | null | undefined>(undefined);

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
    return <MissingClerkConfigScreen />;
  }

  return (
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
        <ClerkQueryClientCacheInvalidator />
        <TooltipProvider>
          <AppRoutes
            Home={HomeRedirect}
            SignIn={SignInPage}
            SignUp={SignUpPage}
            Protected={ProtectedRoute}
          />
          <Toaster />
        </TooltipProvider>
      </QueryClientProvider>
    </ClerkProvider>
  );
}

export default function AuthRoot() {
  return (
    <WouterRouter base={basePath}>
      <ClerkProviderWithRoutes />
    </WouterRouter>
  );
}
