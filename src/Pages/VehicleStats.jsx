// src/pages/VehicleStats.jsx
// Conteo general del parque de autos del taller: cuántos hay, de qué origen,
// marca, modelo y año. Todo se calcula en el navegador con GET /vehicles/vehicles
// (la misma lista que Autos). Cada barra lleva a Autos con ese filtro aplicado.
import { useEffect, useMemo, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { ArrowLeft, ChevronRight, X, Wrench, CalendarClock, AlertTriangle } from "lucide-react";
import { getVehicles } from "@/api/vehicles";
import { formatVehicleText, normalizeVehicleText } from "@/utils/vehicleText";
import { ORIGINS, brandOrigin, matchesRevision, isOverdue } from "@/utils/vehicleFilters";

const TOP = 10;
const MIN_YEAR = 1950;

// Paleta categórica para el origen (validada con el validador de dataviz:
// pasa separación CVD y visión normal; contraste < 3:1 en 3 tonos, por eso
// la leyenda siempre lleva nombre, conteo y %). "Otros" va en gris.
const ORIGIN_COLORS = {
  japones: "#2a78d6",
  coreano: "#eb6834",
  europeo: "#1baf7a",
  americano: "#eda100",
  chino: "#e87ba4",
  otro: "oklch(0.75 0.01 290)",
};

const nf = (n) => n.toLocaleString("es-PA");
const pct = (n, total) => (total ? `${((n / total) * 100).toFixed(n / total < 0.1 ? 1 : 0).replace(".", ",")} %` : "0 %");

function countBy(list, keyFn) {
  const counts = new Map();
  list.forEach((item) => {
    const key = keyFn(item);
    if (key) counts.set(key, (counts.get(key) || 0) + 1);
  });
  return [...counts.entries()].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]));
}

