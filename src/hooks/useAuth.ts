// src/hooks/useAuth.ts
import { useState, useEffect, useCallback } from 'react';
import * as authService from '../services/auth';
import { supabase } from '../lib/supabase';
import type { User } from '../types';

export function useAuth() {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const checkSession = async () => {
      try {
        const session = await authService.getSession();
        if (session?.user) {
          // Fetch premium status dari profiles
          const { data: profile } = await supabase
            .from('profiles')
            .select('is_premium')
            .eq('id', session.user.id)
            .single();

          setUser({
            id: session.user.id,
            email: session.user.email ?? '',
            full_name: session.user.user_metadata?.full_name ?? '',
            avatar_url: session.user.user_metadata?.avatar_url ?? '',
            is_premium: profile?.is_premium ?? false,
          });
        }
      } catch {
        // Not logged in
      } finally {
        setLoading(false);
      }
    };

    checkSession();

    const subscription = authService.onAuthStateChange(async (session) => {
      if (session?.user) {
        const { data: profile } = await supabase
          .from('profiles')
          .select('is_premium')
          .eq('id', session.user.id)
          .single();

        setUser({
          id: session.user.id,
          email: session.user.email ?? '',
          full_name: session.user.user_metadata?.full_name ?? '',
          avatar_url: session.user.user_metadata?.avatar_url ?? '',
          is_premium: profile?.is_premium ?? false,
        });
      } else {
        setUser(null);
      }
    });

    return () => {
      subscription.unsubscribe();
    };
  }, []);

  const signIn = useCallback(async (email: string, password: string) => {
    await authService.signIn(email, password);
  }, []);

  const signUp = useCallback(async (params: authService.SignUpParams) => {
    await authService.signUp(params);
  }, []);

  const signInWithGoogle = useCallback(async () => {
    await authService.signInWithGoogle();
  }, []);

  const signOut = useCallback(async () => {
    await authService.signOut();
    setUser(null);
  }, []);

  return { user, loading, signIn, signUp, signInWithGoogle, signOut };
}