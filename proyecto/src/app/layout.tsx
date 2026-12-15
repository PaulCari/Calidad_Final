import type { Metadata, Viewport } from 'next';
import AppNavigation from '@/components/AppNavigation';
import './globals.css';

export const metadata: Metadata = {
  title: 'GovQuality-PE | Calidad Técnica de Portales Públicos',
  description:
    'Evaluación automatizada y continua bajo ISO/IEC 25010:2023, ISO/IEC 25040 y WCAG 2.2 (Arequipa y Gobiernos Regionales del Perú).',
};

export const viewport: Viewport = { themeColor: '#f6f6f4' };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="es">
      <body>
        <a className="skip-link" href="#contenido">Saltar al contenido</a>
        <header className="topbar">
          <div className="topbar-inner">
            <div className="brand">
              <span className="brand-name" translate="no">GovQuality-PE</span>
              <span className="brand-description">Observatorio de Calidad Web Pública</span>
            </div>
            <AppNavigation />
          </div>
        </header>
        <main id="contenido" className="container" tabIndex={-1}>{children}</main>
      </body>
    </html>
  );
}
