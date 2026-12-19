import type { Metadata } from 'next';
import Link from 'next/link';
import './globals.css';

export const metadata: Metadata = { title: 'Localizador de Carros' };

export default function Layout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="pt-BR">
      <body>
        <header className="border-b border-stone-200 bg-white">
          <nav className="mx-auto flex max-w-6xl items-center gap-6 px-4 py-3">
            <Link href="/" className="text-lg font-bold tracking-tight">
              🚗 Localizador de Carros
            </Link>
            <Link href="/" className="text-sm text-stone-600 hover:text-stone-900">Anúncios</Link>
            <Link href="/buscas" className="text-sm text-stone-600 hover:text-stone-900">Minhas buscas</Link>
          </nav>
        </header>
        <main className="mx-auto max-w-6xl px-4 py-6">{children}</main>
      </body>
    </html>
  );
}
