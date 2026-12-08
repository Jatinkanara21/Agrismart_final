import { Switch, Route } from 'wouter';
import type { ComponentType } from 'react';
import NotFound from '@/pages/not-found';

import Dashboard from '@/pages/dashboard';
import Farms from '@/pages/farms';
import FarmDetail from '@/pages/farm-detail';
import CropDetail from '@/pages/crop-detail';
import CropRecommendation from '@/pages/crop-recommendation';
import YieldPrediction from '@/pages/yield-prediction';
import Expenses from '@/pages/expenses';
import DiseaseDetection from '@/pages/disease-detection';
import Fertilizer from '@/pages/fertilizer';
import MarketPrices from '@/pages/market-prices';
import Weather from '@/pages/weather';
import Admin from '@/pages/admin';
import Settings from '@/pages/settings';

export interface RouteSlots {
  /** Landing page for signed-out visitors (redirects when signed in). */
  Home: ComponentType;
  SignIn: ComponentType;
  SignUp: ComponentType;
  /** Wraps a page so that only signed-in users can see it. */
  Protected: ComponentType<{ component: ComponentType }>;
  /** Wraps stateless/public real-data tools (uses Layout when signed in, PublicToolLayout otherwise). */
  PublicTool: ComponentType<{ component: ComponentType }>;
}

/** Application route table protected by Clerk authentication. */
export function AppRoutes({ Home, SignIn, SignUp, Protected, PublicTool }: RouteSlots) {
  return (
    <Switch>
      <Route path="/" component={Home} />
      <Route path="/sign-in/*?" component={SignIn} />
      <Route path="/sign-up/*?" component={SignUp} />

      <Route path="/dashboard"><Protected component={Dashboard} /></Route>
      <Route path="/farms"><Protected component={Farms} /></Route>
      <Route path="/farms/:id"><Protected component={FarmDetail} /></Route>
      <Route path="/crops/:id"><Protected component={CropDetail} /></Route>
      <Route path="/expenses"><Protected component={Expenses} /></Route>
      <Route path="/disease-detection"><Protected component={DiseaseDetection} /></Route>
      <Route path="/admin"><Protected component={Admin} /></Route>
      <Route path="/settings"><Protected component={Settings} /></Route>

      <Route path="/crop-recommendation"><PublicTool component={CropRecommendation} /></Route>
      <Route path="/yield-prediction"><PublicTool component={YieldPrediction} /></Route>
      <Route path="/fertilizer"><PublicTool component={Fertilizer} /></Route>
      <Route path="/market-prices"><PublicTool component={MarketPrices} /></Route>
      <Route path="/weather"><PublicTool component={Weather} /></Route>

      <Route component={NotFound} />
    </Switch>
  );
}
