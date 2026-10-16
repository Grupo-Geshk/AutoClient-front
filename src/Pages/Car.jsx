// src/pages/Car.jsx
// Listado de vehículos con búsqueda libre, filtros y orden. Los filtros viven
// en la URL (?q=&marca=...) para que al volver desde el detalle del vehículo
// la lista siga filtrada igual que la dejó el usuario.
import { useEffect, useMemo, useState } from "react";
import { Link, useNavigate, useParams, useSearchParams } from "react-router-dom";
import { Search, X, Plus, SlidersHorizontal, BarChart3 } from "lucide-react";
import Modal from "@/components/ui/Modal";
import { modalStyles } from "@/components/ui/modalStyles";
import CarCard, { CarRow, CarListHeader } from "@/components/Car/CarCard";
import ViewToggle from "@/components/ui/ViewToggle";
import { useViewMode } from "@/components/ui/useViewMode";
import Pagination from "@/components/ui/Pagination";
import { CardGridSkeleton, ListSkeleton } from "@/components/ui/Skeletons";
import { getVehicles } from "@/api/vehicles";
import AddVehicleModal from "@/components/Car/AddVehicleModal";
import { formatVehicleText, normalizeVehicleText } from "@/utils/vehicleText";
import {
  ORIGINS,
  brandOrigin,
  matchesRevision,
  toMonthValue,
  formatMonthValue,
} from "@/utils/vehicleFilters";

const PAGE_SIZE = 12;

const STATUS_OPTIONS = [
  { value: "", label: "Todos los estados" },
  { value: "pendiente", label: "Con servicio pendiente" },
  { value: "al-dia", label: "Sin pendientes" },
  { value: "sin-servicios", label: "Sin servicios registrados" },
];

const time = (d) => (d ? new Date(d).getTime() : 0);

const REVISION_OPTIONS = [
  { value: "", label: "Cualquier revisión" },
  { value: "este-mes", label: "Revisión este mes" },
  { value: "proximo-mes", label: "Revisión el próximo mes" },
  { value: "mes", label: "Revisión en el mes…" },
  { value: "vencidas", label: "Revisión vencida" },
  { value: "sin-fecha", label: "Sin revisión programada" },
];

const SORT_OPTIONS = [
  { value: "ultimo-servicio", label: "Último servicio", fn: (a, b) => time(b.lastServiceDate) - time(a.lastServiceDate) },
  { value: "recientes", label: "Registrados recientemente", fn: (a, b) => time(b.createdAt) - time(a.createdAt) },
  { value: "placa", label: "Placa (A–Z)", fn: (a, b) => (a.plateNumber || "").localeCompare(b.plateNumber || "") },
  { value: "anio", label: "Año (más nuevo)", fn: (a, b) => (b.year || 0) - (a.year || 0) },
  { value: "km", label: "Kilometraje (mayor)", fn: (a, b) => (b.lastMileage || 0) - (a.lastMileage || 0) },
  {
    value: "revision",
    label: "Próxima revisión",
    // Las más cercanas primero; sin fecha al final
    fn: (a, b) => (time(a.nextServiceDate) || Infinity) - (time(b.nextServiceDate) || Infinity),
  },
];

const normalize = (s) =>
  (s || "")
    .toString()
    .toLowerCase()
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "");

const selectClass =
  "h-9 rounded-lg border border-border bg-card px-3 text-sm focus:outline-none focus:ring-2 focus:ring-brand/30";

