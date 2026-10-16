// src/Pages/Invoices.jsx
// Módulo de facturación (admin): historial de facturas emitidas con filtros,
// detalle para revisarlas y editor para emitir nuevas. Mismo patrón visual
// que el módulo de cotizaciones: la página cambia entre lista, editor y detalle.
import { useEffect, useMemo, useRef, useState } from "react";
import { toast } from "react-toastify";
import {
  Plus,
  ArrowLeft,
  Loader2,
  ReceiptText,
  Download,
  Search,
  ChevronRight,
  Banknote,
  CreditCard,
} from "lucide-react";
import { TableSkeleton } from "@/components/ui/Skeletons";
import { listInvoices, getInvoice } from "@/api/invoices";
import { getWorkshopProfile } from "@/api/workshop";
import InvoiceEditorPanel from "@/components/Invoices/InvoiceEditorPanel";
import InvoiceDocumentPDF from "@/components/Invoices/InvoiceDocumentPDF";
import { downloadInvoicePdf } from "@/components/Invoices/invoicePdfClient";

const money = (n) =>
  (n ?? 0).toLocaleString("es-PA", {
    style: "currency",
    currency: "USD",
    minimumFractionDigits: 2,
  });

const PAYMENT_META = {
  contado: {
    label: "Contado",
    cls: "bg-emerald-50 text-emerald-700 ring-1 ring-inset ring-emerald-600/20",
    dot: "bg-emerald-500",
    icon: Banknote,
  },
  credito: {
    label: "Crédito",
    cls: "bg-amber-50 text-amber-700 ring-1 ring-inset ring-amber-600/20",
    dot: "bg-amber-500",
    icon: CreditCard,
  },
};

