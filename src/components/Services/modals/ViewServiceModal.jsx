// src/components/Services/ViewServiceModal.jsx
import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { ArrowUpRight, NotebookPen, CheckCircle2, Pencil, Send, Mail, Check } from "lucide-react";
import { toast } from "react-toastify";
import Modal from "@/components/ui/Modal";
import { modalStyles } from "@/components/ui/modalStyles";
import { adminUpdateService } from "@/api/services";
import { getAllWorkers } from "@/api/worker";
import { sendCompletedEmail, sendUpcomingForService } from "@/api/notifications"; // ⬅️ Notificaciones
import EditServiceNotesModal from "./EditServiceNotesModal";
import { formatVehicleText } from "@/utils/vehicleText";
import { toLocalInputValue, formatDateOnly, daysSince, daysUntilDateOnly } from "@/utils/dates";
import Avatar from "@/components/ui/Avatar";
import { getStrip } from "../panel/serviceStrip";

const EMPTY = "Sin registrar";
const none = (v) => (v === null || v === undefined || v === "" ? EMPTY : v);
const fmt = (n) =>
  n === null || n === undefined || n === ""
    ? EMPTY
    : Number(n).toLocaleString("es-PA");

export default function ViewServiceModal({
  open,
  service,
  onClose,
  onSaved,
  onRequestComplete,
  hideVehicleLink = false, // en la ficha del vehículo el enlace apuntaría a la misma página
}) {
  const { subdomain } = useParams();
  const [edit, setEdit] = useState(false);
  const [saving, setSaving] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);
  const [form, setForm] = useState({});
  const [workers, setWorkers] = useState([]);
  const [editNotesOpen, setEditNotesOpen] = useState(false);

  // ⬇️ estados de envío de correos
  const [sendingCompleted, setSendingCompleted] = useState(false);
  const [sendingUpcoming, setSendingUpcoming] = useState(false);
  const [sent, setSent] = useState({}); // { completed: true, upcoming: true }
  const flashSent = (key) => {
    setSent((p) => ({ ...p, [key]: true }));
    setTimeout(() => setSent((p) => ({ ...p, [key]: false })), 2500);
  };

  useEffect(() => {
    if (open && service) {
      setEdit(false);
      setShowConfirm(false);
      // AUTOLLENADO
      setForm({
        entryDate: service.entryDate ? toLocalInputValue(service.entryDate) : "",
        exitDate: service.exitDate ? toLocalInputValue(service.exitDate) : "",
        mileage: service.mileage ?? "",
        serviceType: service.serviceType ?? "",
        description: service.description ?? "",
        mechanicNotes: service.mechanicNotes ?? "",
        nextServiceDate: service.nextServiceDate
          ? new Date(service.nextServiceDate).toISOString().split("T")[0]
          : "",
        nextServiceMileageTarget: service.nextServiceMileageTarget ?? "",
        cost: service.cost ?? "",
        workerId: service.workerId ?? "",
      });

      // CARGA TRABAJADORES PARA EL DROPDOWN
      getAllWorkers()
        .then((list) => setWorkers(Array.isArray(list) ? list : []))
        .catch(() => setWorkers([]));
    }
  }, [open, service]);

  const buildPayload = () => {
    const p = {};
    if (form.entryDate) p.entryDate = new Date(form.entryDate).toISOString();
    if (form.exitDate) p.exitDate = new Date(form.exitDate).toISOString();
    if (form.mileage !== "") p.mileage = Number(form.mileage);
    if (form.serviceType !== undefined) p.serviceType = form.serviceType;
    if (form.description !== undefined) p.description = form.description;
    if (form.mechanicNotes !== undefined) p.mechanicNotes = form.mechanicNotes;
    if (form.nextServiceDate)
      p.nextServiceDate = new Date(form.nextServiceDate).toISOString();
    if (form.nextServiceMileageTarget !== undefined)
      p.nextServiceMileageTarget = form.nextServiceMileageTarget;
    if (form.cost !== "") p.cost = Number(form.cost);
    if (form.workerId) p.workerId = form.workerId;
    return p;
  };

  if (!service) return null;

  const isPending = !service.exitDate;
  const handleChange = (e) => {
    const { name, value } = e.target;
    setForm((p) => ({ ...p, [name]: value }));
  };

  const doSave = async () => {
    try {
      setSaving(true);
      await adminUpdateService(service.id, buildPayload());
      onSaved?.(); // <- notifica al padre para refrescar lista
      toast.success("Servicio actualizado");
      setEdit(false);
      setShowConfirm(false);
    } catch (e) {
      toast.error(e?.response?.data?.message || "No se pudo guardar el servicio");
    } finally {
      setSaving(false);
    }
  };

  // ⬇️ handlers de notificaciones
  const onResendCompleted = async () => {
    try {
      setSendingCompleted(true);
      await sendCompletedEmail(service.id);
      toast.success("Aviso de auto listo reenviado");
      flashSent("completed");
    } catch (e) {
      toast.error(e?.response?.data?.message || "No se pudo enviar el correo de 'Auto listo'");
    } finally {
      setSendingCompleted(false);
    }
  };

  const onSendUpcoming = async () => {
    try {
      setSendingUpcoming(true);
      await sendUpcomingForService(service.id);
      toast.success("Aviso de próxima visita enviado");
      flashSent("upcoming");
    } catch (e) {
      toast.error(e?.response?.data?.message || "No se pudo enviar el aviso de próxima visita");
    } finally {
      setSendingUpcoming(false);
    }
  };

  const vehicleTitle =
    [formatVehicleText(service.brand), formatVehicleText(service.model), service.year].filter(Boolean).join(" ") ||
    "Vehículo";

  const strip = getStrip(service, isPending);
  const hasValue = (v) => v !== null && v !== undefined && v !== "" && v !== "-";
  const expectedKm = String(service.nextServiceMileageTarget ?? "").replace(/[^\d]/g, "");
  const shortDate = (ds) =>
    ds
      ? new Intl.DateTimeFormat("es-PA", { day: "numeric", month: "short", year: "numeric" })
          .format(new Date(ds))
          .replace(".", "")
      : EMPTY;

  const footer = edit ? (
    showConfirm ? (
      <div className="animate-fade flex w-full flex-col sm:flex-row sm:items-center gap-2">
        <p className="text-sm font-medium sm:mr-auto">¿Guardar los cambios de este servicio?</p>
        <button className={modalStyles.secondary} onClick={() => setShowConfirm(false)}>
          Volver
        </button>
        <button className={modalStyles.primary} onClick={doSave} disabled={saving}>
          {saving ? "Guardando…" : "Confirmar"}
        </button>
      </div>
    ) : (
      <>
        <button className={modalStyles.secondary} onClick={() => setEdit(false)}>
          Cancelar
        </button>
        <button className={modalStyles.primary} onClick={() => setShowConfirm(true)} disabled={saving}>
          Guardar cambios
        </button>
      </>
    )
  ) : isPending ? (
    <>
      <button className={`${modalStyles.secondary} sm:mr-auto`} onClick={onClose}>
        Cerrar
      </button>
      <button className={modalStyles.secondary} onClick={() => setEditNotesOpen(true)}>
        <NotebookPen size={16} /> Editar notas
      </button>
      <button className={modalStyles.primary} onClick={() => onRequestComplete?.(service)}>
        <CheckCircle2 size={16} /> Completar servicio
      </button>
    </>
  ) : (
    <button className={modalStyles.secondary} onClick={onClose}>
      Cerrar
    </button>
  );

  return (
    <Modal
      open={open}
      onClose={onClose}
      size="xl"
      closeOnBackdrop={!edit}
      // Misma franja que la tarjeta: el detalle se lee como la tarjeta ampliada
      headerClassName={strip.tone.band}
      headerBottom={
        <div className={`h-1 ${strip.tone.track}`} aria-hidden="true">
          {strip.pct !== null && (
            <div className={`animate-grow h-full rounded-r-full ${strip.tone.fill}`} style={{ width: `${strip.pct * 100}%` }} />
          )}
        </div>
      }
      title={
        <span className="flex flex-wrap items-center gap-2">
          {vehicleTitle}
          <span className="inline-flex items-center rounded-full bg-card/80 px-2.5 py-0.5 font-sans text-xs font-semibold ring-1 ring-current/15">
            {strip.label}
          </span>
        </span>
      }
      description={
        <span className="flex flex-wrap items-center gap-x-2 gap-y-1">
          {hasValue(service.plateNumber) && (
            <span className="rounded-md border border-current/15 bg-card/80 px-1.5 py-px font-display text-sm font-bold tracking-wider text-foreground">
              {service.plateNumber}
            </span>
          )}
          {[service.serviceType, strip.detail].filter(Boolean).join(" · ")}
        </span>
      }
      headerExtra={
        !isPending && !edit ? (
          <button className={`${modalStyles.secondary} h-9 px-3`} onClick={() => setEdit(true)}>
            <Pencil size={15} /> <span className="hidden sm:inline">Editar</span>
          </button>
        ) : null
      }
      footer={footer}
    >
      {/* Lectura: línea de vida del servicio. Edición (solo completados): los
          mismos datos como campos. */}
      {edit ? (
        <dl className="grid grid-cols-2 sm:grid-cols-4 gap-x-4 gap-y-4 rounded-xl bg-muted/50 px-4 py-4">
          <KeyFact label="Kilometraje">
            <input name="mileage" type="number" inputMode="numeric" min="0" value={form.mileage ?? ""} onChange={handleChange} className={modalStyles.input} />
          </KeyFact>
          <KeyFact label="Costo">
            <input name="cost" type="number" inputMode="decimal" min="0" value={form.cost ?? ""} onChange={handleChange} className={modalStyles.input} />
          </KeyFact>
          <KeyFact label="Recibido">
            <input name="entryDate" type="datetime-local" value={form.entryDate ?? ""} onChange={handleChange} className={modalStyles.input} />
          </KeyFact>
          <KeyFact label="Entregado">
            <input name="exitDate" type="datetime-local" value={form.exitDate ?? ""} onChange={handleChange} className={modalStyles.input} />
          </KeyFact>
        </dl>
      ) : (
        <Lifecycle steps={buildSteps(service, { isPending, shortDate, expectedKm })} />
      )}

      <div className="mt-6 grid gap-x-8 gap-y-6 lg:grid-cols-[minmax(0,1fr)_17rem]">
        {/* Columna principal: el trabajo */}
        <div className="space-y-6 min-w-0">
          <Section title="Trabajo realizado">
            <div className="space-y-4">
              <Field
                edit={edit}
                label="Descripción"
                name="description"
                type="textarea"
                value={form.description}
                display={none(service.description)}
                onChange={handleChange}
              />
              {edit ? (
                <Field
                  edit
                  label="Notas del mecánico"
                  name="mechanicNotes"
                  type="textarea"
                  value={form.mechanicNotes}
                  onChange={handleChange}
                />
              ) : (
                <MechanicNotes notes={service.mechanicNotes} worker={service.workerName} />
              )}
            </div>
          </Section>

          {/* En lectura la próxima revisión ya está en la línea de vida */}
          {edit && (
          <Section title="Próximo servicio">
            <div className="grid grid-cols-2 gap-4">
              <Field
                edit={edit}
                label="Fecha"
                name="nextServiceDate"
                type="date"
                value={form.nextServiceDate}
                display={formatDateOnly(service.nextServiceDate, { day: "numeric", month: "long", year: "numeric" }) ?? EMPTY}
                onChange={handleChange}
              />
              <Field
                edit={edit}
                label="Km objetivo"
                name="nextServiceMileageTarget"
                type="text"
                value={form.nextServiceMileageTarget}
                display={expectedKm ? `${Number(expectedKm).toLocaleString("es-PA")} km` : EMPTY}
                onChange={handleChange}
              />
            </div>
          </Section>
          )}
        </div>

        {/* Lateral: personas y acciones hacia afuera */}
        <aside className="space-y-6 min-w-0 lg:border-l lg:border-border lg:pl-8">
          <Section title="Cliente">
            <div className="flex items-center gap-3">
              <Avatar name={service.clientName} tone="brand" />
              <div className="min-w-0">
                {service.clientId ? (
                  <Link
                    to={`/${subdomain}/clientes/${service.clientId}`}
                    className="block truncate text-sm font-semibold text-foreground hover:text-brand hover:underline underline-offset-2"
                  >
                    {none(service.clientName)}
                  </Link>
                ) : (
                  <span className="block truncate text-sm font-semibold">{none(service.clientName)}</span>
                )}
                {hasValue(service.clientPhone) && <span className="block text-xs text-muted-foreground">{service.clientPhone}</span>}
              </div>
            </div>
            {service.vehicleId && !hideVehicleLink && (
              <Link
                to={`/${subdomain}/autos/${service.vehicleId}`}
                className="group mt-3 flex items-center justify-between rounded-lg border border-border px-3 py-2.5 text-sm font-semibold transition-colors hover:border-brand/40 hover:bg-brand-muted/40"
                title="Abrir la ficha del vehículo con todo su historial"
              >
                Ver ficha del vehículo
                <ArrowUpRight size={16} className="text-muted-foreground transition-transform duration-200 group-hover:-translate-y-0.5 group-hover:translate-x-0.5 group-hover:text-brand" />
              </Link>
            )}
          </Section>

          <Section title="Responsables">
            <div className="space-y-3">
              {edit ? (
                <label className="block">
                  <Label>Mecánico</Label>
                  <select name="workerId" value={form.workerId ?? ""} onChange={handleChange} className={`mt-1 ${modalStyles.input}`}>
                    <option value="">Seleccionar trabajador…</option>
                    {workers.map((w) => (
                      <option key={w.id} value={w.id}>
                        {w.name}
                      </option>
                    ))}
                  </select>
                </label>
              ) : (
                <Person label="Mecánico" name={service.workerName} />
              )}
              {!isPending && <Person label="Entregó" name={service.deliveredBy} />}
              <Read
                label="Registrado en el sistema"
                value={
                  service.createdAt
                    ? new Intl.DateTimeFormat("es-PA", { dateStyle: "medium", timeStyle: "short" }).format(new Date(service.createdAt))
                    : EMPTY
                }
              />
            </div>
          </Section>

          {!isPending && !edit && (
            <Section title="Avisos al cliente">
              <div className="grid gap-2">
                <SendButton
                  icon={Mail}
                  sending={sendingCompleted}
                  sent={sent.completed}
                  onClick={onResendCompleted}
                  title="Reenviar al cliente el correo de que su auto está listo"
                >
                  Reenviar "auto listo"
                </SendButton>
                {service.nextServiceDate && (
                  <SendButton
                    icon={Send}
                    sending={sendingUpcoming}
                    sent={sent.upcoming}
                    onClick={onSendUpcoming}
                    title="Avisar por correo la fecha de la próxima visita"
                  >
                    Avisar próxima visita
                  </SendButton>
                )}
              </div>
            </Section>
          )}
        </aside>
      </div>

      {/* Modal anidado: dentro del panel para que HeadlessUI lo apile encima */}
      <EditServiceNotesModal
        isOpen={editNotesOpen}
        onClose={() => setEditNotesOpen(false)}
        service={service}
        onSaved={() => {
          setEditNotesOpen(false);
          onSaved?.();
        }}
      />
    </Modal>
  );
}

