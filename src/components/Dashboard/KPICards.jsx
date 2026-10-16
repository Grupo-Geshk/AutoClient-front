export default function KPICards({ summary }) {
  const kpis = [
    {
      label: "Pendientes",
      value: summary?.pendingCount ?? 0,
      color: "amber",
      bgColor: "bg-amber-50",
      textColor: "text-amber-700",
      borderColor: "border-amber-200",
    },
    {
      label: "En proceso",
      value: summary?.inProgressCount ?? 0,
      color: "blue",
      bgColor: "bg-brand-muted",
      textColor: "text-brand",
      borderColor: "border-brand/30",
    },
    {
      label: "Atrasados",
      value: summary?.overdueCount ?? 0,
      color: "red",
      bgColor: "bg-destructive/5",
      textColor: "text-destructive",
      borderColor: "border-destructive/30",
    },
    {
      label: "Ingresos",
      value: (summary?.totalRevenue ?? 0).toLocaleString("es-PA", {
        style: "currency",
        currency: "USD",
      }),
      color: "emerald",
      bgColor: "bg-emerald-50",
      textColor: "text-emerald-700",
      borderColor: "border-emerald-200",
    },
  ];

  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
      {kpis.map((kpi) => (
        <div
          key={kpi.label}
          className={`rounded-xl border ${kpi.borderColor} ${kpi.bgColor} p-4`}
        >
          <div className="flex flex-col">
            <span className="text-sm font-medium text-muted-foreground mb-2">
              {kpi.label}
            </span>
            <span className={`text-3xl font-bold ${kpi.textColor}`}>
              {kpi.value}
            </span>
          </div>
        </div>
      ))}
    </div>
  );
}