const FILTERS = [
  { value: "", label: "Todas" },
  { value: "contado", label: "Contado" },
  { value: "credito", label: "Crédito" },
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

function PaymentBadge({ paymentType }) {
  const meta = PAYMENT_META[paymentType] ?? PAYMENT_META.contado;
  return (
    <span
      className={`inline-flex items-center gap-1.5 text-xs font-semibold rounded-full px-2.5 py-1 ${meta.cls}`}
    >
      <span className={`w-1.5 h-1.5 rounded-full ${meta.dot}`} />
      {meta.label}
    </span>
  );
}

export default function Invoices() {
  const [view, setView] = useState("list"); // list | editor | detail
  const [invoices, setInvoices] = useState([]);
  const [filter, setFilter] = useState("");
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(true);
  const [selected, setSelected] = useState(null); // detalle completo
  const [downloading, setDownloading] = useState(false);
  const [workshop, setWorkshop] = useState(null);
  const docRef = useRef(null);

  const fetchInvoices = async () => {
    try {
      setLoading(true);
      const data = await listInvoices();
      setInvoices(data);
    } catch {
      toast.error("Error al cargar las facturas");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchInvoices();
    getWorkshopProfile()
      .then(setWorkshop)
      .catch(() => {});
  }, []);

  const paymentCounts = useMemo(() => {
    const counts = { "": invoices.length, contado: 0, credito: 0 };
    for (const inv of invoices)
      counts[inv.paymentType] = (counts[inv.paymentType] ?? 0) + 1;
    return counts;
  }, [invoices]);

  const visibleInvoices = useMemo(() => {
    const term = search.trim().toLowerCase();
    return invoices.filter((inv) => {
      if (filter && inv.paymentType !== filter) return false;
      if (!term) return true;
      return (
        (inv.clientName || "").toLowerCase().includes(term) ||
        String(inv.invoiceNumber).includes(term)
      );
    });
  }, [invoices, filter, search]);

  const openDetail = async (id) => {
    try {
      const invoice = await getInvoice(id);
      setSelected(invoice);
      setView("detail");
    } catch {
      toast.error("Error al cargar la factura");
    }
  };

  // El PDF se genera en el navegador (html2pdf sobre el documento oculto),
  // igual que las cotizaciones: sin depender del renderizado del servidor.
  const handleDownloadPdf = async () => {
    if (!selected || !docRef.current || downloading) return;
    try {
      setDownloading(true);
      await downloadInvoicePdf(docRef.current, selected.invoiceNumber);
    } catch (err) {
      console.error("Error generando PDF:", err);
      toast.error("No se pudo generar el PDF");
    } finally {
      setDownloading(false);
    }
  };

  // Documento con la identidad del taller para exportar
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

  /* ============================= EDITOR ============================= */
  if (view === "editor") {
    return (
      <div className="space-y-5">
        <button
          onClick={() => setView("list")}
          className="inline-flex items-center gap-1.5 text-sm text-muted-foreground hover:text-foreground transition-colors"
        >
          <ArrowLeft size={15} /> Volver al historial
        </button>

        <div className="rounded-2xl border border-border bg-card p-6">
          <h2 className="text-lg font-bold mb-1">Nueva factura</h2>
          <p className="text-sm text-muted-foreground mb-5">
            Genera facturas con el diseño de tu talonario preimpreso o versión
            digital.
          </p>
          <InvoiceEditorPanel
            onClose={() => setView("list")}
            onSaved={(result) => {
              fetchInvoices();
              if (result?.id) openDetail(result.id);
              else setView("list");
            }}
          />
        </div>
      </div>
    );
  }

  /* ============================= DETALLE ============================= */
  if (view === "detail" && selected) {
    return (
      <div className="space-y-5">
        <button
          onClick={() => {
            setSelected(null);
            setView("list");
          }}
          className="inline-flex items-center gap-1.5 text-sm text-muted-foreground hover:text-foreground transition-colors"
        >
          <ArrowLeft size={15} /> Volver al historial
        </button>

        {/* Documento oculto: solo se captura al descargar el PDF */}
        <div style={{ position: "absolute", left: -99999, top: 0 }} aria-hidden="true">
          <div ref={docRef}>
            <InvoiceDocumentPDF doc={previewDoc} />
          </div>
        </div>

        <div className="grid lg:grid-cols-[1fr_320px] gap-6 items-start">
          {/* Documento: desglose de la factura emitida */}
          <div className="rounded-2xl border border-border bg-card overflow-hidden order-2 lg:order-1">
            <div className="px-6 py-5 border-b border-border flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="text-lg font-bold">
                  Factura N.º {selected.invoiceNumber}
                </h2>
                <p className="text-sm text-muted-foreground">
                  Emitida el {fmtDate(selected.invoiceDate)}
                </p>
              </div>
              <PaymentBadge paymentType={selected.paymentType} />
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="text-left text-xs font-semibold text-muted-foreground border-b border-border bg-muted/40">
                    <th className="px-6 py-3 font-semibold w-20 text-right">
                      Cant.
                    </th>
                    <th className="px-4 py-3 font-semibold">Descripción</th>
                    <th className="px-4 py-3 font-semibold text-right w-28">
                      P. Unit.
                    </th>
                    <th className="px-6 py-3 font-semibold text-right w-32">
                      Total
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {selected.items.map((it) => (
                    <tr
                      key={it.id}
                      className="border-b border-border last:border-0"
                    >
                      <td className="px-6 py-3 text-right tabular-nums text-muted-foreground">
                        {Number(it.quantity)}
                      </td>
                      <td className="px-4 py-3">{it.description}</td>
                      <td className="px-4 py-3 text-right tabular-nums text-muted-foreground">
                        {money(it.unitPrice)}
                      </td>
                      <td className="px-6 py-3 text-right tabular-nums font-medium">
                        {money(it.lineTotal)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <div className="px-6 py-5 border-t border-border flex justify-end">
              <div className="w-64 text-sm space-y-1.5">
                <div className="flex justify-between text-muted-foreground">
                  <span>Subtotal</span>
                  <span className="text-foreground tabular-nums">
                    {money(selected.subtotal)}
                  </span>
                </div>
                <div className="flex justify-between text-muted-foreground">
                  <span>I.T.B.M.S</span>
                  <span className="text-foreground tabular-nums">
                    {money(selected.tax)}
                  </span>
                </div>
                <div className="flex justify-between font-bold text-base pt-1.5 border-t border-border">
                  <span>Total</span>
                  <span className="text-brand tabular-nums">
                    {money(selected.total)}
                  </span>
                </div>
              </div>
            </div>

            {selected.notes && (
              <div className="px-6 pb-5">
                <p className="text-sm font-semibold text-muted-foreground mb-1">
                  Notas
                </p>
                <p className="text-sm text-muted-foreground whitespace-pre-wrap">
                  {selected.notes}
                </p>
              </div>
            )}
          </div>

          {/* Panel de gestión */}
          <div className="space-y-4 order-1 lg:order-2 lg:sticky lg:top-20">
            <div className="rounded-2xl border border-border bg-card p-5 space-y-4">
              <div className="text-sm space-y-1.5 text-muted-foreground">
                <p>
                  <span className="font-medium text-foreground">Cliente:</span>{" "}
                  {selected.clientName || "—"}
                </p>
                {selected.clientEmail && (
                  <p>
                    <span className="font-medium text-foreground">Correo:</span>{" "}
                    {selected.clientEmail}
                  </p>
                )}
                {selected.clientAddress && (
                  <p>
                    <span className="font-medium text-foreground">
                      Dirección:
                    </span>{" "}
                    {selected.clientAddress}
                  </p>
                )}
                {selected.receivedBy && (
                  <p>
                    <span className="font-medium text-foreground">
                      Recibido por:
                    </span>{" "}
                    {selected.receivedBy}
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
                className="w-full inline-flex items-center justify-center gap-2 rounded-lg bg-brand text-brand-foreground font-semibold px-3 py-2.5 text-sm hover:bg-brand/90 transition disabled:opacity-60"
              >
                {downloading ? (
                  <Loader2 size={15} className="animate-spin" />
                ) : (
                  <Download size={15} />
                )}
                Descargar PDF
              </button>
            </div>
          </div>
        </div>
      </div>
    );
  }

  /* ============================= LISTA ============================= */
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
                  {paymentCounts[f.value] ?? 0}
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
              placeholder="Buscar por cliente o N.º…"
              className="w-64 max-w-full pl-9 pr-3 py-2 rounded-lg border border-input bg-card text-sm focus:ring-2 focus:ring-ring/40 focus:border-brand outline-none"
            />
          </div>
          <button
            onClick={() => setView("editor")}
            className="inline-flex items-center gap-2 rounded-lg bg-brand text-brand-foreground font-semibold px-4 py-2.5 text-sm hover:bg-brand/90 transition"
          >
            <Plus size={16} /> Nueva factura
          </button>
        </div>
      </div>

      {loading ? (
        <TableSkeleton />
      ) : invoices.length === 0 ? (
        <div className="rounded-2xl border border-border bg-card p-16 text-center space-y-3">
          <ReceiptText className="mx-auto text-muted-foreground" size={32} />
          <h3 className="text-lg font-bold">Sin facturas todavía</h3>
          <p className="text-sm text-muted-foreground max-w-sm mx-auto">
            Emite tu primera factura con el desglose del servicio y envíala al
            cliente por correo o descárgala en PDF.
          </p>
          <button
            onClick={() => setView("editor")}
            className="inline-flex items-center gap-2 rounded-lg bg-brand text-brand-foreground font-semibold px-4 py-2.5 text-sm hover:bg-brand/90 transition"
          >
            <Plus size={16} /> Crear factura
          </button>
        </div>
      ) : visibleInvoices.length === 0 ? (
        <div className="rounded-2xl border border-border bg-card p-16 text-center space-y-2">
          <Search className="mx-auto text-muted-foreground" size={28} />
          <h3 className="font-bold">Sin resultados</h3>
          <p className="text-sm text-muted-foreground">
            Ninguna factura coincide con el filtro o la búsqueda actual.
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
                  <th className="px-4 py-3 font-semibold hidden sm:table-cell">
                    Fecha
                  </th>
                  <th className="px-4 py-3 font-semibold hidden lg:table-cell text-center">
                    Ítems
                  </th>
                  <th className="px-4 py-3 font-semibold text-right">Total</th>
                  <th className="px-4 py-3 font-semibold">Pago</th>
                  <th className="w-8" />
                </tr>
              </thead>
              <tbody>
                {visibleInvoices.map((inv) => (
                  <tr
                    key={inv.id}
                    onClick={() => openDetail(inv.id)}
                    className="group border-b border-border last:border-0 hover:bg-muted/60 cursor-pointer transition-colors"
                  >
                    <td className="px-4 py-3 font-semibold tabular-nums text-brand">
                      {String(inv.invoiceNumber).padStart(4, "0")}
                    </td>
                    <td className="px-4 py-3 font-medium">
                      {inv.clientName || "—"}
                    </td>
                    <td className="px-4 py-3 hidden sm:table-cell text-muted-foreground whitespace-nowrap">
                      {fmtDate(inv.invoiceDate)}
                    </td>
                    <td className="px-4 py-3 hidden lg:table-cell text-center text-muted-foreground tabular-nums">
                      {inv.itemCount ?? "—"}
                    </td>
                    <td className="px-4 py-3 text-right font-semibold tabular-nums">
                      {money(inv.total)}
                    </td>
                    <td className="px-4 py-3">
                      <PaymentBadge paymentType={inv.paymentType} />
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
            {visibleInvoices.length} de {invoices.length} facturas
          </div>
        </div>
      )}
    </div>
  );
}
