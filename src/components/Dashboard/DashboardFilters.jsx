import { useEffect, useState } from "react";
import { CalendarRange, UserRound, X } from "lucide-react";
import { getAllWorkers } from "@/api/worker";
import { PERIODS, DEFAULT_PERIOD, toYmd } from "./dashboardRange";

// Reemplaza al antiguo DateRangeControls (presets + granularidad + calendario,
// tres controles para lo mismo). Todo el estado vive en la URL.
export default function DashboardFilters({ params, setParams, range, onWorkers }) {
  const [workers, setWorkers] = useState([]);

  useEffect(() => {
    getAllWorkers()
      .then((list) => {
        const arr = Array.isArray(list) ? list : [];
        setWorkers(arr);
        onWorkers?.(arr);
      })
      .catch(() => setWorkers([]));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const periodo = params.get("periodo") || DEFAULT_PERIOD;
  const mecanico = params.get("mecanico") || "";
  const custom = range.key === "personalizado";

  const update = (changes) => {
    const next = new URLSearchParams(params);
    Object.entries(changes).forEach(([k, v]) => (v ? next.set(k, v) : next.delete(k)));
    setParams(next, { replace: true });
  };

  const pickPeriod = (key) =>
    update({ periodo: key === DEFAULT_PERIOD ? null : key, desde: null, hasta: null });

  // Al pasar a personalizado se precarga el rango que se está viendo
  const pickCustom = () =>
    update({
      periodo: "personalizado",
      desde: toYmd(range.start.getFullYear() < 2001 ? new Date() : range.start),
      hasta: toYmd(range.end),
    });

  const hasFilters = periodo !== DEFAULT_PERIOD || !!mecanico;
  const chip = (active) =>
    `pressable shrink-0 inline-flex items-center gap-1.5 h-9 rounded-full border px-3.5 text-sm font-semibold ${
      active
        ? "border-brand bg-brand text-brand-foreground"
        : "border-border bg-card text-muted-foreground hover:border-brand/40 hover:text-foreground"
    }`;
  const field =
    "h-10 rounded-lg border border-border bg-card px-3 text-sm focus:outline-none focus:ring-2 focus:ring-brand/30";

  return (
    <div className="space-y-3">
      {/* Período: chips con scroll horizontal en móvil */}
      <div
        role="radiogroup"
        aria-label="Período"
        className="-mx-4 flex gap-2 overflow-x-auto px-4 pb-1 sm:mx-0 sm:flex-wrap sm:px-0 sm:pb-0 [scrollbar-width:none]"
      >
        {PERIODS.map((p) => (
          <button key={p.key} role="radio" aria-checked={periodo === p.key} onClick={() => pickPeriod(p.key)} className={chip(periodo === p.key)}>
            {p.label}
          </button>
        ))}
        <button role="radio" aria-checked={custom} onClick={pickCustom} className={chip(custom)}>
          <CalendarRange size={15} /> Personalizado
        </button>
      </div>

      <div className="flex flex-col gap-2 sm:flex-row sm:flex-wrap sm:items-center">
        {custom && (
          <div className="animate-fade flex items-center gap-2">
            <label className="flex flex-1 items-center gap-2 text-sm text-muted-foreground">
              <span className="w-12 sm:w-auto">Desde</span>
              <input
                type="date"
                className={`${field} flex-1`}
                value={params.get("desde") || ""}
                max={params.get("hasta") || undefined}
                onChange={(e) => e.target.value && update({ desde: e.target.value })}
              />
            </label>
            <label className="flex flex-1 items-center gap-2 text-sm text-muted-foreground">
              <span className="sm:w-auto">Hasta</span>
              <input
                type="date"
                className={`${field} flex-1`}
                value={params.get("hasta") || ""}
                min={params.get("desde") || undefined}
                onChange={(e) => e.target.value && update({ hasta: e.target.value })}
              />
            </label>
          </div>
        )}

        <label className="relative flex items-center sm:w-64">
          <UserRound size={16} className="pointer-events-none absolute left-3 text-muted-foreground" />
          <select
            aria-label="Mecánico"
            value={mecanico}
            onChange={(e) => update({ mecanico: e.target.value || null })}
            className={`${field} w-full pl-9 ${mecanico ? "border-brand/50 text-brand font-semibold" : ""}`}
          >
            <option value="">Todos los mecánicos</option>
            {workers.map((w) => (
              <option key={w.id} value={w.id}>
                {w.name}
              </option>
            ))}
          </select>
        </label>

        {hasFilters && (
          <button
            onClick={() => setParams(new URLSearchParams(), { replace: true })}
            className="animate-fade inline-flex items-center gap-1 self-start rounded-md px-2 py-1.5 text-sm font-medium text-muted-foreground hover:bg-muted hover:text-foreground sm:self-auto"
          >
            <X size={14} /> Limpiar filtros
          </button>
        )}
      </div>
    </div>
  );
}
