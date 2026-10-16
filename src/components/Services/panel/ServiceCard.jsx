import { useState } from "react";
import { Link, useParams } from "react-router-dom";
import { ArrowUpRight, NotebookPen, CheckCircle2 } from "lucide-react";
import EditServiceNotesModal from "../modals/EditServiceNotesModal";
import { formatVehicleText } from "@/utils/vehicleText";
import { formatDateOnly } from "@/utils/dates";
import { getStrip, fmt, isValidValue } from "./serviceStrip";

const formatDate = (ds) =>
  new Intl.DateTimeFormat("es-PA", { day: "2-digit", month: "short", year: "numeric" })
    .format(new Date(ds))
    .replace(".", "");

function Meta({ label, children }) {
  return (
    <div className="min-w-0">
      <dt className="text-xs text-muted-foreground">{label}</dt>
      <dd className="mt-0.5 text-sm font-semibold text-foreground tabular-nums truncate">
        {children || <span className="font-normal text-muted-foreground">Sin registrar</span>}
      </dd>
    </div>
  );
}

export default function ServiceCard({ service, onView, onMain, onNotesSaved, style }) {
  const pending = !service.exitDate;
  const [editNotesOpen, setEditNotesOpen] = useState(false);
  const { subdomain } = useParams();
  const vehicleUrl = service.vehicleId ? `/${subdomain}/autos/${service.vehicleId}` : null;
  // Los enlaces y botones viven dentro de la tarjeta clickeable: que no abran también el modal.
  const stop = (e) => e.stopPropagation();

  const vehicleTitle =
    [formatVehicleText(service.brand), formatVehicleText(service.model), service.year].filter(Boolean).join(" ") ||
    "Vehículo";

  const expectedKm = fmt(String(service.nextServiceMileageTarget ?? "").replace(/[^\d]/g, "") || null);
  const strip = getStrip(service, pending);

  return (
    <article style={style} className="animate-enter">
      {/* Es un div (no <button>) porque contiene enlaces y botones: anidarlos
          dentro de un <button> es HTML inválido y en Firefox no responden. */}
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
        aria-label={`Ver detalles del servicio de ${vehicleTitle}`}
        className="lift group relative overflow-hidden rounded-2xl border border-border bg-card text-left cursor-pointer hover:border-brand/30"
      >
        {/* Franja tipo orden de trabajo: estado, avance y placa */}
        <div className={strip.tone.band}>
          <div className="flex items-center justify-between gap-3 px-4 sm:px-5 py-2.5">
            <p className="min-w-0 truncate text-sm">
              <span className="font-semibold">{strip.label}</span>
              {strip.detail && <span className="opacity-80"> · {strip.detail}</span>}
            </p>
            {isValidValue(service.plateNumber) && (
              <span className="shrink-0 rounded-md border border-current/15 bg-card/80 px-2 py-0.5 font-display text-sm font-bold tracking-wider text-foreground">
                {service.plateNumber}
              </span>
            )}
          </div>
          {/* Decorativa: el mismo dato ya está en texto arriba */}
          <div className={`h-1 ${strip.tone.track}`} aria-hidden="true">
            {strip.pct !== null && (
              <div
                className={`animate-grow h-full rounded-r-full ${strip.tone.fill}`}
                style={{ width: `${strip.pct * 100}%`, "--i": style?.["--i"] ?? 0 }}
              />
            )}
          </div>
        </div>

        <div className="p-4 sm:p-5 space-y-4">
          {/* Vehículo + cliente */}
          <div className="min-w-0">
            <h3 className="text-lg sm:text-xl font-bold leading-tight truncate">
              {vehicleUrl ? (
                <Link
                  to={vehicleUrl}
                  onClick={stop}
                  className="hover:text-brand hover:underline underline-offset-4 decoration-2 decoration-brand/40"
                  title="Abrir la ficha del vehículo"
                >
                  {vehicleTitle}
                </Link>
              ) : (
                vehicleTitle
              )}
            </h3>
            <p className="mt-0.5 text-sm text-muted-foreground truncate">
              {isValidValue(service.serviceType) && (
                <span className="font-medium text-foreground/80">{service.serviceType} · </span>
              )}
              {service.clientId ? (
                <Link
                  to={`/${subdomain}/clientes/${service.clientId}`}
                  onClick={stop}
                  className="hover:text-brand hover:underline underline-offset-2"
                >
                  {service.clientName || "Sin nombre"}
                </Link>
              ) : (
                service.clientName || "Sin nombre"
              )}
            </p>
          </div>

          {/* Datos clave */}
          <dl className="grid grid-cols-2 sm:grid-cols-4 gap-x-4 gap-y-3 rounded-xl bg-muted/50 px-3.5 py-3">
            <Meta label="Km registrado">{fmt(service.mileage) && `${fmt(service.mileage)} km`}</Meta>
            <Meta label="Km próximo servicio">{expectedKm && `${expectedKm} km`}</Meta>
            <Meta label="Recibido">{isValidValue(service.entryDate) && formatDate(service.entryDate)}</Meta>
            {pending ? (
              <Meta label="Próximo servicio">{formatDateOnly(service.nextServiceDate)}</Meta>
            ) : (
              <Meta label="Entregado">{isValidValue(service.exitDate) && formatDate(service.exitDate)}</Meta>
            )}
          </dl>

          {/* Notas (pendiente) o costo (completado) */}
          {pending && isValidValue(service.mechanicNotes) && (
            <p className="text-sm text-foreground/80 leading-relaxed line-clamp-2">
              <span className="font-semibold text-foreground">Notas: </span>
              {service.mechanicNotes}
            </p>
          )}
          {!pending && isValidValue(service.cost) && (
            <p className="text-sm text-muted-foreground">
              Costo{" "}
              <span className="ml-1 font-display text-xl font-bold text-foreground tabular-nums">
                ${fmt(service.cost)}
              </span>
            </p>
          )}
        </div>

        {/* Pie: responsables + acciones */}
        <div className="flex flex-col sm:flex-row sm:items-center gap-3 border-t border-border px-4 sm:px-5 py-3">
          <div className="flex flex-wrap gap-x-4 gap-y-1 text-xs text-muted-foreground min-w-0">
            {isValidValue(service.workerName) && (
              <span>
                Mecánico: <span className="font-medium text-foreground/80">{service.workerName}</span>
              </span>
            )}
            {!pending && isValidValue(service.deliveredBy) && (
              <span>
                Entregó: <span className="font-medium text-foreground/80">{service.deliveredBy}</span>
              </span>
            )}
            {isValidValue(service.createdAt) && <span>Registrado el {formatDate(service.createdAt)}</span>}
          </div>

          <div className="flex items-center gap-2 sm:ml-auto">
            {vehicleUrl && (
              <Link
                to={vehicleUrl}
                onClick={stop}
                className="pressable inline-flex flex-1 sm:flex-none items-center justify-center gap-1 rounded-lg border border-border px-3 h-9 text-sm font-semibold hover:bg-muted"
              >
                Vehículo <ArrowUpRight size={15} />
              </Link>
            )}
            {pending && (
              <>
                <button
                  onClick={(e) => {
                    stop(e);
                    setEditNotesOpen(true);
                  }}
                  className="pressable inline-flex flex-1 sm:flex-none items-center justify-center gap-1.5 rounded-lg border border-border px-3 h-9 text-sm font-semibold hover:bg-muted"
                >
                  <NotebookPen size={15} /> Notas
                </button>
                <button
                  onClick={(e) => {
                    stop(e);
                    onMain();
                  }}
                  className="pressable inline-flex flex-1 sm:flex-none items-center justify-center gap-1.5 rounded-lg bg-brand px-3.5 h-9 text-sm font-semibold text-brand-foreground hover:bg-brand/90"
                >
                  <CheckCircle2 size={15} /> Completar
                </button>
              </>
            )}
          </div>
        </div>
      </div>

      <EditServiceNotesModal
        isOpen={editNotesOpen}
        onClose={() => setEditNotesOpen(false)}
        service={service}
        onSaved={() => {
          setEditNotesOpen(false);
          onNotesSaved?.();
        }}
      />
    </article>
  );
}
