// src/components/Services/modals/EditServiceNotesModal.jsx
import { useEffect, useState } from "react";
import { updateServiceNotes } from "@/api/services";
import Modal from "@/components/ui/Modal";
import { modalStyles } from "@/components/ui/modalStyles";

export default function EditServiceNotesModal({ isOpen, onClose, service, onSaved }) {
  const [notes, setNotes] = useState("");
  const [append, setAppend] = useState(false);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (service) setNotes(service.mechanicNotes || "");
  }, [service]);

  if (!service) return null;

  const MAX = 1000; // respeta [MaxLength(1000)] del modelo
  const remaining = MAX - (notes?.length || 0);

  const handleSave = async () => {
    if (!notes.trim() && append === false) {
      // si reemplaza, no permitir vacío por error; quita este guard si quieres permitir vacío
      return;
    }
    try {
      setSaving(true);
      await updateServiceNotes({ id: service.id, notes, append });
      onSaved?.();
      onClose();
    } finally {
      setSaving(false);
    }
  };

  return (
    <Modal
      open={isOpen}
      onClose={onClose}
      size="md"
      closeOnBackdrop={false}
      // Mismo tono "signal" que el bloque de notas en el detalle del servicio
      headerClassName="bg-signal/15 text-signal-foreground"
      title="Notas del mecánico"
      description={
        <>
          {service.serviceType} · Placa <span className="font-display font-bold tracking-wider">{service.plateNumber}</span>
        </>
      }
      footer={
        <>
          <button onClick={onClose} className={modalStyles.secondary}>
            Cancelar
          </button>
          <button onClick={handleSave} disabled={saving} className={modalStyles.primary}>
            {saving ? "Guardando…" : "Guardar"}
          </button>
        </>
      }
    >
      <label className="block">
        <span className={modalStyles.label}>Notas</span>
        <textarea
          className={`${modalStyles.textarea} mt-1.5`}
          rows={6}
          value={notes}
          onChange={(e) => setNotes(e.target.value.slice(0, MAX))}
          placeholder="Escribe las notas del servicio…"
          autoFocus
        />
      </label>
      <div className="flex items-center justify-between gap-3 mt-2 text-xs text-muted-foreground">
        <label className="inline-flex items-center gap-2 cursor-pointer">
          <input type="checkbox" className="accent-[var(--brand)]" checked={append} onChange={(e) => setAppend(e.target.checked)} />
          Agregar al final (no reemplazar)
        </label>
        <span className={`tabular-nums ${remaining < 50 ? "text-amber-700 font-semibold" : ""}`}>{remaining} caracteres</span>
      </div>
    </Modal>
  );
}
