// src/components/Services/AddServiceModal.jsx
import { useState, useEffect } from "react";
import { createService } from "@/api/services";
import { getAllWorkers } from "@/api/worker";
import { getServiceTypes } from "@/api/serviceTypes";
import { toast } from "react-toastify";
import ManageServiceTypesModal from "./ManageServiceTypesModal";
import { toLocalInputValue } from "@/utils/dates";
import Modal from "@/components/ui/Modal";
import { modalStyles } from "@/components/ui/modalStyles";

export default function AddServiceModal({
  isOpen,
  onClose,
  lastMileage = 0,
  vehicleId,
  onSuccess,
}) {
  const [form, setForm] = useState({
    entryDate: toLocalInputValue(), // hora local, no UTC
    mileage: lastMileage,
    serviceType: "",
    description: "",
    mechanicNotes: "",
    workerId: "",
  });
  const [touched, setTouched] = useState({});
  const [errors, setErrors] = useState({});
  const [loading, setLoading] = useState(false);
  const [workers, setWorkers] = useState([]);
  const [serviceTypes, setServiceTypes] = useState([]);
  const [manageOpen, setManageOpen] = useState(false);

  // Reset form when modal opens
  useEffect(() => {
    if (isOpen) {
      setForm({
        entryDate: toLocalInputValue(), // hora local, no UTC
        mileage: lastMileage,
        serviceType: "",
        description: "",
        mechanicNotes: "",
        workerId: "",
      });
      setTouched({});
      setErrors({});
      getAllWorkers().then(setWorkers).catch(() => setWorkers([]));
      getServiceTypes().then(setServiceTypes).catch(() => setServiceTypes([]));
    }
  }, [isOpen, lastMileage]);

  // Real-time validation
  useEffect(() => {
    const newErrors = {};

    // Entry date validation
    if (touched.entryDate && !form.entryDate) {
      newErrors.entryDate = "La fecha de entrada es obligatoria";
    }

    // Worker validation
    if (touched.workerId && !form.workerId) {
      newErrors.workerId = "Debe seleccionar un mecánico";
    }

    // Mileage validation
    if (touched.mileage && (!form.mileage || form.mileage < 0)) {
      newErrors.mileage = "Ingrese un kilometraje válido";
    }

    // Service type validation
    if (touched.serviceType && !form.serviceType) {
      newErrors.serviceType = "Debe seleccionar un tipo de servicio";
    }

    setErrors(newErrors);
  }, [form, touched]);

  const handleChange = (e) => {
    const { name, value } = e.target;
    setForm((p) => ({ ...p, [name]: value }));
  };

  const handleBlur = (field) => {
    setTouched((p) => ({ ...p, [field]: true }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    // Mark all required fields as touched
    setTouched({
      entryDate: true,
      workerId: true,
      mileage: true,
      serviceType: true,
    });

    // Check for errors
    if (!form.entryDate || !form.workerId || !form.mileage || !form.serviceType) {
      toast.error("Complete todos los campos obligatorios");
      return;
    }

    if (Object.keys(errors).length > 0) {
      toast.error("Corrija los errores antes de continuar");
      return;
    }

    try {
      setLoading(true);

      await createService({
        vehicleId,
        entryDate: new Date(form.entryDate).toISOString(),
        mileage: parseInt(form.mileage),
        serviceType: form.serviceType,
        description: form.description.trim() || undefined,
        mechanicNotes: form.mechanicNotes.trim() || undefined,
        workerId: form.workerId,
      });

      toast.success("Servicio registrado exitosamente");
      onSuccess?.();
      onClose();
    } catch (err) {
      console.error("Error al crear servicio:", err);
      const errorMessage = err?.response?.data?.message || "No se pudo registrar el servicio";
      toast.error(errorMessage);
    } finally {
      setLoading(false);
    }
  };

  return (
    <Modal
      open={isOpen}
      onClose={onClose}
      size="lg"
      closeOnBackdrop={false}
      title="Nuevo servicio"
      description="Registra la información del servicio a realizar."
      footer={
        <>
          <button type="button" onClick={onClose} disabled={loading} className={modalStyles.secondary}>
            Cancelar
          </button>
          <button type="submit" form="service-form" disabled={loading} className={modalStyles.primary}>
            {loading ? (
              <>
                <Spinner />
                <span>Guardando…</span>
              </>
            ) : (
              <>
                <SaveIcon />
                <span>Registrar servicio</span>
              </>
            )}
          </button>
        </>
      }
    >
      <form id="service-form" onSubmit={handleSubmit} className="space-y-6">
        <section>
          <SectionTitle>Detalles del servicio</SectionTitle>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <InputField
              label="Fecha y hora de entrada"
              name="entryDate"
              type="datetime-local"
              value={form.entryDate}
              onChange={handleChange}
              onBlur={() => handleBlur("entryDate")}
              error={touched.entryDate && errors.entryDate}
              required
              autoFocus
            />
            <InputField
              label="Kilometraje"
              name="mileage"
              type="number"
              value={form.mileage}
              onChange={handleChange}
              onBlur={() => handleBlur("mileage")}
              error={touched.mileage && errors.mileage}
              required
              min="0"
              placeholder="Ej: 50000"
              helperText="Kilometraje actual del vehículo"
            />
            <SelectField
              label="Mecánico responsable"
              name="workerId"
              value={form.workerId}
              onChange={handleChange}
              onBlur={() => handleBlur("workerId")}
              error={touched.workerId && errors.workerId}
              required
              options={workers.map((w) => ({ value: w.id, label: w.name }))}
              placeholder="Seleccione un mecánico"
            />
            <ServiceTypeField
              label="Tipo de servicio"
              name="serviceType"
              value={form.serviceType}
              onChange={handleChange}
              onBlur={() => handleBlur("serviceType")}
              error={touched.serviceType && errors.serviceType}
              required
              options={serviceTypes.map((t) => ({ value: t.serviceTypeName, label: t.serviceTypeName }))}
              placeholder="Seleccione un tipo"
              onManage={() => setManageOpen(true)}
            />
          </div>
        </section>

        <section>
          <SectionTitle>Información adicional</SectionTitle>
          <div className="space-y-4">
            <TextAreaField
              label="Descripción"
              name="description"
              value={form.description}
              onChange={handleChange}
              placeholder="Describa los detalles del servicio (opcional)"
              helperText="Opcional. Detalles generales del trabajo a realizar"
              rows={3}
            />
            <TextAreaField
              label="Notas del mecánico"
              name="mechanicNotes"
              value={form.mechanicNotes}
              onChange={handleChange}
              placeholder="Notas técnicas o diagnóstico inicial (opcional)"
              helperText="Opcional. Observaciones técnicas del mecánico"
              rows={3}
            />
          </div>
        </section>
      </form>

      {/* Modal anidado para gestionar tipos (dentro del panel para que HeadlessUI lo apile) */}
      <ManageServiceTypesModal
        isOpen={manageOpen}
        onClose={() => setManageOpen(false)}
        onChanged={() => getServiceTypes().then(setServiceTypes).catch(() => {})}
      />
    </Modal>
  );
}

/* ========== UI Components ========== */

const fieldClass = (error) =>
  `${modalStyles.input} ${error ? "border-destructive/60 bg-destructive/5 focus:border-destructive focus:ring-destructive/20" : ""}`;

function SectionTitle({ children }) {
  return (
    <h3 className="mb-3 flex items-center gap-2 text-sm font-bold text-foreground">
      <span className="h-3.5 w-1 rounded-full bg-signal" />
      {children}
    </h3>
  );
}

function FieldLabel({ label, required }) {
  return (
    <span className={`${modalStyles.label} flex items-center gap-1`}>
      {label}
      {required && (
        <span className="text-destructive" aria-hidden="true">
          *
        </span>
      )}
    </span>
  );
}

function FieldError({ name, error }) {
  if (!error) return null;
  return (
    <p id={`${name}-error`} className="animate-fade mt-1.5 text-xs text-destructive flex items-center gap-1" role="alert">
      <ErrorIcon />
      {error}
    </p>
  );
}

function InputField({
  label,
  name,
  type = "text",
  value,
  onChange,
  onBlur,
  error,
  required,
  placeholder,
  helperText,
  autoFocus,
  min,
  max,
}) {
  return (
    <label className="block">
      <FieldLabel label={label} required={required} />
      <input
        type={type}
        name={name}
        value={value}
        onChange={onChange}
        onBlur={onBlur}
        placeholder={placeholder}
        autoFocus={autoFocus}
        required={required}
        min={min}
        max={max}
        inputMode={type === "number" ? "numeric" : undefined}
        aria-required={required}
        aria-invalid={!!error}
        aria-describedby={error ? `${name}-error` : helperText ? `${name}-helper` : undefined}
        className={`mt-1.5 ${fieldClass(error)}`}
      />
      <FieldError name={name} error={error} />
      {!error && helperText && (
        <p id={`${name}-helper`} className="mt-1.5 text-xs text-muted-foreground">
          {helperText}
        </p>
      )}
    </label>
  );
}

function SelectField({ label, name, value, onChange, onBlur, error, required, options, placeholder }) {
  return (
    <label className="block">
      <FieldLabel label={label} required={required} />
      <select
        name={name}
        value={value}
        onChange={onChange}
        onBlur={onBlur}
        required={required}
        aria-required={required}
        aria-invalid={!!error}
        aria-describedby={error ? `${name}-error` : undefined}
        className={`mt-1.5 ${fieldClass(error)}`}
      >
        <option value="">{placeholder || "Seleccionar..."}</option>
        {options.map((option) => (
          <option key={option.value} value={option.value}>
            {option.label}
          </option>
        ))}
      </select>
      <FieldError name={name} error={error} />
    </label>
  );
}

function ServiceTypeField({ label, name, value, onChange, onBlur, error, required, options, placeholder, onManage }) {
  return (
    <div className="block">
      <FieldLabel label={label} required={required} />
      <div className="mt-1.5 flex gap-2">
        <select
          name={name}
          value={value}
          onChange={onChange}
          onBlur={onBlur}
          required={required}
          aria-label={label}
          aria-required={required}
          aria-invalid={!!error}
          aria-describedby={error ? `${name}-error` : undefined}
          className={`flex-1 min-w-0 ${fieldClass(error)}`}
        >
          <option value="">{placeholder || "Seleccionar..."}</option>
          {options.map((option) => (
            <option key={option.value} value={option.value}>
              {option.label}
            </option>
          ))}
        </select>
        <button type="button" onClick={onManage} className={`${modalStyles.secondary} shrink-0 px-3`} title="Gestionar tipos de servicio">
          Gestionar
        </button>
      </div>
      <FieldError name={name} error={error} />
    </div>
  );
}

function TextAreaField({ label, name, value, onChange, placeholder, helperText, rows = 3 }) {
  return (
    <label className="block">
      <FieldLabel label={label} />
      <textarea
        name={name}
        value={value}
        onChange={onChange}
        placeholder={placeholder}
        rows={rows}
        aria-describedby={helperText ? `${name}-helper` : undefined}
        className={`mt-1.5 ${modalStyles.textarea}`}
      />
      {helperText && (
        <p id={`${name}-helper`} className="mt-1.5 text-xs text-muted-foreground">
          {helperText}
        </p>
      )}
    </label>
  );
}

/* ========== Icons ========== */

function SaveIcon() {
  return (
    <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
    </svg>
  );
}

function ErrorIcon() {
  return (
    <svg className="w-3.5 h-3.5" fill="currentColor" viewBox="0 0 20 20">
      <path fillRule="evenodd" d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-7 4a1 1 0 11-2 0 1 1 0 012 0zm-1-9a1 1 0 00-1 1v4a1 1 0 102 0V6a1 1 0 00-1-1z" clipRule="evenodd" />
    </svg>
  );
}

function Spinner() {
  return (
    <svg className="animate-spin h-4 w-4" fill="none" viewBox="0 0 24 24">
      <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
      <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z" />
    </svg>
  );
}