export default function Car() {
  const navigate = useNavigate();
  const { subdomain } = useParams();
  const [params, setParams] = useSearchParams();
  const [vehicles, setVehicles] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  // ?nuevo=1 (acción rápida desde Inicio) abre el alta directamente
  const [addModalOpen, setAddModalOpen] = useState(() => params.get("nuevo") === "1");
  // Móvil: los filtros viven en una hoja inferior para no apilar 7 controles
  const [filtersOpen, setFiltersOpen] = useState(false);
  const [view, setView] = useViewMode("autos");

  const q = params.get("q") || "";
  const brand = normalizeVehicleText(params.get("marca"));
  const model = normalizeVehicleText(params.get("modelo"));
  const year = params.get("anio") || "";
  const origin = params.get("origen") || "";
  const revision = params.get("revision") || "";
  const isMonthRevision = /^\d{4}-\d{2}$/.test(revision);
  const status = params.get("estado") || "";
  const sort = params.get("orden") || SORT_OPTIONS[0].value;
  const page = Math.max(1, Number(params.get("pagina")) || 1);

  // Cualquier cambio de filtro vuelve a la página 1; replace evita llenar el
  // historial con cada tecla de la búsqueda.
  const setFilter = (updates) => {
    const next = new URLSearchParams(params);
    Object.entries(updates).forEach(([k, v]) => (v ? next.set(k, v) : next.delete(k)));
    if (!("pagina" in updates)) next.delete("pagina");
    setParams(next, { replace: true });
  };

  const fetchVehicles = async () => {
    try {
      setLoading(true);
      setVehicles((await getVehicles()) || []);
      setError(null);
    } catch {
      setError("No se pudieron cargar los vehículos.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchVehicles();
  }, []);

  const originCounts = useMemo(() => {
    const counts = {};
    vehicles.forEach((v) => {
      const o = brandOrigin(v.brand);
      counts[o] = (counts[o] || 0) + 1;
    });
    return counts;
  }, [vehicles]);

  const brands = useMemo(() => {
    const counts = {};
    vehicles.filter((v) => !origin || brandOrigin(v.brand) === origin).forEach((v) => {
      const key = normalizeVehicleText(v.brand);
      if (key) counts[key] = (counts[key] || 0) + 1;
    });
    return Object.entries(counts).sort(([a], [b]) => a.localeCompare(b));
  }, [vehicles, origin]);

  // Los modelos dependen de la marca elegida para no ofrecer combinaciones vacías.
  const models = useMemo(() => {
    const counts = {};
    vehicles
      .filter((v) => !brand || normalizeVehicleText(v.brand) === brand)
      .forEach((v) => {
        const key = normalizeVehicleText(v.model);
        if (key) counts[key] = (counts[key] || 0) + 1;
      });
    return Object.entries(counts).sort(([a], [b]) => a.localeCompare(b));
  }, [vehicles, brand]);

  const years = useMemo(
    () => [...new Set(vehicles.map((v) => v.year).filter(Boolean))].sort((a, b) => b - a),
    [vehicles]
  );

  const filtered = useMemo(() => {
    const term = normalize(q.trim());
    const sortFn = (SORT_OPTIONS.find((o) => o.value === sort) || SORT_OPTIONS[0]).fn;

    return vehicles
      .filter((v) => {
        if (origin && brandOrigin(v.brand) !== origin) return false;
        if (brand && normalizeVehicleText(v.brand) !== brand) return false;
        if (revision && !matchesRevision(v, revision)) return false;
        if (model && normalizeVehicleText(v.model) !== model) return false;
        if (year && String(v.year) !== year) return false;
        if (status === "pendiente" && !(v.pendingServices > 0)) return false;
        if (status === "al-dia" && (v.pendingServices > 0 || !v.servicesCount)) return false;
        if (status === "sin-servicios" && v.servicesCount > 0) return false;
        if (!term) return true;
        return [v.plateNumber, v.brand, v.model, v.clientName, v.vin, v.color]
          .some((field) => normalize(field).includes(term));
      })
      .sort(sortFn);
  }, [vehicles, q, origin, brand, model, year, status, revision, sort]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const currentPage = Math.min(page, totalPages);
  const paginated = filtered.slice((currentPage - 1) * PAGE_SIZE, currentPage * PAGE_SIZE);

  const activeChips = [
    q && { key: "q", label: `“${q}”` },
    origin && { key: "origen", label: ORIGINS.find((o) => o.value === origin)?.label },
    brand && { key: "marca", label: formatVehicleText(brand) },
    model && { key: "modelo", label: formatVehicleText(model) },
    year && { key: "anio", label: year },
    status && { key: "estado", label: STATUS_OPTIONS.find((o) => o.value === status)?.label },
    revision && {
      key: "revision",
      label: isMonthRevision
        ? `Revisión: ${formatMonthValue(revision)}`
        : REVISION_OPTIONS.find((o) => o.value === revision)?.label,
    },
  ].filter(Boolean);

  const clearFilters = () => setParams(sort !== SORT_OPTIONS[0].value ? { orden: sort } : {}, { replace: true });
  // Cantidad de filtros activos (sin contar la búsqueda, que está a la vista)
  const filterCount = activeChips.filter((c) => c.key !== "q").length;

  // Los mismos controles se usan en línea (desktop) y apilados con etiqueta (hoja móvil)
  const field = (sheet, label, control) =>
    sheet ? (
      <label className="block">
        <span className={modalStyles.label}>{label}</span>
        <div className="mt-1.5">{control}</div>
      </label>
    ) : (
      control
    );
  const cls = (sheet) => (sheet ? `${modalStyles.input} w-full` : selectClass);

  const vehicleFields = (sheet) => (
    <>
      {field(
        sheet,
        "Origen",
        <select
          aria-label="Origen"
          value={origin}
          onChange={(e) => setFilter({ origen: e.target.value, marca: "", modelo: "" })}
          className={cls(sheet)}
        >
          <option value="">Todos los orígenes</option>
          {ORIGINS.filter((o) => originCounts[o.value]).map((o) => (
            <option key={o.value} value={o.value}>
              {o.label} ({originCounts[o.value]})
            </option>
          ))}
        </select>
      )}
      {field(
        sheet,
        "Marca",
        <select
          aria-label="Marca"
          value={brand}
          onChange={(e) => setFilter({ marca: e.target.value, modelo: "" })}
          className={cls(sheet)}
        >
          <option value="">Todas las marcas</option>
          {brands.map(([name, count]) => (
            <option key={name} value={name}>
              {formatVehicleText(name)} ({count})
            </option>
          ))}
        </select>
      )}
      {field(
        sheet,
        "Modelo",
        <select aria-label="Modelo" value={model} onChange={(e) => setFilter({ modelo: e.target.value })} className={cls(sheet)}>
          <option value="">Todos los modelos</option>
          {models.map(([name, count]) => (
            <option key={name} value={name}>
              {formatVehicleText(name)} ({count})
            </option>
          ))}
        </select>
      )}
      {field(
        sheet,
        "Año",
        <select aria-label="Año" value={year} onChange={(e) => setFilter({ anio: e.target.value })} className={cls(sheet)}>
          <option value="">Todos los años</option>
          {years.map((y) => (
            <option key={y} value={y}>
              {y}
            </option>
          ))}
        </select>
      )}
    </>
  );

  const statusFields = (sheet) => (
    <>
      {field(
        sheet,
        "Estado",
        <select aria-label="Estado" value={status} onChange={(e) => setFilter({ estado: e.target.value })} className={cls(sheet)}>
          {STATUS_OPTIONS.map((o) => (
            <option key={o.value} value={o.value}>
              {o.label}
            </option>
          ))}
        </select>
      )}
      {field(
        sheet,
        "Próxima revisión",
        <select
          aria-label="Próxima revisión"
          value={isMonthRevision ? "mes" : revision}
          onChange={(e) =>
            setFilter({
              revision: e.target.value === "mes" ? toMonthValue(new Date()) : e.target.value,
              // Al filtrar por revisión, ordenar por la más cercana ayuda a planificar
              ...(e.target.value && !params.get("orden") ? { orden: "revision" } : {}),
            })
          }
          className={cls(sheet)}
        >
          {REVISION_OPTIONS.map((o) => (
            <option key={o.value} value={o.value}>
              {o.label}
            </option>
          ))}
        </select>
      )}
      {isMonthRevision &&
        field(
          sheet,
          "Mes de la revisión",
          <input
            type="month"
            aria-label="Mes de la revisión"
            value={revision}
            onChange={(e) => e.target.value && setFilter({ revision: e.target.value })}
            className={`${cls(sheet)} animate-fade`}
          />
        )}
    </>
  );

  const sortField = (sheet) =>
    sheet ? (
      <select
        aria-label="Ordenar por"
        value={sort}
        onChange={(e) => setFilter({ orden: e.target.value === SORT_OPTIONS[0].value ? "" : e.target.value })}
        className={cls(true)}
      >
        {SORT_OPTIONS.map((o) => (
          <option key={o.value} value={o.value}>
            {o.label}
          </option>
        ))}
      </select>
    ) : (
      <label className="flex items-center gap-2 text-sm text-muted-foreground">
        Ordenar por
        <select
          value={sort}
          onChange={(e) => setFilter({ orden: e.target.value === SORT_OPTIONS[0].value ? "" : e.target.value })}
          className={selectClass}
        >
          {SORT_OPTIONS.map((o) => (
            <option key={o.value} value={o.value}>
              {o.label}
            </option>
          ))}
        </select>
      </label>
    );

  return (
    <div className="space-y-5">
      {/* Encabezado */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <p className="text-sm text-muted-foreground" aria-live="polite">
            {loading
              ? "Cargando…"
              : activeChips.length
                ? `${filtered.length} de ${vehicles.length} vehículos`
                : `${vehicles.length} vehículos registrados`}
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Link
            to={`/${subdomain}/autos/estadisticas`}
            className="pressable inline-flex items-center gap-1.5 rounded-lg border border-border bg-card px-3 sm:px-4 h-10 text-sm font-semibold hover:bg-muted"
            title="Conteo de autos por marca, modelo, origen y año"
          >
            <BarChart3 size={16} className="text-brand" /> Estadísticas
          </Link>
          <button
            onClick={() => setAddModalOpen(true)}
            className="pressable inline-flex items-center gap-1.5 rounded-lg bg-brand text-brand-foreground font-semibold px-4 h-10 text-sm hover:bg-brand/90"
          >
            <Plus size={16} /> Añadir vehículo
          </button>
        </div>
      </div>

      {/* Filtros */}
      <section className="rounded-2xl border border-border bg-card p-3 sm:p-4 space-y-3">
        <div className="flex gap-2">
          <div className="relative flex-1">
            <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" />
            <input
              type="search"
              placeholder="Buscar por placa, marca, modelo, propietario o VIN…"
              aria-label="Buscar vehículos"
              value={q}
              onChange={(e) => setFilter({ q: e.target.value })}
              className="w-full h-10 rounded-lg border border-border bg-background pl-9 pr-3 text-sm focus:outline-none focus:ring-2 focus:ring-brand/30"
            />
          </div>
          {/* Solo móvil: abre la hoja de filtros */}
          <button
            onClick={() => setFiltersOpen(true)}
            className={`pressable sm:hidden relative inline-flex h-10 shrink-0 items-center gap-1.5 rounded-lg border px-3 text-sm font-semibold ${
              filterCount ? "border-brand/40 bg-brand-muted text-brand" : "border-border bg-card hover:bg-muted"
            }`}
            aria-label={`Filtros${filterCount ? ` (${filterCount} activos)` : ""}`}
          >
            <SlidersHorizontal size={16} />
            Filtros
            {filterCount > 0 && (
              <span className="grid h-5 min-w-5 place-items-center rounded-full bg-brand px-1 text-xs font-bold text-brand-foreground">
                {filterCount}
              </span>
            )}
          </button>
          <ViewToggle value={view} onChange={setView} compact className="sm:hidden" />
        </div>

        {/* Desktop: dos grupos, qué auto y en qué estado */}
        <div className="hidden sm:block space-y-2">
          <div className="flex flex-wrap items-center gap-2">{vehicleFields(false)}</div>
          <div className="flex flex-wrap items-center gap-2">
            {statusFields(false)}
            <div className="ml-auto flex items-center gap-2">
              {sortField(false)}
              <ViewToggle value={view} onChange={setView} />
            </div>
          </div>
        </div>

        {activeChips.length > 0 && (
          <div className="flex flex-wrap items-center gap-2 pt-1">
            {activeChips.map((chip) => (
              <button
                key={chip.key}
                onClick={() =>
                  setFilter(
                    chip.key === "marca"
                      ? { marca: "", modelo: "" }
                      : chip.key === "origen"
                        ? { origen: "", marca: "", modelo: "" }
                        : { [chip.key]: "" }
                  )
                }
                className="pressable inline-flex items-center gap-1 rounded-full bg-brand-muted text-brand text-xs font-semibold px-3 h-8 hover:bg-brand/10"
              >
                {chip.label} <X size={12} />
              </button>
            ))}
            <button onClick={clearFilters} className="text-xs font-semibold text-muted-foreground hover:text-foreground">
              Limpiar filtros
            </button>
          </div>
        )}
      </section>

      {/* Hoja de filtros (móvil). Aplican al instante; el botón solo cierra */}
      <Modal
        open={filtersOpen}
        onClose={() => setFiltersOpen(false)}
        size="md"
        title="Filtros"
        footer={
          <>
            {filterCount > 0 && (
              <button onClick={clearFilters} className={modalStyles.secondary}>
                Limpiar filtros
              </button>
            )}
            <button onClick={() => setFiltersOpen(false)} className={modalStyles.primary}>
              Ver {filtered.length} {filtered.length === 1 ? "vehículo" : "vehículos"}
            </button>
          </>
        }
      >
        <div className="space-y-5">
          <fieldset className="space-y-3">
            <legend className="mb-2 text-sm font-bold">Vehículo</legend>
            {vehicleFields(true)}
          </fieldset>
          <fieldset className="space-y-3">
            <legend className="mb-2 text-sm font-bold">Estado y revisión</legend>
            {statusFields(true)}
          </fieldset>
          <fieldset>
            <legend className="mb-2 text-sm font-bold">Orden</legend>
            {sortField(true)}
          </fieldset>
        </div>
      </Modal>

      {/* Listado */}
      {loading ? (
        view === "list" ? <ListSkeleton /> : <CardGridSkeleton />
      ) : error ? (
        <div className="rounded-2xl border border-border bg-card p-10 text-center space-y-3">
          <p className="text-sm text-muted-foreground">{error}</p>
          <button onClick={fetchVehicles} className="text-sm font-semibold text-brand hover:underline">
            Reintentar
          </button>
        </div>
      ) : paginated.length === 0 ? (
        <div className="rounded-2xl border border-border bg-card p-10 text-center text-sm text-muted-foreground">
          {vehicles.length === 0
            ? "Aún no hay vehículos registrados."
            : "Ningún vehículo coincide con los filtros aplicados."}
        </div>
      ) : (
        <>
          {view === "list" ? (
            <div className="overflow-hidden rounded-2xl border border-border bg-card">
              <CarListHeader />
              <ul className="divide-y divide-border">
                {paginated.map((vehicle, i) => (
                  <CarRow
                    key={vehicle.id}
                    style={{ "--i": i }}
                    vehicle={vehicle}
                    onClick={() => navigate(`/${subdomain}/autos/${vehicle.id}`)}
                  />
                ))}
              </ul>
            </div>
          ) : (
            <div className="grid gap-4 grid-cols-[repeat(auto-fill,minmax(260px,1fr))]">
              {paginated.map((vehicle, i) => (
                <CarCard
                  key={vehicle.id}
                  style={{ "--i": i }}
                  vehicle={vehicle}
                  onClick={() => navigate(`/${subdomain}/autos/${vehicle.id}`)}
                />
              ))}
            </div>
          )}

          <Pagination
            page={currentPage}
            totalPages={totalPages}
            onPage={(p) => setFilter({ pagina: p > 1 ? String(p) : "" })}
          />
        </>
      )}

      {addModalOpen && (
        <AddVehicleModal
          isOpen={addModalOpen}
          onClose={() => {
            setAddModalOpen(false);
            if (params.has("nuevo")) {
              const next = new URLSearchParams(params);
              next.delete("nuevo");
              setParams(next, { replace: true });
            }
          }}
          onVehicleAdded={fetchVehicles}
        />
      )}
    </div>
  );
}
