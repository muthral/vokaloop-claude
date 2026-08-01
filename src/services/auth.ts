// src/services/auth.ts
import { supabase } from '../lib/supabase';

export interface SignUpParams {
  email: string;
  password: string;
  username: string;
  full_name: string;
}

export async function signUp({ email, password, username, full_name }: SignUpParams) {
  const { data, error } = await supabase.auth.signUp({
    email,
    password,
    options: {
      data: { full_name, username: username || '' },
    },
  });
  if (error) throw error;
  return data;
}

export async function signIn(email: string, password: string) {
  const { data, error } = await supabase.auth.signInWithPassword({ email, password });
  if (error) throw error;
  return data;
}

import { Browser } from '@capacitor/browser';

export async function signInWithGoogle() {
  const { data, error } = await supabase.auth.signInWithOAuth({
    provider: 'google',
    options: {
      redirectTo: 'vokaloop://callback',
      skipBrowserRedirect: true,
    },
  });

  if (error) throw error;

  // Buka URL OAuth di in-app browser
  if (data.url) {
    await Browser.open({ url: data.url });
  }

  return data;
}

export async function signOut() {
  const { error } = await supabase.auth.signOut();
  if (error) throw error;
}

export async function getSession() {
  const { data, error } = await supabase.auth.getSession();
  if (error) throw error;
  return data.session;
}

export function onAuthStateChange(callback: (session: any) => void) {
  const { data } = supabase.auth.onAuthStateChange((_event, session) => {
    callback(session);
  });
  return data.subscription;
}