/* ===== Componentes UI internos ===== */

function Section({ title, children }) {
  return (
    <section>
      <h3 className="mb-3 text-sm font-bold text-foreground">{title}</h3>
      {children}
    </section>
  );
}

// Solo se usa en edición: etiqueta + campo
function KeyFact({ label, children }) {
  return (
    <div className="min-w-0">
      <dt className="text-xs text-muted-foreground">{label}</dt>
      <dd className="mt-1">{children}</dd>
    </div>
  );
}

// Botón de envío con tres estados: normal, enviando y enviado (confirmación en sitio)
function SendButton(props) {
  const { icon: SendIcon, sending, sent, onClick, title, children } = props;
  return (
    <button
      onClick={onClick}
      disabled={sending || sent}
      title={title}
      className={`pressable inline-flex h-10 items-center gap-2 rounded-lg border px-3 text-sm font-semibold transition-colors duration-200 ${
        sent
          ? "border-emerald-600/30 bg-emerald-50 text-emerald-800"
          : "border-border bg-card text-foreground hover:bg-muted disabled:opacity-60"
      }`}
    >
      {sent ? <Check size={16} className="animate-fade" /> : <SendIcon size={16} className={sending ? "animate-pulse" : ""} />}
      <span className="truncate">{sent ? "Enviado" : sending ? "Enviando…" : children}</span>
    </button>
  );
}

