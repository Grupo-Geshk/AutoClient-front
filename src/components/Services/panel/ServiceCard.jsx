import { useState } from "react";
import { Link, useParams } from "react-router-dom";
import { ArrowUpRight, NotebookPen, CheckCircle2 } from "lucide-react";
import EditServiceNotesModal from "../modals/EditServiceNotesModal";
import { formatVehicleText } from "@/utils/vehicleText";
import { formatDateOnly } from "@/utils/dates";

const isValidValue = (v) => {
  if (v === null || v === undefined || v === "" || v === "-") return false;
  if (typeof v === "number" && isNaN(v)) return false;
  return true;
};

const fmt = (n) => (isValidValue(n) ? Number(n).toLocaleString("es-PA") : null);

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
        <div className="p-4 sm:p-5 space-y-4">
          {/* Estado + placa */}
          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-2 min-w-0">
              <span
                className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-semibold ring-1 ${
                  pending
                    ? "bg-amber-50 text-amber-800 ring-amber-600/20"
                    : "bg-emerald-50 text-emerald-800 ring-emerald-600/20"
                }`}
              >
                {pending ? "Pendiente" : "Completado"}
              </span>
              {!pending && isValidValue(service.haceCuantosDias) && (
                <span className="text-xs text-muted-foreground truncate">Entregado hace {service.haceCuantosDias}</span>
              )}
            </div>
            {isValidValue(service.plateNumber) && (
              <span className="shrink-0 rounded-md border border-border bg-muted px-2 py-0.5 font-display text-sm font-bold tracking-wider">
                {service.plateNumber}
              </span>
            )}
          </div>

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
