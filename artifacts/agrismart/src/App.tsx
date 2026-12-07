import AuthRoot from '@/auth/root';
import { LanguageProvider } from '@/lib/i18n';

/**
 * `@/auth/root` is resolved at build time (see vite.config.ts):
 *   - normal build  -> Clerk sign-in + the Express/Postgres API
 *   - demo build    -> browser-only sign-in + localStorage data (GitHub Pages)
 */
export default function App() {
  return (
    <LanguageProvider>
      <AuthRoot />
    </LanguageProvider>
  );
}
