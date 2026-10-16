// src/components/Invoices/InvoiceDocumentPDF.jsx
// Documento de factura para exportar a PDF EN EL NAVEGADOR (html2pdf), igual
// que las cotizaciones. Formato: encabezado en tres partes (logo · datos del
// taller · título con número y fecha), divisor grueso, cliente/dirección con
// forma de pago, tabla, totales, notas y pie anclado al fondo. Estilos inline
// en hex porque html2canvas no entiende los colores oklch de Tailwind v4.

const INK = "#0c1632";
const HEADER_BG = "#182a45";
const MUTED = "#4a5568";
const LINE_SOFT = "#d7dbe4";

const money = (n) =>
  (Number(n) || 0).toLocaleString("es-PA", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });

const safe = (s) => (s ?? "").toString();

const styles = {
  page: {
    position: "relative",
    width: "180mm",
    minHeight: "297mm",
    background: "#ffffff",
    color: INK,
    fontFamily: "Arial, Helvetica, sans-serif",
    boxSizing: "border-box",
    padding: "12mm 12mm 26mm 12mm",
    margin: "0 auto",
  },

  /* ===== Encabezado en tres partes ===== */
  header: { display: "flex", alignItems: "flex-start", gap: "14px" },
  logo: {
    width: "72px",
    height: "72px",
    objectFit: "contain",
    flexShrink: 0,
  },
  brandBox: { flex: 1, lineHeight: 1.3, textAlign: "left" },
  brandTitle: { margin: 0, fontSize: "24px", fontWeight: 800, letterSpacing: "0.5px" },
  brandRuc: { marginTop: "2px", fontWeight: 600, fontSize: "13px", color: MUTED },
  brandSmall: { marginTop: "2px", fontSize: "12px", color: MUTED },

  titleBox: { textAlign: "right", flexShrink: 0 },
  docTitle: { margin: 0, fontSize: "28px", fontWeight: 800, letterSpacing: "1px" },
  docNumber: { marginTop: "2px", fontSize: "14px", fontWeight: 700 },
  dateBox: {
    marginTop: "8px",
    border: `1px solid ${INK}`,
    borderRadius: "3px",
    padding: "6px 8px",
    display: "flex",
    alignItems: "center",
    gap: "6px",
    justifyContent: "flex-end",
  },
  dateLabel: { fontSize: "12px", fontWeight: 800 },
  dateCell: {
    border: `1px solid ${INK}`,
    borderRadius: "2px",
    minWidth: "34px",
    padding: "3px 6px",
    textAlign: "center",
    fontWeight: 700,
    fontSize: "13px",
  },

  divider: { marginTop: "12px", borderTop: `3px solid ${INK}` },

  /* ===== Cliente / Dirección + Forma de pago ===== */
  infoGrid: {
    marginTop: "16px",
    display: "flex",
    justifyContent: "space-between",
    gap: "24px",
  },
  infoLeft: { flex: 1, maxWidth: "62%" },
  fieldLabel: { fontWeight: 800, fontSize: "14px" },
  fieldValue: {
    borderBottom: `1px solid ${INK}`,
    minHeight: "24px",
    padding: "2px 2px 4px",
    fontSize: "14px",
    marginTop: "2px",
  },
  fieldBlock: { marginBottom: "14px" },

  payBox: { minWidth: "170px" },
  payTitle: { fontWeight: 800, fontSize: "14px", marginBottom: "8px" },
  payOption: {
    display: "flex",
    alignItems: "center",
    gap: "8px",
    fontSize: "13px",
    fontWeight: 700,
    marginBottom: "8px",
  },
  payCheck: (on) => ({
    width: "16px",
    height: "16px",
    border: `2px solid ${INK}`,
    borderRadius: "2px",
    background: on ? INK : "#ffffff",
    flexShrink: 0,
  }),

  /* ===== Tabla ===== */
  tableWrap: { marginTop: "20px" },
  table: { width: "100%", borderCollapse: "collapse" },
  th: {
    background: HEADER_BG,
    color: "#ffffff",
    fontWeight: 800,
    fontSize: "13px",
    padding: "10px",
    textAlign: "left",
  },
  td: {
    borderBottom: `1px solid ${LINE_SOFT}`,
    padding: "10px",
    fontSize: "13px",
    verticalAlign: "middle",
  },
  colQty: { width: "12%", textAlign: "center" },
  colDesc: { width: "56%" },
  colUnit: { width: "16%", textAlign: "right" },
  colTotal: { width: "16%", textAlign: "right" },

  /* ===== Totales ===== */
  totals: {
    marginTop: "18px",
    display: "grid",
    gridTemplateColumns: "1fr 250px",
    gap: "12px",
    alignItems: "end",
  },
  receivedBy: { fontSize: "14px" },
  totBox: { border: `1px solid ${INK}`, borderRadius: "3px", overflow: "hidden" },
  totRow: {
    display: "grid",
    gridTemplateColumns: "1fr 110px",
    borderBottom: `1px solid ${INK}`,
  },
  totCell: { padding: "9px 12px", fontWeight: 700, fontSize: "14px" },
  totRight: { textAlign: "right" },
  totFinalRow: {
    display: "grid",
    gridTemplateColumns: "1fr 110px",
    background: HEADER_BG,
    color: "#ffffff",
    fontWeight: 900,
  },

  notes: { marginTop: "22px", fontSize: "12px" },
  notesLabel: { fontWeight: 800, marginBottom: "4px", fontSize: "13px" },
  notesText: { whiteSpace: "pre-wrap", lineHeight: 1.5, color: MUTED },

  /* ===== Pie anclado al fondo ===== */
  footer: {
    position: "absolute",
    left: "12mm",
    right: "12mm",
    bottom: "10mm",
    paddingTop: "8px",
    borderTop: `1px solid ${INK}`,
    fontSize: "10px",
    color: MUTED,
    display: "flex",
    justifyContent: "space-between",
    gap: "12px",
  },
};

