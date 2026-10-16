// components/Workers/WorkerCard.jsx
import { useState } from "react";
import WorkerDetailModal from "./WorkerDetailModal";

export default function WorkerCard({ worker, style }) {
  const [open, setOpen] = useState(false);

  // Generate initials from worker name
  const getInitials = (name) => {
    if (!name) return "?";
    const parts = name.trim().split(" ");
    if (parts.length >= 2) {
      return (parts[0][0] + parts[1][0]).toUpperCase();
    }
    return name.charAt(0).toUpperCase();
  };

  const initials = getInitials(worker.name);

  return (
    <>
      <div
        role="button"
        tabIndex={0}
        style={style}
        onClick={() => setOpen(true)}
        onKeyDown={(e) => {
          if (e.key === "Enter" || e.key === " ") {
            e.preventDefault();
            setOpen(true);
          }
        }}
        className="animate-enter lift group bg-card border border-border rounded-2xl p-5 w-full cursor-pointer hover:border-brand/30"
      >
        {/* Main content area */}
        <div className="flex items-start gap-4">
          {/* Large circular avatar */}
          <div className="w-14 h-14 flex items-center justify-center rounded-full bg-brand-muted text-brand font-display font-bold text-xl flex-shrink-0 transition-transform duration-200 group-hover:scale-105">
            {initials}
          </div>

          {/* Identity block */}
          <div className="flex-1 min-w-0">
            <div className="flex items-start justify-between gap-3">
              <div className="flex-1 min-w-0">
                <h3 className="text-lg sm:text-xl font-bold text-foreground mb-0.5 truncate group-hover:text-brand transition-colors">
                  {worker.name}
                </h3>
                <p className="text-sm text-muted-foreground">
                  {worker.role || "Sin rol"}
                </p>
              </div>

              {/* Phone badge - compact and to the right */}
              {worker.phone && (
                <span className="inline-flex items-center px-3 py-1 rounded-full text-xs font-medium bg-muted text-foreground/80 flex-shrink-0">
                  {worker.phone}
                </span>
              )}
            </div>
          </div>
        </div>

        {/* Cédula as secondary metadata */}
        {worker.cedula && (
          <div className="mt-3 text-xs text-muted-foreground pl-[4.5rem]">
            Cédula: <span className="text-foreground/80">{worker.cedula}</span>
          </div>
        )}
      </div>

      {open && <WorkerDetailModal workerId={worker.id} onClose={() => setOpen(false)} />}
    </>
  );
}
