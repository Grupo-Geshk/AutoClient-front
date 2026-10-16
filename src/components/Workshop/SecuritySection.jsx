import { useState } from "react";
import { toast } from "react-toastify";
import { KeyRound, LogOut } from "lucide-react";
import { changePassword, logoutAll } from "@/api/auth";
import Modal from "@/components/ui/Modal";
import { modalStyles } from "@/components/ui/modalStyles";

// Mismas reglas que valida el back (AuthController.ValidateNewPassword)
const passwordProblem = (pwd, current) => {
  if (pwd.length < 8) return "Al menos 8 caracteres.";
  if (!/[a-zA-ZÀ-ÿ]/.test(pwd) || !/\d/.test(pwd)) return "Usa letras y números.";
  if (pwd === current) return "Debe ser distinta de la actual.";
  return null;
};

const EMPTY = { current: "", next: "", confirm: "" };

export default function SecuritySection() {
  const [pwdOpen, setPwdOpen] = useState(false);
  const [logoutOpen, setLogoutOpen] = useState(false);
  const [form, setForm] = useState(EMPTY);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  const problem = form.next ? passwordProblem(form.next, form.current) : null;
  const mismatch = form.confirm && form.confirm !== form.next;
  const canSave = form.current && form.next && !problem && form.confirm === form.next && !busy;

  const closePwd = () => {
    setPwdOpen(false);
    setForm(EMPTY);
    setError("");
  };

  const savePassword = async (e) => {
    e.preventDefault();
    if (!canSave) return;
    setBusy(true);
    setError("");
    try {
      await changePassword({ currentPassword: form.current, newPassword: form.next });
      toast.success("Contraseña actualizada. Se cerró la sesión en los demás equipos.");
      closePwd();
    } catch (err) {
      setError(err.response?.data?.message || "No se pudo cambiar la contraseña.");
    } finally {
      setBusy(false);
    }
  };

  const confirmLogoutAll = async () => {
    setBusy(true);
    try {
      await logoutAll();
    } catch {
      toast.error("No se pudo cerrar las sesiones. Inténtalo de nuevo.");
      setBusy(false);
    }
  };

  const set = (k) => (e) => setForm((f) => ({ ...f, [k]: e.target.value }));
  const row = "flex flex-col gap-3 rounded-xl bg-muted/60 p-4 sm:flex-row sm:items-center sm:justify-between sm:gap-4";
  const action =
    "pressable inline-flex h-10 shrink-0 items-center justify-center gap-1.5 rounded-lg border border-border bg-card px-4 text-sm font-semibold hover:bg-muted";

  return (
    <section className="bg-card rounded-2xl border border-border overflow-hidden">
      <div className="px-6 py-4 border-b border-border">
        <h2 className="text-lg font-semibold text-foreground">Seguridad</h2>
        <p className="text-sm text-muted-foreground">Acceso al panel del taller</p>
      </div>

      <div className="p-6 space-y-3">
        <div className={row}>
          <div>
            <p className="font-medium text-foreground">Contraseña</p>
            <p className="text-sm text-muted-foreground">Al cambiarla se cierra la sesión en los demás equipos.</p>
          </div>
          <button onClick={() => setPwdOpen(true)} className={action}>
            <KeyRound size={16} /> Cambiar contraseña
          </button>
        </div>

        <div className={row}>
          <div>
            <p className="font-medium text-foreground">Sesiones abiertas</p>
            <p className="text-sm text-muted-foreground">
              Útil si perdiste un equipo o alguien más conoce la contraseña.
            </p>
          </div>
          <button
            onClick={() => setLogoutOpen(true)}
            className={`${action} text-destructive hover:border-destructive/30 hover:bg-destructive/5`}
          >
            <LogOut size={16} /> Cerrar sesión en todos los equipos
          </button>
        </div>
      </div>

      <Modal
        open={pwdOpen}
        onClose={closePwd}
        size="sm"
        title="Cambiar contraseña"
        closeOnBackdrop={false}
        footer={
          <>
            <button type="button" onClick={closePwd} className={modalStyles.secondary}>
              Cancelar
            </button>
            <button type="submit" form="change-password" disabled={!canSave} className={modalStyles.primary}>
              {busy ? "Guardando..." : "Guardar contraseña"}
            </button>
          </>
        }
      >
        <form id="change-password" onSubmit={savePassword} className="space-y-4">
          {error && (
            <p role="alert" className="rounded-lg border border-destructive/30 bg-destructive/5 px-3 py-2 text-sm text-destructive">
              {error}
            </p>
          )}
          <label className="block">
            <span className={modalStyles.label}>Contraseña actual</span>
            <input
              type="password"
              autoComplete="current-password"
              value={form.current}
              onChange={set("current")}
              className={`${modalStyles.input} mt-1.5 w-full`}
            />
          </label>
          <label className="block">
            <span className={modalStyles.label}>Nueva contraseña</span>
            <input
              type="password"
              autoComplete="new-password"
              value={form.next}
              onChange={set("next")}
              aria-invalid={!!problem}
              className={`${modalStyles.input} mt-1.5 w-full`}
            />
            <span className={`mt-1 block text-xs ${problem ? "text-destructive" : "text-muted-foreground"}`}>
              {problem || "Mínimo 8 caracteres, con letras y números."}
            </span>
          </label>
          <label className="block">
            <span className={modalStyles.label}>Repite la nueva contraseña</span>
            <input
              type="password"
              autoComplete="new-password"
              value={form.confirm}
              onChange={set("confirm")}
              aria-invalid={!!mismatch}
              className={`${modalStyles.input} mt-1.5 w-full`}
            />
            {mismatch && <span className="mt-1 block text-xs text-destructive">No coincide con la nueva contraseña.</span>}
          </label>
        </form>
      </Modal>

      <Modal
        open={logoutOpen}
        onClose={() => !busy && setLogoutOpen(false)}
        size="sm"
        title="¿Cerrar sesión en todos los equipos?"
        description="También se cerrará aquí. Tendrás que volver a entrar con tu usuario y contraseña en cada equipo."
        footer={
          <>
            <button onClick={() => setLogoutOpen(false)} disabled={busy} className={modalStyles.secondary}>
              Cancelar
            </button>
            <button onClick={confirmLogoutAll} disabled={busy} className={modalStyles.danger}>
              {busy ? "Cerrando..." : "Cerrar todas las sesiones"}
            </button>
          </>
        }
      />
    </section>
  );
}
