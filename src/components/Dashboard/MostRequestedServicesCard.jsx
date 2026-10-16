// Ranking de tipos de servicio. Antes era un pastel con 7 colores ajenos a la
// paleta: para comparar cantidades entre categorías se leen mejor barras
// ordenadas, y funcionan igual en móvil.
export default function MostRequestedServicesCard({ topServices = [] }) {
  const rows = (topServices || [])
    .map((s) => ({ name: s.serviceType || "Sin tipo", count: Number(s.count) || 0 }))
    .sort((a, b) => b.count - a.count);

  const total = rows.reduce((acc, r) => acc + r.count, 0);
  const max = rows[0]?.count || 1;

  return (
    <div className="h-full rounded-2xl border border-border bg-card p-5 sm:p-6">
      <div className="mb-5 flex items-baseline justify-between gap-3">
        <h3 className="text-lg font-bold text-foreground">Servicios más solicitados</h3>
        {total > 0 && (
          <span className="text-sm text-muted-foreground tabular-nums">
            {total} {total === 1 ? "servicio" : "servicios"}
          </span>
        )}
      </div>

      {rows.length === 0 ? (
        <p className="py-12 text-center text-sm text-muted-foreground">Sin servicios en este período.</p>
      ) : (
        <ol className="space-y-4">
          {rows.map((r, i) => {
            const pct = total ? Math.round((r.count / total) * 100) : 0;
            return (
              <li key={r.name}>
                <div className="mb-1.5 flex items-baseline justify-between gap-3 text-sm">
                  <span className={`truncate ${i === 0 ? "font-semibold text-foreground" : "text-foreground/80"}`}>
                    {r.name}
                  </span>
                  <span className="shrink-0 tabular-nums text-muted-foreground">
                    <span className="font-semibold text-foreground">{r.count}</span> · {pct}%
                  </span>
                </div>
                <div className="h-2 rounded-full bg-muted/70">
                  <div
                    className={`animate-grow h-full rounded-full ${i === 0 ? "bg-brand" : "bg-brand/45"}`}
                    style={{ width: `${Math.max((r.count / max) * 100, 2)}%`, "--i": i }}
                  />
                </div>
              </li>
            );
          })}
        </ol>
      )}
    </div>
  );
}
