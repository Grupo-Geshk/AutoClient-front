import { TrendingUp, TrendingDown, Gauge } from "lucide-react";
import { useNavigate, useParams } from "react-router-dom";

function RevenueTrend({ current, previous }) {
  // Sin datos del período anterior: no hay nada que comparar
  if (previous == null) return null;

  if (previous === 0) {
    if (current === 0) return null;
    return (
      <span className="inline-flex items-center gap-1 rounded-full bg-white/10 px-2.5 py-1 text-xs font-medium text-white/70">
        Sin ingresos en el período anterior
      </span>
    );
  }

  const pct = ((current - previous) / previous) * 100;
  const up = pct >= 0;
  const Icon = up ? TrendingUp : TrendingDown;

  return (
    <span
      className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-xs font-semibold ${
        up ? "bg-emerald-500/20 text-emerald-300" : "bg-destructive/30 text-white"
      }`}
    >
      <Icon size={13} />
      {up ? "+" : ""}
      {pct.toFixed(1)}% vs período anterior
    </span>
  );
}

export default function PrimarySummaryCards({
  summary,
  prevSummary,
  workloadPercentage,
}) {
  const navigate = useNavigate();
  const { subdomain } = useParams();

  const totalRevenue = summary?.totalRevenue ?? 0;
  const pendingCount = summary?.pendingCount ?? 0;
  const completedCount = summary?.completedCount ?? 0;
  const inProgressCount = summary?.inProgressCount ?? 0;
  const prevRevenue = prevSummary?.totalRevenue ?? null;

  const goToServices = (estado) =>
    navigate(`/${subdomain}/servicios${estado ? `?estado=${estado}` : ""}`);

  return (
    <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
      {/* Ingresos - tarjeta principal en tinta de marca */}
      <div className="relative overflow-hidden rounded-2xl blueprint-surface text-white p-6 sm:p-8 shadow-md">
        <div className="absolute top-0 left-0 right-0 h-1 bg-signal" />
        <div className="space-y-2">
          <div className="flex items-center gap-2">
            <TrendingUp size={15} className="text-signal" />
            <h3 className="font-sans text-sm font-medium text-white/70">Ingresos totales</h3>
          </div>
          <div className="font-display text-4xl sm:text-5xl font-bold tabular-nums tracking-tight">
            {totalRevenue.toLocaleString("es-PA", {
              style: "currency",
              currency: "USD",
              minimumFractionDigits: 2,
            })}
          </div>
          <div className="flex items-center gap-3 flex-wrap">
            <p className="text-sm text-white/50">En el período seleccionado</p>
            <RevenueTrend current={totalRevenue} previous={prevRevenue} />
          </div>
        </div>
      </div>

      {/* Carga operativa */}
      <div className="rounded-2xl border border-border bg-card p-6 sm:p-8 shadow-sm">
        <div className="space-y-3">
          <div className="flex items-center gap-2">
            <Gauge size={15} className="text-brand" />
            <h3 className="font-sans text-sm font-medium text-muted-foreground">Carga operativa</h3>
          </div>
          <div className="flex flex-wrap items-baseline gap-x-6 gap-y-2">
            <div className="font-display text-4xl sm:text-5xl font-bold text-brand tabular-nums tracking-tight">
              {workloadPercentage.toFixed(1)}%
            </div>
            <div className="text-sm text-muted-foreground space-y-1">
              <button
                onClick={() => goToServices("completed")}
                className="pressable -mx-1.5 flex items-center gap-2 rounded-md px-1.5 py-1 hover:bg-muted hover:text-foreground"
                title="Ver servicios completados"
              >
                <span className="w-2 h-2 rounded-full bg-emerald-500"></span>
                <span>
                  {completedCount} completado{completedCount !== 1 ? "s" : ""}
                </span>
              </button>
              <button
                onClick={() => goToServices("pending")}
                className="pressable -mx-1.5 flex items-center gap-2 rounded-md px-1.5 py-1 hover:bg-muted hover:text-foreground"
                title="Ver servicios pendientes"
              >
                <span className="w-2 h-2 rounded-full bg-signal"></span>
                <span>
                  {pendingCount} pendiente{pendingCount !== 1 ? "s" : ""}
                </span>
              </button>
              {inProgressCount > 0 && (
                <button
                  onClick={() => goToServices("pending")}
                  className="pressable -mx-1.5 flex items-center gap-2 rounded-md px-1.5 py-1 hover:bg-muted hover:text-foreground"
                  title="Ver servicios en progreso"
                >
                  <span className="w-2 h-2 rounded-full bg-brand"></span>
                  <span>{inProgressCount} en progreso</span>
                </button>
              )}
            </div>
          </div>
          {/* Barra de progreso: crece al montar y se ajusta con transform al cambiar de rango */}
          <div className="h-2 rounded-full bg-muted overflow-hidden">
            <div
              className="animate-grow h-full w-full origin-left rounded-full bg-brand transition-transform duration-500 ease-[var(--ease-out)]"
              style={{ transform: `scaleX(${Math.min(workloadPercentage, 100) / 100})` }}
            />
          </div>
          <p className="text-sm text-muted-foreground">
            Porcentaje de servicios completados
          </p>
        </div>
      </div>
    </div>
  );
}
