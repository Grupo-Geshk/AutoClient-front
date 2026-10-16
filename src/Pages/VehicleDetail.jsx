// src/Pages/VehicleDetail.jsx
// Página de detalle de vehículo (reemplaza al antiguo VehicleModal denso):
// información + historial de servicios. Los formularios cortos (registrar
// servicio, editar, notas, completar) siguen siendo diálogos ligeros.
import { useEffect, useMemo, useState } from "react";
import { useNavigate, useParams, Link } from "react-router-dom";
import { ArrowLeft, Pencil, Plus, User, ChevronRight, Car as CarIcon, Gauge, Wrench } from "lucide-react";
import PlateBadge from "@/components/ui/PlateBadge";
import { DetailSkeleton } from "@/components/ui/Skeletons";
import { getVehicleById } from "@/api/vehicles";
import { getHistoryByVehicle } from "@/api/services";
import AddServiceModal from "@/components/Services/modals/AddServiceModal";
import EditVehicleModal from "@/components/Car/EditVehicleModal";
import EditServiceNotesModal from "@/components/Services/modals/EditServiceNotesModal";
import CompleteServiceModal from "@/components/Services/modals/CompleteServiceModal";
import ViewServiceModal from "@/components/Services/modals/ViewServiceModal";
import { formatVehicleText } from "@/utils/vehicleText";
import { formatDateOnly } from "@/utils/dates";

const formatDate = (dateString) =>
  new Date(dateString).toLocaleDateString("es-PA", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });

const fmtKm = (n) => `${Number(n).toLocaleString("es-PA")} km`;

// NextServiceMileageTarget es texto libre ("15000", "15,000 km", "-"); solo
// lo tratamos como número si trae dígitos.
const parseKm = (value) => {
  const digits = String(value ?? "").replace(/[^\d]/g, "");
  return digits ? Number(digits) : null;
};

const byDateDesc = (a, b) => new Date(b.entryDate) - new Date(a.entryDate);

