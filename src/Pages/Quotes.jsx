// src/Pages/Quotes.jsx
// Módulo de cotizaciones (admin): lista, creador rápido y detalle con
// compartir (WhatsApp / correo / copiar link) y decisión con un click.
// Sin modales: la página cambia entre vista de lista, editor y detalle.
import { useEffect, useMemo, useRef, useState } from "react";
import { toast } from "react-toastify";
import {
  Plus,
  ArrowLeft,
  Trash2,
  Pencil,
  Check,
  X,
  Link2,
  Mail,
  MessageCircle,
  Loader2,
  FileText,
  Download,
  UserRound,
  Car,
  Search,
  ChevronRight,
} from "lucide-react";
import { TableSkeleton } from "@/components/ui/Skeletons";
import {
  listQuotes,
  getQuote,
  createQuote,
  updateQuote,
  approveQuote,
  rejectQuote,
  deleteQuote,
  getQuoteShareUrl,
} from "@/api/quotes";
import { getWorkshopProfile } from "@/api/workshop";
import { getClients } from "@/api/clients";
import { getVehiclesByClient } from "@/api/vehicles";
import QuoteDocument from "@/components/Quotes/QuoteDocument";
import QuoteDocumentPDF from "@/components/Quotes/QuoteDocumentPDF";
import downloadQuotePdf from "@/components/Quotes/downloadQuotePdf";
import { formatVehicleText } from "@/utils/vehicleText";

const money = (n) =>
  (n ?? 0).toLocaleString("es-PA", {
    style: "currency",
    currency: "USD",
    minimumFractionDigits: 2,
  });

const STATUS_META = {
  pending: {
    label: "Pendiente",
    cls: "bg-amber-50 text-amber-700 ring-1 ring-inset ring-amber-600/20",
    dot: "bg-amber-500",
  },
  approved: {
    label: "Aprobada",
    cls: "bg-emerald-50 text-emerald-700 ring-1 ring-inset ring-emerald-600/20",
    dot: "bg-emerald-500",
  },
  rejected: {
    label: "Rechazada",
    cls: "bg-destructive/5 text-destructive ring-1 ring-inset ring-destructive/40",
    dot: "bg-destructive",
  },
};

const FILTERS = [
  { value: "", label: "Todas" },
  { value: "pending", label: "Pendientes" },
  { value: "approved", label: "Aprobadas" },
  { value: "rejected", label: "Rechazadas" },
];

// "2026-07-13" → "13 jul 2026"
const fmtDate = (iso) => {
  if (!iso) return "—";
  const d = new Date(`${iso}T00:00:00`);
  return Number.isNaN(d.getTime())
    ? iso
    : d.toLocaleDateString("es-PA", {
        day: "2-digit",
        month: "short",
        year: "numeric",
      });
};

const EMPTY_ITEM = { description: "", quantity: 1, unitPrice: "" };

const emptyForm = () => ({
  quoteNumber: "", // vacío = correlativo automático del backend
  clientName: "",
  clientEmail: "",
  clientPhone: "",
  vehicleInfo: "",
  notes: "",
  validUntil: "",
  taxRate: 0,
  items: [{ ...EMPTY_ITEM }],
});

function StatusBadge({ status }) {
  const meta = STATUS_META[status] ?? STATUS_META.pending;
  return (
    <span
      className={`inline-flex items-center gap-1.5 text-xs font-semibold rounded-full px-2.5 py-1 ${meta.cls}`}
    >
      <span className={`w-1.5 h-1.5 rounded-full ${meta.dot}`} />
      {meta.label}
    </span>
  );
}

