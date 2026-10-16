// Datos compartidos por la tarjeta y la fila de Servicios: valores vacíos,
// formato de números y la franja de estado/avance.
import { daysSince, daysUntilDateOnly } from "@/utils/dates";

export const isValidValue = (v) => {
  if (v === null || v === undefined || v === "" || v === "-") return false;
  if (typeof v === "number" && isNaN(v)) return false;
  return true;
};

export const fmt = (n) => (isValidValue(n) ? Number(n).toLocaleString("es-PA") : null);

const plural = (n, one, many) => `${n} ${n === 1 ? one : many}`;

// Días en taller a partir de los cuales el pendiente se marca como demorado.
const LATE_DAYS = 5;
// Escala de la barra de pendientes: una semana llena la barra.
const SCALE_DAYS = 7;

const TONES = {
  pending: { band: "bg-amber-50 text-amber-900", track: "bg-amber-200/70", fill: "bg-amber-500" },
  late: { band: "bg-rose-50 text-rose-900", track: "bg-rose-200/70", fill: "bg-rose-500" },
  done: { band: "bg-emerald-50 text-emerald-900", track: "bg-emerald-200/70", fill: "bg-emerald-500" },
  overdue: { band: "bg-emerald-50 text-emerald-900", track: "bg-amber-200/70", fill: "bg-amber-500" },
};

// Franja superior: estado + un dato de avance.
// - Pendiente: días que lleva en el taller (se pone rojo desde LATE_DAYS).
// - Completado: tiempo transcurrido hacia la próxima revisión. Se usa la fecha y
//   no los km porque el servicio no trae el km actual del vehículo.
export function getStrip(service, pending) {
  if (pending) {
    const days = daysSince(service.entryDate);
    if (days === null) return { tone: TONES.pending, label: "Pendiente", detail: null, pct: null };
    return {
      tone: days >= LATE_DAYS ? TONES.late : TONES.pending,
      label: "Pendiente",
      detail: days <= 0 ? "Ingresó hoy" : `${plural(days, "día", "días")} en taller`,
      pct: Math.max(0.06, Math.min(days / SCALE_DAYS, 1)),
    };
  }

  const left = daysUntilDateOnly(service.nextServiceDate);
  if (left === null) return { tone: TONES.done, label: "Completado", detail: null, pct: null };
  if (left < 0)
    return {
      tone: TONES.overdue,
      label: "Completado",
      detail: `Revisión vencida hace ${plural(-left, "día", "días")}`,
      pct: 1,
    };

  const elapsed = Math.max(daysSince(service.exitDate) ?? 0, 0);
  return {
    tone: TONES.done,
    label: "Completado",
    detail: left === 0 ? "Revisión hoy" : `Revisión en ${plural(left, "día", "días")}`,
    pct: Math.max(0.04, elapsed / (elapsed + left || 1)),
  };
}
