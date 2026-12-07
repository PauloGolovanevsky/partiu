import Link from 'next/link';
import { Logo } from './Logo';

export function SiteFooter() {
  return (
    <footer className="mt-20 bg-asfalto text-white/80">
      <div className="mx-auto grid max-w-6xl gap-8 px-4 py-12 sm:grid-cols-[1.5fr_1fr_1fr]">
        <div className="max-w-sm">
          <Logo light />
          <p className="mt-3 text-white/70">Grupos para treinar junto, perto de você. Do pedal de quarta ao longão de sábado.</p>
        </div>
        <div>
          <h2 className="mb-2 text-lg text-white">Para quem treina</h2>
          <ul className="space-y-1">
            <li><Link href="/explorar" className="hover:text-white">Explorar grupos</Link></li>
            <li><Link href="/minha-agenda" className="hover:text-white">Minha agenda</Link></li>
          </ul>
        </div>
        <div>
          <h2 className="mb-2 text-lg text-white">Para organizadores</h2>
          <ul className="space-y-1">
            <li><Link href="/criar" className="hover:text-white">Cadastrar meu grupo</Link></li>
            <li><Link href="/termos" className="hover:text-white">Termos e privacidade</Link></li>
          </ul>
        </div>
      </div>
      <p className="border-t border-white/10 py-5 text-center text-sm text-white/50">© {new Date().getFullYear()} Partiu</p>
    </footer>
  );
}
