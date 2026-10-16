// Avatar con iniciales para personas (clientes, mecánicos). Sin foto: las
// iniciales sobre un tono de la marca se leen más rápido que un ícono genérico.
const TONES = {
  brand: "bg-brand text-brand-foreground",
  soft: "bg-brand-muted text-brand",
  signal: "bg-signal/30 text-signal-foreground",
  muted: "bg-muted text-muted-foreground",
};

const SIZES = {
  sm: "h-8 w-8 text-xs",
  md: "h-10 w-10 text-sm",
  lg: "h-12 w-12 text-base",
};

function initials(name) {
  const parts = String(name || "")
    .trim()
    .split(/\s+/)
    .filter(Boolean);
  if (!parts.length) return "?";
  const first = parts[0][0];
  const last = parts.length > 1 ? parts[parts.length - 1][0] : "";
  return (first + last).toUpperCase();
}

export default function Avatar({ name, tone = "soft", size = "md", className = "" }) {
  return (
    <span
      aria-hidden="true"
      className={`grid shrink-0 place-items-center rounded-full font-display font-bold tracking-wide ${TONES[tone] || TONES.soft} ${SIZES[size] || SIZES.md} ${className}`}
    >
      {initials(name)}
    </span>
  );
}
