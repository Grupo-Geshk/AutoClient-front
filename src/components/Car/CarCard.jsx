import { useState } from "react";
import { Car as CarIcon, Gauge, CalendarClock, User, Wrench } from "lucide-react";
import { isOverdue } from "@/utils/vehicleFilters";
import { formatVehicleText } from "@/utils/vehicleText";

const formatDate = (d) =>
  new Date(d).toLocaleDateString("es-PA", { day: "2-digit", month: "short", year: "numeric" });

const fmtKm = (n) => Number(n).toLocaleString("es-PA");

// Fecha sin hora guardada a medianoche UTC: se muestra en UTC para no restar un día
const formatMonth = (d) =>
  new Date(d).toLocaleDateString("es-PA", { month: "short", year: "numeric", timeZone: "UTC" }).replace(".", "");

// Columnas de la vista Lista: el encabezado y las filas comparten la rejilla.
export const CAR_ROW_GRID =
  "sm:grid sm:grid-cols-[2.75rem_minmax(0,1.5fr)_minmax(0,1fr)_minmax(0,0.7fr)_minmax(0,0.8fr)_minmax(0,0.8fr)_7rem] sm:gap-4";

export function CarListHeader() {
  return (
    <div
      className={`hidden ${CAR_ROW_GRID} items-center border-b border-border bg-muted/40 px-4 py-2.5 text-xs font-semibold text-muted-foreground`}
    >
      <span />
      <span>Vehículo</span>
      <span>Propietario</span>
      <span>Kilometraje</span>
      <span>Último servicio</span>
      <span>Próxima revisión</span>
      <span className="text-right">Estado</span>
    </div>
  );
}

function StatusPill({ pendingServices }) {
  if (!(pendingServices > 0)) return <span className="hidden text-xs text-muted-foreground sm:inline">Sin pendientes</span>;
  return (
    <span className="rounded-full bg-amber-100 px-2.5 py-0.5 text-xs font-semibold text-amber-800 ring-1 ring-amber-600/20">
      {pendingServices === 1 ? "En taller" : `${pendingServices} pendientes`}
    </span>
  );
}

// Fila de la vista Lista: mismos datos que la tarjeta, en una línea.
export function CarRow({ vehicle, onClick, style }) {
  const { plateNumber, year, imageUrl, clientName, lastMileage, lastServiceDate, pendingServices } = vehicle;
  const brand = formatVehicleText(vehicle.brand);
  const model = formatVehicleText(vehicle.model);
  const [imgFailed, setImgFailed] = useState(false);
  const overdue = vehicle.nextServiceDate && isOverdue(vehicle);

  return (
    <li style={style} className="animate-enter">
      <button
        type="button"
        onClick={onClick}
        className={`flex w-full items-center gap-3 px-4 py-3 text-left transition-colors hover:bg-muted/50 ${CAR_ROW_GRID}`}
      >
        <div className="grid h-11 w-11 shrink-0 place-items-center overflow-hidden rounded-lg bg-muted text-muted-foreground/50">
          {imageUrl && !imgFailed ? (
            <img
              src={imageUrl}
              alt=""
              className="h-full w-full object-cover"
              loading="lazy"
              decoding="async"
              onError={() => setImgFailed(true)}
            />
          ) : (
            <CarIcon size={20} strokeWidth={1.5} />
          )}
        </div>

        <div className="min-w-0 flex-1">
          <div className="font-display text-base font-bold tracking-wider">{plateNumber}</div>
          <div className="truncate text-sm text-muted-foreground">{[brand, model, year].filter(Boolean).join(" ")}</div>
          {/* Móvil: el propietario va debajo en vez de en su columna */}
          <div className="truncate text-xs text-muted-foreground sm:hidden">{clientName || "Sin propietario"}</div>
        </div>

        <div className="hidden truncate text-sm sm:block">{clientName || <Empty>Sin propietario</Empty>}</div>
        <div className="hidden text-sm tabular-nums sm:block">
          {lastMileage != null ? `${fmtKm(lastMileage)} km` : <Empty />}
        </div>
        <div className="hidden text-sm tabular-nums sm:block">
          {lastServiceDate ? formatDate(lastServiceDate) : <Empty>Sin servicios</Empty>}
        </div>
        <div
          className={`hidden text-sm sm:block ${overdue ? "font-semibold text-destructive" : vehicle.nextServiceDate ? "font-medium text-brand" : ""}`}
        >
          {vehicle.nextServiceDate ? (
            <>
              {formatMonth(vehicle.nextServiceDate)}
              {overdue && <span className="block text-xs font-medium">Vencida</span>}
            </>
          ) : (
            <Empty />
          )}
        </div>

        <div className="shrink-0 text-right">
          <StatusPill pendingServices={pendingServices} />
        </div>
      </button>
    </li>
  );
}

