import { useSyncExternalStore } from 'react';
import { installDemoApi } from '@/demo/install';
import { FlaskConical } from 'lucide-react';
import { getSessionUserId, loadDb, resetDb, setSessionUserId, subscribeSession } from '@/demo/db';
import type { IdentityState } from './types';

// The in-browser API must be in place before the first request is made.
installDemoApi();

/** Signed-in user for the static demo (no real accounts, no passwords). */
export function useIdentity(): IdentityState {
  const userId = useSyncExternalStore(subscribeSession, getSessionUserId, getSessionUserId);
  const user = userId === null ? undefined : loadDb().users.find((u) => u.id === userId);

  return {
    isLoaded: true,
    identity: user
      ? { id: user.clerkId, name: user.name ?? user.email, email: user.email }
      : null,
    signOut: () => setSessionUserId(null),
  };
}

/** Banner shown above every signed-in page of the static demo. */
export function DemoBanner() {
  const reset = () => {
    if (window.confirm('Reset the demo? Everything you added will be replaced by the original sample data.')) {
      resetDb();
      window.location.reload();
    }
  };
  return (
    <div className="flex flex-wrap items-center justify-center gap-x-3 gap-y-1 bg-amber-100 px-4 py-2 text-xs text-amber-950">
      <span className="flex items-center gap-1.5">
        <FlaskConical className="h-3.5 w-3.5" />
        Demo mode: sample data stored only in your browser.
      </span>
      <button type="button" onClick={reset} className="font-medium underline underline-offset-2 hover:no-underline">
        Reset demo data
      </button>
    </div>
  );
}
