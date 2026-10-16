// components/Workers/WorkerDetailModal.jsx
import { useEffect, useState } from "react";
import { getWorkerOverview, deleteWorker, updateWorker } from "@/api/worker";
import { Trash2, Pencil, Save, Ban } from "lucide-react";
import Modal from "@/components/ui/Modal";
import { modalStyles } from "@/components/ui/modalStyles";
import { toast } from "react-toastify";

export default function WorkerDetailModal({ workerId, onClose }) {
  const [data, setData] = useState(null);
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [confirmText, setConfirmText] = useState("");
  const [deleting, setDeleting] = useState(false);
  const [editing, setEditing] = useState(false);
  const [form, setForm] = useState({ name: "", email: "", phone: "", role: "", cedula: "" });
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    getWorkerOverview(workerId).then(d => {
      setData(d);
      setForm({
        name: d.name || "",
        email: d.email || "",
        phone: d.phone || "",
        role: d.role || "",
        cedula: d.cedula || "", // ← requiere que el overview incluya cedula
      });
    }).catch(console.error);
  }, [workerId]);

  const handleDelete = async () => {
    if (!data) return;
    try {
      setDeleting(true);
      await deleteWorker(data.id);
      toast.success("Trabajador eliminado");
      setConfirmOpen(false);
      onClose();
      setTimeout(() => window.location.reload(), 400);
    } catch (e) {
      console.error(e);
      toast.error("No se pudo eliminar");
    } finally {
      setDeleting(false);
    }
  };

  const handleSave = async () => {
    try {
      setSaving(true);
      const updated = await updateWorker(data.id, form);
      toast.success("Trabajador actualizado");
      setData(prev => ({ ...prev, ...updated })); // refresca vista
      setEditing(false);
    } catch (e) {
      console.error(e);
      toast.error("No se pudo actualizar");
    } finally {
      setSaving(false);
    }
  };

  const exactMatch = data && confirmText === data.name;

  return (
    <Modal
      open
      onClose={onClose}
      size="lg"
      closeOnBackdrop={!editing}
      title={data ? data.name : "Cargando…"}
      description={data ? data.role || "Sin rol" : undefined}
      headerExtra={
        data &&
        (!editing ? (
          <button onClick={() => setEditing(true)} className={`${modalStyles.secondary} h-9 px-3`}>
            <Pencil size={15} /> <span className="hidden sm:inline">Editar</span>
          </button>
        ) : null)
      }
      footer={
        data && (
          <div className="flex w-full flex-col-reverse sm:flex-row sm:items-center gap-2">
            <button
              onClick={() => setConfirmOpen(true)}
              className={`${modalStyles.secondary} sm:mr-auto text-destructive border-destructive/30 hover:bg-destructive/5`}
            >
              <Trash2 size={16} /> Eliminar
            </button>
            {editing ? (
              <>
                <button onClick={() => setEditing(false)} className={modalStyles.secondary}>
                  <Ban size={16} /> Cancelar
                </button>
                <button onClick={handleSave} disabled={saving} className={modalStyles.primary}>
                  <Save size={16} /> {saving ? "Guardando…" : "Guardar"}
                </button>
              </>
            ) : (
              <button onClick={onClose} className={modalStyles.secondary}>
                Cerrar
              </button>
            )}
          </div>
        )
      }
    >
      {!data ? (
        <div className="grid gap-3 sm:grid-cols-2" aria-busy="true">
          {Array.from({ length: 4 }).map((_, i) => (
            <div key={i} className="h-16 rounded-xl bg-muted animate-pulse" />
          ))}
        </div>
      ) : !editing ? (
        <div className="animate-fade grid grid-cols-1 sm:grid-cols-2 gap-3">
          <KPI label="Servicios completados" value={data.completedServices} />
          <Info label="Fecha de alta" value={new Date(data.createdAt).toLocaleDateString("es-PA")} />
          <Info label="Correo" value={data.email || "—"} />
          <Info label="Teléfono" value={data.phone || "—"} />
          <Info label="Cédula" value={data.cedula || "—"} />
        </div>
      ) : (
        <div className="animate-fade grid grid-cols-1 sm:grid-cols-2 gap-4">
          <Input name="name" label="Nombre completo" value={form.name} onChange={(e) => setForm((p) => ({ ...p, name: e.target.value }))} autoFocus />
          <Input name="role" label="Rol" value={form.role} onChange={(e) => setForm((p) => ({ ...p, role: e.target.value }))} />
          <Input name="phone" label="Teléfono" value={form.phone} onChange={(e) => setForm((p) => ({ ...p, phone: e.target.value }))} />
          <Input name="cedula" label="Cédula" value={form.cedula} onChange={(e) => setForm((p) => ({ ...p, cedula: e.target.value }))} />
          <div className="sm:col-span-2">
            <Input name="email" label="Correo" value={form.email} onChange={(e) => setForm((p) => ({ ...p, email: e.target.value }))} />
          </div>
        </div>
      )}

      {/* Confirmación de borrado (modal anidado) */}
      {data && (
        <Modal
          open={confirmOpen}
          onClose={() => {
            setConfirmOpen(false);
            setConfirmText("");
          }}
          size="sm"
          title="Eliminar trabajador"
          description="Esta acción es permanente."
          footer={
            <>
              <button
                onClick={() => {
                  setConfirmOpen(false);
                  setConfirmText("");
                }}
                className={modalStyles.secondary}
                disabled={deleting}
              >
                Cancelar
              </button>
              <button onClick={handleDelete} disabled={!exactMatch || deleting} className={modalStyles.danger}>
                {deleting ? "Eliminando…" : "Eliminar definitivamente"}
              </button>
            </>
          }
        >
          <p className="text-sm text-muted-foreground">Para confirmar, escribe exactamente el nombre del trabajador:</p>
          <div className="mt-3 rounded-lg bg-muted px-3 py-2 text-sm font-semibold select-all">{data.name}</div>
          <label className="block mt-4">
            <span className={modalStyles.label}>Confirmación</span>
            <input
              autoFocus
              value={confirmText}
              onChange={(e) => setConfirmText(e.target.value)}
              placeholder="Escribe el nombre exacto"
              className={`mt-1.5 ${modalStyles.input} focus:border-destructive/60 focus:ring-destructive/20`}
            />
          </label>
          <p className="mt-3 text-xs text-muted-foreground">
            Este trabajador tiene <b className="text-foreground">{data.completedServices}</b> servicios completados en el historial.
          </p>
        </Modal>
      )}
    </Modal>
  );
}

function Info({ label, value }) {
  return (
    <div className="rounded-xl border border-border p-3">
      <div className="text-xs text-muted-foreground">{label}</div>
      <div className="mt-0.5 text-sm font-semibold text-foreground truncate">{value}</div>
    </div>
  );
}

function KPI({ label, value }) {
  return (
    <div className="rounded-xl border border-brand/15 bg-brand-muted p-3">
      <div className="text-xs text-brand/80">{label}</div>
      <div className="font-display text-3xl font-bold leading-tight text-brand tabular-nums">{value}</div>
    </div>
  );
}

function Input({ label, ...props }) {
  return (
    <label className="block">
      <span className={modalStyles.label}>{label}</span>
      <input {...props} className={`mt-1.5 ${modalStyles.input}`} />
    </label>
  );
}