export default function VehicleDetail() {
  const { subdomain, vehicleId } = useParams();
  const navigate = useNavigate();

  const [vehicle, setVehicle] = useState(null);
  const [history, setHistory] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const [serviceFormOpen, setServiceFormOpen] = useState(false);
  const [editModalOpen, setEditModalOpen] = useState(false);
  const [notesModalOpen, setNotesModalOpen] = useState(false);
  const [editingService, setEditingService] = useState(null);
  const [completeModalOpen, setCompleteModalOpen] = useState(false);
  const [selectedService, setSelectedService] = useState(null);
  const [imgFailed, setImgFailed] = useState(false);
  // Detalle del servicio (mismo modal que en Servicios). Se guarda el id y el
  // servicio se deriva del historial, así se ve actualizado tras editar.
  const [viewId, setViewId] = useState(null);

  // Memo: el modal reinicia su formulario cuando cambia la referencia del servicio
  const viewService = useMemo(() => {
    const base = viewId ? history.find((h) => h.id === viewId) : null;
    return base ? { ...base, brand: vehicle?.brand, model: vehicle?.model, year: vehicle?.year } : null;
  }, [viewId, history, vehicle?.brand, vehicle?.model, vehicle?.year]);

  const fetchAll = async () => {
    try {
      setLoading(true);
      const v = await getVehicleById(vehicleId);
      setVehicle(v);
      const res = await getHistoryByVehicle(vehicleId);
      setHistory(res.data || []);
    } catch {
      setError("No se pudo cargar el vehículo.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchAll();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [vehicleId]);

  const refreshHistory = () => {
    getHistoryByVehicle(vehicleId).then((res) => setHistory(res.data || []));
  };

  if (loading) return <DetailSkeleton />;

  if (error || !vehicle) {
    return (
      <div className="rounded-2xl border border-border bg-card p-16 text-center space-y-3">
        <h3 className="text-lg font-bold">Vehículo no encontrado</h3>
        <p className="text-sm text-muted-foreground">{error}</p>
        <button
          onClick={() => navigate(`/${subdomain}/autos`)}
          className="inline-flex items-center gap-1.5 text-sm font-semibold text-brand hover:underline"
        >
          <ArrowLeft size={15} /> Volver a Autos
        </button>
      </div>
    );
  }

  const sorted = [...history].sort(byDateDesc);
  const pending = sorted.filter((s) => s.estado === "Pendiente");
  const completed = sorted.filter((s) => s.estado === "Completado");

  // Se calcula desde el historial para que se actualice al registrar o
  // completar un servicio sin recargar la ficha completa.
  const lastMileage =
    sorted.find((s) => s.mileage != null)?.mileage ?? vehicle.lastMileage ?? vehicle.mileageAtRegistration;

  // Próximo servicio = meta (km y/o fecha) del último servicio completado que la tenga.
  const lastWithTarget = completed.find((s) => parseKm(s.nextServiceMileageTarget) != null || s.nextServiceDate);
  const expectedKm = parseKm(lastWithTarget?.nextServiceMileageTarget);
  const kmLeft = expectedKm != null && lastMileage != null ? expectedKm - lastMileage : null;
  // Avance desde el km de ese servicio hasta la meta
  const baseKm = lastWithTarget?.mileage ?? null;
  const progress =
    expectedKm != null && baseKm != null && lastMileage != null && expectedKm > baseKm
      ? Math.min(Math.max((lastMileage - baseKm) / (expectedKm - baseKm), 0), 1)
      : null;
  const nextDate = lastWithTarget?.nextServiceDate;
  const nextDateOverdue =
    nextDate && pending.length === 0 && new Date(nextDate).getTime() < Date.UTC(new Date().getFullYear(), new Date().getMonth(), new Date().getDate());

  const title = [formatVehicleText(vehicle.brand), formatVehicleText(vehicle.model), vehicle.year].filter(Boolean).join(" ");
  // Volver conserva los filtros de Autos (están en la URL de la página anterior)
  const goBack = () => (window.history.state?.idx > 0 ? navigate(-1) : navigate(`/${subdomain}/autos`));

  return (
    <div className="space-y-5">
      {/* Ruta */}
      <nav aria-label="Ruta" className="flex items-center gap-1.5 text-sm text-muted-foreground">
        <button onClick={goBack} className="inline-flex items-center gap-1 hover:text-foreground transition-colors">
          <ArrowLeft size={15} /> Autos
        </button>
        <ChevronRight size={14} className="text-muted-foreground/60" />
        <span className="font-semibold text-foreground">{vehicle.plateNumber}</span>
      </nav>

      {/* Encabezado: identidad + acciones */}
      <section className="rounded-2xl border border-border bg-card p-4 sm:p-6">
        <div className="flex flex-col gap-5 sm:flex-row sm:items-start">
          <div className="h-24 w-full shrink-0 overflow-hidden rounded-xl bg-muted sm:h-24 sm:w-36">
            {vehicle.imageUrl && !imgFailed ? (
              <img
                src={vehicle.imageUrl}
                alt={`${title} placa ${vehicle.plateNumber}`}
                className="h-full w-full object-cover"
                onError={() => setImgFailed(true)}
              />
            ) : (
              <div className="grid h-full w-full place-items-center text-muted-foreground/50">
                <CarIcon size={36} strokeWidth={1.25} />
              </div>
            )}
          </div>

          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-2.5">
              <PlateBadge size="lg">{vehicle.plateNumber}</PlateBadge>
              {pending.length > 0 && (
                <span className="rounded-full bg-amber-50 px-2.5 py-0.5 text-xs font-semibold text-amber-800 ring-1 ring-amber-600/20">
                  En taller
                </span>
              )}
            </div>
            <h2 className="mt-2 text-2xl font-bold leading-tight">{title || "Vehículo"}</h2>
            {vehicle.clientId && (
              <Link
                to={`/${subdomain}/clientes/${vehicle.clientId}`}
                className="mt-1 inline-flex items-center gap-1.5 text-sm text-muted-foreground hover:text-brand"
              >
                <User size={14} /> {vehicle.clientName || "Sin propietario"}
              </Link>
            )}
          </div>

          <div className="grid grid-cols-2 gap-2 sm:flex sm:shrink-0">
            <button
              onClick={() => setServiceFormOpen(true)}
              className="pressable inline-flex h-10 items-center justify-center gap-1.5 rounded-lg bg-brand px-4 text-sm font-semibold text-brand-foreground shadow-sm hover:bg-brand/90"
            >
              <Plus size={16} /> Registrar servicio
            </button>
            <button
              onClick={() => setEditModalOpen(true)}
              className="pressable inline-flex h-10 items-center justify-center gap-1.5 rounded-lg border border-border bg-card px-4 text-sm font-semibold hover:bg-muted"
            >
              <Pencil size={15} /> Editar
            </button>
          </div>
        </div>

        {/* Datos clave */}
        <dl className="mt-5 grid grid-cols-2 gap-4 border-t border-border pt-5 sm:grid-cols-4">
          <Stat label="Último kilometraje">
            {lastMileage != null ? (
              <>
                {Number(lastMileage).toLocaleString("es-PA")} <Unit>km</Unit>
              </>
            ) : (
              <Empty />
            )}
          </Stat>
          <Stat label="Próximo servicio" tone={nextDateOverdue ? "danger" : undefined}>
            {nextDate ? (
              <span className="text-lg">{formatDateOnly(nextDate, { day: "numeric", month: "short", year: "numeric" })}</span>
            ) : (
              <Empty />
            )}
          </Stat>
          <Stat label="Servicios">
            {history.length}
            {pending.length > 0 && <Unit>{` · ${pending.length} en curso`}</Unit>}
          </Stat>
          <Stat label="Último servicio">
            {sorted[0] ? <span className="text-lg">{formatDate(sorted[0].entryDate)}</span> : <Empty />}
          </Stat>
        </dl>

        {/* Avance hacia el próximo servicio por kilometraje */}
        {expectedKm != null && (
          <div className="mt-5 rounded-xl bg-muted/50 p-4">
            <div className="flex flex-wrap items-baseline justify-between gap-2 text-sm">
              <span className="inline-flex items-center gap-1.5 font-semibold">
                <Gauge size={15} className="text-brand" /> Próximo servicio a los {fmtKm(expectedKm)}
              </span>
              {kmLeft != null && (
                <span className={`font-semibold tabular-nums ${kmLeft < 0 ? "text-destructive" : "text-muted-foreground"}`}>
                  {kmLeft >= 0 ? `Faltan ${fmtKm(kmLeft)}` : `Excedido por ${fmtKm(-kmLeft)}`}
                </span>
              )}
            </div>
            {progress != null && (
              <div className="mt-3 h-2 overflow-hidden rounded-full bg-border/70">
                <div
                  className={`animate-grow h-full w-full origin-left rounded-full ${kmLeft < 0 ? "bg-destructive" : "bg-brand"}`}
                  style={{ transform: `scaleX(${kmLeft < 0 ? 1 : progress})` }}
                />
              </div>
            )}
            {progress != null && (
              <p className="mt-1.5 text-xs text-muted-foreground tabular-nums">
                Desde {fmtKm(baseKm)} (servicio del {formatDate(lastWithTarget.entryDate)})
              </p>
            )}
          </div>
        )}
      </section>

      <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_18rem]">
        {/* Historial como línea de tiempo */}
        <section>
          <div className="mb-4 flex items-baseline justify-between gap-3">
            <h3 className="text-lg font-bold">Historial de servicios</h3>
            {history.length > 0 && (
              <span className="text-sm text-muted-foreground">
                {completed.length} {completed.length === 1 ? "completado" : "completados"}
                {pending.length > 0 && `, ${pending.length} en curso`}
              </span>
            )}
          </div>

          {history.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-border bg-card p-10 text-center">
              <p className="font-semibold">Sin servicios registrados</p>
              <p className="mt-1 text-sm text-muted-foreground">Registra el primero para empezar su historial.</p>
              <button
                onClick={() => setServiceFormOpen(true)}
                className="pressable mt-4 inline-flex h-10 items-center gap-1.5 rounded-lg bg-brand px-4 text-sm font-semibold text-brand-foreground hover:bg-brand/90"
              >
                <Plus size={16} /> Registrar servicio
              </button>
            </div>
          ) : (
            <ol className="relative space-y-3 before:absolute before:bottom-4 before:left-[0.6875rem] before:top-4 before:w-px before:bg-border">
              {sorted.map((s, i) => {
                const isPending = s.estado === "Pendiente";
                const target = parseKm(s.nextServiceMileageTarget);
                return (
                  <li key={s.id} className="animate-enter relative pl-9" style={{ "--i": i }}>
                    {/* Punto de la línea de tiempo */}
                    <span
                      className={`absolute left-1.5 top-5 h-3 w-3 rounded-full ring-4 ring-background ${
                        isPending ? "bg-amber-500" : "bg-emerald-500"
                      }`}
                      aria-hidden="true"
                    />
                    <article
                      role="button"
                      tabIndex={0}
                      onClick={() => setViewId(s.id)}
                      onKeyDown={(e) => {
                        if (e.target === e.currentTarget && (e.key === "Enter" || e.key === " ")) {
                          e.preventDefault();
                          setViewId(s.id);
                        }
                      }}
                      aria-label={`Ver detalle del servicio ${s.serviceType || ""}`}
                      className={`lift group cursor-pointer rounded-xl border bg-card p-4 hover:border-brand/30 ${
                        isPending ? "border-amber-600/25" : "border-border"
                      }`}
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="flex items-center gap-2">
                          <span
                            className={`rounded-full px-2 py-0.5 text-xs font-semibold ring-1 ${
                              isPending
                                ? "bg-amber-50 text-amber-800 ring-amber-600/20"
                                : "bg-emerald-50 text-emerald-800 ring-emerald-600/20"
                            }`}
                          >
                            {isPending ? "En curso" : "Completado"}
                          </span>
                          <time className="text-sm text-muted-foreground">{formatDate(s.entryDate)}</time>
                        </div>
                        <span className="inline-flex items-center gap-0.5 text-xs font-medium text-muted-foreground transition-colors group-hover:text-brand">
                          Ver detalle
                          <ChevronRight size={14} className="transition-transform duration-200 group-hover:translate-x-0.5" />
                        </span>
                      </div>

                      <h4 className="mt-2 font-bold">{s.serviceType || "Servicio"}</h4>
                      {s.description && (
                        <p className="mt-0.5 line-clamp-2 whitespace-pre-line text-sm text-muted-foreground">{s.description}</p>
                      )}

                      <dl className="mt-3 flex flex-wrap gap-x-5 gap-y-1.5 text-xs">
                        <Meta label="Km">{s.mileage != null ? fmtKm(s.mileage) : null}</Meta>
                        {!isPending && <Meta label="Próximo a los">{target != null ? fmtKm(target) : null}</Meta>}
                        <Meta label="Mecánico">{s.workerName}</Meta>
                        {!isPending && s.deliveredBy && <Meta label="Entregó">{s.deliveredBy}</Meta>}
                        {!isPending && s.exitDate && <Meta label="Entregado">{formatDate(s.exitDate)}</Meta>}
                      </dl>

                      {s.mechanicNotes && (
                        <p className="mt-2 line-clamp-2 whitespace-pre-line rounded-lg bg-muted/60 px-3 py-2 text-xs text-foreground/80">
                          {s.mechanicNotes}
                        </p>
                      )}

                      {isPending && (
                        <div className="mt-3 flex gap-2">
                          <button
                            onClick={(e) => {
                              e.stopPropagation();
                              setSelectedService(s);
                              setCompleteModalOpen(true);
                            }}
                            className="pressable inline-flex h-9 items-center rounded-lg bg-brand px-3 text-sm font-semibold text-brand-foreground hover:bg-brand/90"
                          >
                            Completar
                          </button>
                          <button
                            onClick={(e) => {
                              e.stopPropagation();
                              setEditingService(s);
                              setNotesModalOpen(true);
                            }}
                            className="pressable inline-flex h-9 items-center rounded-lg border border-border px-3 text-sm font-semibold hover:bg-muted"
                          >
                            Notas
                          </button>
                        </div>
                      )}
                    </article>
                  </li>
                );
              })}
            </ol>
          )}
        </section>

        {/* Ficha técnica */}
        <aside className="rounded-2xl border border-border bg-card p-5 lg:sticky lg:top-20">
          <h3 className="mb-3 inline-flex items-center gap-1.5 font-bold">
            <Wrench size={15} className="text-brand" /> Ficha técnica
          </h3>
          <dl className="divide-y divide-border text-sm">
            <Spec label="Marca">{formatVehicleText(vehicle.brand)}</Spec>
            <Spec label="Modelo">{formatVehicleText(vehicle.model)}</Spec>
            <Spec label="Año">{vehicle.year}</Spec>
            <Spec label="Color">{vehicle.color}</Spec>
            <Spec label="VIN" mono>
              {vehicle.vin}
            </Spec>
            <Spec label="Km al registrarlo">
              {vehicle.mileageAtRegistration != null ? fmtKm(vehicle.mileageAtRegistration) : null}
            </Spec>
          </dl>
        </aside>
      </div>

      {/* Diálogos */}
      <AddServiceModal
        isOpen={serviceFormOpen}
        onClose={() => setServiceFormOpen(false)}
        lastMileage={lastMileage || 0}
        vehicleId={vehicle.id}
        onSuccess={refreshHistory}
      />

      {editModalOpen && (
        <EditVehicleModal
          isOpen={editModalOpen}
          onClose={() => setEditModalOpen(false)}
          vehicle={vehicle}
          onUpdate={(v) => setVehicle((prev) => ({ ...prev, ...v }))}
        />
      )}

      <EditServiceNotesModal
        isOpen={notesModalOpen}
        onClose={() => setNotesModalOpen(false)}
        service={editingService}
        onSaved={refreshHistory}
      />

      <ViewServiceModal
        open={!!viewService}
        service={viewService}
        hideVehicleLink
        onClose={() => setViewId(null)}
        onSaved={refreshHistory}
        onRequestComplete={(svc) => {
          setViewId(null);
          setSelectedService(svc);
          setCompleteModalOpen(true);
        }}
      />

      {selectedService && (
        <CompleteServiceModal
          open={!!completeModalOpen}
          service={selectedService}
          onDone={refreshHistory}
          onClose={() => {
            setCompleteModalOpen(false);
            setSelectedService(null);
          }}
        />
      )}
    </div>
  );
}

const EMPTY = "Sin registrar";

function Empty() {
  return <span className="font-sans text-sm font-normal text-muted-foreground">{EMPTY}</span>;
}

function Unit({ children }) {
  return <span className="font-sans text-sm font-medium text-muted-foreground">{children}</span>;
}

function Stat({ label, children, tone }) {
  return (
    <div className="min-w-0">
      <dt className="text-xs text-muted-foreground">{label}</dt>
      <dd
        className={`mt-1 font-display text-2xl font-bold leading-tight tabular-nums ${
          tone === "danger" ? "text-destructive" : "text-foreground"
        }`}
      >
        {children}
      </dd>
    </div>
  );
}

function Meta({ label, children }) {
  return (
    <div className="flex gap-1">
      <dt className="text-muted-foreground">{label}</dt>
      <dd className="font-semibold text-foreground">{children || <span className="font-normal text-muted-foreground">{EMPTY}</span>}</dd>
    </div>
  );
}

function Spec({ label, children, mono }) {
  const has = children !== null && children !== undefined && children !== "";
  return (
    <div className="flex justify-between gap-3 py-2">
      <dt className="text-muted-foreground">{label}</dt>
      <dd className={`min-w-0 break-all text-right font-medium ${mono ? "font-mono text-xs leading-5" : ""}`}>
        {has ? children : <span className="font-normal text-muted-foreground">{EMPTY}</span>}
      </dd>
    </div>
  );
}
