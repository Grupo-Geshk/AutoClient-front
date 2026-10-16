// src/components/Services/CompleteServiceModal.jsx
import { useEffect, useState } from "react";
import { CheckCircle2 } from "lucide-react";
import Modal, { ModalField } from "@/components/ui/Modal";
import { modalStyles } from "@/components/ui/modalStyles";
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

  return (
    <Modal
      open={open}
      onClose={onClose}
      size="lg"
      closeOnBackdrop={false}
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

        <ModalField label="Próximo servicio">
          <input
            type="date"
            name="nextServiceDate"
            value={form.nextServiceDate ? form.nextServiceDate.split("T")[0] : ""}
            onChange={(e) => {
              const val = e.target.value;
              setForm((p) => ({
                ...p,
                nextServiceDate: val ? new Date(val + "T00:00:00Z").toISOString() : null,
              }));
            }}
            className={modalStyles.input}
          />
        </ModalField>

        <ModalField label="Km objetivo próxima visita" hint="Déjalo vacío si no aplica.">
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
    </Modal>
  );
}
