// src/components/Invoices/InvoiceEditorPanel.jsx
import { useEffect, useMemo, useRef, useState } from "react";
import { flushSync } from "react-dom";
import { createInvoice, createInvoiceFromService } from "@/api/invoices";
import { getWorkshopProfile } from "@/api/workshop";
import { getClients } from "@/api/clients";
import InvoiceDocumentPDF from "@/components/Invoices/InvoiceDocumentPDF";
import { printInvoicePdf } from "@/components/Invoices/invoicePdfClient";
import { toast } from "react-toastify";

const emptyRow = () => ({ qty: 1, description: "", unitPrice: "" });

export default function InvoiceEditorPanel({
  serviceId = null,
  defaults = null,
  onClose,
  onSaved,
}) {
  const today = new Date();
  const initial = {
    template: "preprinted",
    invoiceNumber: "", // vacío = correlativo automático del backend
    client: {
      name: defaults?.client?.name ?? "",
      email: defaults?.client?.email ?? "",
      address: defaults?.client?.address ?? "",
    },
    date: {
      day: defaults?.date?.day ?? today.getDate(),
      month: defaults?.date?.month ?? today.getMonth() + 1,
      year: defaults?.date?.year ?? today.getFullYear(),
    },
    paymentType: "contado",
    receivedBy: "",
    notes: defaults?.notes ?? "",
    items: defaults?.items?.length ? defaults.items : [emptyRow()],
    taxRate: "",
    sendEmail: true,
    serviceId: serviceId,
  };

  const [form, setForm] = useState(initial);
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState(null);

  // Documento oculto que se captura con html2pdf al "Guardar e imprimir"
  // (el PDF se genera en el navegador, igual que las cotizaciones)
  const [printDoc, setPrintDoc] = useState(null);
  const printDocRef = useRef(null);

  // --- Autocomplete de cliente registrado (igual que en cotizaciones):
  // sugiere clientes de la base pero no restringe nombres libres ---
  const [clientResults, setClientResults] = useState([]);
  const [showClientResults, setShowClientResults] = useState(false);
  const clientSearchTimer = useRef(null);

  const handleClientNameChange = (value) => {
    setField("client.name", value);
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

  const selectClient = (c) => {
    setForm((prev) => ({
      ...prev,
      client: {
        name: c.name,
        email: c.email || prev.client.email,
        address: c.address || prev.client.address,
      },
    }));
    setShowClientResults(false);
    setClientResults([]);
  };

  // Identidad del taller (perfil de Configuración): encabezado y PDF
  const [workshop, setWorkshop] = useState(null);

  useEffect(() => {
    setForm(initial); /* eslint-disable-next-line */
  }, []);

  useEffect(() => {
    let alive = true;
    getWorkshopProfile()
      .then((data) => {
        if (alive) setWorkshop(data);
      })
      .catch(() => {
        // fallback silencioso: se usa el encabezado legado
      });
    return () => {
      alive = false;
    };
  }, []);

  const subtotal = useMemo(
    () =>
      form.items.reduce(
        (acc, it) => acc + (Number(it.qty) || 0) * (Number(it.unitPrice) || 0),
        0
      ),
    [form.items]
  );
  const tax = useMemo(
    () => Number((subtotal * (Number(form.taxRate) || 0)).toFixed(2)),
    [subtotal, form.taxRate]
  );
  const total = useMemo(
    () => Number((subtotal + tax).toFixed(2)),
    [subtotal, tax]
  );

  const setField = (path, value) => {
    setForm((prev) => {
      const next = structuredClone(prev);
      const segs = path.split(".");
      let cursor = next;
      for (let i = 0; i < segs.length - 1; i++) cursor = cursor[segs[i]];
      cursor[segs[segs.length - 1]] = value;
      return next;
    });
  };

  const setItem = (idx, key, value) => {
    if (key === "unitPrice") {
      if (value !== "" && !/^\d*\.?\d*$/.test(value)) return;
    }
    setForm((prev) => {
      const next = structuredClone(prev);
      if (key === "qty") {
        next.items[idx][key] = value === "" ? "" : Number(value);
      } else if (key === "unitPrice") {
        next.items[idx][key] = value;
      } else {
        next.items[idx][key] = value;
      }
      return next;
    });
  };

  const addItem = () =>
    setForm((p) => ({ ...p, items: [...p.items, emptyRow()] }));
  const removeItem = (i) =>
    setForm((p) => ({
      ...p,
      items: p.items.filter((_, idx) => idx !== i) || [emptyRow()],
    }));

  // Construye el documento imprimible desde el formulario, con el número
  // real que devolvió el backend y la identidad del taller.
  const buildPrintDoc = (invoiceNumber) => ({
    invoiceNumber,
    invoiceDate: `${form.date.year}-${String(form.date.month).padStart(2, "0")}-${String(form.date.day).padStart(2, "0")}`,
    clientName: form.client.name,
    clientAddress: form.client.address,
    paymentType: form.paymentType,
    receivedBy: form.receivedBy,
    notes: form.notes,
    subtotal,
    tax,
    total,
    items: form.items
      .filter((it) => it.description?.trim())
      .map((it, i) => ({
        id: i,
        quantity: Number(it.qty) || 0,
        description: it.description,
        unitPrice: Number(it.unitPrice) || 0,
        lineTotal: (Number(it.qty) || 0) * (Number(it.unitPrice) || 0),
      })),
    workshopName: workshop?.workshopName,
    workshopLogo: workshop?.logo,
    workshopDescription: workshop?.businessDescription,
    workshopPhone: workshop?.phone,
    workshopAddress: workshop?.address,
    workshopEmail: workshop?.email,
    workshopRuc: workshop?.ruc,
    workshopDv: workshop?.dv,
  });

  // Submit invoice to backend API
  const handleSubmit = async (shouldSendEmail = true, shouldPrint = false) => {
    setSubmitting(true);
    setSubmitError(null);

    // Build payload matching InvoiceCreateDto
    const payload = {
      template: form.template || "styled",
      invoiceNumber: form.invoiceNumber ? Number(form.invoiceNumber) : null,
      client: {
        name: form.client.name || "",
        email: form.client.email || "",
        address: form.client.address || "",
      },
      date: {
        day: Number(form.date.day),
        month: Number(form.date.month),
        year: Number(form.date.year),
      },
      paymentType: form.paymentType || "contado",
      receivedBy: form.receivedBy || "",
      notes: form.notes?.trim() || "",
      items: form.items
        .filter((it) => it.description?.trim())
        .map((it) => ({
          qty: Number(it.qty) || 0,
          description: it.description || "",
          unitPrice: Number(it.unitPrice) || 0,
        })),
      taxRate: Number(form.taxRate) || 0,
      sendEmail: shouldSendEmail,
      serviceId: form.serviceId || null,
    };

    // Validate required fields
    if (!payload.client.name?.trim()) {
      setSubmitError("El nombre del cliente es requerido.");
      setSubmitting(false);
      return;
    }
    if (payload.items.length === 0) {
      setSubmitError("Debe agregar al menos un ítem con descripción.");
      setSubmitting(false);
      return;
    }
    if (shouldSendEmail && !payload.client.email?.trim()) {
      setSubmitError("El correo del cliente es requerido para enviar la factura por email.");
      setSubmitting(false);
      return;
    }

    try {
      let result;
      if (payload.serviceId) {
        result = await createInvoiceFromService(payload.serviceId, payload);
      } else {
        result = await createInvoice(payload);
      }

      toast.success(
        shouldSendEmail && payload.client.email
          ? `Factura #${result.number} creada y enviada a ${payload.client.email}`
          : `Factura #${result.number} creada exitosamente`
      );

      if (shouldPrint) {
        try {
          // Render síncrono del documento oculto con el número real antes de
          // capturarlo; la captura termina antes de navegar (onSaved).
          flushSync(() => setPrintDoc(buildPrintDoc(result.number)));
          await printInvoicePdf(printDocRef.current);
        } catch (printErr) {
          console.error("Error al imprimir la factura:", printErr);
          toast.error("La factura se guardó, pero no se pudo abrir la impresión");
        } finally {
          setPrintDoc(null);
        }
      }

      if (onSaved) {
        onSaved(result);
      }
    } catch (err) {
      const status = err.response?.status;
      const message = err.response?.data?.message || err.response?.data?.title || err.message;

      if (status === 401) {
        // El interceptor de axios ya limpió el token y está redirigiendo al
        // login; aquí solo queda el mensaje por si la navegación se demora.
        setSubmitError("Sesión expirada. Por favor, inicie sesión nuevamente.");
      } else if (status === 403) {
        setSubmitError("No tiene permisos para crear facturas.");
        toast.error("Acceso denegado.");
      } else if (status === 400) {
        setSubmitError(`Error de validación: ${message}`);
        toast.error(`Error: ${message}`);
      } else if (status >= 500) {
        setSubmitError("Error interno del servidor. Intente nuevamente.");
        toast.error("Error del servidor. Intente más tarde.");
      } else {
        setSubmitError(message || "Error al crear la factura.");
        toast.error(message || "Error al crear la factura.");
      }

      console.error("Invoice creation error:", err);
    } finally {
      setSubmitting(false);
    }
  };

  // ======== UI ========
  return (
    <div className="w-full max-w-5xl">
      {/* Documento oculto: solo existe mientras se captura para imprimir */}
      {printDoc && (
        <div
          style={{ position: "absolute", left: -99999, top: 0 }}
          aria-hidden="true"
        >
          <div ref={printDocRef}>
            <InvoiceDocumentPDF doc={printDoc} />
          </div>
        </div>
      )}

      {/* ============ SECTION 1: INVOICE HEADER ============ */}
      <div className="border-b-2 border-border pb-6 mb-6">
        <div className="grid grid-cols-1 md:grid-cols-[1fr_auto_1fr] gap-6 items-start">

          {/* LEFT: Business Identity (desde el perfil del taller) */}
          <div className="flex items-start gap-3">
            <img
              src={
                workshop?.logo ||
                "https://github.com/Grupo-Geshk/AutoClient-front/blob/main/public/ASD.jpeg?raw=true"
              }
              alt="Logo"
              className="h-16 w-16 object-contain flex-shrink-0 rounded-lg shadow-sm border border-border"
            />
            <div className="leading-tight">
              <h2 className="text-base font-bold tracking-wide text-foreground uppercase">
                {workshop?.workshopName || "AUTO SERVICIOS DIÓGENES"}
              </h2>
              {workshop ? (
                workshop.ruc && (
                  <p className="text-xs text-muted-foreground mt-1 font-medium">
                    R.U.C. {workshop.ruc}
                    {workshop.dv ? ` D.V. ${workshop.dv}` : ""}
                  </p>
                )
              ) : (
                <p className="text-xs text-muted-foreground mt-1 font-medium">
                  R.U.C. 4-248-714 D.V. 18
                </p>
              )}
              <p className="text-xs text-muted-foreground mt-0.5 max-w-[280px]">
                {workshop
                  ? workshop.businessDescription || ""
                  : "Ventas al por menor de partes, piezas y accesorios de vehículos y automotores"}
              </p>
              {workshop && (workshop.address || workshop.phone) && (
                <p className="text-xs text-muted-foreground mt-0.5 max-w-[280px]">
                  {[workshop.address, workshop.phone && `Tel. ${workshop.phone}`]
                    .filter(Boolean)
                    .join(" · ")}
                </p>
              )}
            </div>
          </div>

          {/* CENTER: Client Information (editable) */}
          <div className="space-y-3 min-w-[260px]">
            <div className="relative">
              <label className="block text-xs font-semibold text-muted-foreground mb-1.5">
                Cliente
              </label>
              <input
                className="w-full px-3 py-2 bg-brand-muted/50 border border-brand/30 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-brand/40 focus:border-brand transition-all"
                value={form.client.name}
                onChange={(e) => handleClientNameChange(e.target.value)}
                onFocus={() => {
                  if (clientResults.length > 0) setShowClientResults(true);
                }}
                onBlur={() => setTimeout(() => setShowClientResults(false), 150)}
                placeholder="Escribe para buscar o usa un nombre libre"
                autoComplete="off"
              />
              {/* Dropdown de clientes registrados (no restringe nombres libres) */}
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
                          <span className="block text-sm font-semibold truncate text-foreground">
                            {c.name}
                          </span>
                          <span className="block text-xs text-muted-foreground truncate">
                            {[c.phone, c.email].filter(Boolean).join(" · ") ||
                              "Sin contacto"}
                          </span>
                        </span>
                      </button>
                    </li>
                  ))}
                </ul>
              )}
            </div>
            <div>
              <label className="block text-xs font-semibold text-muted-foreground mb-1.5">
                Dirección
              </label>
              <input
                className="w-full px-3 py-2 bg-brand-muted/50 border border-brand/30 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-brand/40 focus:border-brand transition-all"
                value={form.client.address}
                onChange={(e) => setField("client.address", e.target.value)}
                placeholder="Dirección del cliente"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-muted-foreground mb-1.5">
                Correo electrónico
              </label>
              <input
                type="email"
                className="w-full px-3 py-2 bg-brand-muted/50 border border-brand/30 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-brand/40 focus:border-brand transition-all"
                value={form.client.email}
                onChange={(e) => setField("client.email", e.target.value)}
                placeholder="correo@ejemplo.com"
              />
              <p className="text-xs text-muted-foreground/70 mt-1">
                Se guarda con la factura (el envío por correo está desactivado
                por ahora)
              </p>
            </div>
          </div>

          {/* RIGHT: Invoice Metadata */}
          <div className="bg-gradient-to-br from-muted to-muted rounded-xl p-4 border border-border shadow-sm">
            <p className="text-sm font-bold text-foreground mb-3 text-center">FACTURA</p>

            {/* Número editable: vacío = correlativo automático */}
            <div className="mb-3">
              <label className="block text-xs font-semibold text-muted-foreground text-center mb-1">
                N.º DE FACTURA
              </label>
              <input
                className="w-full px-2 py-1.5 bg-card border border-border rounded text-center text-sm font-medium focus:outline-none focus:ring-2 focus:ring-brand/40 focus:border-brand"
                type="number"
                min="1"
                value={form.invoiceNumber}
                onChange={(e) => setField("invoiceNumber", e.target.value)}
                placeholder="Automático"
              />
            </div>

            {/* Date selector */}
            <div className="grid grid-cols-3 gap-2 mb-3">
              <div>
                <label className="block text-xs font-semibold text-muted-foreground text-center mb-1">
                  DÍA
                </label>
                <input
                  className="w-full px-2 py-1.5 bg-card border border-border rounded text-center text-sm font-medium focus:outline-none focus:ring-2 focus:ring-brand/40 focus:border-brand"
                  type="number"
                  min="1"
                  max="31"
                  value={form.date.day}
                  onChange={(e) => setField("date.day", Number(e.target.value))}
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-muted-foreground text-center mb-1">
                  MES
                </label>
                <input
                  className="w-full px-2 py-1.5 bg-card border border-border rounded text-center text-sm font-medium focus:outline-none focus:ring-2 focus:ring-brand/40 focus:border-brand"
                  type="number"
                  min="1"
                  max="12"
                  value={form.date.month}
                  onChange={(e) => setField("date.month", Number(e.target.value))}
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-muted-foreground text-center mb-1">
                  AÑO
                </label>
                <input
                  className="w-full px-2 py-1.5 bg-card border border-border rounded text-center text-sm font-medium focus:outline-none focus:ring-2 focus:ring-brand/40 focus:border-brand"
                  type="number"
                  min="2000"
                  max="2100"
                  value={form.date.year}
                  onChange={(e) => setField("date.year", Number(e.target.value))}
                />
              </div>
            </div>

            {/* Payment type */}
            <div className="flex items-center justify-center gap-4 text-xs font-medium">
              <label className="inline-flex items-center gap-1.5 cursor-pointer hover:text-brand transition-colors">
                <input
                  type="radio"
                  name="pay"
                  className="w-3.5 h-3.5 text-brand focus:ring-2 focus:ring-brand/40"
                  checked={form.paymentType === "credito"}
                  onChange={() => setField("paymentType", "credito")}
                />
                <span>CRÉDITO</span>
              </label>
              <label className="inline-flex items-center gap-1.5 cursor-pointer hover:text-brand transition-colors">
                <input
                  type="radio"
                  name="pay"
                  className="w-3.5 h-3.5 text-brand focus:ring-2 focus:ring-brand/40"
                  checked={form.paymentType === "contado"}
                  onChange={() => setField("paymentType", "contado")}
                />
                <span>CONTADO</span>
              </label>
            </div>
          </div>
        </div>
      </div>

      {/* ============ SECTION 2: SERVICE DETAILS (Dynamic Table) ============ */}
      <div className="mb-8">
        <div className="flex items-center justify-between mb-4">
          <h3 className="text-base font-bold text-foreground">
            Detalles del servicio
          </h3>
          <button
            onClick={addItem}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-brand hover:bg-brand/90 text-white text-xs font-semibold rounded-lg shadow-sm transition-all focus:outline-none focus:ring-2 focus:ring-brand/40 focus:ring-offset-2"
          >
            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
            </svg>
            Agregar fila
          </button>
        </div>

        {/* Table for larger screens */}
        <div className="hidden md:block overflow-x-auto border border-border rounded-xl shadow-sm">
          <table className="w-full">
            <thead>
              <tr className="bg-muted text-muted-foreground">
                <th className="px-3 py-3 text-left text-xs font-semibold w-20">Cant.</th>
                <th className="px-3 py-3 text-left text-xs font-semibold">Descripción</th>
                <th className="px-3 py-3 text-right text-xs font-semibold w-28">P. Unit.</th>
                <th className="px-3 py-3 text-right text-xs font-semibold w-28">Total</th>
                <th className="px-3 py-3 text-center text-xs font-semibold w-16"></th>
              </tr>
            </thead>
            <tbody className="bg-card divide-y divide-border">
              {form.items.length === 0 ? (
                <tr>
                  <td colSpan="5" className="px-3 py-8 text-center text-sm text-muted-foreground/70">
                    No hay ítems. Haz clic en "Agregar fila" para comenzar.
                  </td>
                </tr>
              ) : (
                form.items.map((it, idx) => {
                  const line = (Number(it.qty) || 0) * (Number(it.unitPrice) || 0);
                  return (
                    <tr key={idx} className="hover:bg-brand-muted/30 transition-colors group">
                      {/* Quantity */}
                      <td className="px-3 py-2">
                        <input
                          type="number"
                          className="w-full px-2 py-2 bg-amber-50/70 border border-amber-200 rounded-lg text-sm text-center font-medium focus:outline-none focus:ring-2 focus:ring-brand/40 focus:border-brand focus:bg-card transition-all"
                          min="0"
                          step="0.01"
                          value={it.qty}
                          onChange={(e) => setItem(idx, "qty", e.target.value)}
                          placeholder="0"
                        />
                      </td>
                      {/* Description */}
                      <td className="px-3 py-2">
                        <input
                          type="text"
                          className="w-full px-3 py-2 bg-brand-muted/50 border border-brand/30 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-brand/40 focus:border-brand focus:bg-card transition-all"
                          value={it.description}
                          onChange={(e) => setItem(idx, "description", e.target.value)}
                          placeholder="Descripción del servicio o producto"
                        />
                      </td>
                      {/* Unit Price */}
                      <td className="px-3 py-2">
                        <input
                          type="text"
                          inputMode="decimal"
                          className="w-full px-2 py-2 bg-brand-muted/50 border border-brand/30 rounded-lg text-sm text-right font-medium focus:outline-none focus:ring-2 focus:ring-brand/40 focus:border-brand focus:bg-card transition-all"
                          value={it.unitPrice}
                          onChange={(e) => setItem(idx, "unitPrice", e.target.value)}
                          placeholder="0.00"
                        />
                      </td>
                      {/* Line Total (calculated, read-only) */}
                      <td className="px-3 py-2">
                        <div className="px-3 py-2 bg-muted border border-border rounded-lg text-sm text-right font-bold text-foreground/80">
                          ${line.toFixed(2)}
                        </div>
                      </td>
                      {/* Delete */}
                      <td className="px-3 py-2 text-center">
                        <button
                          onClick={() => removeItem(idx)}
                          disabled={form.items.length === 1}
                          className="p-1.5 text-muted-foreground/70 hover:text-destructive hover:bg-destructive/5 rounded-lg transition-all disabled:opacity-30 disabled:cursor-not-allowed opacity-0 group-hover:opacity-100 focus:opacity-100"
                          title="Eliminar fila"
                        >
                          <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                          </svg>
                        </button>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>

        {/* Cards for mobile */}
        <div className="md:hidden space-y-3">
          {form.items.length === 0 ? (
            <div className="border-2 border-dashed border-border rounded-xl py-12 text-center">
              <p className="text-sm text-muted-foreground/70">No hay ítems. Haz clic en "Agregar fila".</p>
            </div>
          ) : (
            form.items.map((it, idx) => {
              const line = (Number(it.qty) || 0) * (Number(it.unitPrice) || 0);
              return (
                <div key={idx} className="border border-border rounded-xl p-4 bg-card shadow-sm space-y-3">
                  <div className="flex items-center justify-between mb-2">
                    <span className="text-xs font-bold text-muted-foreground">Ítem {idx + 1}</span>
                    <button
                      onClick={() => removeItem(idx)}
                      disabled={form.items.length === 1}
                      className="p-1.5 text-muted-foreground/70 hover:text-destructive hover:bg-destructive/5 rounded-lg transition-all disabled:opacity-30"
                    >
                      <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                      </svg>
                    </button>
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-muted-foreground mb-1.5">Descripción</label>
                    <input
                      type="text"
                      className="w-full px-3 py-2 bg-brand-muted/50 border border-brand/30 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-brand/40"
                      value={it.description}
                      onChange={(e) => setItem(idx, "description", e.target.value)}
                      placeholder="Descripción del servicio"
                    />
                  </div>

                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="block text-xs font-semibold text-muted-foreground mb-1.5">Cantidad</label>
                      <input
                        type="number"
                        className="w-full px-2 py-2 bg-amber-50/70 border border-amber-200 rounded-lg text-sm text-center font-medium focus:outline-none focus:ring-2 focus:ring-brand/40"
                        min="0"
                        step="0.01"
                        value={it.qty}
                        onChange={(e) => setItem(idx, "qty", e.target.value)}
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-muted-foreground mb-1.5">P. Unit.</label>
                      <input
                        type="text"
                        inputMode="decimal"
                        className="w-full px-2 py-2 bg-brand-muted/50 border border-brand/30 rounded-lg text-sm text-right font-medium focus:outline-none focus:ring-2 focus:ring-brand/40"
                        value={it.unitPrice}
                        onChange={(e) => setItem(idx, "unitPrice", e.target.value)}
                        placeholder="0.00"
                      />
                    </div>
                  </div>

                  <div className="pt-2 border-t border-border">
                    <div className="flex items-center justify-between">
                      <span className="text-sm font-semibold text-muted-foreground">Total:</span>
                      <span className="text-lg font-bold text-foreground">${line.toFixed(2)}</span>
                    </div>
                  </div>
                </div>
              );
            })
          )}
        </div>
      </div>

      {/* ============ SECTION 3: TOTALS & SIGNATURE ============ */}
      <div className="border-t-2 border-border pt-6 pb-6">
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">

          {/* LEFT: Received By */}
          <div className="space-y-2">
            <label className="block text-sm font-semibold text-muted-foreground">
              Recibido por
            </label>
            <input
              className="w-full max-w-md px-3 py-2 bg-brand-muted/50 border border-brand/30 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-brand/40 focus:border-brand transition-all"
              placeholder="Nombre del responsable"
              value={form.receivedBy}
              onChange={(e) => setField("receivedBy", e.target.value)}
            />
            <p className="text-xs text-muted-foreground/70 mt-1">
              Esta persona confirma la recepción del servicio
            </p>

            <div className="pt-3">
              <label className="block text-sm font-semibold text-muted-foreground mb-2">
                Notas para el cliente
              </label>
              <textarea
                rows={3}
                maxLength={2000}
                className="w-full max-w-md px-3 py-2 bg-brand-muted/50 border border-brand/30 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-brand/40 focus:border-brand transition-all resize-y"
                placeholder="Condiciones, garantía, recomendaciones… (opcional)"
                value={form.notes}
                onChange={(e) => setField("notes", e.target.value)}
              />
              <p className="text-xs text-muted-foreground/70 mt-1">
                Aparecerán en el PDF y en el correo enviado al cliente
              </p>
            </div>
          </div>

          {/* RIGHT: Totals Container */}
          <div className="lg:justify-self-end w-full lg:max-w-sm">
            <div className="bg-gradient-to-br from-muted to-muted rounded-xl border border-border shadow-md overflow-hidden">

              {/* Subtotal */}
              <div className="flex items-center justify-between px-5 py-3 border-b border-border">
                <span className="text-sm font-semibold text-foreground/80">SUB-TOTAL</span>
                <span className="text-base font-bold text-foreground font-mono">${subtotal.toFixed(2)}</span>
              </div>

              {/* Tax (with configurable rate) */}
              <div className="flex items-center justify-between px-5 py-3 border-b border-border bg-muted/50">
                <div className="flex items-center gap-2">
                  <span className="text-sm font-semibold text-foreground/80">I.T.B.M.S</span>
                  <span className="text-xs text-muted-foreground">
                    (
                    <input
                      className="w-12 px-1 py-0.5 bg-card border border-border rounded text-center text-xs font-medium focus:outline-none focus:ring-1 focus:ring-brand/40"
                      type="text"
                      inputMode="decimal"
                      value={form.taxRate}
                      onChange={(e) => {
                        const v = e.target.value;
                        if (v === "" || /^\d*\.?\d*$/.test(v)) setField("taxRate", v);
                      }}
                      placeholder="0.07"
                    />
                    %)
                  </span>
                </div>
                <span className="text-base font-bold text-foreground font-mono">${tax.toFixed(2)}</span>
              </div>

              {/* Total */}
              <div className="flex items-center justify-between px-5 py-4 bg-gradient-to-r from-ink to-ink">
                <span className="text-base font-bold text-white uppercase tracking-wide">TOTAL</span>
                <span className="text-2xl font-black text-white font-mono">${total.toFixed(2)}</span>
              </div>
            </div>

            <p className="text-xs text-muted-foreground/70 mt-3 text-right">
              El impuesto se calcula automáticamente sobre el subtotal
            </p>
          </div>
        </div>
      </div>

      {/* ============ SECTION 4: ACTIONS ============ */}
      <div className="border-t border-border pt-6">
        {/* Error message */}
        {submitError && (
          <div className="mb-4 p-3 bg-destructive/5 border border-destructive/30 rounded-lg text-destructive text-sm">
            <div className="flex items-center gap-2">
              <svg className="w-5 h-5 flex-shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
              </svg>
              <span>{submitError}</span>
            </div>
          </div>
        )}

        <div className="flex flex-wrap items-center justify-end gap-3">
          {onClose && (
            <button
              type="button"
              className="px-5 py-2.5 border-2 border-border text-foreground/80 font-medium rounded-xl hover:bg-muted/50 hover:border-muted-foreground/40 transition-all focus:outline-none focus:ring-2 focus:ring-border focus:ring-offset-2 disabled:opacity-50"
              onClick={() => onClose()}
              disabled={submitting}
            >
              Cancelar
            </button>
          )}

          {/* Guarda sin correo e imprime el PDF generado en el navegador.
              (El "Guardar y Enviar" por email está desactivado por ahora;
              handleSubmit(true) sigue disponible para reactivarlo.) */}
          <button
            type="button"
            onClick={() => handleSubmit(false, true)}
            disabled={submitting || form.items.length === 0}
            className="inline-flex items-center gap-2 px-6 py-2.5 pressable bg-brand hover:bg-brand/90 text-brand-foreground font-semibold rounded-lg shadow-sm transition-colors disabled:opacity-50 disabled:cursor-not-allowed focus:outline-none focus:ring-2 focus:ring-brand/40 focus:ring-offset-2"
          >
            {submitting ? (
              <>
                <svg className="animate-spin h-5 w-5" fill="none" viewBox="0 0 24 24">
                  <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                  <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z" />
                </svg>
                <span>Guardando...</span>
              </>
            ) : (
              <>
                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 17h2a2 2 0 002-2v-4a2 2 0 00-2-2H5a2 2 0 00-2 2v4a2 2 0 002 2h2m2 4h6a2 2 0 002-2v-4H7v4a2 2 0 002 2zm8-12V5a2 2 0 00-2-2H9a2 2 0 00-2 2v4h10z" />
                </svg>
                <span>Guardar e imprimir</span>
              </>
            )}
          </button>
        </div>
      </div>
    </div>
  );
}
