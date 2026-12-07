'use client';

import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { useState } from 'react';
import { useAuth } from '@/lib/useAuth';
import { supabaseBrowser } from '@/lib/supabase';
import { Logo } from './Logo';

const NAV = [
  { href: '/explorar', label: 'Explorar grupos' },
  { href: '/minha-agenda', label: 'Minha agenda' },
];

export function SiteHeader() {
  const { user } = useAuth();
  const pathname = usePathname();
  const router = useRouter();
  const [open, setOpen] = useState(false);

  async function signOut() {
    await supabaseBrowser().auth.signOut();
    setOpen(false);
    router.push('/');
    router.refresh();
  }

  return (
    <header className="sticky top-0 z-[1000] border-b border-linha bg-concreto/95 backdrop-blur">
      <div className="mx-auto flex h-16 max-w-6xl items-center gap-6 px-4">
        <Link href="/" aria-label="Partiu, página inicial">
          <Logo />
        </Link>
        <nav className="hidden flex-1 items-center gap-5 md:flex" aria-label="Principal">
          {NAV.map((n) => (
            <Link
              key={n.href}
              href={n.href}
              className={`font-medium hover:text-quadra ${pathname.startsWith(n.href) ? 'text-quadra' : ''}`}
            >
              {n.label}
            </Link>
          ))}
        </nav>
        <div className="ml-auto hidden items-center gap-3 md:flex">
          <Link href="/criar" className="btn btn-ghost btn-sm">
            Criar grupo
          </Link>
          {user ? (
            <>
              <Link href="/perfil" className="btn btn-primary btn-sm">
                Meu perfil
              </Link>
              <button onClick={signOut} className="text-sm font-medium text-meio-fio hover:text-asfalto">
                Sair
              </button>
            </>
          ) : (
            <Link href="/entrar" className="btn btn-primary btn-sm">
              Entrar
            </Link>
          )}
        </div>
        <button
          className="ml-auto rounded-lg p-2 md:hidden"
          aria-expanded={open}
          aria-controls="menu-mobile"
          onClick={() => setOpen((v) => !v)}
        >
          <span className="sr-only">Menu</span>
          <svg width="24" height="24" viewBox="0 0 24 24" aria-hidden>
            <path d="M3 6h18M3 12h18M3 18h18" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
          </svg>
        </button>
      </div>
      {open && (
        <nav id="menu-mobile" className="border-t border-linha bg-papel px-4 py-3 md:hidden" aria-label="Menu">
          <ul className="flex flex-col gap-1">
            {[...NAV, { href: '/criar', label: 'Criar grupo' }, user ? { href: '/perfil', label: 'Meu perfil' } : { href: '/entrar', label: 'Entrar' }].map(
              (n) => (
                <li key={n.href}>
                  <Link href={n.href} onClick={() => setOpen(false)} className="block rounded-lg px-2 py-2 font-medium">
                    {n.label}
                  </Link>
                </li>
              ),
            )}
            {user && (
              <li>
                <button onClick={signOut} className="w-full rounded-lg px-2 py-2 text-left text-meio-fio">
                  Sair
                </button>
              </li>
            )}
          </ul>
        </nav>
      )}
    </header>
  );
}
