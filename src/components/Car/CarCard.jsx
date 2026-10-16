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
