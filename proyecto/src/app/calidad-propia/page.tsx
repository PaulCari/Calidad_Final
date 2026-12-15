export const dynamic = 'force-dynamic';

export default function CalidadPropiaPage() {
  const traceability = [
    {
      req: 'R-01',
      desc: 'Auditoría de accesibilidad WCAG 2.2 A/AA con axe-core',
      iso: 'Interaction capability',
      tc: 'TC-01',
      owner: 'Jorge Luis Mamani Huarsaya',
    },
    {
      req: 'R-02',
      desc: 'Normalización GQM y reglas de tope T-01 / T-02',
      iso: 'Functional suitability',
      tc: 'TC-02',
      owner: 'Jorge Luis Mamani Huarsaya',
    },
    {
      req: 'R-03',
      desc: 'Inspección pasiva TLS y cabeceras HTTP de seguridad',
      iso: 'Security',
      tc: 'TC-03',
      owner: 'Alexandra Raquel Quispe Arratea',
    },
    {
      req: 'R-04',
      desc: 'Compatibilidad móvil, meta viewport y errores de consola',
      iso: 'Compatibility',
      tc: 'TC-04',
      owner: 'Alexandra Raquel Quispe Arratea',
    },
    {
      req: 'R-05',
      desc: 'Sondeo de disponibilidad HTTP con User-Agent identificable',
      iso: 'Reliability / Safety',
      tc: 'TC-05',
      owner: 'Alexandra Raquel Quispe Arratea',
    },
    {
      req: 'R-06',
      desc: 'Persistencia relacional SQLite + respaldo JSON crudo',
      iso: 'Reliability / Maintainability',
      tc: 'TC-06',
      owner: 'Alexandra Raquel Quispe Arratea',
    },
    {
      req: 'R-07',
      desc: 'Tablero web con ranking, filtros Arequipa/Regiones y detalle',
      iso: 'Interaction capability',
      tc: 'TC-07',
      owner: 'Yordano Hernan Boza Portilla',
    },
    {
      req: 'R-08',
      desc: 'Exportación CSV e impresión de informe técnico por entidad',
      iso: 'Functional suitability',
      tc: 'TC-08',
      owner: 'Yordano Hernan Boza Portilla',
    },
    {
      req: 'R-09',
      desc: 'Calidad estructural del código (TypeScript estricto + ESLint)',
      iso: 'Maintainability (ISO 5055)',
      tc: 'TC-09',
      owner: 'Jhonatan Arias Quispe',
    },
    {
      req: 'R-10',
      desc: 'Reproducibilidad completa y trazabilidad de procesos',
      iso: 'Flexibility / ISO 12207',
      tc: 'TC-10',
      owner: 'Paul Andree Cari Lipe',
    },
  ];

  return (
    <div>
      <div className="card" style={{ marginBottom: 20 }}>
        <h2 style={{ marginTop: 0 }}>Calidad del Sistema Propio (GovQuality-PE)</h2>
        <p style={{ color: '#475569' }}>
          Alineamiento del producto desarrollado con <strong>NTP-ISO/IEC 12207:2016</strong>,{' '}
          <strong>ISO/IEC 25010:2023</strong>, <strong>ISO/IEC/IEEE 29119</strong> e{' '}
          <strong>ISO/IEC 5055:2021</strong>.
        </p>
      </div>

      <div className="card" style={{ marginBottom: 20 }}>
        <h3 style={{ marginTop: 0 }}>Matriz de Trazabilidad (Requisito → Caso → Responsable)</h3>
        <div className="table-wrap">
          <table data-testid="traceability-table">
            <thead>
              <tr>
                <th>ID</th>
                <th>Requisito</th>
                <th>Característica ISO 25010:2023</th>
                <th>Caso de Prueba</th>
                <th>Responsable</th>
              </tr>
            </thead>
            <tbody>
              {traceability.map((row) => (
                <tr key={row.req}>
                  <td>
                    <strong>{row.req}</strong>
                  </td>
                  <td>{row.desc}</td>
                  <td>{row.iso}</td>
                  <td>
                    <code>{row.tc}</code>
                  </td>
                  <td>{row.owner}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      <div className="grid-2">
        <div className="card">
          <h3 style={{ marginTop: 0 }}>Criterios de Aceptación (ISO/IEC/IEEE 29119)</h3>
          <ul style={{ margin: 0, paddingLeft: 18 }}>
            <li>Pruebas unitarias e integración con fixture HTML controlado (`Vitest`).</li>
            <li>Pruebas E2E con `Playwright Test` en 3 corridas consecutivas (`retries: 0`).</li>
            <li>Evidencias en `evidencias/corrida-01..03/` (HTML, JUnit XML, trazas).</li>
            <li>Verificación estática: `tsc --noEmit` y `eslint` con código de salida 0.</li>
          </ul>
        </div>
        <div className="card">
          <h3 style={{ marginTop: 0 }}>Equipo de Proyecto (UNSA - EPIS)</h3>
          <ul style={{ margin: 0, paddingLeft: 18 }}>
            <li>Paul Andree Cari Lipe — Líder de Calidad y Procesos</li>
            <li>Alexandra Raquel Quispe Arratea — Arquitectura Backend &amp; Workers</li>
            <li>Jorge Luis Mamani Huarsaya — Accesibilidad WCAG 2.2 &amp; GQM</li>
            <li>Yordano Hernan Boza Portilla — Frontend &amp; Tablero Next.js</li>
            <li>Jhonatan Arias Quispe — Líder QA, Pruebas &amp; ISO 5055</li>
          </ul>
        </div>
      </div>
    </div>
  );
}
