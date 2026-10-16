// Vista Tarjetas / Lista de un listado, recordada por sección en este navegador.
import { useState } from "react";

export const VIEW_MODES = [
  { value: "cards", label: "Tarjetas" },
  { value: "list", label: "Lista" },
];

export function useViewMode(section, fallback = "cards") {
  const key = `autoclient:view:${section}`;
  const [mode, setMode] = useState(() => {
    try {
      const saved = localStorage.getItem(key);
      return VIEW_MODES.some((m) => m.value === saved) ? saved : fallback;
    } catch {
      return fallback;
    }
  });
  const update = (next) => {
    setMode(next);
    try {
      localStorage.setItem(key, next);
    } catch {
      // Sin almacenamiento (modo privado): la elección dura solo esta visita
    }
  };
  return [mode, update];
}
