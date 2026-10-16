// Placa con estilo de matrícula (misma pieza en tarjetas, fichas y modales)
export default function PlateBadge({ children, size = "md", className = "" }) {
  const sizes = {
    sm: "px-1.5 py-px text-sm",
    md: "px-2 py-0.5 text-base",
    lg: "px-2.5 py-1 text-xl",
  };
  return (
    <span
      className={`inline-flex items-center rounded-md border border-ink/15 bg-card font-display font-bold tracking-wider text-foreground shadow-[inset_0_-1px_0_oklch(0.22_0.05_290/0.08)] ${sizes[size]} ${className}`}
    >
      {children}
    </span>
  );
}
