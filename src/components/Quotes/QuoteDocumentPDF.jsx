// src/components/Quotes/QuoteDocumentPDF.jsx
// Variante EXCLUSIVA para la exportación a PDF (html2pdf). Mismo formato que
// la factura (InvoiceDocumentPDF): encabezado en tres partes (logo · datos
// del taller · título con número y fecha), divisor grueso, datos del cliente,
// tabla, totales, notas y pie anclado al fondo de la página. Estilos inline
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
  row: { display: "flex", alignItems: "center" },
  between: { display: "flex", justifyContent: "space-between" },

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

  /* ===== Datos del cliente ===== */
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

  validBox: { minWidth: "170px" },
  validLabel: { fontWeight: 800, fontSize: "14px" },
  validValue: {
    marginTop: "6px",
    border: `1px solid ${INK}`,
    borderRadius: "3px",
    padding: "8px 10px",
    fontWeight: 700,
    fontSize: "14px",
    textAlign: "center",
  },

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
  },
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

export default function QuoteDocumentPDF({ doc }) {
  if (!doc) return null;

  const items = doc.items || [];
  const { dd, mm, yyyy } = formatDMY(doc.quoteDate);
  const validUntil = doc.validUntil
    ? new Date(`${doc.validUntil}T00:00:00`).toLocaleDateString("es-PA", {
        day: "numeric",
        month: "short",
        year: "numeric",
      })
    : "—";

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
          {doc.workshopRuc && (
            <div style={styles.brandRuc}>
              R.U.C. {safe(doc.workshopRuc)}
              {doc.workshopDv ? ` D.V. ${safe(doc.workshopDv)}` : ""}
            </div>
          )}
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
          <h2 style={styles.docTitle}>COTIZACIÓN</h2>
          <div style={styles.docNumber}>
            N.º {String(doc.quoteNumber).padStart(4, "0")}
          </div>
          <div style={styles.dateBox}>
            <span style={styles.dateLabel}>FECHA:</span>
            <span style={styles.dateCell}>{dd}</span>
            <span style={styles.dateCell}>{mm}</span>
            <span style={styles.dateCell}>{yyyy}</span>
          </div>
        </div>
      </div>

      <div style={styles.divider} />

      {/* ===== Cliente / Vehículo + Validez ===== */}
      <div style={styles.infoGrid}>
        <div style={styles.infoLeft}>
          <div style={styles.fieldBlock}>
            <div style={styles.fieldLabel}>Cliente:</div>
            <div style={styles.fieldValue}>{safe(doc.clientName)}</div>
          </div>
          <div style={styles.fieldBlock}>
            <div style={styles.fieldLabel}>Vehículo:</div>
            <div style={styles.fieldValue}>{safe(doc.vehicleInfo)}</div>
          </div>
        </div>

        <div style={styles.validBox}>
          <div style={styles.validLabel}>Válida hasta:</div>
          <div style={styles.validValue}>{validUntil}</div>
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

      {/* ===== Totales ===== */}
      <div style={styles.totals}>
        <div />
        <div style={styles.totBox}>
          <div style={styles.totRow}>
            <div style={styles.totCell}>SUB-TOTAL</div>
            <div style={{ ...styles.totCell, ...styles.totRight }}>${money(doc.subtotal)}</div>
          </div>
          <div style={styles.totRow}>
            <div style={styles.totCell}>IMPUESTO</div>
            <div style={{ ...styles.totCell, ...styles.totRight }}>${money(doc.tax)}</div>
          </div>
          <div style={styles.totFinalRow}>
            <div style={styles.totCell}>TOTAL</div>
            <div style={{ ...styles.totCell, ...styles.totRight }}>${money(doc.total)}</div>
          </div>
        </div>
      </div>

      {/* ===== Recibido por ===== */}
      {doc.notes && (
        <div style={styles.notes}>
          <div style={styles.notesLabel}>RECIBIDO POR</div>
          <div style={styles.notesText}>{safe(doc.notes)}</div>
        </div>
      )}

      {/* ===== Pie: anclado al fondo de la página ===== */}
      <div style={styles.footer}>
        <span>
          Este documento es una cotización, no representa una factura. Precios
          sujetos a revisión del vehículo.
        </span>
        <span style={{ whiteSpace: "nowrap" }}>Generado con AutoClient</span>
      </div>
    </div>
  );
}
