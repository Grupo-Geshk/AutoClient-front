// src/components/Vehicles/AddVehicleModal.jsx
import { useEffect, useState } from "react";
import { Check } from "lucide-react";
import Modal, { ModalField } from "@/components/ui/Modal";
import { modalStyles } from "@/components/ui/modalStyles";
import { createVehicle } from "@/api/vehicles";
import { getClients } from "@/api/clients";
import { uploadImageToImgbb } from "@/api/imgbb";
import { toast } from "react-toastify";

export default function AddVehicleModal({ isOpen, onClose, onVehicleAdded, initialClient = null }) {
  const [form, setForm] = useState({
    plateNumber: "",
    brand: "",
    model: "",
    year: "",
    color: "",
    vin: "",
    mileageAtRegistration: "",
    clientId: "",
    clientName: "",
    imageUrl: "",
  });

  const [clients, setClients] = useState([]);
  const [uploading, setUploading] = useState(false);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (isOpen) getClients().then(setClients).catch(console.error);
  }, [isOpen]);

  // Pre-fill client when initialClient is provided
  useEffect(() => {
    if (isOpen && initialClient) {
      setForm((p) => ({
        ...p,
        clientId: initialClient.id,
        clientName: initialClient.name,
      }));
    }
  }, [isOpen, initialClient]);

  // Reset form when modal closes
  useEffect(() => {
    if (!isOpen) {
      setForm({
        plateNumber: "",
        brand: "",
        model: "",
        year: "",
        color: "",
        vin: "",
        mileageAtRegistration: "",
        clientId: "",
        clientName: "",
        imageUrl: "",
      });
    }
  }, [isOpen]);

  const onChange = (e) => {
    const { name, value } = e.target;
    setForm((p) => ({ ...p, [name]: value }));
  };

  const handleImageUpload = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploading(true);
    try {
      const imageUrl = await uploadImageToImgbb(file);
      setForm((p) => ({ ...p, imageUrl }));
      toast.success("Imagen subida");
    } catch (err) {
      console.error(err);
      toast.error("No se pudo subir la imagen");
    } finally {
      setUploading(false);
    }
  };

  const canSave =
    form.plateNumber &&
    form.brand &&
    form.model &&
    form.year &&
    form.mileageAtRegistration &&
    form.clientId &&
    !uploading &&
    !saving;

  const handleSubmit = async () => {
    if (!canSave) return;
    try {
      setSaving(true);
      await createVehicle(form);
      toast.success("Vehículo registrado");
      onVehicleAdded?.();
      onClose();
    } catch (err) {
      console.error(err);
      toast.error("Error al registrar vehículo");
    } finally {
      setSaving(false);
    }
  };

  const filteredClients = clients.filter((c) =>
    (form.clientName || "")
      .toLowerCase()
      .split(" ")
      .every((word) => c.name.toLowerCase().includes(word))
  );

  return (
    <Modal
      open={isOpen}
      onClose={onClose}
      size="xl"
      closeOnBackdrop={false}
      title="Registrar vehículo"
      description="Completa los datos del vehículo y asígnalo a un cliente."
      footer={
        <>
          <button onClick={onClose} className={modalStyles.secondary} disabled={saving}>
            Cancelar
          </button>
          <button onClick={handleSubmit} disabled={!canSave} className={modalStyles.primary}>
            {saving ? "Guardando…" : "Registrar vehículo"}
          </button>
        </>
      }
    >
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Formulario (2/3) */}
        <div className="lg:col-span-2 grid grid-cols-1 sm:grid-cols-2 gap-4">
          <ModalField label="Placa">
            <input
              name="plateNumber"
              placeholder="Ej. CA1234"
              className={`${modalStyles.input} uppercase`}
              value={form.plateNumber}
              onChange={onChange}
              autoFocus
            />
          </ModalField>
          <ModalField label="Marca">
            <input name="brand" placeholder="Toyota, Hyundai…" className={modalStyles.input} value={form.brand} onChange={onChange} />
          </ModalField>
          <ModalField label="Modelo">
            <input name="model" placeholder="Corolla, Tucson…" className={modalStyles.input} value={form.model} onChange={onChange} />
          </ModalField>
          <ModalField label="Año">
            <input name="year" type="number" inputMode="numeric" placeholder="2018" className={modalStyles.input} value={form.year} onChange={onChange} />
          </ModalField>
          <ModalField label="Color">
            <input name="color" placeholder="Blanco" className={modalStyles.input} value={form.color} onChange={onChange} />
          </ModalField>
          <ModalField label="VIN">
            <input name="vin" placeholder="JTDBU4EE9B9…" className={modalStyles.input} value={form.vin} onChange={onChange} />
          </ModalField>
          <ModalField label="Kilometraje">
            <input
              name="mileageAtRegistration"
              type="number"
              inputMode="numeric"
              placeholder="78500"
              className={modalStyles.input}
              value={form.mileageAtRegistration}
              onChange={onChange}
            />
          </ModalField>

          <div className="sm:col-span-2">
            <span className={modalStyles.label}>Cliente</span>
            <input
              type="text"
              placeholder="Buscar cliente…"
              aria-label="Buscar cliente"
              className={`${modalStyles.input} mt-1.5`}
              value={form.clientName || ""}
              onChange={(e) => {
                const val = e.target.value;
                setForm((p) => ({ ...p, clientName: val, clientId: "" }));
              }}
            />
            <div className="mt-2 max-h-44 overflow-y-auto rounded-lg border border-border divide-y divide-border">
              {filteredClients.map((c) => {
                const selected = form.clientId === c.id;
                return (
                  <button
                    type="button"
                    key={c.id}
                    onClick={() => setForm((p) => ({ ...p, clientId: c.id, clientName: c.name }))}
                    className={`flex w-full items-center justify-between px-3 py-2 text-left text-sm transition-colors ${
                      selected ? "bg-brand-muted font-semibold text-brand" : "hover:bg-muted"
                    }`}
                  >
                    {c.name}
                    {selected && <Check size={16} />}
                  </button>
                );
              })}
              {filteredClients.length === 0 && (
                <div className="px-3 py-2 text-sm text-muted-foreground">No se encontraron resultados</div>
              )}
            </div>
          </div>
        </div>

        {/* Imagen (1/3) */}
        <div className="lg:col-span-1">
          <div className="rounded-xl border border-border bg-muted/40 p-4">
            <div className="text-sm font-semibold">Imagen del vehículo</div>
            <p className="text-xs text-muted-foreground mt-1">Opcional, aparecerá en la ficha del auto.</p>

            <label className="mt-3 block">
              <input
                type="file"
                accept="image/*"
                onChange={handleImageUpload}
                className="block w-full text-sm file:mr-3 file:rounded-md file:border-0 file:bg-brand-muted file:px-3 file:py-1.5 file:text-sm file:font-semibold file:text-brand hover:file:bg-brand/10"
              />
            </label>

            {uploading && <div className="mt-2 text-xs text-muted-foreground animate-pulse">Subiendo…</div>}

            {form.imageUrl ? (
              <img
                src={form.imageUrl}
                alt="Vista previa"
                className="animate-fade mt-3 w-full aspect-video object-cover rounded-lg border border-border"
              />
            ) : (
              <div className="mt-3 w-full aspect-video rounded-lg border border-dashed border-border bg-card grid place-items-center text-xs text-muted-foreground">
                Sin imagen
              </div>
            )}
          </div>
        </div>
      </div>
    </Modal>
  );
}
