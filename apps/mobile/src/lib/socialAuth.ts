import { Platform } from 'react-native';
import * as WebBrowser from 'expo-web-browser';
import * as Linking from 'expo-linking';
import * as AppleAuthentication from 'expo-apple-authentication';
import * as Crypto from 'expo-crypto';
import { friendlyError } from '@partiu/shared';
import { supabase } from './supabase';

WebBrowser.maybeCompleteAuthSession();

/** URL de retorno do login social. Cadastre no Supabase: partiu://auth/callback (e exp://** para o Expo Go). */
export const authRedirect = Linking.createURL('auth/callback');

/**
 * Login com Google (ou Apple no Android) pelo navegador seguro do sistema, com PKCE.
 * Funciona no Expo Go e em builds de produção, usando só o client "Web" do Google configurado no Supabase.
 * No navegador a página inteira vai ao Google e volta em /auth/callback: janelas separadas são bloqueadas no Safari.
 */
export async function signInWithProvider(provider: 'google' | 'apple'): Promise<'ok' | 'cancel' | 'redirect'> {
  if (Platform.OS === 'web') {
    const { error } = await supabase.auth.signInWithOAuth({
      provider,
      options: { redirectTo: `${window.location.origin}/auth/callback`, queryParams: provider === 'google' ? { prompt: 'select_account' } : undefined },
    });
    if (error) throw new Error(friendlyAuthError(error.message));
    return 'redirect';
  }
  const { data, error } = await supabase.auth.signInWithOAuth({
    provider,
    options: {
      redirectTo: authRedirect,
      skipBrowserRedirect: true,
      queryParams: provider === 'google' ? { prompt: 'select_account' } : undefined,
    },
  });
  if (error) throw new Error(friendlyAuthError(error.message));
  const res = await WebBrowser.openAuthSessionAsync(data.url, authRedirect, { showInRecents: true });
  if (res.type !== 'success') return 'cancel';
  const parsed = Linking.parse(res.url);
  const code = typeof parsed.queryParams?.code === 'string' ? parsed.queryParams.code : null;
  const errDesc = parsed.queryParams?.error_description;
  if (!code) throw new Error(typeof errDesc === 'string' ? errDesc : 'Não foi possível concluir o login.');
  const ex = await supabase.auth.exchangeCodeForSession(code);
  if (ex.error) throw new Error(friendlyAuthError(ex.error.message));
  return 'ok';
}

/** "Entrar com Apple" nativo no iOS (exigência da App Store quando há login com Google). */
export async function signInWithAppleNative(): Promise<'ok' | 'cancel' | 'redirect'> {
  if (Platform.OS !== 'ios') return signInWithProvider('apple');
  const rawNonce = Crypto.randomUUID();
  const hashedNonce = await Crypto.digestStringAsync(Crypto.CryptoDigestAlgorithm.SHA256, rawNonce);
  try {
    const cred = await AppleAuthentication.signInAsync({
      requestedScopes: [AppleAuthentication.AppleAuthenticationScope.FULL_NAME, AppleAuthentication.AppleAuthenticationScope.EMAIL],
      nonce: hashedNonce,
    });
    if (!cred.identityToken) throw new Error('A Apple não retornou o token de acesso.');
    const { data, error } = await supabase.auth.signInWithIdToken({ provider: 'apple', token: cred.identityToken, nonce: rawNonce });
    if (error) throw new Error(friendlyAuthError(error.message));
    // A Apple só envia o nome no primeiro login: guardamos no perfil
    const name = [cred.fullName?.givenName, cred.fullName?.familyName].filter(Boolean).join(' ');
    if (name && data.user) await supabase.from('profiles').update({ full_name: name }).eq('id', data.user.id);
    return 'ok';
  } catch (e) {
    if ((e as { code?: string }).code === 'ERR_REQUEST_CANCELED') return 'cancel';
    throw e;
  }
}

/** Código de 6 dígitos por e-mail (login sem senha). */
export async function sendEmailCode(email: string) {
  const { error } = await supabase.auth.signInWithOtp({ email: email.trim().toLowerCase(), options: { shouldCreateUser: true, emailRedirectTo: authRedirect } });
  if (error) throw new Error(friendlyAuthError(error.message));
}

export async function verifyEmailCode(email: string, token: string) {
  const { error } = await supabase.auth.verifyOtp({ email: email.trim().toLowerCase(), token: token.trim(), type: 'email' });
  if (error) throw new Error(friendlyAuthError(error.message));
}

export function friendlyAuthError(msg: string): string {
  if (/provider is not enabled|Unsupported provider/i.test(msg)) return 'Esse método de login ainda não foi ativado. Use o e-mail por enquanto.';
  if (/Token has expired|invalid.*otp|Invalid token/i.test(msg)) return 'Código inválido ou expirado. Peça um novo.';
  if (/rate limit|too many/i.test(msg)) return 'Muitas tentativas. Aguarde um minuto e tente de novo.';
  return friendlyError(msg);
}
