import { useEffect } from 'react';
import { Redirect, Router as WouterRouter } from 'wouter';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { Toaster } from '@/components/ui/toaster';
import { TooltipProvider } from '@/components/ui/tooltip';
import { Layout } from '@/components/layout';
import Home from '@/pages/home';
import { AppRoutes } from '@/auth/routes';
import { useIdentity } from '@/auth/identity';
import { DemoSignInPage, DemoSignUpPage } from '@/auth/demo-pages';
import { getSessionUserId, subscribeSession } from '@/demo/db';

const basePath = import.meta.env.BASE_URL.replace(/\/$/, '');
const queryClient = new QueryClient();

function HomeRedirect() {
  const { identity } = useIdentity();
  return identity ? <Redirect to="/dashboard" /> : <Home />;
}

function ProtectedRoute({ component: Component }: { component: React.ComponentType }) {
  const { identity } = useIdentity();
  if (!identity) return <Redirect to="/" />;
  return (
    <Layout>
      <Component />
    </Layout>
  );
}

/** Drop cached API data whenever a different demo user signs in or out. */
function SessionCacheReset() {
  useEffect(() => {
    let previous = getSessionUserId();
    return subscribeSession(() => {
      const current = getSessionUserId();
      if (current !== previous) {
        previous = current;
        queryClient.clear();
      }
    });
  }, []);
  return null;
}

export default function AuthRoot() {
  return (
    <WouterRouter base={basePath}>
      <QueryClientProvider client={queryClient}>
        <SessionCacheReset />
        <TooltipProvider>
          <AppRoutes
            Home={HomeRedirect}
            SignIn={DemoSignInPage}
            SignUp={DemoSignUpPage}
            Protected={ProtectedRoute}
          />
          <Toaster />
        </TooltipProvider>
      </QueryClientProvider>
    </WouterRouter>
  );
}
