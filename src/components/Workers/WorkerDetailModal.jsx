// components/Workers/WorkerDetailModal.jsx
import { useEffect, useState } from "react";
import { getWorkerOverview, deleteWorker, updateWorker } from "@/api/worker";
import { Trash2, Pencil, Save, Ban } from "lucide-react";
import Modal from "@/components/ui/Modal";
import { modalStyles } from "@/components/ui/modalStyles";
import { toast } from "react-toastify";
import Avatar from "@/components/ui/Avatar";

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
      title={
        data ? (
          <span className="flex items-center gap-3">
            <Avatar name={data.name} tone="brand" size="lg" />
            <span className="min-w-0 truncate">{data.name}</span>
          </span>
        ) : (
          "Cargando…"
        )
      }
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
        <div className="animate-fade space-y-5">
          <KPI label="Servicios completados" value={data.completedServices} since={data.createdAt} />
          <dl className="grid grid-cols-1 gap-x-6 gap-y-4 sm:grid-cols-2">
            <Info label="Correo" value={data.email} />
            <Info label="Teléfono" value={data.phone} />
            <Info label="Cédula" value={data.cedula} />
            <Info label="Fecha de alta" value={new Date(data.createdAt).toLocaleDateString("es-PA")} />
          </dl>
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

// Datos planos (sin cajas): el modal ya es la superficie
function Info({ label, value }) {
  return (
    <div className="min-w-0">
      <dt className="text-xs text-muted-foreground">{label}</dt>
      <dd className={`mt-0.5 truncate text-sm ${value ? "font-semibold text-foreground" : "text-muted-foreground"}`}>
        {value || "Sin registrar"}
      </dd>
    </div>
  );
}

// El dato que importa del trabajador: ocupa la zona de color de la marca
function KPI({ label, value, since }) {
  const months = since ? Math.max(1, Math.round((Date.now() - new Date(since).getTime()) / (30.44 * 86400000))) : null;
  const perMonth = months && value ? (value / months).toFixed(1).replace(".", ",") : null;
  return (
    <div className="flex items-end justify-between gap-4 rounded-xl bg-brand-muted px-4 py-3.5 text-brand">
      <div>
        <div className="text-xs font-medium">{label}</div>
        <div className="font-display text-4xl font-bold leading-none tabular-nums mt-1">{value}</div>
      </div>
      {perMonth && (
        <div className="text-right text-xs font-medium">
          <span className="font-display text-xl font-bold tabular-nums">{perMonth}</span> al mes
          <div className="opacity-80">promedio desde el alta</div>
        </div>
      )}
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
