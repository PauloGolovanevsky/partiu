import type { Metadata, Viewport } from 'next';
import '@fontsource-variable/mona-sans/wdth.css';
import { APP_NAME, PALETTES } from '@partiu/shared';
import { TEMA_CSS, TEMA_SCRIPT } from '@/lib/tema';
import { AuthProvider } from '@/lib/useAuth';
import { supabaseServer } from '@/lib/supabase-server';
import { SiteHeader } from '@/components/SiteHeader';
import { SiteFooter } from '@/components/SiteFooter';
import './globals.css';


export const metadata: Metadata = {
  metadataBase: new URL(process.env.NEXT_PUBLIC_SITE_URL || 'http://localhost:3000'),
  title: { default: `${APP_NAME}: encontre sua turma para treinar`, template: `%s | ${APP_NAME}` },
  description:
    'Grupos de corrida, pedal, trilha, beach tennis e dezenas de outras modalidades perto de você. Veja os horários, confirme presença e treine junto.',
  openGraph: { siteName: APP_NAME, locale: 'pt_BR', type: 'website' },
};

export const viewport: Viewport = { themeColor: PALETTES.escuro.fundo };

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  const sb = await supabaseServer();
  const {
    data: { user },
  } = await sb.auth.getUser();

  return (
    <html lang="pt-BR" data-tema="escuro" suppressHydrationWarning>
      <head>
        <style dangerouslySetInnerHTML={{ __html: TEMA_CSS }} />
        <script dangerouslySetInnerHTML={{ __html: TEMA_SCRIPT }} />
      </head>
      <body className="min-h-dvh flex flex-col">
        <AuthProvider initialUser={user}>
          <SiteHeader />
          <main className="flex-1">{children}</main>
          <SiteFooter />
        </AuthProvider>
      </body>
    </html>
  );
}
