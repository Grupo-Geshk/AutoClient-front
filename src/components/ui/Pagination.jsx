import { ChevronLeft, ChevronRight } from "lucide-react";

const getPageItems = (current, total) => {
  if (total <= 7) return Array.from({ length: total }, (_, i) => i + 1);
  const items = [1];
  if (current > 3) items.push("…");
  for (let i = Math.max(2, current - 1); i <= Math.min(total - 1, current + 1); i++) items.push(i);
  if (current < total - 2) items.push("…");
  items.push(total);
  return items;
};

const btn =
  "pressable inline-flex items-center justify-center min-w-9 h-9 px-2.5 rounded-lg text-sm font-semibold disabled:opacity-40 disabled:pointer-events-none";

export default function Pagination({ page, totalPages, onPage }) {
  if (totalPages <= 1) return null;

  // Al paginar, volver al inicio de la lista
  const go = (p) => {
    onPage(p);
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  return (
    <nav className="flex items-center justify-center gap-1 pt-2" aria-label="Paginación">
      <button className={`${btn} border border-border hover:bg-muted`} onClick={() => go(page - 1)} disabled={page === 1}>
        <ChevronLeft size={16} />
        <span className="hidden sm:inline ml-0.5">Anterior</span>
      </button>

      {/* En móvil basta con "x / y"; los números no caben cómodos */}
      <span className="sm:hidden px-3 text-sm text-muted-foreground tabular-nums">
        {page} / {totalPages}
      </span>
      <div className="hidden sm:flex items-center gap-1">
        {getPageItems(page, totalPages).map((it, idx) =>
          it === "…" ? (
            <span key={`sep-${idx}`} className="px-1.5 text-muted-foreground">
              …
            </span>
          ) : (
            <button
              key={it}
              onClick={() => go(it)}
              aria-current={page === it ? "page" : undefined}
              className={`${btn} tabular-nums ${
                page === it ? "bg-brand text-brand-foreground" : "hover:bg-muted text-foreground/80"
              }`}
            >
              {it}
            </button>
          )
        )}
      </div>

      <button
        className={`${btn} border border-border hover:bg-muted`}
        onClick={() => go(page + 1)}
        disabled={page === totalPages}
      >
        <span className="hidden sm:inline mr-0.5">Siguiente</span>
        <ChevronRight size={16} />
      </button>
    </nav>
  );
}
