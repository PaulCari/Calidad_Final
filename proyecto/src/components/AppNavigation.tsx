'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';

export default function AppNavigation() {
  const pathname = usePathname();

  return (
    <nav className="nav-links" aria-label="Navegación principal">
      <Link className="nav-link" href="/" aria-current={pathname === '/' ? 'page' : undefined}>
        Tablero de Portales
      </Link>
      <Link
        className="nav-link"
        href="/calidad-propia"
        aria-current={pathname === '/calidad-propia' ? 'page' : undefined}
      >
        Calidad del Sistema Propio
      </Link>
    </nav>
  );
}
