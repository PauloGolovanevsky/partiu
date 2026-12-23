import { NextResponse, type NextRequest } from 'next/server';
import { supabaseServer } from '@/lib/supabase-server';

/** Recebe a volta do login social e os links de confirmação e de recuperação de senha. */
export async function GET(request: NextRequest) {
  const { searchParams, origin } = request.nextUrl;
  const code = searchParams.get('code');
  const next = searchParams.get('next') ?? '/explorar';
  const safeNext = next.startsWith('/') && !next.startsWith('//') ? next : '/explorar';
  if (code) {
    const sb = await supabaseServer();
    const { error } = await sb.auth.exchangeCodeForSession(code);
    if (!error) return NextResponse.redirect(`${origin}${safeNext}`);
  }
  const erro = searchParams.get('error') === 'access_denied' && !searchParams.get('error_code') ? 'cancelado' : 'link';
  return NextResponse.redirect(`${origin}/entrar?erro=${erro}`);
}
