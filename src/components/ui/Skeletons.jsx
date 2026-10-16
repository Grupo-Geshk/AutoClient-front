// Esqueletos de carga con la forma del contenido final (en vez de un spinner
// con "Cargando…"): la pantalla no salta al llegar los datos y la espera se
// percibe más corta.

const bar = "rounded bg-muted animate-pulse";

/** Rejilla de tarjetas de vehículo (Autos). */
export function CardGridSkeleton({ count = 8 }) {
  return (
    <div className="grid gap-4 grid-cols-[repeat(auto-fill,minmax(260px,1fr))]" aria-busy="true" aria-label="Cargando">
      {Array.from({ length: count }).map((_, i) => (
        <div key={i} className="overflow-hidden rounded-2xl border border-border bg-card">
          <div className="h-40 bg-muted animate-pulse" />
          <div className="space-y-2.5 p-4">
            <div className={`${bar} h-6 w-24`} />
            <div className={`${bar} h-4 w-40`} />
            <div className={`${bar} h-3 w-32`} />
            <div className={`${bar} h-3 w-28`} />
          </div>
        </div>
      ))}
    </div>
  );
}

/** Filas de la vista Lista (Autos, Clientes, Servicios). */
export function ListSkeleton({ rows = 8 }) {
  return (
    <div className="divide-y divide-border overflow-hidden rounded-2xl border border-border bg-card" aria-busy="true" aria-label="Cargando">
      {Array.from({ length: rows }).map((_, i) => (
        <div key={i} className="flex items-center gap-3 px-4 py-3">
          <div className="h-10 w-10 shrink-0 rounded-lg bg-muted animate-pulse" />
          <div className="flex-1 space-y-2">
            <div className={`${bar} h-4 w-40`} />
            <div className={`${bar} h-3 w-56 max-w-full`} />
          </div>
          <div className={`${bar} hidden h-4 w-24 sm:block`} />
        </div>
      ))}
    </div>
  );
}

/** Tabla (Facturas, Cotizaciones). */
export function TableSkeleton({ rows = 6, cols = 5 }) {
  return (
    <div className="overflow-hidden rounded-2xl border border-border bg-card" aria-busy="true" aria-label="Cargando">
      <div className="flex gap-6 border-b border-border bg-muted/40 px-4 py-3">
        {Array.from({ length: cols }).map((_, i) => (
          <div key={i} className={`${bar} h-3 flex-1`} />
        ))}
      </div>
      <div className="divide-y divide-border">
        {Array.from({ length: rows }).map((_, r) => (
          <div key={r} className="flex gap-6 px-4 py-4">
            {Array.from({ length: cols }).map((_, c) => (
              <div key={c} className={`${bar} h-4 flex-1`} style={{ maxWidth: c === 0 ? "6rem" : undefined }} />
            ))}
          </div>
        ))}
      </div>
    </div>
  );
}

/** Ficha con columna lateral + contenido (vehículo, cliente). */
export function DetailSkeleton() {
  return (
    <div className="space-y-5" aria-busy="true" aria-label="Cargando">
      <div className={`${bar} h-4 w-40`} />
      <div className="rounded-2xl border border-border bg-card p-5 sm:p-6">
        <div className="flex items-center gap-4">
          <div className="h-16 w-16 shrink-0 rounded-2xl bg-muted animate-pulse" />
          <div className="flex-1 space-y-2">
            <div className={`${bar} h-6 w-56`} />
            <div className={`${bar} h-4 w-36`} />
          </div>
        </div>
        <div className="mt-5 grid grid-cols-2 gap-4 sm:grid-cols-4">
          {Array.from({ length: 4 }).map((_, i) => (
            <div key={i} className="space-y-2">
              <div className={`${bar} h-3 w-20`} />
              <div className={`${bar} h-6 w-24`} />
            </div>
          ))}
        </div>
      </div>
      <div className="space-y-3">
        {Array.from({ length: 3 }).map((_, i) => (
          <div key={i} className="h-24 rounded-2xl border border-border bg-card animate-pulse" />
        ))}
      </div>
    </div>
  );
}
