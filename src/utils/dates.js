// Utilidades de fecha compartidas. El back guarda todo en UTC.

const pad = (n) => String(n).padStart(2, "0");

// Valor para <input type="datetime-local">, que espera la hora LOCAL.
// toISOString().slice(0, 16) da la hora UTC: en Panamá queda 5 h adelantada.
export const toLocalInputValue = (value = new Date()) => {
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return "";
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
};

// Fechas sin hora (p. ej. próximo servicio) se guardan como medianoche UTC
// ("2026-11-01T00:00:00Z"). Formateadas en hora local caen el día anterior,
// así que se muestran en UTC.
export const formatDateOnly = (value, options = { day: "2-digit", month: "short", year: "numeric" }) =>
  value ? new Intl.DateTimeFormat("es-PA", { ...options, timeZone: "UTC" }).format(new Date(value)) : null;

const DAY_MS = 86_400_000;
// Día calendario local como número comparable (sin horas ni cambios de horario).
const localDay = (d) => Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) / DAY_MS;

// Días calendario desde una fecha con hora (p. ej. ingreso al taller) hasta hoy.
export const daysSince = (value, now = new Date()) => {
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return null;
  return localDay(now) - localDay(d);
};

// Días calendario desde hoy hasta una fecha sin hora (guardada como medianoche UTC).
// Negativo si ya pasó.
export const daysUntilDateOnly = (value, now = new Date()) => {
  const d = new Date(value);
  if (!value || Number.isNaN(d.getTime())) return null;
  return Math.round(d.getTime() / DAY_MS) - localDay(now);
};
