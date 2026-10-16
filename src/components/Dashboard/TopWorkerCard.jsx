import { StarIcon } from "@/components/icons/DashboardIcons";

export default function TopWorkerCard({
  topWorkerName,
  topWorkerServiceCount,
}) {
  if (!topWorkerName || topWorkerServiceCount === 0) {
    return (
      <div className="relative overflow-hidden rounded-[20px] border-2 border-border p-6 bg-card hand-drawn-card">
        <h3 className="relative z-10 text-sm font-medium text-muted-foreground mb-3">
          Trabajador más eficiente
        </h3>
        <div className="text-center py-3">
          <p className="text-xs text-muted-foreground">Sin datos en este rango</p>
        </div>
      </div>
    );
  }

  return (
    <div className="relative overflow-hidden rounded-[20px] border-2 border-border p-6 bg-card hand-drawn-card">
      {/* Decorative star illustration in bottom-right corner */}
      <div className="absolute -bottom-6 -right-6 pointer-events-none opacity-[0.08] sm:-bottom-4 sm:-right-4">
        <StarIcon className="w-24 h-24 sm:w-20 sm:h-20 text-brand" />
      </div>

      {/* Content with higher z-index */}
      <div className="relative z-10">
        <h3 className="text-sm font-medium text-muted-foreground mb-4">
          Trabajador más eficiente
        </h3>

        <div className="space-y-2">
          <div className="text-2xl font-bold text-foreground truncate leading-tight">
            {topWorkerName}
          </div>
          <div className="text-sm text-muted-foreground font-normal">
            {topWorkerServiceCount}{" "}
            {topWorkerServiceCount === 1
              ? "servicio completado"
              : "servicios completados"}
          </div>
        </div>
      </div>
    </div>
  );
}
