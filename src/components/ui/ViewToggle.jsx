// Selector Tarjetas / Lista para los listados (Autos, Clientes, Servicios).
// La preferencia se guarda con useViewMode.
import { LayoutGrid, List } from "lucide-react";
import { VIEW_MODES } from "./useViewMode";

const ICONS = { cards: LayoutGrid, list: List };
const OPTIONS = VIEW_MODES.map((m) => ({ ...m, Icon: ICONS[m.value] }));

// compact: solo íconos (barras móviles); el texto queda para lectores de pantalla.
export default function ViewToggle({ value, onChange, compact = false, className = "" }) {
  return (
    <div role="radiogroup" aria-label="Vista" className={`inline-flex shrink-0 rounded-lg bg-muted p-1 ${className}`}>
      {OPTIONS.map(({ value: v, label, Icon }) => {
        const active = value === v;
        return (
          <button
            key={v}
            type="button"
            role="radio"
            aria-checked={active}
            aria-label={label}
            title={label}
            onClick={() => onChange(v)}
            className={`pressable inline-flex items-center gap-1.5 rounded-md h-8 text-sm font-semibold ${
              compact ? "w-8 justify-center" : "px-2.5"
            } ${active ? "bg-card text-foreground shadow-sm" : "text-muted-foreground hover:text-foreground"}`}
          >
            <Icon size={16} aria-hidden="true" />
            {!compact && <span className="hidden lg:inline">{label}</span>}
          </button>
        );
      })}
    </div>
  );
}