function Empty({ children = "Sin registrar" }) {
  return <span className="text-muted-foreground">{children}</span>;
}

// Tarjeta del listado de autos. Los datos del propietario y del último
// servicio vienen ya en GET /vehicles/vehicles (antes se pedía cada cliente
// por separado desde aquí).
export default function CarCard({ vehicle, onClick, style }) {
  const { plateNumber, year, imageUrl, clientName, lastMileage, lastServiceDate, pendingServices } = vehicle;
  const brand = formatVehicleText(vehicle.brand);
  const model = formatVehicleText(vehicle.model);
  // Si la URL de imgbb ya no responde mostramos el placeholder en vez de una imagen rota.
  const [imgFailed, setImgFailed] = useState(false);
  const showImage = imageUrl && !imgFailed;

  return (
    <button
      type="button"
      onClick={onClick}
      style={style}
      className="animate-enter lift group text-left rounded-2xl border border-border bg-card overflow-hidden hover:border-brand/40"
    >
      <div className="relative h-40 bg-muted">
        {showImage ? (
          <img
            src={imageUrl}
            alt={`${brand} ${model} placa ${plateNumber}`}
            className="w-full h-full object-cover transition-transform duration-500 ease-[var(--ease-out)] group-hover:scale-[1.03]"
            loading="lazy"
            decoding="async"
            onError={() => setImgFailed(true)}
          />
        ) : (
          <div className="w-full h-full grid place-items-center text-muted-foreground/50">
            <CarIcon size={48} strokeWidth={1.25} />
          </div>
        )}
        {pendingServices > 0 && (
          <span className="absolute top-2.5 right-2.5 rounded-full bg-amber-100 text-amber-800 text-xs font-semibold px-2.5 py-1 ring-1 ring-amber-600/20">
            {pendingServices === 1 ? "En taller" : `${pendingServices} pendientes`}
          </span>
        )}
      </div>

      <div className="p-4 space-y-2.5">
        <div>
          <div className="font-display text-xl font-bold tracking-wider">{plateNumber}</div>
          <div className="text-sm text-muted-foreground truncate">
            {[brand, model, year].filter(Boolean).join(" ")}
          </div>
        </div>

        <div className="space-y-1 text-xs text-muted-foreground">
          <div className="flex items-center gap-1.5 truncate">
            <User size={13} className="shrink-0" />
            <span className="truncate">{clientName || "Sin propietario"}</span>
          </div>
          <div className="flex items-center gap-1.5">
            <Gauge size={13} className="shrink-0" />
            {lastMileage != null ? `${fmtKm(lastMileage)} km` : "Kilometraje sin registrar"}
          </div>
          <div className="flex items-center gap-1.5">
            <CalendarClock size={13} className="shrink-0" />
            {lastServiceDate ? `Último servicio: ${formatDate(lastServiceDate)}` : "Sin servicios"}
          </div>
          {vehicle.nextServiceDate && (
            <div
              className={`flex items-center gap-1.5 ${
                isOverdue(vehicle) ? "font-semibold text-destructive" : "font-medium text-brand"
              }`}
            >
              <Wrench size={13} className="shrink-0" />
              {isOverdue(vehicle) ? "Revisión vencida: " : "Próxima revisión: "}
              {formatMonth(vehicle.nextServiceDate)}
            </div>
          )}
        </div>
      </div>
    </button>
  );
}
