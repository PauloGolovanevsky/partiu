import Link from 'next/link';
import { Logo } from './Logo';
import { ThemePicker } from './ThemePicker';

export function SiteFooter() {
  return (
    <footer className="mt-24 border-t border-linha">
      <div className="mx-auto grid max-w-6xl gap-10 px-5 py-14 sm:grid-cols-2 lg:grid-cols-[1.6fr_1fr_1fr_1fr]">
        <div className="max-w-xs">
          <Logo />
          <p className="mt-4 text-apoio">Grupos para treinar junto, do pedal de quarta ao longão de sábado.</p>
        </div>
        <div>
          <h2 className="mb-3 text-lg">Para quem treina</h2>
          <ul className="space-y-2 text-apoio">
            <li><Link href="/explorar" className="hover:text-texto">Explorar grupos</Link></li>
            <li><Link href="/minha-agenda" className="hover:text-texto">Minha agenda</Link></li>
          </ul>
        </div>
        <div>
          <h2 className="mb-3 text-lg">Para organizadores</h2>
          <ul className="space-y-2 text-apoio">
            <li><Link href="/criar" className="hover:text-texto">Cadastrar meu grupo</Link></li>
            <li><Link href="/termos" className="hover:text-texto">Termos e privacidade</Link></li>
          </ul>
        </div>
        <ThemePicker />
      </div>
      <p className="mx-auto max-w-6xl px-5 pb-10 text-sm text-apoio">© {new Date().getFullYear()} Partiu</p>
    </footer>
  );
}
