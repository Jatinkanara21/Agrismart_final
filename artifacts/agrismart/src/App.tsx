import AuthRoot from '@/auth/root';

/**
 * `@/auth/root` is resolved at build time (see vite.config.ts):
 *   - normal build  -> Clerk sign-in + the Express/Postgres API
 *   - demo build    -> browser-only sign-in + localStorage data (GitHub Pages)
 */
export default function App() {
  return <AuthRoot />;
}
