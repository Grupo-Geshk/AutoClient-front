// Fila de la vista Lista de Servicios: mismo estado y avance que la franja de
// la tarjeta (getStrip), en una línea.
import { CheckCircle2 } from "lucide-react";
import { formatVehicleText } from "@/utils/vehicleText";
import { getStrip, fmt, isValidValue } from "./serviceStrip";

// Columnas: el encabezado y las filas comparten la rejilla.
const ROW_GRID =
  "md:grid md:grid-cols-[minmax(0,1.2fr)_6.5rem_minmax(0,1.5fr)_minmax(0,1fr)_minmax(0,0.6fr)_minmax(0,0.8fr)_7.5rem] md:gap-4";

export function ServiceListHeader() {
  return (
    <div
      className={`hidden ${ROW_GRID} items-center border-b border-border bg-muted/40 px-4 py-2.5 text-xs font-semibold text-muted-foreground`}
    >
      <span>Estado</span>
      <span>Placa</span>
      <span>Vehículo y cliente</span>
      <span>Servicio</span>
      <span>Km</span>
      <span>Mecánico</span>
      <span />
    </div>
  );
}

export default function ServiceRow({ service, onView, onMain, style }) {
  const pending = !service.exitDate;
  const strip = getStrip(service, pending);
  const vehicle =
    [formatVehicleText(service.brand), formatVehicleText(service.model), service.year].filter(Boolean).join(" ") ||
    "Vehículo";

  return (
    <li style={style} className="animate-enter">
      <div
        role="button"
        tabIndex={0}
        onClick={onView}
        onKeyDown={(e) => {
          if (e.target !== e.currentTarget) return;
          if (e.key === "Enter" || e.key === " ") {
            e.preventDefault();
            onView();
          }
        }}
        aria-label={`Ver detalles del servicio de ${vehicle}`}
        className={`flex cursor-pointer items-center gap-3 px-4 py-3 transition-colors hover:bg-muted/50 ${ROW_GRID}`}
      >
        {/* Estado + mini barra de avance (la misma que la franja de la tarjeta) */}
        <div className="hidden min-w-0 md:block">
          <div className="truncate text-sm font-semibold">{strip.label}</div>
          {strip.detail && <div className="truncate text-xs text-muted-foreground">{strip.detail}</div>}
          <div className={`mt-1.5 h-1 w-20 overflow-hidden rounded-full ${strip.tone.track}`} aria-hidden="true">
            {strip.pct !== null && (
              <div
                className={`animate-grow h-full rounded-full ${strip.tone.fill}`}
                style={{ width: `${strip.pct * 100}%`, "--i": style?.["--i"] ?? 0 }}
              />
            )}
          </div>
        </div>

        <div className="hidden md:block">
          {isValidValue(service.plateNumber) && (
            <span className="rounded-md border border-border bg-muted px-2 py-0.5 font-display text-sm font-bold tracking-wider">
              {service.plateNumber}
            </span>
          )}
        </div>

        <div className="min-w-0 flex-1">
          <div className="truncate">
            {/* Móvil: la placa va delante del vehículo */}
            {isValidValue(service.plateNumber) && (
              <span className="mr-1.5 font-display font-bold tracking-wider md:hidden">{service.plateNumber}</span>
            )}
            <span className="md:font-semibold">{vehicle}</span>
          </div>
          <div className="truncate text-sm text-muted-foreground">{service.clientName || "Sin nombre"}</div>
          {/* Móvil: estado en una línea con el color de la franja */}
          <div className="mt-0.5 flex items-center gap-1.5 text-xs md:hidden">
            <span className={`h-2 w-2 shrink-0 rounded-full ${strip.tone.fill}`} aria-hidden="true" />
            <span className="truncate">
              <span className="font-semibold">{strip.label}</span>
              {strip.detail && <span className="text-muted-foreground"> · {strip.detail}</span>}
            </span>
          </div>
        </div>

        <div className="hidden truncate text-sm md:block">
          {service.serviceType || <span className="text-muted-foreground">Sin registrar</span>}
        </div>
        <div className="hidden text-sm tabular-nums md:block">
          {fmt(service.mileage) ? `${fmt(service.mileage)} km` : <span className="text-muted-foreground">Sin registrar</span>}
        </div>
        <div className="hidden truncate text-sm md:block">
          {service.workerName || <span className="text-muted-foreground">Sin asignar</span>}
        </div>

        <div className="shrink-0 text-right">
          {pending ? (
            <button
              onClick={(e) => {
                e.stopPropagation();
                onMain();
              }}
              className="pressable inline-flex h-9 items-center justify-center gap-1.5 rounded-lg bg-brand px-3 text-sm font-semibold text-brand-foreground hover:bg-brand/90"
              aria-label={`Completar servicio de ${vehicle}`}
            >
              <CheckCircle2 size={15} /> <span className="hidden sm:inline">Completar</span>
            </button>
          ) : (
            isValidValue(service.cost) && (
              <span className="font-display text-base font-bold tabular-nums">${fmt(service.cost)}</span>
            )
          )}
        </div>
      </div>
    </li>
  );
}
