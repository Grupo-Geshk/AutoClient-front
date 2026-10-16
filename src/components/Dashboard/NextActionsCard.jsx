import { useNavigate, useParams } from "react-router-dom";
import { UserPlus, Car, FileText, ChevronRight } from "lucide-react";

const OVERDUE_DAYS = 7; // mismo umbral que la métrica "Atrasados"

export default function NextActionsCard({ nextActions }) {
  const navigate = useNavigate();
  const { subdomain } = useParams();
  const go = (path) => navigate(`/${subdomain}/${path}`);

  if (!nextActions || nextActions.length === 0) {
    const quick = [
      {
        label: "Nuevo cliente",
        hint: "Registrar un cliente",
        Icon: UserPlus,
        path: "clientes?nuevo=1",
      },
      {
        label: "Nuevo vehículo",
        hint: "Asignarlo a un cliente",
        Icon: Car,
        path: "autos?nuevo=1",
      },
      {
        label: "Facturas",
        hint: "Ver y emitir facturas",
        Icon: FileText,
        path: "facturas",
      },
    ];
    return (
      <div className="h-full rounded-2xl border border-border bg-card p-5 sm:p-6">
        <h3 className="mb-1 text-lg font-bold text-foreground">
          Acciones rápidas
        </h3>
        <p className="mb-4 text-sm text-muted-foreground">
          No hay servicios pendientes por atender.
        </p>
        <div className="grid gap-2">
          {quick.map((item, i) => {
            const { label, hint, Icon, path } = item;
            return (
              <button
                key={path}
                onClick={() => go(path)}
                className="pressable group flex items-center gap-3 rounded-xl border border-border px-4 py-3 text-left hover:border-brand/30 hover:bg-brand-muted/50"
              >
                <span
                  className={`grid h-10 w-10 shrink-0 place-items-center rounded-lg ${
                    i === 0
                      ? "bg-brand text-brand-foreground"
                      : "bg-brand-muted text-brand"
                  }`}
                >
                  <Icon size={18} />
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block text-sm font-semibold text-foreground">
                    {label}
                  </span>
                  <span className="block text-xs text-muted-foreground">
                    {hint}
                  </span>
                </span>
                <ChevronRight
                  size={16}
                  className="text-muted-foreground transition-transform duration-200 group-hover:translate-x-0.5"
                />
              </button>
            );
          })}
        </div>
      </div>
    );
  }

  return (
    <div className="h-full rounded-2xl border border-border bg-card p-5 sm:p-6">
      <div className="mb-4 flex items-baseline justify-between gap-3">
        <h3 className="text-lg font-bold text-foreground">Por atender</h3>
        <button
          onClick={() => go("servicios?estado=pending")}
          className="text-sm font-medium text-brand hover:underline underline-offset-4"
        >
          Ver pendientes
        </button>
      </div>

      <ul className="divide-y divide-border">
        {nextActions.map((action) => {
          const overdue = action.daysOpen > OVERDUE_DAYS;
          return (
            <li key={action.serviceId}>
              <button
                onClick={() =>
                  go(
                    `servicios?estado=pending&buscar=${encodeURIComponent(action.plateNumber || "")}`,
                  )
                }
                className="group -mx-2 flex w-[calc(100%+1rem)] items-center gap-3 rounded-lg px-2 py-3 text-left transition-colors duration-150 hover:bg-muted/60"
              >
                <span className="shrink-0 rounded-md border border-border bg-muted px-2 py-0.5 font-display text-sm font-bold tracking-wider">
                  {action.plateNumber}
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-sm font-semibold text-foreground">
                    {action.serviceName}
                  </span>
                  <span className="block truncate text-xs text-muted-foreground">
                    {action.clientName}
                  </span>
                </span>
                <span className="shrink-0 text-right">
                  <span
                    className={`block text-xs font-semibold tabular-nums ${
                      overdue ? "text-destructive" : "text-muted-foreground"
                    }`}
                  >
                    {action.daysOpen} {action.daysOpen === 1 ? "día" : "días"}
                  </span>
                  <span
                    className={`mt-0.5 inline-flex rounded-full px-2 py-0.5 text-xs font-semibold ring-1 ${
                      action.status === "En progreso"
                        ? "bg-brand-muted text-brand ring-brand/20"
                        : "bg-amber-50 text-amber-800 ring-amber-600/20"
                    }`}
                  >
                    {action.status}
                  </span>
                </span>
              </button>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
