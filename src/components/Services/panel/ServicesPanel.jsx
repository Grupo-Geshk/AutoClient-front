import { useEffect, useMemo, useState } from "react";
import { Search, X, Download } from "lucide-react";
import { useSearchParams } from "react-router-dom";
import * as XLSX from "xlsx";
import { saveAs } from "file-saver";
import { getAllServices } from "@/api/services";

import ServiceCard from "./ServiceCard";
import ServiceRow, { ServiceListHeader } from "./ServiceRow";
import ViewToggle from "@/components/ui/ViewToggle";
import { useViewMode } from "@/components/ui/useViewMode";
import Pagination from "@/components/ui/Pagination";

import CompleteServiceModal from "../modals/CompleteServiceModal";
import EditServiceNotesModal from "../modals/EditServiceNotesModal";
import ViewServiceModal from "../modals/ViewServiceModal";

const none = (v) => (v === null || v === undefined || v === "" ? "—" : v);
const fmt = (n) =>
  n === null || n === undefined || n === ""
    ? "—"
    : Number(n).toLocaleString("es-PA");

const startOfWeek = (d) => {
  const date = new Date(d);
  const day = date.getDay(); // 0=Dom
  const diff = day === 0 ? 6 : day - 1; // semana inicia Lunes
  date.setDate(date.getDate() - diff);
  date.setHours(0, 0, 0, 0);
  return date;
};
// Encabezado de día: "Hoy", "Ayer" o "lunes 6 oct" (con año si no es el actual)
const dayKey = (iso) => {
  const d = new Date(iso);
  return `${d.getFullYear()}-${d.getMonth()}-${d.getDate()}`;
};
const dayLabel = (iso) => {
  const d = new Date(iso);
  d.setHours(0, 0, 0, 0);
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const diff = Math.round((today - d) / 86400000);
  if (diff === 0) return "Hoy";
  if (diff === 1) return "Ayer";
  const label = d
    .toLocaleDateString("es-PA", {
      weekday: "long",
      day: "numeric",
      month: "short",
      ...(d.getFullYear() !== today.getFullYear() ? { year: "numeric" } : {}),
    })
    .replace(".", "")
    .replace(",", "");
  return label.charAt(0).toUpperCase() + label.slice(1);
};

const endOfWeek = (d) => {
  const s = startOfWeek(d);
  const e = new Date(s);
  e.setDate(s.getDate() + 7);
  return e;
};

