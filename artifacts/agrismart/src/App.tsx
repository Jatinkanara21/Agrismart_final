import AuthRoot from '@/auth/root';
import { LanguageProvider } from '@/lib/i18n';

/**
 * `@/auth/root` uses Clerk authentication + the Express/Postgres API.
 */
export default function App() {
  return (
    <LanguageProvider>
      <AuthRoot />
    </LanguageProvider>
  );
}
