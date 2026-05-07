// ╔════════════════════════════════════════════════════════════════════╗
// ║  TravelFlow — auth.jsx                                            ║
// ║  Auto-sign-in anonyme : plus aucune page de login email.          ║
// ║  La sécurité d'accès aux voyages repose sur le code + PIN.        ║
// ╚════════════════════════════════════════════════════════════════════╝

import { createContext, useContext, useState, useEffect } from 'react';
import { supabase } from './supabase';

export const AuthCtx = createContext(null);
export const useAuth = () => useContext(AuthCtx);

function Loader() {
  return (
    <div
      style={{
        height: '100vh',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        background: '#070d1a',
      }}
    >
      <div style={{ textAlign: 'center' }}>
        <div style={{ fontSize: 32, marginBottom: 12 }}>✈️</div>
        <p style={{ color: 'rgba(255,255,255,.4)', fontSize: 13 }}>
          Chargement…
        </p>
      </div>
    </div>
  );
}

export function AuthProvider({ children }) {
  const [session, setSession] = useState(undefined); // undefined = loading

  useEffect(() => {
    let active = true;

    async function bootstrap() {
      // 1. Récupère la session existante (cookie/localStorage)
      const {
        data: { session: existing },
      } = await supabase.auth.getSession();

      // 2. Si pas de session → sign-in anonyme automatique et silencieux
      if (!existing) {
        const { data, error } = await supabase.auth.signInAnonymously();
        if (error) {
          // Anonymous auth doit être activé dans Supabase :
          // Authentication > Providers > Anonymous Sign-Ins > Enable
          console.error('[auth] sign-in anonymous failed:', error);
        }
        if (active) setSession(data?.session || null);
      } else {
        if (active) setSession(existing);
      }
    }
    bootstrap();

    // Sync ultérieures (refresh token, déconnexion manuelle, etc.)
    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_, s) => active && setSession(s));
    return () => {
      active = false;
      subscription.unsubscribe();
    };
  }, []);

  if (session === undefined) return <Loader />;

  // Note : on ne montre plus de page de login.
  // La page d'entrée (code + PIN) est désormais gérée dans App.jsx.
  return (
    <AuthCtx.Provider value={{ session, user: session?.user }}>
      {children}
    </AuthCtx.Provider>
  );
}
