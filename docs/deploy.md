# Deploy

## Web (Vercel)
1. Importe o repositório na Vercel.
2. **Root Directory:** `apps/web` (a Vercel detecta o pnpm workspace e instala a partir da raiz).
3. Variável de ambiente: `NEXT_PUBLIC_SITE_URL=https://seu-dominio`.
4. No Supabase, em **Authentication → URL Configuration**, coloque o domínio em *Site URL* e adicione
   `https://seu-dominio/auth/callback` em *Redirect URLs* (necessário para confirmação de e-mail e recuperação de senha).

## App no navegador (Vercel)

Versão do app para testar no celular sem instalar nada. É um segundo projeto na Vercel, com **Root Directory** `apps/mobile`;
o resto vem de `apps/mobile/vercel.json`. No navegador não há mapa nem o "Entrar com Apple" nativo.
Para a confirmação de e-mail voltar ao app, cadastre `https://ENDERECO/auth/callback` em *Redirect URLs* no Supabase.

## App (EAS)
```bash
cd apps/mobile
npx eas-cli login
npx eas-cli build:configure
npx eas-cli build --profile preview --platform android   # APK para testar
npx eas-cli build --profile production --platform all     # lojas
npx eas-cli submit --platform all
```
Para o mapa no Android em produção, crie uma chave do Google Maps SDK e adicione em `app.json` →
`android.config.googleMaps.apiKey`.