export default function Quotes() {
  const [view, setView] = useState("list"); // list | editor | detail
  const [quotes, setQuotes] = useState([]);
  const [filter, setFilter] = useState("");
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(true);
  const [selected, setSelected] = useState(null); // detalle completo
  const [form, setForm] = useState(emptyForm());
  const [editingId, setEditingId] = useState(null);
  const [saving, setSaving] = useState(false);
  const [workshop, setWorkshop] = useState(null);
  const [downloading, setDownloading] = useState(false);
  const docRef = useRef(null);

  // --- Autocomplete de cliente registrado (opcional: texto libre sigue válido) ---
  const [clientResults, setClientResults] = useState([]);
  const [showClientResults, setShowClientResults] = useState(false);
  const [linkedClient, setLinkedClient] = useState(null);
  const [clientVehicles, setClientVehicles] = useState([]);
  const clientSearchTimer = useRef(null);

  // Se traen todas una sola vez: los filtros por estado y la búsqueda son
  // instantáneos en el cliente y permiten mostrar contadores por estado.
  const fetchQuotes = async () => {
    try {
      setLoading(true);
      const data = await listQuotes();
      setQuotes(data);
    } catch {
      toast.error("Error al cargar las cotizaciones");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchQuotes();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const statusCounts = useMemo(() => {
    const counts = { "": quotes.length, pending: 0, approved: 0, rejected: 0 };
    for (const q of quotes) counts[q.status] = (counts[q.status] ?? 0) + 1;
    return counts;
  }, [quotes]);

  const visibleQuotes = useMemo(() => {
    const term = search.trim().toLowerCase();
    return quotes.filter((q) => {
      if (filter && q.status !== filter) return false;
      if (!term) return true;
      return (
        (q.clientName || "").toLowerCase().includes(term) ||
        (q.vehicleInfo || "").toLowerCase().includes(term) ||
        String(q.quoteNumber).includes(term)
      );
    });
  }, [quotes, filter, search]);

  useEffect(() => {
    getWorkshopProfile()
      .then(setWorkshop)
      .catch(() => {});
  }, []);

  // ---------- Editor ----------
  const totals = useMemo(() => {
    const subtotal = form.items.reduce(
      (acc, it) =>
        acc + (Number(it.quantity) || 0) * (Number(it.unitPrice) || 0),
      0,
    );
    const tax = subtotal * ((Number(form.taxRate) || 0) / 100);
    return { subtotal, tax, total: subtotal + tax };
  }, [form.items, form.taxRate]);

  const setItem = (index, patch) =>
    setForm((f) => ({
      ...f,
      items: f.items.map((it, i) => (i === index ? { ...it, ...patch } : it)),
    }));

  const addItem = () =>
    setForm((f) => ({ ...f, items: [...f.items, { ...EMPTY_ITEM }] }));

  const removeItem = (index) =>
    setForm((f) => ({
      ...f,
      items:
        f.items.length > 1 ? f.items.filter((_, i) => i !== index) : f.items,
    }));

  // Escribir en "Cliente" busca clientes registrados; elegir uno autocompleta
  // sus datos y mapea sus vehículos. Nada de esto es obligatorio.
  const handleClientNameChange = (value) => {
    setForm((f) => ({ ...f, clientName: value }));
    setLinkedClient(null);
    setClientVehicles([]);

    if (clientSearchTimer.current) clearTimeout(clientSearchTimer.current);
    const q = value.trim();
    if (q.length < 2) {
      setClientResults([]);
      setShowClientResults(false);
      return;
    }
    clientSearchTimer.current = setTimeout(async () => {
      try {
        const results = await getClients(q);
        setClientResults((results || []).slice(0, 6));
        setShowClientResults(true);
      } catch {
        setClientResults([]);
      }
    }, 300);
  };

  const selectClient = async (c) => {
    setForm((f) => ({
      ...f,
      clientName: c.name,
      clientEmail: c.email || f.clientEmail,
      clientPhone: c.phone || f.clientPhone,
    }));
    setLinkedClient(c);
    setShowClientResults(false);
    setClientResults([]);
    try {
      const vehicles = await getVehiclesByClient(c.id);
      setClientVehicles(vehicles || []);
    } catch {
      setClientVehicles([]);
    }
  };

  const selectVehicle = (v) => {
    const label = [formatVehicleText(v.brand), formatVehicleText(v.model), v.year].filter(Boolean).join(" ");
    setForm((f) => ({
      ...f,
      vehicleInfo: `${label} · ${v.plateNumber}`.trim(),
    }));
  };

  const resetAutocomplete = () => {
    setClientResults([]);
    setShowClientResults(false);
    setLinkedClient(null);
    setClientVehicles([]);
  };

  const openCreate = () => {
    setForm(emptyForm());
    setEditingId(null);
    resetAutocomplete();
    setView("editor");
  };

  const openEdit = (quote) => {
    setForm({
      quoteNumber: quote.quoteNumber ?? "",
      clientName: quote.clientName,
      clientEmail: quote.clientEmail || "",
      clientPhone: quote.clientPhone || "",
      vehicleInfo: quote.vehicleInfo || "",
      notes: quote.notes || "",
      validUntil: quote.validUntil || "",
      taxRate:
        quote.subtotal > 0
          ? Math.round((quote.tax / quote.subtotal) * 10000) / 100
          : 0,
      items: quote.items.map((i) => ({
        description: i.description,
        quantity: i.quantity,
        unitPrice: i.unitPrice,
      })),
    });
    setEditingId(quote.id);
    resetAutocomplete();
    setView("editor");
  };

  const handleSave = async (e) => {
    e.preventDefault();
    if (!form.clientName.trim())
      return toast.warn("Indica el nombre del cliente");
    if (form.items.some((i) => !i.description.trim()))
      return toast.warn("Todos los ítems necesitan descripción");

    const payload = {
      quoteNumber: form.quoteNumber ? Number(form.quoteNumber) : null,
      clientName: form.clientName.trim(),
      clientEmail: form.clientEmail.trim() || null,
      clientPhone: form.clientPhone.trim() || null,
      vehicleInfo: form.vehicleInfo.trim() || null,
      notes: form.notes.trim() || null,
      validUntil: form.validUntil || null,
      taxRate: Number(form.taxRate) || 0,
      items: form.items.map((i) => ({
        description: i.description.trim(),
        quantity: Number(i.quantity) || 1,
        unitPrice: Number(i.unitPrice) || 0,
      })),
    };

    try {
      setSaving(true);
      const saved = editingId
        ? await updateQuote(editingId, payload)
        : await createQuote(payload);
      toast.success(editingId ? "Cotización actualizada" : "Cotización creada");
      setSelected(saved);
      setView("detail");
      fetchQuotes();
    } catch (err) {
      toast.error(
        err.response?.data?.message || "Error al guardar la cotización",
      );
    } finally {
      setSaving(false);
    }
  };

  // ---------- Detalle ----------
  const openDetail = async (id) => {
    try {
      const quote = await getQuote(id);
      setSelected(quote);
      setView("detail");
    } catch {
      toast.error("Error al cargar la cotización");
    }
  };

  const handleDecision = async (action) => {
    try {
      const updated =
        action === "approve"
          ? await approveQuote(selected.id)
          : await rejectQuote(selected.id);
      setSelected(updated);
      toast.success(
        action === "approve" ? "Cotización aprobada" : "Cotización rechazada",
      );
      fetchQuotes();
    } catch (err) {
      toast.error(
        err.response?.data?.message || "No se pudo actualizar el estado",
      );
    }
  };

  const handleDelete = async () => {
    if (!window.confirm(`¿Eliminar la cotización N.º ${selected.quoteNumber}?`))
      return;
    try {
      await deleteQuote(selected.id);
      toast.success("Cotización eliminada");
      setSelected(null);
      setView("list");
      fetchQuotes();
    } catch {
      toast.error("Error al eliminar");
    }
  };

  const shareUrl = selected ? getQuoteShareUrl(selected.shareToken) : "";

  const copyLink = async () => {
    try {
      await navigator.clipboard.writeText(shareUrl);
      toast.success("Link copiado al portapapeles");
    } catch {
      toast.error("No se pudo copiar el link");
    }
  };

  const shareWhatsApp = () => {
    const text = encodeURIComponent(
      `Hola ${selected.clientName}, aquí tienes la cotización N.º ${selected.quoteNumber} de ${workshop?.workshopName || "nuestro taller"}: ${shareUrl}`,
    );
    const phone = (selected.clientPhone || "").replace(/\D/g, "");
    window.open(
      phone
        ? `https://wa.me/${phone}?text=${text}`
        : `https://wa.me/?text=${text}`,
      "_blank",
    );
  };

  const shareEmail = () => {
    const subject = encodeURIComponent(
      `Cotización N.º ${selected.quoteNumber} — ${workshop?.workshopName || "Taller"}`,
    );
    const body = encodeURIComponent(
      `Hola ${selected.clientName},\n\nPuedes ver tu cotización en el siguiente enlace:\n${shareUrl}\n\nSaludos,\n${workshop?.workshopName || ""}`,
    );
    window.location.href = `mailto:${selected.clientEmail || ""}?subject=${subject}&body=${body}`;
  };

  const handleDownloadPdf = async () => {
    if (!docRef.current || downloading) return;
    try {
      setDownloading(true);
      await downloadQuotePdf(docRef.current, selected.quoteNumber);
    } catch (err) {
      console.error("Error generando PDF:", err);
      toast.error("No se pudo generar el PDF");
    } finally {
      setDownloading(false);
    }
  };

  // Documento para la vista previa del admin
  const previewDoc = selected && {
    ...selected,
    workshopName: workshop?.workshopName,
    workshopLogo: workshop?.logo,
    workshopDescription: workshop?.businessDescription,
    workshopPhone: workshop?.phone,
    workshopAddress: workshop?.address,
    workshopEmail: workshop?.email,
    workshopRuc: workshop?.ruc,
    workshopDv: workshop?.dv,
  };

  /* ============================= LISTA ============================= */
  if (view === "list") {
    return (
      <div className="space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-1.5 bg-muted rounded-lg p-1">
            {FILTERS.map((f) => (
              <button
                key={f.value}
                onClick={() => setFilter(f.value)}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md text-sm font-medium transition-colors ${
                  filter === f.value
                    ? "bg-card shadow-sm text-foreground"
                    : "text-muted-foreground hover:text-foreground"
                }`}
              >
                {f.label}
                {!loading && (
                  <span
                    className={`text-xs font-semibold rounded-full px-1.5 py-0.5 min-w-[20px] text-center ${
                      filter === f.value
                        ? "bg-brand-muted text-brand"
                        : "bg-border/70 text-muted-foreground"
                    }`}
                  >
                    {statusCounts[f.value] ?? 0}
                  </span>
                )}
              </button>
            ))}
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <div className="relative">
              <Search
                size={15}
                className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground pointer-events-none"
              />
              <input
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Buscar por cliente, vehículo o N.º…"
                className="w-64 max-w-full pl-9 pr-3 py-2 rounded-lg border border-input bg-card text-sm focus:ring-2 focus:ring-ring/40 focus:border-brand outline-none"
              />
            </div>
            <button
              onClick={openCreate}
              className="inline-flex items-center gap-2 rounded-lg bg-brand text-brand-foreground font-semibold px-4 py-2.5 text-sm hover:bg-brand/90 transition"
            >
              <Plus size={16} /> Nueva cotización
            </button>
          </div>
        </div>

        {loading ? (
          <TableSkeleton />
        ) : quotes.length === 0 ? (
          <div className="rounded-2xl border border-border bg-card p-16 text-center space-y-3">
            <FileText className="mx-auto text-muted-foreground" size={32} />
            <h3 className="text-lg font-bold">Sin cotizaciones todavía</h3>
            <p className="text-sm text-muted-foreground max-w-sm mx-auto">
              Crea tu primer presupuesto con desglose de costos y compártelo con
              el cliente por WhatsApp o correo.
            </p>
            <button
              onClick={openCreate}
              className="inline-flex items-center gap-2 rounded-lg bg-brand text-brand-foreground font-semibold px-4 py-2.5 text-sm hover:bg-brand/90 transition"
            >
              <Plus size={16} /> Crear cotización
            </button>
          </div>
        ) : visibleQuotes.length === 0 ? (
          <div className="rounded-2xl border border-border bg-card p-16 text-center space-y-2">
            <Search className="mx-auto text-muted-foreground" size={28} />
            <h3 className="font-bold">Sin resultados</h3>
            <p className="text-sm text-muted-foreground">
              Ninguna cotización coincide con el filtro o la búsqueda actual.
            </p>
          </div>
        ) : (
          <div className="rounded-2xl border border-border bg-card overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="text-left text-xs font-semibold text-muted-foreground border-b border-border bg-muted/40">
                    <th className="px-4 py-3 font-semibold">N.º</th>
                    <th className="px-4 py-3 font-semibold">Cliente</th>
                    <th className="px-4 py-3 font-semibold hidden md:table-cell">
                      Vehículo
                    </th>
                    <th className="px-4 py-3 font-semibold hidden sm:table-cell">
                      Fecha
                    </th>
                    <th className="px-4 py-3 font-semibold hidden lg:table-cell text-center">
                      Ítems
                    </th>
                    <th className="px-4 py-3 font-semibold text-right">
                      Total
                    </th>
                    <th className="px-4 py-3 font-semibold">Estado</th>
                    <th className="w-8" />
                  </tr>
                </thead>
                <tbody>
                  {visibleQuotes.map((q) => (
                    <tr
                      key={q.id}
                      onClick={() => openDetail(q.id)}
                      className="group border-b border-border last:border-0 hover:bg-muted/60 cursor-pointer transition-colors"
                    >
                      <td className="px-4 py-3 font-semibold tabular-nums text-brand">
                        {String(q.quoteNumber).padStart(4, "0")}
                      </td>
                      <td className="px-4 py-3 font-medium">{q.clientName}</td>
                      <td className="px-4 py-3 hidden md:table-cell text-muted-foreground">
                        {q.vehicleInfo || "—"}
                      </td>
                      <td className="px-4 py-3 hidden sm:table-cell text-muted-foreground whitespace-nowrap">
                        {fmtDate(q.quoteDate)}
                      </td>
                      <td className="px-4 py-3 hidden lg:table-cell text-center text-muted-foreground tabular-nums">
                        {q.itemCount ?? "—"}
                      </td>
                      <td className="px-4 py-3 text-right font-semibold tabular-nums">
                        {money(q.total)}
                      </td>
                      <td className="px-4 py-3">
                        <StatusBadge status={q.status} />
                      </td>
                      <td className="pr-3">
                        <ChevronRight
                          size={16}
                          className="text-muted-foreground/40 group-hover:text-muted-foreground transition-colors"
                        />
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <div className="px-4 py-2.5 border-t border-border text-xs text-muted-foreground bg-muted/30">
              {visibleQuotes.length} de {quotes.length} cotizaciones
            </div>
          </div>
        )}
      </div>
    );
  }

  /* ============================= EDITOR ============================= */
  if (view === "editor") {
    return (
      <form onSubmit={handleSave} className="space-y-5 max-w-4xl">
        <button
          type="button"
          onClick={() => setView(selected ? "detail" : "list")}
          className="inline-flex items-center gap-1.5 text-sm text-muted-foreground hover:text-foreground transition-colors"
        >
          <ArrowLeft size={15} /> Volver
        </button>

        <div className="rounded-2xl border border-border bg-card p-6 space-y-5">
          <h2 className="text-lg font-bold">
            {editingId ? "Editar cotización" : "Nueva cotización"}
          </h2>

          <div className="grid sm:grid-cols-2 gap-4">
            <div className="space-y-1.5 relative">
              <label className="text-sm font-medium">Cliente *</label>
              <input
                value={form.clientName}
                onChange={(e) => handleClientNameChange(e.target.value)}
                onFocus={() => {
                  if (clientResults.length > 0) setShowClientResults(true);
                }}
                onBlur={() => setTimeout(() => setShowClientResults(false), 150)}
                placeholder="Escribe para buscar o usa un nombre libre"
                autoComplete="off"
                className="w-full p-2.5 rounded-lg border border-input bg-card focus:ring-2 focus:ring-ring/40 focus:border-brand outline-none"
              />
              {linkedClient && (
                <p className="text-xs text-emerald-600 flex items-center gap-1">
                  <UserRound size={12} /> Cliente registrado vinculado
                </p>
              )}
              {/* Dropdown de resultados */}
              {showClientResults && clientResults.length > 0 && (
                <ul className="absolute z-20 left-0 right-0 top-full mt-1 rounded-xl border border-border bg-card shadow-lg overflow-hidden">
                  {clientResults.map((c) => (
                    <li key={c.id}>
                      <button
                        type="button"
                        onMouseDown={() => selectClient(c)}
                        className="w-full text-left px-3.5 py-2.5 hover:bg-brand-muted transition-colors flex items-center gap-3"
                      >
                        <span className="w-8 h-8 rounded-full bg-brand-muted text-brand grid place-items-center font-bold text-sm shrink-0">
                          {(c.name || "?").charAt(0).toUpperCase()}
                        </span>
                        <span className="min-w-0 leading-tight">
                          <span className="block text-sm font-semibold truncate">
                            {c.name}
                          </span>
                          <span className="block text-xs text-muted-foreground truncate">
                            {[c.phone, c.email].filter(Boolean).join(" · ") ||
                              "Sin contacto"}
                            {c.vehiclesCount > 0 &&
                              ` · ${c.vehiclesCount} vehículo${c.vehiclesCount === 1 ? "" : "s"}`}
                          </span>
                        </span>
                      </button>
                    </li>
                  ))}
                </ul>
              )}
            </div>
            <div className="space-y-1.5">
              <label className="text-sm font-medium">Vehículo</label>
              <input
                value={form.vehicleInfo}
                onChange={(e) =>
                  setForm((f) => ({ ...f, vehicleInfo: e.target.value }))
                }
                placeholder="Ej. Toyota Hilux 2019 · ABC-1234"
                className="w-full p-2.5 rounded-lg border border-input bg-card focus:ring-2 focus:ring-ring/40 focus:border-brand outline-none"
              />
              {/* Vehículos del cliente vinculado: un click rellena el campo */}
              {clientVehicles.length > 0 && (
                <div className="flex flex-wrap gap-1.5 pt-1">
                  {clientVehicles.map((v) => (
                    <button
                      key={v.id}
                      type="button"
                      onClick={() => selectVehicle(v)}
                      className="inline-flex items-center gap-1.5 rounded-full border border-brand/30 bg-brand-muted text-brand text-xs font-semibold px-3 py-1.5 hover:bg-brand hover:text-brand-foreground transition-colors"
                    >
                      <Car size={12} />
                      {[formatVehicleText(v.brand), formatVehicleText(v.model)].filter(Boolean).join(" ")} · {v.plateNumber}
                    </button>
                  ))}
                </div>
              )}
            </div>
            <div className="space-y-1.5">
              <label className="text-sm font-medium">Correo del cliente</label>
              <input
                type="email"
                value={form.clientEmail}
                onChange={(e) =>
                  setForm((f) => ({ ...f, clientEmail: e.target.value }))
                }
                placeholder="cliente@correo.com"
                className="w-full p-2.5 rounded-lg border border-input bg-card focus:ring-2 focus:ring-ring/40 focus:border-brand outline-none"
              />
            </div>
            <div className="space-y-1.5">
              <label className="text-sm font-medium">Teléfono (WhatsApp)</label>
              <input
                value={form.clientPhone}
                onChange={(e) =>
                  setForm((f) => ({ ...f, clientPhone: e.target.value }))
                }
                placeholder="+507 6000-0000"
                className="w-full p-2.5 rounded-lg border border-input bg-card focus:ring-2 focus:ring-ring/40 focus:border-brand outline-none"
              />
            </div>
            <div className="space-y-1.5">
              <label className="text-sm font-medium">Válida hasta</label>
              <input
                type="date"
                value={form.validUntil}
                onChange={(e) =>
                  setForm((f) => ({ ...f, validUntil: e.target.value }))
                }
                className="w-full p-2.5 rounded-lg border border-input bg-card focus:ring-2 focus:ring-ring/40 focus:border-brand outline-none"
              />
            </div>
            <div className="space-y-1.5">
              <label className="text-sm font-medium">N.º de cotización</label>
              <input
                type="number"
                min="1"
                value={form.quoteNumber}
                onChange={(e) =>
                  setForm((f) => ({ ...f, quoteNumber: e.target.value }))
                }
                placeholder="Automático"
                className="w-full p-2.5 rounded-lg border border-input bg-card focus:ring-2 focus:ring-ring/40 focus:border-brand outline-none"
              />
              <p className="text-xs text-muted-foreground">
                Déjalo vacío para numerar automáticamente
              </p>
            </div>
            <div className="space-y-1.5">
              <label className="text-sm font-medium">Impuesto (%)</label>
              <input
                type="number"
                min="0"
                max="100"
                step="0.01"
                value={form.taxRate}
                onChange={(e) =>
                  setForm((f) => ({ ...f, taxRate: e.target.value }))
                }
                className="w-full p-2.5 rounded-lg border border-input bg-card focus:ring-2 focus:ring-ring/40 focus:border-brand outline-none"
              />
            </div>
          </div>
        </div>

        {/* Desglose de costos */}
        <div className="rounded-2xl border border-border bg-card p-6 space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="font-bold">Desglose de costos</h3>
            <button
              type="button"
              onClick={addItem}
              className="inline-flex items-center gap-1.5 text-sm font-semibold text-brand hover:underline"
            >
              <Plus size={15} /> Agregar ítem
            </button>
          </div>

          <div className="space-y-2.5">
            {form.items.map((item, i) => (
              <div
                key={i}
                className="flex flex-wrap sm:flex-nowrap gap-2 items-start"
              >
                <input
                  value={item.description}
                  onChange={(e) => setItem(i, { description: e.target.value })}
                  placeholder="Descripción (repuesto, mano de obra…)"
                  className="flex-1 min-w-[180px] p-2.5 rounded-lg border border-input bg-card focus:ring-2 focus:ring-ring/40 focus:border-brand outline-none text-sm"
                />
                <input
                  type="number"
                  min="0.01"
                  step="0.01"
                  value={item.quantity}
                  onChange={(e) => setItem(i, { quantity: e.target.value })}
                  placeholder="Cant."
                  className="w-20 p-2.5 rounded-lg border border-input bg-card focus:ring-2 focus:ring-ring/40 outline-none text-sm text-right"
                />
                <input
                  type="number"
                  min="0"
                  step="0.01"
                  value={item.unitPrice}
                  onChange={(e) => setItem(i, { unitPrice: e.target.value })}
                  placeholder="Precio"
                  className="w-28 p-2.5 rounded-lg border border-input bg-card focus:ring-2 focus:ring-ring/40 outline-none text-sm text-right"
                />
                <div className="w-28 p-2.5 text-sm text-right font-semibold tabular-nums">
                  {money(
                    (Number(item.quantity) || 0) *
                      (Number(item.unitPrice) || 0),
                  )}
                </div>
                <button
                  type="button"
                  onClick={() => removeItem(i)}
                  className="p-2.5 text-muted-foreground hover:text-destructive transition-colors"
                  title="Quitar ítem"
                >
                  <Trash2 size={16} />
                </button>
              </div>
            ))}
          </div>

          {/* Totales en vivo */}
          <div className="flex justify-end pt-2 border-t border-border">
            <div className="w-64 text-sm space-y-1.5">
              <div className="flex justify-between text-muted-foreground">
                <span>Subtotal</span>
                <span className="text-foreground tabular-nums">
                  {money(totals.subtotal)}
                </span>
              </div>
              <div className="flex justify-between text-muted-foreground">
                <span>Impuesto</span>
                <span className="text-foreground tabular-nums">
                  {money(totals.tax)}
                </span>
              </div>
              <div className="flex justify-between font-bold text-base pt-1.5 border-t border-border">
                <span>Total</span>
                <span className="text-brand tabular-nums">
                  {money(totals.total)}
                </span>
              </div>
            </div>
          </div>
        </div>

        <div className="rounded-2xl border border-border bg-card p-6 space-y-1.5">
          <label className="text-sm font-medium">Recibido por</label>
          <textarea
            value={form.notes}
            onChange={(e) => setForm((f) => ({ ...f, notes: e.target.value }))}
            rows={3}
            placeholder="Nombre de quien recibe…"
            className="w-full p-2.5 rounded-lg border border-input bg-card focus:ring-2 focus:ring-ring/40 focus:border-brand outline-none text-sm"
          />
        </div>

        <div className="flex justify-end gap-3">
          <button
            type="button"
            onClick={() => setView(selected ? "detail" : "list")}
            className="rounded-lg border border-border px-5 py-2.5 text-sm font-semibold hover:bg-muted transition"
          >
            Cancelar
          </button>
          <button
            type="submit"
            disabled={saving}
            className="inline-flex items-center gap-2 rounded-lg bg-brand text-brand-foreground font-semibold px-6 py-2.5 text-sm hover:bg-brand/90 transition disabled:opacity-60"
          >
            {saving && <Loader2 size={15} className="animate-spin" />}
            {editingId ? "Guardar cambios" : "Crear cotización"}
          </button>
        </div>
      </form>
    );
  }

  /* ============================= DETALLE ============================= */
  return (
    <div className="space-y-5">
      <button
        onClick={() => {
          setSelected(null);
          setView("list");
        }}
        className="inline-flex items-center gap-1.5 text-sm text-muted-foreground hover:text-foreground transition-colors"
      >
        <ArrowLeft size={15} /> Volver a la lista
      </button>

      <div className="grid lg:grid-cols-[1fr_320px] gap-6 items-start">
        {/* Vista previa del documento (estilo suave, solo en pantalla) */}
        <div className="rounded-2xl overflow-hidden border border-border shadow-sm bg-card order-2 lg:order-1">
          <QuoteDocument doc={previewDoc} />
        </div>

        {/* Documento oculto en formato factura: solo se captura al descargar el PDF */}
        <div style={{ position: "absolute", left: -99999, top: 0 }} aria-hidden="true">
          <div ref={docRef}>
            <QuoteDocumentPDF doc={previewDoc} />
          </div>
        </div>

        {/* Panel de gestión */}
        <div className="space-y-4 order-1 lg:order-2 lg:sticky lg:top-20">
          <div className="rounded-2xl border border-border bg-card p-5 space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="font-bold">
                Cotización N.º {String(selected.quoteNumber).padStart(4, "0")}
              </h2>
              <StatusBadge status={selected.status} />
            </div>

            {selected.status === "pending" && (
              <div className="grid grid-cols-2 gap-2">
                <button
                  onClick={() => handleDecision("approve")}
                  className="inline-flex items-center justify-center gap-1.5 rounded-lg bg-emerald-600 text-white font-semibold px-3 py-2.5 text-sm hover:bg-emerald-700 transition"
                >
                  <Check size={15} /> Aprobar
                </button>
                <button
                  onClick={() => handleDecision("reject")}
                  className="inline-flex items-center justify-center gap-1.5 rounded-lg border border-border text-destructive font-semibold px-3 py-2.5 text-sm hover:bg-destructive/10 transition"
                >
                  <X size={15} /> Rechazar
                </button>
              </div>
            )}

            <div className="text-sm space-y-1.5 text-muted-foreground">
              <p>
                <span className="font-medium text-foreground">Cliente:</span>{" "}
                {selected.clientName}
              </p>
              {selected.clientPhone && (
                <p>
                  <span className="font-medium text-foreground">Teléfono:</span>{" "}
                  {selected.clientPhone}
                </p>
              )}
              {selected.clientEmail && (
                <p>
                  <span className="font-medium text-foreground">Correo:</span>{" "}
                  {selected.clientEmail}
                </p>
              )}
              <p>
                <span className="font-medium text-foreground">Total:</span>{" "}
                <span className="font-bold text-brand">
                  {money(selected.total)}
                </span>
              </p>
            </div>

            <button
              onClick={handleDownloadPdf}
              disabled={downloading}
              className="w-full inline-flex items-center justify-center gap-2 rounded-lg border border-border font-semibold px-3 py-2.5 text-sm hover:bg-muted transition disabled:opacity-60"
            >
              {downloading ? (
                <Loader2 size={15} className="animate-spin" />
              ) : (
                <Download size={15} />
              )}
              Descargar PDF
            </button>
          </div>

          {/* Compartir */}
          <div className="rounded-2xl border border-border bg-card p-5 space-y-3">
            <h3 className="font-bold text-sm">Compartir con el cliente</h3>
            <p className="text-xs text-muted-foreground">
              El cliente verá una página de solo lectura, sin datos internos,
              con opción de descargar el PDF.
            </p>
            <div className="grid gap-2">
              <button
                onClick={shareWhatsApp}
                className="inline-flex items-center gap-2 rounded-lg bg-emerald-600 text-white font-semibold px-3 py-2.5 text-sm hover:bg-emerald-700 transition"
              >
                <MessageCircle size={15} /> Enviar por WhatsApp
              </button>
              <button
                onClick={shareEmail}
                className="inline-flex items-center gap-2 rounded-lg bg-brand text-brand-foreground font-semibold px-3 py-2.5 text-sm hover:bg-brand/90 transition"
              >
                <Mail size={15} /> Enviar por correo
              </button>
              <button
                onClick={copyLink}
                className="inline-flex items-center gap-2 rounded-lg border border-border font-semibold px-3 py-2.5 text-sm hover:bg-muted transition"
              >
                <Link2 size={15} /> Copiar link
              </button>
            </div>
          </div>

          {/* Acciones administrativas */}
          <div className="rounded-2xl border border-border bg-card p-5 space-y-2">
            {selected.status === "pending" && (
              <button
                onClick={() => openEdit(selected)}
                className="w-full inline-flex items-center gap-2 rounded-lg border border-border font-semibold px-3 py-2.5 text-sm hover:bg-muted transition"
              >
                <Pencil size={15} /> Editar cotización
              </button>
            )}
            <button
              onClick={handleDelete}
              className="w-full inline-flex items-center gap-2 rounded-lg font-semibold px-3 py-2.5 text-sm text-destructive hover:bg-destructive/10 transition"
            >
              <Trash2 size={15} /> Eliminar
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
