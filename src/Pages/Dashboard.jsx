import { useEffect, useMemo, useState } from "react";
import { useSearchParams } from "react-router-dom";
import DashboardHeader from "../components/Dashboard/DashboardHeader";
import PrimarySummaryCards from "../components/Dashboard/PrimarySummaryCards";
import SecondaryMetrics from "../components/Dashboard/SecondaryMetrics";
import MostRequestedServicesCard from "../components/Dashboard/MostRequestedServicesCard";
import NextActionsCard from "../components/Dashboard/NextActionsCard";
import DashboardSkeleton from "../components/Dashboard/DashboardSkeleton";
import { getSummary } from "../api/dashboard";
import { rangeFromParams } from "../components/Dashboard/dashboardRange";

export default function Dashboard() {
  // Filtros en la URL: ?periodo=&desde=&hasta=&mecanico=
  const [params, setParams] = useSearchParams();
  const paramsKey = params.toString();
  // eslint-disable-next-line react-hooks/exhaustive-deps
  const range = useMemo(() => rangeFromParams(params), [paramsKey]);
  const workerId = params.get("mecanico") || null;
  const startMs = range.start.getTime();
  const endMs = range.end.getTime();
  const [summary, setSummary] = useState(null);
  const [prevSummary, setPrevSummary] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  useEffect(() => {
    const s = new Date(startMs);
    const e = new Date(endMs);
    const fromUTC = new Date(
      Date.UTC(s.getFullYear(), s.getMonth(), s.getDate(), 0, 0, 0, 0),
    );
    const toUTC = new Date(
      Date.UTC(e.getFullYear(), e.getMonth(), e.getDate(), 23, 59, 59, 999),
    );

    // Período anterior: misma duración, inmediatamente antes del rango actual.
    // Si el rango se extiende al futuro (ej. "este mes" a mitad de mes), se
    // compara solo la porción transcurrida contra la misma porción del
    // período anterior — comparar contra el período completo sería engañoso.
    // Con el histórico completo no hay período anterior contra qué comparar.
    const isAllTime = range.granularity === "all";
    const nowMs = Date.now();
    const effectiveToMs = Math.min(toUTC.getTime(), nowMs);
    const periodMs = Math.max(effectiveToMs - fromUTC.getTime(), 0);
    const prevToUTC = new Date(fromUTC.getTime() - 1);
    const prevFromUTC = new Date(prevToUTC.getTime() - periodMs);

    let alive = true;
    (async () => {
      try {
        setLoading(true);
        setError(null);
        const [current, previous] = await Promise.all([
          getSummary(fromUTC.toISOString(), toUTC.toISOString(), workerId),
          // La comparativa es opcional: si falla, no bloquea el dashboard
          isAllTime
            ? Promise.resolve(null)
            : getSummary(
                prevFromUTC.toISOString(),
                prevToUTC.toISOString(),
                workerId,
              ).catch(() => null),
        ]);
        if (!alive) return;
        setSummary(current.data);
        setPrevSummary(previous?.data ?? null);
      } catch (err) {
        console.error("Dashboard error:", err);
        if (alive) {
          setError(err.response?.data?.message || "Error al cargar el resumen");
        }
      } finally {
        if (alive) setLoading(false);
      }
    })();

    return () => {
      alive = false;
    };
  }, [startMs, endMs, workerId, range.granularity]);

  // Check if all key metrics are zero
  const hasActivity =
    summary &&
    (summary.completedCount > 0 ||
      summary.pendingCount > 0 ||
      summary.totalRevenue > 0);

  // Calculate workload percentage: completed / (completed + pending) * 100
  const workloadPercentage = summary
    ? summary.completedCount + summary.pendingCount > 0
      ? (summary.completedCount /
          (summary.completedCount + summary.pendingCount)) *
        100
      : 0
    : 0;

  // Skeleton solo en la primera carga; en cambios de rango se conservan los
  // datos anteriores atenuados (stale-while-revalidate)
  const firstLoad = loading && !summary;

  return (
    <div>
      {/* Header Section - Context */}
      <DashboardHeader range={range} params={params} setParams={setParams} />

      {/* Main Content */}
      <div className="mt-6">
        {firstLoad ? (
          <DashboardSkeleton />
        ) : error && !summary ? (
          <div className="rounded-2xl border border-destructive/30 bg-destructive/5 p-6 text-center">
            <p className="text-destructive">{error}</p>
          </div>
        ) : (
          <div
            className={`space-y-8 transition-opacity duration-200 ${
              loading ? "opacity-50 pointer-events-none" : ""
            }`}
          >
            {error && (
              <div className="rounded-2xl border border-destructive/30 bg-destructive/5 p-4 text-center">
                <p className="text-sm text-destructive">{error}</p>
              </div>
            )}

            {!hasActivity ? (
              <>
                {/* Sin actividad: mensaje + acciones rápidas siempre visibles */}
                <div className="rounded-2xl border border-border bg-card p-12 text-center">
                  <h3 className="text-lg font-medium text-foreground mb-2">
                    Sin actividad en el rango seleccionado
                  </h3>
                  <p className="text-sm text-muted-foreground">
                    No se encontraron servicios ni ingresos en este período
                  </p>
                </div>
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
                  <section className="animate-enter" style={{ "--i": 1 }}>
                    <NextActionsCard nextActions={summary?.nextActions} />
                  </section>
                </div>
              </>
            ) : (
              <>
                {/* PRIMARY SUMMARY - Most Important Business Information */}
                <section className="animate-enter" style={{ "--i": 2 }}>
                  <PrimarySummaryCards
                    summary={summary}
                    prevSummary={prevSummary}
                    workloadPercentage={workloadPercentage}
                  />
                </section>

                {/* SECONDARY METRICS - Supporting Context */}
                <section className="animate-enter" style={{ "--i": 3 }}>
                  <SecondaryMetrics summary={summary} />
                </section>

                {/* VISUALIZATION & OPERATIONAL DATA */}
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
                  {/* Distribution Analysis Visualization */}
                  <section className="animate-enter" style={{ "--i": 4 }}>
                    <MostRequestedServicesCard
                      topServices={summary.topServices}
                    />
                  </section>

                  {/* Immediate Actions - Operational Focus */}
                  <section className="animate-enter" style={{ "--i": 5 }}>
                    <NextActionsCard nextActions={summary.nextActions} />
                  </section>
                </div>
              </>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
