// src/components/Services/CompleteServiceModal.jsx
import { useEffect, useState } from "react";
import { CheckCircle2 } from "lucide-react";
import Modal, { ModalField } from "@/components/ui/Modal";
import { modalStyles } from "@/components/ui/modalStyles";
import { formatVehicleText } from "@/utils/vehicleText";
import { completeService } from "@/api/services";
import { getAllWorkers } from "@/api/worker";

export default function CompleteServiceModal({
  open,
  service,
  onClose,
  onDone,
}) {
  const [form, setForm] = useState({
    exitDate: new Date().toISOString(),
    finalObservations: "",
    vehicleState: "",
    deliveredBy: "",
    nextServiceDate: "",
    nextServiceMileageTarget: "",
    cost: 0,
  });

  const [workers, setWorkers] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  useEffect(() => {
    if (!open) return;
    getAllWorkers().then((data) => {
      setWorkers(data || []);
      const matching = (data || []).find((w) => w.name === service?.workerName);
      if (matching) setForm((p) => ({ ...p, deliveredBy: matching.id }));
    });
  }, [open, service?.workerName]);

  const handleChange = (e) => {
    const { name, value } = e.target;
    setForm((prev) => ({ ...prev, [name]: value }));
  };

  const handleSubmit = async () => {
    // Validaciones suaves
    if (Number(form.cost) < 0) {
      setError("El costo no puede ser negativo.");
      return;
    }
    if (
      form.nextServiceMileageTarget !== "" &&
      Number(form.nextServiceMileageTarget) < 0
    ) {
      setError("El kilometraje objetivo debe ser un número positivo.");
      return;
    }

    try {
      setLoading(true);
      setError(null);
      await completeService(service.id, form);
      onDone?.(); // <-- avisa al padre para refrescar + toast
      onClose?.();
    } catch {
      setError("Error al completar el servicio.");
    } finally {
      setLoading(false);
    }
  };

  // Si ya está completado, no renderizamos
  if (service?.exitDate) return null;

  const vehicleLabel = [service?.plateNumber, service?.serviceType].filter(Boolean).join(" · ");
  const vehicleTitle = [formatVehicleText(service?.brand), formatVehicleText(service?.model), service?.year]
    .filter(Boolean)
    .join(" ");

  // Atajos para programar la próxima visita: fecha desde hoy y km desde el km de ingreso
  const nextDateValue = form.nextServiceDate ? form.nextServiceDate.split("T")[0] : "";
  const plusMonths = (m) => {
    const d = new Date();
    d.setMonth(d.getMonth() + m);
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
  };
  const DATE_PRESETS = [
    { label: "3 meses", value: plusMonths(3) },
    { label: "6 meses", value: plusMonths(6) },
    { label: "1 año", value: plusMonths(12) },
  ];
  const baseKm = Number(service?.mileage) || 0;
  const KM_PRESETS = baseKm
    ? [5000, 10000].map((n) => ({ label: `+${n.toLocaleString("es-PA")} km`, value: String(baseKm + n) }))
    : [];
  const setNextDate = (val) =>
    setForm((p) => ({ ...p, nextServiceDate: val ? new Date(val + "T00:00:00Z").toISOString() : null }));

  return (
    <Modal
      open={open}
      onClose={onClose}
      size="lg"
      closeOnBackdrop={false}
      // Verde del estado al que pasa el servicio: el cierre se siente como tal
      headerClassName="bg-emerald-50 text-emerald-900"
      headerBottom={<div className="h-1 bg-emerald-500/70" aria-hidden="true" />}
      title="Completar servicio"
      description={vehicleLabel || undefined}
      footer={
        <>
          <button onClick={onClose} className={modalStyles.secondary} disabled={loading}>
            Cancelar
          </button>
          <button
            onClick={handleSubmit}
            className={`${modalStyles.primary} bg-emerald-600 hover:bg-emerald-700`}
            disabled={loading}
            aria-label="Confirmar completar servicio"
            title="Completar servicio"
          >
            <CheckCircle2 size={16} />
            {loading ? "Guardando…" : "Completar"}
          </button>
        </>
      }
    >
      {error && (
        <div role="alert" className="animate-fade mb-4 rounded-lg border border-destructive/30 bg-destructive/5 px-3 py-2 text-sm text-destructive">
          {error}
        </div>
      )}

      {/* Qué auto se entrega, para confirmar de un vistazo */}
      {(vehicleTitle || service?.clientName) && (
        <div className="mb-5 flex items-center gap-3 rounded-xl bg-muted/50 px-4 py-3">
          {service?.plateNumber && (
            <span className="shrink-0 rounded-md border border-border bg-card px-2 py-0.5 font-display text-sm font-bold tracking-wider">
              {service.plateNumber}
            </span>
          )}
          <div className="min-w-0">
            <div className="truncate text-sm font-semibold">{vehicleTitle || "Vehículo"}</div>
            {service?.clientName && <div className="truncate text-xs text-muted-foreground">{service.clientName}</div>}
          </div>
        </div>
      )}

      <h3 className="mb-3 text-sm font-bold">Entrega</h3>
      <div className="grid gap-4 sm:grid-cols-2">
        <ModalField label="Estado del vehículo" className="sm:col-span-2">
          <input
            name="vehicleState"
            value={form.vehicleState}
            onChange={handleChange}
            className={modalStyles.input}
            placeholder="Estado actual del vehículo"
          />
        </ModalField>

        <ModalField label="Observaciones finales" className="sm:col-span-2">
          <textarea
            name="finalObservations"
            value={form.finalObservations}
            onChange={handleChange}
            rows={3}
            className={modalStyles.textarea}
            placeholder="Notas adicionales del mecánico"
          />
        </ModalField>

        <ModalField label="Costo">
          <div className="relative">
            <span className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-sm text-muted-foreground">$</span>
            <input
              type="number"
              inputMode="decimal"
              name="cost"
              value={form.cost}
              onChange={handleChange}
              className={`${modalStyles.input} pl-7`}
              min="0"
            />
          </div>
        </ModalField>

        <ModalField label="Entregado por">
          <select name="deliveredBy" value={form.deliveredBy} onChange={handleChange} className={modalStyles.input}>
            {(workers || []).map((w) => (
              <option key={w.id} value={w.id}>
                {w.name}
              </option>
            ))}
          </select>
        </ModalField>
      </div>

      <h3 className="mb-3 mt-6 text-sm font-bold">Próxima visita</h3>
      <div className="grid gap-4 sm:grid-cols-2">
        <ModalField label="Fecha">
          <input
            type="date"
            name="nextServiceDate"
            value={nextDateValue}
            onChange={(e) => setNextDate(e.target.value)}
            className={modalStyles.input}
          />
          <Presets options={DATE_PRESETS} value={nextDateValue} onPick={setNextDate} label="En" />
        </ModalField>

        <ModalField label="Km objetivo" hint={KM_PRESETS.length ? undefined : "Déjalo vacío si no aplica."}>
          <input
            type="number"
            inputMode="numeric"
            name="nextServiceMileageTarget"
            value={form.nextServiceMileageTarget}
            onChange={(e) => setForm((p) => ({ ...p, nextServiceMileageTarget: e.target.value }))}
            className={modalStyles.input}
            placeholder="Ej. 85000"
            min="0"
          />
          <Presets
            options={KM_PRESETS}
            value={String(form.nextServiceMileageTarget)}
            onPick={(v) => setForm((p) => ({ ...p, nextServiceMileageTarget: v }))}
          />
        </ModalField>
      </div>
    </Modal>
  );
}

// Atajos en pastilla bajo un campo. El activo se marca con la marca.
function Presets({ options, value, onPick, label }) {
  if (!options.length) return null;
  return (
    <div className="mt-2 flex flex-wrap items-center gap-1.5">
      {label && <span className="text-xs text-muted-foreground">{label}</span>}
      {options.map((o) => {
        const active = o.value === value;
        return (
          <button
            key={o.value}
            type="button"
            onClick={() => onPick(o.value)}
            aria-pressed={active}
            className={`pressable h-7 rounded-full px-2.5 text-xs font-semibold transition-colors ${
              active ? "bg-brand text-brand-foreground" : "bg-brand-muted text-brand hover:bg-brand/15"
            }`}
          >
            {o.label}
          </button>
        );
      })}
    </div>
  );
}
