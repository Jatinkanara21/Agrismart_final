import { useUser, useClerk } from '@clerk/react';
import type { IdentityState } from './types';

const homeUrl = import.meta.env.BASE_URL;

/** Signed-in user, backed by Clerk. */
export function useIdentity(): IdentityState {
  const { user, isLoaded } = useUser();
  const { signOut } = useClerk();

  return {
    isLoaded,
    identity: user
      ? {
          id: user.id,
          name: user.fullName ?? user.primaryEmailAddress?.emailAddress ?? 'Farmer',
          email: user.primaryEmailAddress?.emailAddress ?? '',
          imageUrl: user.imageUrl,
        }
      : null,
    signOut: () => {
      void signOut({ redirectUrl: homeUrl });
    },
  };
}

/** Only the static demo build shows a banner. */
export function DemoBanner() {
  return null;
}