export default function ServicesPanel() {
  const [services, setServices] = useState([]);
  const [loading, setLoading] = useState(true);

  // Deep-links desde el dashboard: ?estado=pending|completed & ?buscar=<texto>
  const [searchParams] = useSearchParams();
  const initialStatus = ["pending", "completed"].includes(
    searchParams.get("estado"),
  )
    ? searchParams.get("estado")
    : "";

  const [statusFilter, setStatusFilter] = useState(initialStatus); // "", "pending", "completed"
  const [period, setPeriod] = useState("all"); // "all", "thisWeek", "lastWeek"
  const [sortBy, setSortBy] = useState("recent"); // "recent","oldest","mileage","cost"

  const [search, setSearch] = useState(searchParams.get("buscar") || "");
  const [selectedService, setSelectedService] = useState(null);

  const [isCompleteOpen, setCompleteOpen] = useState(false);
  const [isNotesOpen, setNotesOpen] = useState(false);
  const [isViewOpen, setViewOpen] = useState(false);
  const [view, setView] = useViewMode("servicios");

  const [page, setPage] = useState(1);
  const PAGE_SIZE = 9;

  useEffect(() => {
    (async () => {
      setLoading(true);
      try {
        setServices((await getAllServices()) || []);
      } finally {
        setLoading(false);
      }
    })();
  }, []);

  const isPending = (s) => !s.exitDate;

  const inPeriod = (s) => {
    if (period === "all") return true;
    const now = new Date();
    const thisStart = startOfWeek(now);
    const thisEnd = endOfWeek(now);
    const lastStart = new Date(thisStart);
    lastStart.setDate(thisStart.getDate() - 7);
    const lastEnd = new Date(thisStart);
    const ref = s.exitDate ? new Date(s.exitDate) : new Date(s.entryDate);
    if (period === "thisWeek") return ref >= thisStart && ref < thisEnd;
    if (period === "lastWeek") return ref >= lastStart && ref < lastEnd;
    if (period === "today") return ref.toDateString() === now.toDateString();
    if (period === "thisMonth") return ref.getFullYear() === now.getFullYear() && ref.getMonth() === now.getMonth();
    return true;
  };

  const filteredServices = useMemo(() => {
    const q = search.trim().toLowerCase();
    const list = (services || []).filter((s) => {
      const matchesStatus =
        statusFilter === ""
          ? true
          : statusFilter === "completed"
          ? !isPending(s)
          : isPending(s);
      const haystack = [
        s.plateNumber || "",
        s.clientName || "",
        s.clientPhone || s.phone || "",
      ]
        .join(" ")
        .toLowerCase();
      const matchesSearch = q ? haystack.includes(q) : true;
      return matchesStatus && matchesSearch && inPeriod(s);
    });

    list.sort((a, b) => {
      if (sortBy === "recent")
        return new Date(b.entryDate) - new Date(a.entryDate);
      if (sortBy === "oldest")
        return new Date(a.entryDate) - new Date(b.entryDate);
      if (sortBy === "mileage")
        return (Number(b.mileage) || 0) - (Number(a.mileage) || 0);
      if (sortBy === "cost")
        return (Number(b.cost) || 0) - (Number(a.cost) || 0);
      return 0;
    });

    return list;
  }, [services, statusFilter, search, period, sortBy]);

  // Volver a la página 1 al cambiar filtros (antes se hacía dentro del useMemo)
  useEffect(() => {
    setPage(1);
  }, [statusFilter, search, period, sortBy]);

  const statusCounts = useMemo(() => {
    const pendingCount = (services || []).filter(isPending).length;
    return { "": services.length, pending: pendingCount, completed: services.length - pendingCount };
  }, [services]);

  const refresh = async () => setServices((await getAllServices()) || []);

  const totalPages = Math.max(
    1,
    Math.ceil(filteredServices.length / PAGE_SIZE)
  );
  const paginated = useMemo(() => {
    const start = (page - 1) * PAGE_SIZE;
    return filteredServices.slice(start, start + PAGE_SIZE);
  }, [filteredServices, page]);

  // Con orden por fecha, la página se agrupa por día de entrada
  const groupByDay = sortBy === "recent" || sortBy === "oldest";
  const groups = useMemo(() => {
    if (!groupByDay) return [{ key: "all", label: null, items: paginated }];
    const out = [];
    for (const s of paginated) {
      const key = s.entryDate ? dayKey(s.entryDate) : "sin-fecha";
      let g = out[out.length - 1];
      if (!g || g.key !== key) {
        g = { key, label: s.entryDate ? dayLabel(s.entryDate) : "Sin fecha", items: [] };
        out.push(g);
      }
      g.items.push(s);
    }
    return out;
  }, [paginated, groupByDay]);

  function handleMainAction(s) {
    setSelectedService(s);
    if (isPending(s)) setCompleteOpen(true);
    else setNotesOpen(true);
  }

  function handleExport() {
    const data = filteredServices.map((s) => ({
      Placa: s.plateNumber,
      Cliente: s.clientName,
      Telefono: s.clientPhone || "",
      Entrada: s.entryDate,
      Salida: s.exitDate || "Pendiente",
      Estado: s.exitDate ? "Completado" : "Pendiente",
      Kilometraje: `${fmt(s.mileage)} km`,
      "Km objetivo": fmt(s.nextServiceMileageTarget),
      "Días desde cierre": s.exitDate ? none(s.haceCuantosDias) : "—",
      Costo: s.exitDate ? Number(s.cost || 0) : "",
      Trabajador: s.workerName || "",
      "Tipo de servicio": s.serviceType || "",
      Descripcion: s.description || "",
      "Notas mecánico": s.mechanicNotes || "",
    }));
    const worksheet = XLSX.utils.json_to_sheet(data);
    const workbook = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(workbook, worksheet, "Servicios");
    const excelBuffer = XLSX.write(workbook, {
      bookType: "xlsx",
      type: "array",
    });
    const blob = new Blob([excelBuffer], { type: "application/octet-stream" });
    saveAs(blob, "servicios.xlsx");
  }

  const STATUS_TABS = [
    { value: "", label: "Todos" },
    { value: "pending", label: "Pendientes" },
    { value: "completed", label: "Completados" },
  ];
  const selectClass =
    "h-10 rounded-lg border border-border bg-card px-3 text-sm focus:outline-none focus:ring-2 focus:ring-brand/30";

  return (
    <div className="space-y-5">
      {/* Barra de herramientas: filtros a la vista (antes ocultos tras un ícono) */}
      <section className="rounded-2xl border border-border bg-card p-3 sm:p-4 space-y-3">
        <div className="flex flex-col sm:flex-row gap-2">
          <div className="relative flex-1">
            <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" />
            <input
              type="search"
              placeholder="Buscar por placa, cliente o teléfono…"
              className="w-full h-10 rounded-lg border border-border bg-background pl-9 pr-9 text-sm focus:outline-none focus:ring-2 focus:ring-brand/30"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              aria-label="Buscar servicios"
            />
            {search && (
              <button
                onClick={() => setSearch("")}
                className="absolute right-2 top-1/2 -translate-y-1/2 grid place-items-center w-7 h-7 rounded-md text-muted-foreground hover:bg-muted hover:text-foreground"
                aria-label="Limpiar búsqueda"
              >
                <X size={15} />
              </button>
            )}
          </div>
          <button
            onClick={handleExport}
            className="pressable shrink-0 inline-flex items-center justify-center gap-2 rounded-lg border border-border h-10 px-4 text-sm font-semibold hover:bg-muted"
            title="Exportar los resultados actuales a Excel"
          >
            <Download size={16} /> Exportar
          </button>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {/* Control segmentado de estado, con conteo */}
          <div role="radiogroup" aria-label="Estado" className="inline-flex rounded-lg bg-muted p-1">
            {STATUS_TABS.map((t) => {
              const active = statusFilter === t.value;
              return (
                <button
                  key={t.value || "all"}
                  role="radio"
                  aria-checked={active}
                  onClick={() => setStatusFilter(t.value)}
                  className={`pressable inline-flex items-center gap-1.5 rounded-md px-3 h-8 text-sm font-semibold ${
                    active ? "bg-card text-foreground shadow-sm" : "text-muted-foreground hover:text-foreground"
                  }`}
                >
                  {t.label}
                  {!loading && (
                    <span className={`text-xs tabular-nums ${active ? "text-brand" : "text-muted-foreground"}`}>
                      {statusCounts[t.value]}
                    </span>
                  )}
                </button>
              );
            })}
          </div>

          <select aria-label="Periodo" value={period} onChange={(e) => setPeriod(e.target.value)} className={selectClass}>
            <option value="all">Cualquier fecha</option>
            <option value="today">Hoy</option>
            <option value="thisWeek">Esta semana</option>
            <option value="lastWeek">Semana pasada</option>
            <option value="thisMonth">Este mes</option>
          </select>

          <ViewToggle value={view} onChange={setView} compact className="ml-auto sm:hidden" />
          <label className="sm:ml-auto flex items-center gap-2 text-sm text-muted-foreground">
            <span className="hidden sm:inline">Ordenar por</span>
            <select aria-label="Ordenar por" value={sortBy} onChange={(e) => setSortBy(e.target.value)} className={selectClass}>
              <option value="recent">Más recientes</option>
              <option value="oldest">Más antiguos</option>
              <option value="mileage">Kilometraje</option>
              <option value="cost">Costo</option>
            </select>
          </label>
          <ViewToggle value={view} onChange={setView} className="hidden sm:inline-flex" />
        </div>
      </section>

      {!loading && (
        <p className="text-sm text-muted-foreground" aria-live="polite">
          {filteredServices.length === services.length
            ? `${services.length} servicios`
            : `${filteredServices.length} de ${services.length} servicios`}
        </p>
      )}

      {/* LISTA */}
      <div className="space-y-3">
        {loading &&
          Array.from({ length: 3 }).map((_, i) => (
            <div key={i} className="rounded-2xl border border-border bg-card p-5 space-y-4">
              <div className="h-4 w-24 rounded-full bg-muted animate-pulse" />
              <div className="h-6 w-1/2 rounded bg-muted animate-pulse" />
              <div className="h-16 rounded-xl bg-muted/70 animate-pulse" />
            </div>
          ))}

        {!loading &&
          groups.map((g) => (
            <section key={g.key} aria-label={g.label || undefined} className="space-y-3">
              {g.label && (
                <h3 className="sticky top-14 sm:top-16 z-10 -mx-1 flex items-baseline gap-2 bg-background/90 px-1 pt-2 pb-1 text-sm font-bold backdrop-blur-sm">
                  {g.label}
                  <span className="text-xs font-semibold text-muted-foreground tabular-nums">
                    {g.items.length} {g.items.length === 1 ? "servicio" : "servicios"}
                  </span>
                </h3>
              )}
              {view === "list" ? (
                <div className="overflow-hidden rounded-2xl border border-border bg-card">
                  <ServiceListHeader />
                  <ul className="divide-y divide-border">
                    {g.items.map((s) => (
                      <ServiceRow
                        key={s.id}
                        style={{ "--i": paginated.indexOf(s) }}
                        service={s}
                        onView={() => {
                          setSelectedService(s);
                          setViewOpen(true);
                        }}
                        onMain={() => handleMainAction(s)}
                      />
                    ))}
                  </ul>
                </div>
              ) : (
                g.items.map((s) => (
                  <ServiceCard
                    key={s.id}
                    style={{ "--i": paginated.indexOf(s) }}
                    service={s}
                    onView={() => {
                      setSelectedService(s);
                      setViewOpen(true);
                    }}
                    onMain={() => handleMainAction(s)}
                    onNotesSaved={refresh}
                  />
                ))
              )}
            </section>
          ))}

        {!loading && filteredServices.length === 0 && (
          <div className="animate-fade rounded-2xl border border-dashed border-border bg-card p-10 text-center">
            <p className="font-semibold">No se encontraron servicios</p>
            <p className="mt-1 text-sm text-muted-foreground">
              Prueba buscar por placa, cliente o teléfono, o cambia los filtros.
            </p>
          </div>
        )}
      </div>

      <Pagination page={page} totalPages={totalPages} onPage={setPage} />

      {/* Modales */}
      <CompleteServiceModal
        open={isCompleteOpen}
        service={selectedService}
        onClose={() => {
          setCompleteOpen(false);
          setSelectedService(null);
        }}
        onDone={refresh}
      />
      <EditServiceNotesModal
        isOpen={isNotesOpen}
        onClose={() => {
          setNotesOpen(false);
          setSelectedService(null);
        }}
        service={selectedService}
        onSaved={refresh}
      />
      <ViewServiceModal
        open={isViewOpen}
        service={selectedService}
        onClose={() => {
          setViewOpen(false);
          setSelectedService(null);
        }}
        onSaved={() => refresh().catch(() => {})}
        onRequestComplete={(svc) => {
          setViewOpen(false);
          setSelectedService(svc || selectedService);
          setCompleteOpen(true); // <- abre la modal de completar
        }}
      />
    </div>
  );
}
