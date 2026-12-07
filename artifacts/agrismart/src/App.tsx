import AuthRoot from '@/auth/root';
<<<<<<< HEAD
import { LanguageProvider } from '@/lib/i18n';
=======
>>>>>>> 68a7b26b46b9521bb390ffa41d5516464e05377a

/**
 * `@/auth/root` is resolved at build time (see vite.config.ts):
 *   - normal build  -> Clerk sign-in + the Express/Postgres API
 *   - demo build    -> browser-only sign-in + localStorage data (GitHub Pages)
 */
export default function App() {
<<<<<<< HEAD
  return (
    <LanguageProvider>
      <AuthRoot />
    </LanguageProvider>
  );
=======
  return <AuthRoot />;
>>>>>>> 68a7b26b46b9521bb390ffa41d5516464e05377a
}
