// src/components/Services/ManageServiceTypesModal.jsx
import { useEffect, useState } from "react";
import { Plus, Pencil, Trash2 } from "lucide-react";
import Modal from "@/components/ui/Modal";
import { modalStyles } from "@/components/ui/modalStyles";
import {
  getServiceTypes,
  createServiceType,
  deleteServiceType,
  renameServiceType,
} from "@/api/serviceTypes";

export default function ManageServiceTypesModal({ isOpen, onClose, onChanged }) {
  const [items, setItems] = useState([]);
  const [newName, setNewName] = useState("");
  const [editing, setEditing] = useState(null); // { id, name } si estás renombrando
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (isOpen) {
      getServiceTypes().then(setItems);
      setNewName("");
      setEditing(null);
    }
  }, [isOpen]);

  const addItem = async () => {
    if (!newName.trim()) return;
    setSaving(true);
    try {
      await createServiceType(newName.trim());
      const list = await getServiceTypes();
      setItems(list);
      setNewName("");
      onChanged?.();
    } finally {
      setSaving(false);
    }
  };

  const removeItem = async (id) => {
    setSaving(true);
    try {
      await deleteServiceType(id);
      const list = await getServiceTypes();
      setItems(list);
      onChanged?.();
    } finally {
      setSaving(false);
    }
  };

  const doRename = async () => {
    if (!editing?.id || !editing?.name?.trim()) {
      setEditing(null);
      return;
    }
    setSaving(true);
    try {
      await renameServiceType(editing.id, null, editing.name.trim());
      const list = await getServiceTypes();
      setItems(list);
      setEditing(null);
      onChanged?.();
    } finally {
      setSaving(false);
    }
  };

  const smallBtn =
    "pressable inline-flex items-center gap-1 h-8 rounded-md border border-border px-2.5 text-xs font-semibold hover:bg-muted";

  return (
    <Modal
      open={isOpen}
      onClose={onClose}
      size="md"
      title="Tipos de servicio"
      description="Los tipos aparecen al registrar un servicio."
      footer={
        <button onClick={onClose} className={modalStyles.secondary}>
          Cerrar
        </button>
      }
    >
      <div className="space-y-4">
        {/* Agregar nuevo */}
        <form
          className="flex gap-2"
          onSubmit={(e) => {
            e.preventDefault();
            addItem();
          }}
        >
          <input
            className={`${modalStyles.input} flex-1`}
            placeholder="Nuevo tipo de servicio"
            aria-label="Nuevo tipo de servicio"
            value={newName}
            onChange={(e) => setNewName(e.target.value)}
          />
          <button type="submit" disabled={saving || !newName.trim()} className={modalStyles.primary}>
            <Plus size={16} /> Añadir
          </button>
        </form>

        {/* Lista */}
        <ul className="divide-y divide-border rounded-xl border border-border">
          {items.map((it) => (
            <li key={it.id} className="flex items-center gap-2 px-3 py-2">
              {editing?.id === it.id ? (
                <>
                  <input
                    className={`${modalStyles.input} h-8 flex-1`}
                    value={editing.name}
                    onChange={(e) => setEditing({ ...editing, name: e.target.value })}
                    onKeyDown={(e) => e.key === "Enter" && doRename()}
                    autoFocus
                  />
                  <button onClick={doRename} className={`${smallBtn} border-transparent bg-brand text-brand-foreground hover:bg-brand/90`}>
                    Guardar
                  </button>
                  <button onClick={() => setEditing(null)} className={smallBtn}>
                    Cancelar
                  </button>
                </>
              ) : (
                <>
                  <span className="flex-1 min-w-0 truncate text-sm">{it.serviceTypeName}</span>
                  <button
                    onClick={() => setEditing({ id: it.id, name: it.serviceTypeName })}
                    className={smallBtn}
                    title="Renombrar"
                  >
                    <Pencil size={13} /> <span className="hidden sm:inline">Renombrar</span>
                  </button>
                  <button
                    onClick={() => removeItem(it.id)}
                    className={`${smallBtn} text-destructive border-destructive/25 hover:bg-destructive/10`}
                    title="Eliminar"
                    aria-label={`Eliminar ${it.serviceTypeName}`}
                  >
                    <Trash2 size={13} /> <span className="hidden sm:inline">Eliminar</span>
                  </button>
                </>
              )}
            </li>
          ))}
          {items.length === 0 && <li className="p-4 text-sm text-muted-foreground">No hay tipos de servicio aún.</li>}
        </ul>
      </div>
    </Modal>
  );
}