function Label({ children }) {
  return <span className="block text-xs text-muted-foreground">{children}</span>;
}
function Read({ label, value }) {
  return (
    <div className="min-w-0">
      <Label>{label}</Label>
      <div className="mt-0.5 text-sm font-semibold text-foreground break-words whitespace-pre-line">{value}</div>
    </div>
  );
}
function Field({ edit, label, name, type = "text", value, display, onChange, ...rest }) {
  if (!edit) return <Read label={label} value={display} />;

  if (type === "textarea") {
    return (
      <label className="min-w-0 block">
        <Label>{label}</Label>
        <textarea
          name={name}
          value={value ?? ""}
          onChange={onChange}
          rows={4}
          className={`mt-1 ${modalStyles.textarea}`}
          {...rest}
        />
      </label>
    );
  }

  return (
    <label className="min-w-0 block">
      <Label>{label}</Label>
      <input name={name} type={type} value={value ?? ""} onChange={onChange} className={`mt-1 ${modalStyles.input}`} {...rest} />
    </label>
  );
}

const plural = (n, one, many) => `${n} ${n === 1 ? one : many}`;
const LATE_DAYS = 5; // igual que la franja de la tarjeta

// Pasos de la línea de vida. state: done | current | late | next | warn | todo
function buildSteps(service, { isPending, shortDate, expectedKm }) {
  const km = (n) => (n === null || n === undefined || n === "" ? null : `${Number(n).toLocaleString("es-PA")} km`);
  const targetKm = expectedKm ? km(expectedKm) : null;
  const nextDate = formatDateOnly(service.nextServiceDate, { day: "numeric", month: "short", year: "numeric" });

  const received = { label: "Recibido", value: service.entryDate ? shortDate(service.entryDate) : EMPTY, sub: km(service.mileage), state: "done" };

  if (isPending) {
    const days = daysSince(service.entryDate);
    return [
      received,
      {
        label: "En taller",
        value: days === null ? EMPTY : days <= 0 ? "Ingresó hoy" : plural(days, "día", "días"),
        sub: "En curso",
        state: days !== null && days >= LATE_DAYS ? "late" : "current",
      },
      { label: "Entregado", value: "Pendiente", state: "todo" },
      { label: "Próxima revisión", value: nextDate ?? "Sin programar", sub: targetKm, state: "todo" },
    ];
  }

  const stayed = service.entryDate && service.exitDate ? daysSince(service.entryDate, new Date(service.exitDate)) : null;
  const left = daysUntilDateOnly(service.nextServiceDate);
  const cost = service.cost === null || service.cost === undefined || service.cost === "" ? null : `$${fmt(service.cost)}`;

  let next;
  if (left === null) next = { value: "Sin programar", sub: targetKm, state: "todo" };
  else if (left < 0) next = { value: nextDate, sub: `Vencida hace ${plural(-left, "día", "días")}`, state: "warn" };
  else
    next = {
      value: nextDate,
      sub: [left === 0 ? "Hoy" : `En ${plural(left, "día", "días")}`, targetKm].filter(Boolean).join(" · "),
      state: "next",
    };

  return [
    received,
    {
      label: "En taller",
      value: stayed === null ? EMPTY : stayed <= 0 ? "Mismo día" : plural(stayed, "día", "días"),
      state: "done",
    },
    { label: "Entregado", value: shortDate(service.exitDate), sub: cost, state: "done" },
    { label: "Próxima revisión", ...next },
  ];
}

