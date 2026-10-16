// EditVehicleModal.jsx
import { useEffect, useState } from "react";
import Modal, { ModalField } from "@/components/ui/Modal";
import { modalStyles } from "@/components/ui/modalStyles";
import { updateVehicle } from "@/api/vehicles";
import { toast } from "react-toastify";
import { uploadImageToImgbb } from "@/api/imgbb";
import { formatVehicleText } from "@/utils/vehicleText";

export default function EditVehicleModal({
  isOpen,
  onClose,
  vehicle,
  onUpdate,
}) {
  const [formData, setFormData] = useState({ ...vehicle });
  const [uploading, setUploading] = useState(false);
  const [saving, setSaving] = useState(false);

  // Sincroniza cuando cambie el vehículo o se reabra el modal
  useEffect(() => {
    if (isOpen && vehicle) {
      setFormData({
        plateNumber: vehicle.plateNumber || "",
        brand: formatVehicleText(vehicle.brand),
        model: formatVehicleText(vehicle.model),
        year: vehicle.year || "",
        color: vehicle.color || "",
        VIN: vehicle.vin || "", // Map lowercase 'vin' to uppercase 'VIN'
        mileageAtRegistration: vehicle.mileageAtRegistration || "",
        imageUrl: vehicle.imageUrl || "",
      });
    }
  }, [isOpen, vehicle]);

  const handleChange = (e) => {
    setFormData({ ...formData, [e.target.name]: e.target.value });
  };

  const handleImageUpload = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploading(true);
    try {
      const url = await uploadImageToImgbb(file);
      setFormData((prev) => ({ ...prev, imageUrl: url }));
      toast.success("Imagen actualizada");
    } catch (err) {
      toast.error("Error al subir imagen");
      console.error("Error ImgBB:", err);
    } finally {
      setUploading(false);
    }
  };

  const handleSubmit = async () => {
    try {
      setSaving(true);
      await updateVehicle(vehicle.id, {
        plateNumber: (formData.plateNumber || "").toUpperCase().trim(),
        brand: formData.brand,
        model: formData.model,
        year: parseInt(formData.year),
        color: formData.color,
        vin: formData.VIN, // respeta tu forma de mapear VIN -> vin si aplica
        mileageAtRegistration: parseInt(formData.mileageAtRegistration),
        imageUrl: formData.imageUrl,
      });

      toast.success("Vehículo actualizado");
      onUpdate?.({
        ...vehicle,
        plateNumber: (formData.plateNumber || "").toUpperCase().trim(),
        brand: formData.brand,
        model: formData.model,
        year: parseInt(formData.year),
        color: formData.color,
        vin: formData.VIN,
        mileageAtRegistration: parseInt(formData.mileageAtRegistration),
        imageUrl: formData.imageUrl,
      });
      onClose();
    } catch (err) {
      toast.error("Error al actualizar");
      console.error(err);
    } finally {
      setSaving(false);
    }
  };

  return (
    <Modal
      open={isOpen}
      onClose={onClose}
      size="xl"
      closeOnBackdrop={false}
      title="Editar vehículo"
      description="Ajusta los datos del vehículo."
      footer={
        <>
          <button onClick={onClose} disabled={saving} className={modalStyles.secondary}>
            Cancelar
          </button>
          <button onClick={handleSubmit} disabled={saving || uploading} className={modalStyles.primary}>
            {saving ? "Guardando…" : "Guardar"}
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
              value={formData.plateNumber || ""}
              onChange={(e) => setFormData((p) => ({ ...p, plateNumber: e.target.value }))}
              placeholder="Ej. AC1234"
              className={`${modalStyles.input} uppercase tracking-widest`}
            />
          </ModalField>
          <ModalField label="Marca">
            <input name="brand" value={formData.brand || ""} onChange={handleChange} placeholder="Hyundai, Toyota…" className={modalStyles.input} />
          </ModalField>
          <ModalField label="Modelo">
            <input name="model" value={formData.model || ""} onChange={handleChange} placeholder="Tucson, Corolla…" className={modalStyles.input} />
          </ModalField>
          <ModalField label="Año">
            <input name="year" type="number" inputMode="numeric" value={formData.year || ""} onChange={handleChange} placeholder="2020" className={modalStyles.input} />
          </ModalField>
          <ModalField label="Color">
            <input name="color" value={formData.color || ""} onChange={handleChange} placeholder="Negro" className={modalStyles.input} />
          </ModalField>
          <ModalField label="VIN">
            <input name="VIN" value={formData.VIN || ""} onChange={handleChange} placeholder="JTDBU4EE9B9…" className={modalStyles.input} />
          </ModalField>
          <ModalField label="Kilometraje">
            <input
              name="mileageAtRegistration"
              type="number"
              inputMode="numeric"
              value={formData.mileageAtRegistration || ""}
              onChange={handleChange}
              placeholder="78500"
              className={modalStyles.input}
            />
          </ModalField>
        </div>

        {/* Imagen (1/3) */}
        <div className="lg:col-span-1">
          <div className="rounded-xl border border-border bg-muted/40 p-4">
            <div className="text-sm font-semibold">Imagen del vehículo</div>
            <p className="text-xs text-muted-foreground mt-1">Opcional, aparecerá en la ficha del auto.</p>

            {formData.imageUrl ? (
              <img
                key={formData.imageUrl}
                src={formData.imageUrl}
                alt="Vista previa"
                className="animate-fade mt-3 w-full aspect-video object-cover rounded-lg border border-border"
              />
            ) : (
              <div className="mt-3 w-full aspect-video rounded-lg border border-dashed border-border bg-card grid place-items-center text-xs text-muted-foreground">
                Sin imagen
              </div>
            )}

            <label className="mt-3 block">
              <input
                type="file"
                accept="image/*"
                onChange={handleImageUpload}
                className="block w-full text-sm file:mr-3 file:rounded-md file:border-0 file:bg-brand-muted file:px-3 file:py-1.5 file:text-sm file:font-semibold file:text-brand hover:file:bg-brand/10"
              />
            </label>

            {uploading && <div className="mt-2 text-xs text-muted-foreground animate-pulse">Subiendo…</div>}
          </div>
        </div>
      </div>
    </Modal>
  );
}
