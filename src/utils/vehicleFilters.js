// Clasificación de marcas por origen y estado de la próxima revisión, para los
// filtros de Autos. Las marcas llegan normalizadas (minúsculas, ver vehicleText).

import { normalizeVehicleText } from "./vehicleText";

export const ORIGINS = [
  { value: "japones", label: "Japoneses" },
  { value: "coreano", label: "Coreanos" },
  { value: "europeo", label: "Europeos" },
  { value: "americano", label: "Americanos" },
  { value: "chino", label: "Chinos" },
  { value: "otro", label: "Otros" },
];

// Clasificación general (por el origen histórico de la marca). Incluye las
// variantes mal escritas más comunes en la base para que no caigan en "Otros"
// mientras no se aplique la tabla de correcciones.
const BRANDS_BY_ORIGIN = {
  japones: [
    "toyota", "nissan", "honda", "mazda", "mitsubishi", "suzuki", "subaru", "isuzu", "lexus",
    "infiniti", "acura", "daihatsu", "hino", "datsun",
    "susuki", "zuzuki", "izusu", "toyta", "mitsubichi", "mitsubisi",
  ],
  coreano: ["hyundai", "kia", "genesis", "ssangyong", "ssang yong", "daewoo", "hyndai", "hiundai", "hyunday"],
  europeo: [
    "volkswagen", "vw", "bmw", "mercedes", "mercedes benz", "mercedes-benz", "audi", "porsche", "opel",
    "peugeot", "renault", "citroen", "citroën", "ds", "fiat", "alfa romeo", "ferrari", "lamborghini",
    "maserati", "volvo", "saab", "skoda", "seat", "cupra", "dacia", "mini", "land rover", "range rover",
    "jaguar", "bentley", "rolls royce", "rolls-royce", "aston martin", "smart", "lancia", "iveco",
    "man", "scania", "polestar",
  ],
  americano: [
    "ford", "chevrolet", "gmc", "cadillac", "buick", "jeep", "dodge", "ram", "chrysler", "lincoln",
    "tesla", "hummer", "pontiac", "chevy", "chvroleth", "chevrolete", "chevorlet",
  ],
  chino: [
    "chery", "geely", "byd", "great wall", "haval", "jac", "mg", "changan", "jetour", "baic", "dongfeng",
    "foton", "faw", "gac", "zotye", "jmc", "maxus", "dfsk", "exeed", "omoda", "tank", "lifan", "brilliance",
  ],
};

const ORIGIN_BY_BRAND = Object.fromEntries(
  Object.entries(BRANDS_BY_ORIGIN).flatMap(([origin, brands]) => brands.map((b) => [b, origin]))
);

export function brandOrigin(brand) {
  const key = normalizeVehicleText(brand);
  return ORIGIN_BY_BRAND[key] || "otro";
}

/* ---------- Próxima revisión ---------- */

// nextServiceDate se guarda como fecha sin hora (medianoche UTC): se compara por
// año/mes UTC para no correrse un día en Panamá (UTC-5).
const ymUTC = (d) => {
  const x = new Date(d);
  return x.getUTCFullYear() * 12 + x.getUTCMonth();
};
const ymLocal = (d) => d.getFullYear() * 12 + d.getMonth();

export const toMonthValue = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;

export function isOverdue(v, now = new Date()) {
  if (!v.nextServiceDate || v.pendingServices > 0) return false; // en taller: ya volvió
  const due = new Date(v.nextServiceDate);
  const todayUTC = Date.UTC(now.getFullYear(), now.getMonth(), now.getDate());
  return due.getTime() < todayUTC;
}

/** filtro: "este-mes" | "proximo-mes" | "vencidas" | "sin-fecha" | "YYYY-MM" */
export function matchesRevision(v, filter, now = new Date()) {
  if (!filter) return true;
  if (filter === "sin-fecha") return !v.nextServiceDate;
  if (filter === "vencidas") return isOverdue(v, now);
  if (!v.nextServiceDate) return false;
  const target =
    filter === "este-mes"
      ? ymLocal(now)
      : filter === "proximo-mes"
        ? ymLocal(now) + 1
        : /^\d{4}-\d{2}$/.test(filter)
          ? Number(filter.slice(0, 4)) * 12 + Number(filter.slice(5, 7)) - 1
          : null;
  return target !== null && ymUTC(v.nextServiceDate) === target;
}

export function formatMonthValue(value) {
  if (!/^\d{4}-\d{2}$/.test(value || "")) return value;
  const d = new Date(Number(value.slice(0, 4)), Number(value.slice(5, 7)) - 1, 1);
  return d.toLocaleDateString("es-PA", { month: "long", year: "numeric" });
}