const DOT = {
  done: "bg-brand text-brand-foreground",
  current: "bg-amber-500 text-white",
  late: "bg-rose-500 text-white",
  warn: "bg-amber-500 text-white",
  next: "border-2 border-brand bg-brand-muted text-brand",
  todo: "border-2 border-border bg-card text-muted-foreground",
};
const STATE_TEXT = {
  current: "text-amber-800",
  late: "text-rose-700",
  warn: "text-amber-800",
  next: "text-brand",
};
// Un tramo se pinta con la marca si el paso al que llega ya ocurrió o está en curso
const reached = (state) => state !== "todo" && state !== "next" && state !== "warn";

// Recorrido horizontal (vertical en móvil). Al abrir se dibuja de izquierda a
// derecha: cada tramo crece y luego aparece el paso siguiente.
function Lifecycle({ steps }) {
  return (
    <ol className="grid gap-0 rounded-xl bg-muted/50 px-4 py-4 sm:grid-cols-4 sm:gap-3 sm:px-5" aria-label="Recorrido del servicio">
      {steps.map((step, i) => {
        const last = i === steps.length - 1;
        const nextReached = !last && reached(steps[i + 1].state);
        const pulsing = step.state === "current" || step.state === "late";
        return (
          <li key={step.label} className="flex gap-3 sm:block">
            {/* Punto + tramo hacia el siguiente */}
            <div className="flex flex-col items-center sm:flex-row">
              <span className={`animate-step relative grid h-7 w-7 shrink-0 place-items-center rounded-full ${DOT[step.state]}`} style={{ "--i": i }}>
                {pulsing && (
                  <span className={`animate-step-ping absolute inset-0 rounded-full opacity-0 ${step.state === "late" ? "bg-rose-500" : "bg-amber-500"}`} aria-hidden="true" />
                )}
                {step.state === "done" ? (
                  <Check size={15} strokeWidth={3} />
                ) : (
                  <span className="relative h-2 w-2 rounded-full bg-current" />
                )}
              </span>
              {!last && (
                <span
                  className={`my-1 w-0.5 flex-1 rounded-full sm:my-0 sm:ml-2 sm:h-0.5 sm:w-auto sm:animate-step-line ${
                    nextReached ? "bg-brand" : "bg-border"
                  }`}
                  style={{ "--i": i + 1 }}
                  aria-hidden="true"
                />
              )}
            </div>
            <div className={`min-w-0 sm:mt-2.5 ${last ? "" : "pb-4 sm:pb-0"}`}>
              <div className="text-xs text-muted-foreground">{step.label}</div>
              <div className={`mt-0.5 text-sm font-semibold ${STATE_TEXT[step.state] || "text-foreground"}`}>{step.value}</div>
              {step.sub && <div className={`text-xs ${STATE_TEXT[step.state] || "text-muted-foreground"}`}>{step.sub}</div>}
            </div>
          </li>
        );
      })}
    </ol>
  );
}

