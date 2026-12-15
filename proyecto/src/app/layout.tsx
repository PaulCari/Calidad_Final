import type { Metadata } from 'next';
import Link from 'next/link';
import './globals.css';

export const metadata: Metadata = {
  title: 'GovQuality-PE | Calidad Técnica de Portales Públicos',
  description:
    'Evaluación automatizada y continua bajo ISO/IEC 25010:2023, ISO/IEC 25040 y WCAG 2.2 (Arequipa y Gobiernos Regionales del Perú).',
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="es">
      <body>
        <header className="topbar">
          <div className="topbar-inner">
            <div className="brand">
              <h1>GovQuality-PE · Observatorio de Calidad Web Pública</h1>
              <p>
                ISO/IEC 25010:2023 · ISO/IEC 25040 · WCAG 2.2 (RSGTD N.° 001-2025-PCM/SGTD) · UNSA-EPIS
              </p>
            </div>
            <nav className="nav-links">
              <Link className="nav-link" href="/">
                Tablero de Portales
              </Link>
              <Link className="nav-link" href="/calidad-propia">
                Calidad del Sistema Propio
              </Link>
            </nav>
          </div>
        </header>
        <main className="container">{children}</main>
      </body>
    </html>
  );
}
