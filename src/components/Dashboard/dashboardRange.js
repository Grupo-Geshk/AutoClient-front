// Filtros del dashboard: se guardan en la URL para sobrevivir recargas y
// poder compartir la vista. ?periodo=mes&mecanico=<id>&desde=2026-10-01&hasta=2026-10-12

export const PERIODS = [
  { key: "hoy", label: "Hoy" },
  { key: "semana", label: "Esta semana" },
  { key: "mes", label: "Este mes" },
  { key: "mes-pasado", label: "Mes pasado" },
  { key: "anio", label: "Este año" },
  { key: "todo", label: "Todo" },
];

export const DEFAULT_PERIOD = "semana";

// Inicio del rango "Todo": anterior a cualquier dato posible del taller
const ALL_TIME_START = new Date(2000, 0, 1);

const pad = (n) => String(n).padStart(2, "0");
export const toYmd = (d) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;

const parseYmd = (s) => {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(s || "");
  if (!m) return null;
  const d = new Date(Number(m[1]), Number(m[2]) - 1, Number(m[3]));
  return isNaN(d) ? null : d;
};

const startOfDay = (d) => new Date(d.getFullYear(), d.getMonth(), d.getDate());
const endOfDay = (d) => new Date(d.getFullYear(), d.getMonth(), d.getDate(), 23, 59, 59, 999);

function startOfWeek(d) {
  const x = startOfDay(d);
  x.setDate(x.getDate() - ((x.getDay() + 6) % 7)); // lunes
  return x;
}

/** Rango { key, start, end, granularity } a partir de los parámetros de la URL. */
export function rangeFromParams(params, now = new Date()) {
  const key = params.get("periodo") || DEFAULT_PERIOD;
  const y = now.getFullYear();
  const m = now.getMonth();

  switch (key) {
    case "hoy":
      return { key, start: startOfDay(now), end: endOfDay(now), granularity: "day" };
    case "mes":
      return { key, start: new Date(y, m, 1), end: endOfDay(new Date(y, m + 1, 0)), granularity: "month" };
    case "mes-pasado":
      return { key, start: new Date(y, m - 1, 1), end: endOfDay(new Date(y, m, 0)), granularity: "month" };
    case "anio":
      return { key, start: new Date(y, 0, 1), end: endOfDay(new Date(y, 11, 31)), granularity: "year" };
    case "todo":
      return { key, start: ALL_TIME_START, end: endOfDay(now), granularity: "all" };
    case "personalizado": {
      let a = parseYmd(params.get("desde"));
      let b = parseYmd(params.get("hasta"));
      if (a && b) {
        if (a > b) [a, b] = [b, a];
        return { key, start: startOfDay(a), end: endOfDay(b), granularity: "custom" };
      }
      break; // fechas inválidas: cae al período por defecto
    }
    default:
      break;
  }
  const s = startOfWeek(now);
  const e = new Date(s);
  e.setDate(e.getDate() + 6);
  return { key: "semana", start: s, end: endOfDay(e), granularity: "week" };
}

export const formatHuman = (d) =>
  d.toLocaleDateString("es-PA", { day: "numeric", month: "short", year: "numeric" }).replace(".", "");