// Notas del mecánico: bloque con el tono "signal" de la paleta para que se
// distingan de la descripción. Sin franja lateral (la evitamos en todo el sistema).
function MechanicNotes({ notes, worker }) {
  const has = notes !== null && notes !== undefined && String(notes).trim() !== "" && notes !== "-";
  if (!has) return <Read label="Notas del mecánico" value={EMPTY} />;
  return (
    <figure className="rounded-xl bg-signal/15 px-4 py-3.5 text-signal-foreground">
      <figcaption className="mb-1.5 flex items-center gap-1.5 text-xs font-semibold">
        <NotebookPen size={14} aria-hidden="true" />
        Notas del mecánico{worker ? ` · ${worker}` : ""}
      </figcaption>
      <blockquote className="whitespace-pre-line break-words text-sm leading-relaxed">{notes}</blockquote>
    </figure>
  );
}

function Person({ label, name }) {
  const has = name !== null && name !== undefined && String(name).trim() !== "";
  return (
    <div className="flex min-w-0 items-center gap-2.5">
      <Avatar name={has ? name : ""} tone={has ? "soft" : "muted"} size="sm" />
      <div className="min-w-0">
        <Label>{label}</Label>
        <div className={`truncate text-sm font-semibold ${has ? "text-foreground" : "font-normal text-muted-foreground"}`}>
          {has ? name : EMPTY}
        </div>
      </div>
    </div>
  );
}
