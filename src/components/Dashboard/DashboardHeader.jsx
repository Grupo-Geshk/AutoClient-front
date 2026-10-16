import { useState } from "react";
import DashboardFilters from "./DashboardFilters";
import { formatHuman } from "./dashboardRange";

export default function DashboardHeader({ range, params, setParams }) {
  const [workers, setWorkers] = useState([]);
  const workerId = params.get("mecanico");
  const workerName = workerId ? workers.find((w) => String(w.id) === workerId)?.name : null;

  const rangeText =
    range.granularity === "all"
      ? "Todo el historial"
      : range.granularity === "day"
        ? formatHuman(range.start)
        : `Del ${formatHuman(range.start)} al ${formatHuman(range.end)}`;

  return (
    <section className="space-y-4">
      <div>
        {/* h2: el título de la página ("Inicio") ya está en el encabezado */}
        <h2 className="text-xl md:text-2xl font-bold tracking-tight text-foreground">Resumen</h2>
        <p key={rangeText + workerName} className="animate-fade text-sm text-muted-foreground">
          {rangeText}
          {workerName && (
            <>
              {", "}
              <span className="font-semibold text-brand">{workerName}</span>
            </>
          )}
        </p>
      </div>
      <DashboardFilters params={params} setParams={setParams} range={range} onWorkers={setWorkers} />
    </section>
  );
}
