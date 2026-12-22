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
1. **URL Configuration → Redirect URLs**: adicione `https://SEU-DOMINIO/auth/callback`, `http://localhost:3000/auth/callback`, `partiu://auth/callback` e `exp://**` (Expo Go).
2. **Providers → Google**: no Google Cloud Console crie um *OAuth Client ID* do tipo **Web application** com o redirect
   `https://oiafsflyenaagsfxsill.supabase.co/auth/v1/callback`. Cole o Client ID e o Secret no Supabase e ative.
3. **Providers → Apple**: na Apple Developer crie um *Services ID* com o mesmo redirect, gere a chave (.p8) e preencha no Supabase.
   Para o login nativo no iOS, adicione também o bundle `app.partiu` em *Client IDs*.
4. **Email Templates → Magic Link** e **Confirm signup**: inclua `{{ .Token }}` no corpo para enviar o código de 6 dígitos
   (ex.: "Seu código do Partiu é {{ .Token }}"). Sem isso o e-mail traz só o link, que também funciona.
5. **SMTP**: o envio padrão do Supabase tem limite baixo de e-mails por hora; para produção configure um SMTP próprio (Resend, SES, etc.).
