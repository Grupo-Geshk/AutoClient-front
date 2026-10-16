import { useNavigate, useParams } from "react-router-dom";
import { AlertTriangle, ArrowUpRight } from "lucide-react";

function Metric({ label, children, hint, tone = "default" }) {
  const danger = tone === "danger";
  return (
    <>
      <span
        className={`flex items-center gap-1.5 text-sm font-medium ${
          danger ? "text-destructive" : "text-muted-foreground"
        }`}
      >
        {danger && <AlertTriangle size={14} />}
        {label}
      </span>
      <div className={`mt-2 flex items-baseline gap-1.5 ${danger ? "text-destructive" : "text-foreground"}`}>
        {children}
      </div>
      {hint && <p className={`mt-1 text-xs ${danger ? "text-destructive/80" : "text-muted-foreground"}`}>{hint}</p>}
    </>
  );
}

const NUM = "font-display text-3xl font-bold tabular-nums tracking-tight";

export default function SecondaryMetrics({ summary }) {
  const navigate = useNavigate();
  const { subdomain } = useParams();

  const averageTicketValue = summary?.averageTicketValue ?? 0;
  const averageDaysToComplete = summary?.averageDaysToComplete ?? 0;
  const overdueCount = summary?.overdueCount ?? 0;
  const topWorkerName = summary?.topWorkerName;
  const topWorkerServiceCount = summary?.topWorkerServiceCount ?? 0;

  const hasOverdue = overdueCount > 0;
  const card = "rounded-xl border border-border bg-card p-5";

  return (
    <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
      <div className={card}>
        <Metric label="Ticket promedio" hint="De servicios completados">
          <span className={NUM}>
            {averageTicketValue.toLocaleString("es-PA", { style: "currency", currency: "USD", maximumFractionDigits: 0 })}
          </span>
        </Metric>
      </div>

      <div className={card}>
        <Metric label="Tiempo de cierre" hint="Promedio de entrada a entrega">
          <span className={NUM}>{averageDaysToComplete.toFixed(1)}</span>
          <span className="text-sm text-muted-foreground">{averageDaysToComplete === 1 ? "día" : "días"}</span>
        </Metric>
      </div>

      {/* Atrasados: única métrica accionable, lleva a los pendientes */}
      <button
        onClick={() => navigate(`/${subdomain}/servicios?estado=pending`)}
        className={`lift pressable group relative text-left ${card} ${
          hasOverdue ? "border-destructive/30 bg-destructive/5 hover:border-destructive/50" : "hover:border-brand/30"
        }`}
        title="Ver servicios pendientes"
      >
        <ArrowUpRight
          size={16}
          className="absolute right-4 top-4 text-muted-foreground transition-transform duration-200 group-hover:-translate-y-0.5 group-hover:translate-x-0.5"
        />
        <Metric
          label="Atrasados"
          tone={hasOverdue ? "danger" : "default"}
          hint={hasOverdue ? "Pendientes con más de 7 días" : "Ninguno con más de 7 días"}
        >
          <span className={NUM}>{overdueCount}</span>
        </Metric>
      </button>

      <div className={card}>
        <Metric
          label="Más servicios completados"
          hint={
            topWorkerName
              ? `${topWorkerServiceCount} ${topWorkerServiceCount === 1 ? "servicio" : "servicios"}`
              : "Aún sin servicios completados"
          }
        >
          <span className="font-display text-xl font-bold leading-tight truncate">{topWorkerName || "Sin datos"}</span>
        </Metric>
      </div>
    </div>
  );
}
