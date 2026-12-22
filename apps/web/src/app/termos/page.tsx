import type { Metadata } from 'next';

export const metadata: Metadata = { title: 'Termos e privacidade' };

export default function TermosPage() {
  return (
    <div className="mx-auto max-w-[70ch] px-5 py-10">
      <h1 className="text-5xl">Termos de uso e privacidade</h1>
      <p className="mt-4 rounded-lg bg-superficie px-3 py-2 text-sm">
        Texto provisório do MVP. Revise com um advogado antes do lançamento público (LGPD).
      </p>
      <h2 className="mt-8 text-3xl">O que é o Partiu</h2>
      <p className="mt-2">
        Uma plataforma para encontrar e organizar grupos de prática esportiva. Os grupos e encontros são organizados pelos próprios usuários. O
        Partiu não organiza os treinos e não responde pelo que acontece neles.
      </p>
      <h2 className="mt-8 text-3xl">Segurança</h2>
      <p className="mt-2">
        Prefira encontros em locais públicos, avise alguém de confiança e respeite seus limites físicos. Denuncie grupos ou pessoas com
        comportamento inadequado pelo link na página do grupo.
      </p>
      <h2 className="mt-8 text-3xl">Seus dados</h2>
      <p className="mt-2">
        Guardamos nome, e-mail, foto, cidade, modalidades e sua participação em grupos e encontros, para fazer a plataforma funcionar. Seu nome e
        sua foto aparecem para outros usuários nos grupos em que você entrou. Conversas de grupo são visíveis apenas para membros. Você pode pedir a
        exclusão da sua conta a qualquer momento.
      </p>
    </div>
  );
}
