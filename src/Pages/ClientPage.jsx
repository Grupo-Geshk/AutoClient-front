// src/pages/ClientPage.jsx
import { useEffect, useMemo, useRef, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { Search, X, Plus } from "lucide-react";
import Pagination from "@/components/ui/Pagination";
import { getClients } from "@/api/clients";
import ClientCard, { ClientRow, ClientListHeader } from "@/components/Clients/ClientCard";
import ViewToggle from "@/components/ui/ViewToggle";
import { useViewMode } from "@/components/ui/useViewMode";
import AddClientModal from "@/components/Clients/AddClientModal";

export default function ClientPage() {
  const [clients, setClients] = useState([]);
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(false);
  const [searchParams, setSearchParams] = useSearchParams();
  // ?nuevo=1 (acción rápida desde Inicio) abre el alta directamente
  const [addModalOpen, setAddModalOpen] = useState(() => searchParams.get("nuevo") === "1");
  const debounceRef = useRef(null);
  const [view, setView] = useViewMode("clientes");
  const [page, setPage] = useState(1);
  const PAGE_SIZE = 9;
  const fetchClients = async (q = "") => {
    setLoading(true);
    try {
      const data = await getClients(q);
      setClients(data);
    } finally {
      setLoading(false);
    }
  };

  // carga inicial
  useEffect(() => {
    fetchClients();
  }, []);

  // búsqueda reactiva con debounce
  useEffect(() => {
    if (debounceRef.current) clearTimeout(debounceRef.current);
    debounceRef.current = setTimeout(() => {
      fetchClients(search.trim());
      setPage(1); // al cambiar búsqueda, vuelve a página 1
    }, 300);
    return () => clearTimeout(debounceRef.current);
  }, [search]);

  // ====== Helpers de normalización y ranking ======
  const normText = (s = "") =>
    s
      .toLowerCase()
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, ""); // quita acentos
  const digits = (s = "") => s.replace(/\D/g, "");

  // Devuelve una puntuación más alta para mejores coincidencias
  const scoreClient = (c, q) => {
    const qTxt = normText(q);
    const qDig = digits(q);
    const name = normText(c.name || "");
    const phone = digits(c.phone || "");

    // si no hay query, sin preferencia
    if (!qTxt && !qDig) return 0;

    // Teléfono (estricto por dígitos consecutivos)
    if (qDig) {
      if (phone === qDig) return 100; // match exacto
      if (phone.startsWith(qDig)) return 90; // empieza con
      const idxP = phone.indexOf(qDig);
      if (idxP !== -1) return 80 - idxP * 0.01; // contiene (ajuste por posición)
    }

    // Nombre (subcadena consecutiva, sin acentos)
    if (qTxt) {
      if (name.startsWith(qTxt)) return 60;
      const idxN = name.indexOf(qTxt);
      if (idxN !== -1) return 50 - idxN * 0.01;
    }
    return -1; // no coincide
  };

  // Filtrado estricto + ordenado por puntuación
  const sortedFiltered = useMemo(() => {
    const q = search.trim();
    if (!q) return [...clients];
    const items = [];
    for (const c of clients) {
      const s = scoreClient(c, q);
      if (s >= 0) items.push({ c, s });
    }
    // Orden descendente por score
    items.sort((a, b) => b.s - a.s);
    return items.map((x) => x.c);
  }, [clients, search]);

  const total = useMemo(() => sortedFiltered.length, [sortedFiltered]);
  const totalPages = Math.max(1, Math.ceil(total / PAGE_SIZE));
  const paginated = useMemo(() => {
    const start = (page - 1) * PAGE_SIZE;
    return sortedFiltered.slice(start, start + PAGE_SIZE);
  }, [sortedFiltered, page]);

  return (
    <>
      {/* Barra de herramientas: búsqueda + alta (mismo patrón que Servicios) */}
      <section className="rounded-2xl border border-border bg-card p-3 sm:p-4 mb-4">
        <div className="flex flex-col sm:flex-row gap-2">
          <div className="relative flex-1">
            <Search size={16} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" />
            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Buscar por nombre o teléfono…"
              aria-label="Buscar clientes"
              className="w-full h-10 rounded-lg border border-border bg-background pl-9 pr-9 text-sm focus:outline-none focus:ring-2 focus:ring-brand/30"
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
          <ViewToggle value={view} onChange={setView} className="hidden sm:inline-flex self-center" />
          <button
            className="pressable shrink-0 inline-flex items-center justify-center gap-2 h-10 rounded-lg bg-brand px-4 text-sm font-semibold text-brand-foreground shadow-sm hover:bg-brand/90"
            onClick={() => setAddModalOpen(true)}
          >
            <Plus size={16} /> Nuevo cliente
          </button>
        </div>
      </section>

      <div className="mb-3 flex items-center justify-between gap-3">
      <p className="text-sm text-muted-foreground" aria-live="polite">
        {loading ? (
          <span className="animate-pulse">Buscando…</span>
        ) : (
          <>
            {total} {total === 1 ? "cliente" : "clientes"}
            {search && <> para “{search}”</>}
          </>
        )}
      </p>
        {/* Móvil: el selector va junto al conteo para no apilarlo en la barra */}
        <ViewToggle value={view} onChange={setView} compact className="sm:hidden" />
      </div>

      {view === "list" ? (
        paginated.length > 0 && (
          <div className="overflow-hidden rounded-2xl border border-border bg-card">
            <ClientListHeader />
            <ul className="divide-y divide-border">
              {paginated.map((c, i) => (
                <ClientRow key={c.id} client={c} style={{ "--i": i }} onReloadClients={() => fetchClients(search)} />
              ))}
            </ul>
          </div>
        )
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 2xl:grid-cols-3 gap-4">
          {paginated.map((c, i) => (
            <ClientCard
              key={c.id}
              client={c}
              style={{ "--i": i }}
              onReloadClients={() => fetchClients(search)}
            />
          ))}
        </div>
      )}
      {!loading && clients.length === 0 && (
        <div className="animate-fade rounded-2xl border border-dashed border-border bg-card p-10 text-center">
          <p className="font-semibold">No se encontraron clientes</p>
          <p className="mt-1 text-sm text-muted-foreground">Prueba con otro nombre o teléfono.</p>
        </div>
      )}

      {clients.length > 0 && <Pagination page={page} totalPages={totalPages} onPage={setPage} />}

      <AddClientModal
        isOpen={addModalOpen}
        onClose={() => {
          setAddModalOpen(false);
          if (searchParams.has("nuevo")) setSearchParams({}, { replace: true });
        }}
        onClientAdded={() => fetchClients(search)}
      />
    </>
  );
}
