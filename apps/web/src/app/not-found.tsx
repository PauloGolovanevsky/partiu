import Link from 'next/link';

export default function NotFound() {
  return (
    <div className="mx-auto max-w-xl px-4 py-20">
      <h1 className="text-6xl">Esse caminho não leva a nenhum treino</h1>
      <p className="mt-3 text-meio-fio">A página pode ter sido removida ou o link está incompleto.</p>
      <Link href="/explorar" className="btn btn-primary mt-6">
        Explorar grupos
      </Link>
    </div>
  );
}
