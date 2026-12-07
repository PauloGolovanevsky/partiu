import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from 'react';
import type { Session, User } from '@supabase/supabase-js';
import { getProfileById, type FullProfile } from '@partiu/shared';
import { supabase } from './supabase';

type AuthState = {
  user: User | null;
  session: Session | null;
  profile: FullProfile | null;
  ready: boolean;
  refreshProfile: () => Promise<void>;
  guest: boolean;
  setGuest: (v: boolean) => void;
};

const Ctx = createContext<AuthState>({ user: null, session: null, profile: null, ready: false, refreshProfile: async () => {}, guest: false, setGuest: () => {} });

export function AuthProvider({ children }: { children: ReactNode }) {
  const [session, setSession] = useState<Session | null>(null);
  const [profile, setProfile] = useState<FullProfile | null>(null);
  const [ready, setReady] = useState(false);
  const [guest, setGuest] = useState(false);

  const loadProfile = useCallback(async (uid: string | undefined) => {
    if (!uid) return setProfile(null);
    // o perfil é criado por trigger no cadastro; tenta de novo se ainda não existir
    for (let i = 0; i < 3; i++) {
      const p = await getProfileById(supabase, uid).catch(() => null);
      if (p) return setProfile(p);
      await new Promise((r) => setTimeout(r, 400));
    }
    setProfile(null);
  }, []);

  useEffect(() => {
    supabase.auth.getSession().then(async ({ data }) => {
      setSession(data.session);
      await loadProfile(data.session?.user.id);
      setReady(true);
    });
    const { data } = supabase.auth.onAuthStateChange((_e, s) => {
      setSession(s);
      loadProfile(s?.user.id);
    });
    return () => data.subscription.unsubscribe();
  }, [loadProfile]);

  const refreshProfile = useCallback(() => loadProfile(session?.user.id), [loadProfile, session?.user.id]);

  return <Ctx.Provider value={{ session, user: session?.user ?? null, profile, ready, refreshProfile, guest, setGuest }}>{children}</Ctx.Provider>;
}

export const useAuth = () => useContext(Ctx);
