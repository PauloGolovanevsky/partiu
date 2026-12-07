import type { Metadata, Viewport } from 'next';
import '@fontsource/barlow/400.css';
import '@fontsource/barlow/500.css';
import '@fontsource/barlow/600.css';
import '@fontsource/barlow/700.css';
import '@fontsource/barlow-condensed/600.css';
import '@fontsource/barlow-condensed/700.css';
import '@fontsource/barlow-condensed/800.css';
import { APP_NAME } from '@partiu/shared';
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

export const viewport: Viewport = { themeColor: '#0f5b45' };

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  const sb = await supabaseServer();
  const {
    data: { user },
  } = await sb.auth.getUser();

  return (
    <html lang="pt-BR">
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