const formatDMY = (d) => {
  if (!d) return { dd: "--", mm: "--", yyyy: "----" };
  const date = new Date(`${d}T00:00:00`);
  return {
    dd: String(date.getDate()).padStart(2, "0"),
    mm: String(date.getMonth() + 1).padStart(2, "0"),
    yyyy: String(date.getFullYear()),
  };
};

export default function InvoiceDocumentPDF({ doc }) {
  if (!doc) return null;

  const items = doc.items || [];
  const { dd, mm, yyyy } = formatDMY(doc.invoiceDate);
  const isCredito = safe(doc.paymentType).toLowerCase() === "credito";
  const rucLine = doc.workshopRuc
    ? `R.U.C. ${safe(doc.workshopRuc)}${doc.workshopDv ? ` D.V. ${safe(doc.workshopDv)}` : ""}`
    : "";

  return (
    <div style={styles.page}>
      {/* ===== Encabezado: logo · taller · título/número/fecha ===== */}
      <div style={styles.header}>
        {doc.workshopLogo && (
          <img src={doc.workshopLogo} alt="" crossOrigin="anonymous" style={styles.logo} />
        )}

        <div style={styles.brandBox}>
          <h1 style={styles.brandTitle}>
            {safe(doc.workshopName).toUpperCase() || "TALLER"}
          </h1>
          {rucLine && <div style={styles.brandRuc}>{rucLine}</div>}
          {doc.workshopDescription && (
            <div style={styles.brandSmall}>{safe(doc.workshopDescription)}</div>
          )}
          {(doc.workshopAddress || doc.workshopPhone) && (
            <div style={styles.brandSmall}>
              {[doc.workshopAddress, doc.workshopPhone && `Tel. ${doc.workshopPhone}`]
                .filter(Boolean)
                .join(" • ")}
            </div>
          )}
        </div>

        <div style={styles.titleBox}>
          <h2 style={styles.docTitle}>FACTURA</h2>
          <div style={styles.docNumber}>N.º {safe(doc.invoiceNumber)}</div>
          <div style={styles.dateBox}>
            <span style={styles.dateLabel}>FECHA:</span>
            <span style={styles.dateCell}>{dd}</span>
            <span style={styles.dateCell}>{mm}</span>
            <span style={styles.dateCell}>{yyyy}</span>
          </div>
        </div>
      </div>

      <div style={styles.divider} />

      {/* ===== Cliente / Dirección + Forma de pago ===== */}
      <div style={styles.infoGrid}>
        <div style={styles.infoLeft}>
          <div style={styles.fieldBlock}>
            <div style={styles.fieldLabel}>Cliente:</div>
            <div style={styles.fieldValue}>{safe(doc.clientName)}</div>
          </div>
          <div style={styles.fieldBlock}>
            <div style={styles.fieldLabel}>Dirección:</div>
            <div style={styles.fieldValue}>{safe(doc.clientAddress)}</div>
          </div>
        </div>

        <div style={styles.payBox}>
          <div style={styles.payTitle}>Forma de Pago:</div>
          <div style={styles.payOption}>
            <span style={styles.payCheck(isCredito)} /> CRÉDITO
          </div>
          <div style={styles.payOption}>
            <span style={styles.payCheck(!isCredito)} /> CONTADO
          </div>
        </div>
      </div>

      {/* ===== Tabla ===== */}
      <div style={styles.tableWrap}>
        <table style={styles.table}>
          <thead>
            <tr>
              <th style={{ ...styles.th, ...styles.colQty }}>CANT.</th>
              <th style={{ ...styles.th, ...styles.colDesc }}>DESCRIPCIÓN</th>
              <th style={{ ...styles.th, ...styles.colUnit }}>P. UNIT.</th>
              <th style={{ ...styles.th, ...styles.colTotal }}>TOTAL</th>
            </tr>
          </thead>
          <tbody>
            {items.map((item, i) => (
              <tr key={item.id ?? i}>
                <td style={{ ...styles.td, ...styles.colQty }}>{Number(item.quantity)}</td>
                <td style={{ ...styles.td, ...styles.colDesc }}>{safe(item.description)}</td>
                <td style={{ ...styles.td, ...styles.colUnit }}>${money(item.unitPrice)}</td>
                <td style={{ ...styles.td, ...styles.colTotal }}>${money(item.lineTotal)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* ===== Recibido por + Totales ===== */}
      <div style={styles.totals}>
        <div style={styles.receivedBy}>
          {doc.receivedBy && (
            <div style={styles.fieldBlock}>
              <div style={styles.fieldLabel}>Recibido por:</div>
              <div style={{ ...styles.fieldValue, maxWidth: "260px" }}>
                {safe(doc.receivedBy)}
              </div>
            </div>
          )}
        </div>
        <div style={styles.totBox}>
          <div style={styles.totRow}>
            <div style={styles.totCell}>SUB-TOTAL</div>
            <div style={{ ...styles.totCell, ...styles.totRight }}>${money(doc.subtotal)}</div>
          </div>
          <div style={styles.totRow}>
            <div style={styles.totCell}>I.T.B.M.S</div>
            <div style={{ ...styles.totCell, ...styles.totRight }}>${money(doc.tax)}</div>
          </div>
          <div style={styles.totFinalRow}>
            <div style={styles.totCell}>TOTAL</div>
            <div style={{ ...styles.totCell, ...styles.totRight }}>${money(doc.total)}</div>
          </div>
        </div>
      </div>

      {/* ===== Notas ===== */}
      {doc.notes && (
        <div style={styles.notes}>
          <div style={styles.notesLabel}>NOTAS</div>
          <div style={styles.notesText}>{safe(doc.notes)}</div>
        </div>
      )}

      {/* ===== Pie: anclado al fondo de la página ===== */}
      <div style={styles.footer}>
        <span>
          Documento generado electrónicamente
          {doc.workshopName ? ` — ${safe(doc.workshopName).toUpperCase()}` : ""}
          {rucLine ? ` · ${rucLine}` : ""}
        </span>
        <span style={{ whiteSpace: "nowrap" }}>Generado con AutoClient</span>
      </div>
    </div>
  );
}
