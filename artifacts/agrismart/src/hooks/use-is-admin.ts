import { useGetMe } from '@workspace/api-client-react';

/**
 * Admin status comes from the role stored by the API (`/api/me`), the same
 * value the server checks on /api/admin/* routes, so the UI and the API can
 * never disagree about who is an admin.
 */
export function useIsAdmin() {
  const { data: me, isLoading } = useGetMe();
  return { isAdmin: me?.role === 'admin', me, isLoading };
}
