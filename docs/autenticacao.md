# Login e cadastro

| Método | Web | App |
|---|---|---|
| Google | OAuth (redirect) | Navegador seguro do sistema + PKCE (funciona no Expo Go e em produção) |
| Apple | OAuth (redirect) | Nativo no iOS (`expo-apple-authentication`); pelo navegador no Android |
| E-mail + senha | ✓ | ✓ (mínimo 8 caracteres) |
| Código de 6 dígitos por e-mail (sem senha) | ✓ | ✓ |
| Recuperar senha | ✓ | ✓ |

Na App Store, quem oferece login com Google precisa oferecer também uma opção equivalente com foco em privacidade; o "Entrar com Apple" cumpre essa exigência (diretriz 4.8).

## Configuração necessária no Supabase (painel → Authentication)
1. **URL Configuration**
   - *Site URL*: `https://partiu-app-hazel.vercel.app`
   - *Redirect URLs*: `https://partiu-app-hazel.vercel.app/auth/callback`, `partiu://auth/callback`, `exp://**` (Expo Go) e
     `http://localhost:3000/**`. Ao publicar a web, inclua `https://DOMINIO/auth/callback**`, porque ela acrescenta `?next=` ao endereço.
2. **Providers → Google**: no Google Cloud, projeto do Partiu, em *Google Auth Platform*:
   - *Público-alvo*: externo e **em produção**. Em teste, só entram os e-mails cadastrados como testadores.
   - *Acesso a dados*: `openid`, `userinfo.email` e `userinfo.profile`. São escopos comuns, não pedem mais nada.
   - *Clientes*: um cliente do tipo **Aplicativo da Web**, com o redirect `https://oiafsflyenaagsfxsill.supabase.co/auth/v1/callback`.
   - Cole o ID e a chave secreta no Supabase e ative. A chave nunca vai para o repositório nem para conversas.
3. **Providers → Apple**: na Apple Developer crie um *Services ID* com o mesmo redirect, gere a chave (.p8) e preencha no Supabase.
   Para o login nativo no iOS, adicione também o bundle `app.partiu` em *Client IDs*.
4. **Email Templates → Magic Link** e **Confirm signup**: inclua `{{ .Token }}` no corpo para enviar o código de 6 dígitos
   (ex.: "Seu código do Partiu é {{ .Token }}"). Sem isso o e-mail traz só o link, que também funciona.
5. **SMTP**: o envio padrão do Supabase tem limite baixo de e-mails por hora; para produção configure um SMTP próprio (Resend, SES, etc.).

## Como o login social funciona
- **App instalado**: abre o navegador seguro do sistema e volta por `partiu://auth/callback`; `socialAuth.ts` troca o código pela sessão.
- **Navegador**: a página inteira vai ao Google e volta em `/auth/callback`, onde o cliente do Supabase faz a troca.
- **Botões**: só aparecem os métodos ativados no Supabase. Ao ativar a Apple, o botão surge sozinho, sem novo deploy.
- **Mesma pessoa, dois métodos**: se o e-mail do Google já tem conta confirmada, o Supabase junta as duas.