export default function VehicleStats() {
  const { subdomain } = useParams();
  const navigate = useNavigate();
  const [vehicles, setVehicles] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  // Marca elegida en el ranking: filtra la lista de modelos
  const [brand, setBrand] = useState("");

  const load = async () => {
    try {
      setLoading(true);
      setVehicles((await getVehicles()) || []);
      setError(null);
    } catch {
      setError("No se pudieron cargar los vehículos.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, []);

  const stats = useMemo(() => {
    const total = vehicles.length;
    const brands = countBy(vehicles, (v) => normalizeVehicleText(v.brand));
    const models = countBy(vehicles, (v) => normalizeVehicleText(v.model));
    const clients = new Set(vehicles.map((v) => v.clientId).filter(Boolean)).size;
    const origins = ORIGINS.map((o) => ({
      ...o,
      count: vehicles.filter((v) => brandOrigin(v.brand) === o.value).length,
    })).filter((o) => o.count > 0);

    // Años en tramos de 5 (2015–2019…) para que la distribución se lea de un vistazo
    // Solo años creíbles: hay registros con typos (0, 20, 20017…) que estirarían
    // el gráfico. Esos se cuentan aparte como "sin año válido".
    const maxYear = new Date().getFullYear() + 1; // los modelos del año próximo ya se venden
    const withYear = vehicles.filter((v) => {
      const y = Number(v.year);
      return Number.isInteger(y) && y >= MIN_YEAR && y <= maxYear;
    });
    const years = withYear.map((v) => Number(v.year));
    let decades = [];
    if (years.length) {
      const min = Math.floor(Math.min(...years) / 5) * 5;
      const max = Math.floor(Math.max(...years) / 5) * 5;
      for (let start = min; start <= max; start += 5) {
        decades.push({ start, count: years.filter((y) => y >= start && y < start + 5).length });
      }
      // Los tramos muy antiguos y casi vacíos se agrupan para no estirar el eje
      while (decades.length > 8 && decades[0].count + decades[1].count < total * 0.05) {
        const [a, b] = decades;
        decades = [{ start: a.start, end: b.start + 4, count: a.count + b.count, grouped: true }, ...decades.slice(2)];
      }
    }
    const commonYear = countBy(withYear, (v) => String(v.year))[0];

    return {
      total,
      clients,
      brands,
      models,
      origins,
      decades,
      commonYear,
      withoutYear: total - withYear.length,
      inShop: vehicles.filter((v) => v.pendingServices > 0).length,
      overdue: vehicles.filter((v) => isOverdue(v)).length,
      thisMonth: vehicles.filter((v) => matchesRevision(v, "este-mes")).length,
    };
  }, [vehicles]);

  const models = useMemo(
    () => (brand ? countBy(vehicles.filter((v) => normalizeVehicleText(v.brand) === brand), (v) => normalizeVehicleText(v.model)) : stats.models),
    [vehicles, brand, stats.models]
  );

  const autos = (params) => `/${subdomain}/autos?${new URLSearchParams(params)}`;
  const goBack = () => (window.history.state?.idx > 0 ? navigate(-1) : navigate(`/${subdomain}/autos`));

  return (
    <div className="space-y-5">
      <nav aria-label="Ruta" className="flex items-center gap-1.5 text-sm text-muted-foreground">
        <button onClick={goBack} className="inline-flex items-center gap-1 hover:text-foreground transition-colors">
          <ArrowLeft size={15} /> Autos
        </button>
        <ChevronRight size={14} className="text-muted-foreground/60" />
        <span className="font-semibold text-foreground">Estadísticas</span>
      </nav>

      {loading ? (
        <StatsSkeleton />
      ) : error ? (
        <div className="rounded-2xl border border-border bg-card p-10 text-center space-y-3">
          <p className="text-sm text-muted-foreground">{error}</p>
          <button onClick={load} className="text-sm font-semibold text-brand hover:underline">
            Reintentar
          </button>
        </div>
      ) : stats.total === 0 ? (
        <div className="rounded-2xl border border-dashed border-border bg-card p-10 text-center">
          <p className="font-semibold">Aún no hay vehículos registrados</p>
          <p className="mt-1 text-sm text-muted-foreground">Las estadísticas aparecen al registrar el primer auto.</p>
        </div>
      ) : (
        <>
          {/* Resumen: el total como titular y el estado de hoy como accesos */}
          <section className="animate-enter rounded-2xl border border-border bg-card p-5 sm:p-6">
            <h2 className="flex flex-wrap items-baseline gap-x-3 gap-y-1">
              <span className="font-display text-5xl font-bold leading-none tracking-tight text-foreground tabular-nums sm:text-6xl">
                {nf(stats.total)}
              </span>
              <span className="text-lg font-semibold text-foreground">vehículos en tu taller</span>
            </h2>
            <p className="mt-2 text-sm text-muted-foreground">
              De {nf(stats.clients)} {stats.clients === 1 ? "cliente" : "clientes"} · {nf(stats.brands.length)}{" "}
              {stats.brands.length === 1 ? "marca" : "marcas"} · {nf(stats.models.length)}{" "}
              {stats.models.length === 1 ? "modelo" : "modelos"}
            </p>

            <div className="mt-5 grid gap-2 sm:grid-cols-3">
              <StatusLink
                to={autos({ estado: "pendiente" })}
                Icon={Wrench}
                tone="bg-amber-50 text-amber-900"
                value={stats.inShop}
                label="en el taller ahora"
              />
              <StatusLink
                to={autos({ revision: "este-mes", orden: "revision" })}
                Icon={CalendarClock}
                tone="bg-brand-muted text-brand"
                value={stats.thisMonth}
                label="con revisión este mes"
              />
              <StatusLink
                to={autos({ revision: "vencidas", orden: "revision" })}
                Icon={AlertTriangle}
                tone="bg-rose-50 text-rose-900"
                value={stats.overdue}
                label="con revisión vencida"
              />
            </div>
          </section>

          {/* Origen: parte de un todo → una barra apilada + leyenda con valores */}
          {stats.origins.length > 0 && (
            <section className="animate-enter rounded-2xl border border-border bg-card p-5 sm:p-6" style={{ "--i": 1 }}>
              <h3 className="text-base font-bold">Origen de las marcas</h3>
              <div className="mt-4 flex h-6 gap-0.5 overflow-hidden rounded-md" role="img" aria-label={stats.origins.map((o) => `${o.label}: ${o.count}`).join(", ")}>
                {stats.origins.map((o, i) => (
                  <Link
                    key={o.value}
                    to={autos({ origen: o.value })}
                    title={`${o.label}: ${nf(o.count)} (${pct(o.count, stats.total)})`}
                    className="animate-grow h-full min-w-1 transition-opacity hover:opacity-80"
                    style={{ flexGrow: o.count, background: ORIGIN_COLORS[o.value], "--i": i }}
                    aria-hidden="true"
                    tabIndex={-1}
                  />
                ))}
              </div>
              <ul className="mt-4 grid grid-cols-2 gap-x-6 gap-y-2.5 sm:grid-cols-3 lg:grid-cols-6">
                {stats.origins.map((o) => (
                  <li key={o.value}>
                    <Link to={autos({ origen: o.value })} className="group flex items-start gap-2">
                      <span className="mt-1 h-2.5 w-2.5 shrink-0 rounded-full" style={{ background: ORIGIN_COLORS[o.value] }} aria-hidden="true" />
                      <span className="min-w-0">
                        <span className="block text-sm font-medium group-hover:text-brand group-hover:underline underline-offset-2">{o.label}</span>
                        <span className="block text-sm tabular-nums text-muted-foreground">
                          <span className="font-semibold text-foreground">{nf(o.count)}</span> · {pct(o.count, stats.total)}
                        </span>
                      </span>
                    </Link>
                  </li>
                ))}
              </ul>
            </section>
          )}

          <div className="grid gap-5 lg:grid-cols-2">
            {/* Marcas: magnitud → barras de un solo tono. Clic = ver sus modelos */}
            <section className="animate-enter rounded-2xl border border-border bg-card p-5 sm:p-6" style={{ "--i": 2 }}>
              <h3 className="text-base font-bold">Marcas</h3>
              <p className="mt-0.5 text-sm text-muted-foreground">Toca una marca para ver sus modelos.</p>
              <Ranking
                items={stats.brands}
                total={stats.total}
                selected={brand}
                onSelect={(key) => setBrand((b) => (b === key ? "" : key))}
                restLabel={(n) => `${n} ${n === 1 ? "marca más" : "marcas más"}`}
              />
            </section>

            <section className="animate-enter rounded-2xl border border-border bg-card p-5 sm:p-6" style={{ "--i": 3 }}>
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <h3 className="text-base font-bold">
                    Modelos{brand && <span className="text-brand"> de {formatVehicleText(brand)}</span>}
                  </h3>
                  <p className="mt-0.5 text-sm text-muted-foreground">
                    {brand ? (
                      <Link to={autos({ marca: brand })} className="hover:text-brand hover:underline underline-offset-2">
                        Ver los {nf(models.reduce((s, [, n]) => s + n, 0))} autos en la lista
                      </Link>
                    ) : (
                      "Los más frecuentes en el taller."
                    )}
                  </p>
                </div>
                {brand && (
                  <button
                    onClick={() => setBrand("")}
                    className="pressable inline-flex h-8 shrink-0 items-center gap-1 rounded-full bg-brand-muted px-3 text-xs font-semibold text-brand hover:bg-brand/10"
                  >
                    {formatVehicleText(brand)} <X size={12} />
                  </button>
                )}
              </div>
              <Ranking
                key={brand || "all"}
                items={models}
                total={models.reduce((s, [, n]) => s + n, 0)}
                linkTo={(key) => autos(brand ? { marca: brand, modelo: key } : { modelo: key })}
                restLabel={(n) => `${n} ${n === 1 ? "modelo más" : "modelos más"}`}
              />
            </section>
          </div>

          {/* Años: categorías ordenadas → columnas de un solo tono */}
          {stats.decades.length > 0 && (
            <section className="animate-enter rounded-2xl border border-border bg-card p-5 sm:p-6" style={{ "--i": 4 }}>
              <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
                <h3 className="text-base font-bold">Año de fabricación</h3>
                {stats.commonYear && (
                  <p className="text-sm text-muted-foreground">
                    El más común es <span className="font-semibold text-foreground">{stats.commonYear[0]}</span> ({nf(stats.commonYear[1])}{" "}
                    {stats.commonYear[1] === 1 ? "auto" : "autos"})
                    {stats.withoutYear > 0 && (
                      <span title="Autos sin año registrado o con un año imposible (p. ej. 0 o 20017)">
                        {" "}
                        · {nf(stats.withoutYear)} sin año válido
                      </span>
                    )}
                  </p>
                )}
              </div>
              <YearColumns decades={stats.decades} total={stats.total} />
            </section>
          )}
        </>
      )}
    </div>
  );
}

function StatusLink({ to, Icon, tone, value, label }) {
  return (
    <Link to={to} className={`pressable group flex items-center gap-3 rounded-xl px-4 py-3 ${tone} hover:brightness-[0.98]`}>
      <Icon size={18} aria-hidden="true" className="shrink-0" />
      <span className="min-w-0 text-sm">
        <span className="font-display text-2xl font-bold tabular-nums">{nf(value)}</span> {label}
      </span>
      <ChevronRight size={16} className="ml-auto shrink-0 opacity-60 transition-transform group-hover:translate-x-0.5" />
    </Link>
  );
}

// Ranking en barras horizontales (un tono, extremo redondeado de 4px, base recta).
// Muestra los TOP primeros; el resto se puede desplegar.
function Ranking({ items, total, selected, onSelect, linkTo, restLabel }) {
  const [expanded, setExpanded] = useState(false);
  const shown = expanded ? items : items.slice(0, TOP);
  const rest = items.length - TOP;
  const max = items[0]?.[1] || 1;

  if (!items.length) return <p className="mt-4 text-sm text-muted-foreground">Sin datos.</p>;

  return (
    <>
      <ol className="mt-4 space-y-0.5">
        {shown.map(([key, count], i) => {
          const isSelected = selected === key;
          const dim = selected && !isSelected;
          const content = (
            <>
              <span className={`truncate text-sm ${isSelected ? "font-bold text-brand" : "font-medium text-foreground"}`}>
                {formatVehicleText(key)}
              </span>
              <span className="flex h-2.5 items-center" aria-hidden="true">
                <span
                  className={`animate-grow block h-full rounded-r-[4px] transition-colors duration-200 ${dim ? "bg-brand/25" : "bg-brand"}`}
                  style={{ width: `${Math.max((count / max) * 100, 2)}%`, "--i": Math.min(i, 10) }}
                />
              </span>
              <span className="text-right text-sm tabular-nums">
                <span className="font-semibold text-foreground">{nf(count)}</span>
                <span className="ml-1.5 text-xs text-muted-foreground">{pct(count, total)}</span>
              </span>
            </>
          );
          const rowClass =
            "grid w-full grid-cols-[minmax(0,7.5rem)_minmax(0,1fr)_5.5rem] items-center gap-3 rounded-lg px-2 py-1.5 text-left transition-colors hover:bg-muted/60";
          const title = `${formatVehicleText(key)}: ${nf(count)} (${pct(count, total)})`;
          return (
            <li key={key}>
              {onSelect ? (
                <button type="button" onClick={() => onSelect(key)} aria-pressed={isSelected} title={title} className={rowClass}>
                  {content}
                </button>
              ) : (
                <Link to={linkTo(key)} title={title} className={rowClass}>
                  {content}
                </Link>
              )}
            </li>
          );
        })}
      </ol>
      {rest > 0 && (
        <button
          onClick={() => setExpanded((e) => !e)}
          className="mt-2 px-2 text-sm font-semibold text-brand hover:underline underline-offset-2"
        >
          {expanded ? "Ver menos" : `Ver ${restLabel(rest)}`}
        </button>
      )}
    </>
  );
}

// Columnas por tramo de 5 años: valor sobre la columna, etiqueta debajo.
function YearColumns({ decades, total }) {
  const max = Math.max(...decades.map((d) => d.count), 1);
  return (
    <div className="mt-5">
      <div className="flex h-44 items-end gap-2 border-b border-border sm:gap-3">
        {decades.map((d, i) => (
          <div
            key={d.start}
            className="group flex h-full min-w-0 flex-1 flex-col items-center justify-end"
            title={`${label(d)}: ${nf(d.count)} (${pct(d.count, total)})`}
          >
            <span className="mb-1 text-xs font-semibold tabular-nums text-foreground">{d.count > 0 ? nf(d.count) : ""}</span>
            <span
              className="animate-grow-y block w-full max-w-6 rounded-t-[4px] bg-brand transition-opacity group-hover:opacity-80"
              style={{ height: `${(d.count / max) * 100}%`, minHeight: d.count ? 2 : 0, "--i": i }}
            />
          </div>
        ))}
      </div>
      <div className="mt-2 flex gap-2 sm:gap-3">
        {decades.map((d) => (
          <span key={d.start} className="min-w-0 flex-1 text-center text-xs tabular-nums text-muted-foreground">
            {label(d, true)}
          </span>
        ))}
      </div>
    </div>
  );
}

// "2015–19"; en móvil basta el inicio del tramo
const label = (d, short = false) => {
  const end = d.end ?? d.start + 4;
  if (short) return d.grouped ? `<${end + 1}` : `${d.start}`;
  return d.grouped ? `Antes de ${end + 1}` : `${d.start}–${end}`;
};

function StatsSkeleton() {
  const bar = "rounded bg-muted animate-pulse";
  return (
    <div className="space-y-5" aria-busy="true" aria-label="Cargando">
      <div className="rounded-2xl border border-border bg-card p-6 space-y-4">
        <div className={`${bar} h-12 w-64`} />
        <div className={`${bar} h-4 w-80 max-w-full`} />
        <div className="grid gap-2 sm:grid-cols-3">
          {[0, 1, 2].map((i) => (
            <div key={i} className="h-14 rounded-xl bg-muted animate-pulse" />
          ))}
        </div>
      </div>
      <div className="h-36 rounded-2xl border border-border bg-card p-6">
        <div className={`${bar} h-6 w-full`} />
      </div>
      <div className="grid gap-5 lg:grid-cols-2">
        {[0, 1].map((i) => (
          <div key={i} className="rounded-2xl border border-border bg-card p-6 space-y-3">
            {Array.from({ length: 6 }).map((_, j) => (
              <div key={j} className={`${bar} h-4`} style={{ width: `${90 - j * 12}%` }} />
            ))}
          </div>
        ))}
      </div>
    </div>
  );
}
