// src/components/Quotes/QuoteDocument.jsx
// Documento de cotización para la VISTA EN PANTALLA (admin y pública):
// look suave y estilizado con la marca de AutoClient. Para la exportación a
// PDF se usa el componente QuoteDocumentPDF, con formato tipo factura.
// Solo estilos inline con colores hex — html2canvas no entiende oklch.

const INK = "#2b2438";
const BRAND = "#6341bb";
const SIGNAL = "#edb442";
const MUTED = "#6f6a7a";
const BORDER = "#e6e4ea";

const money = (n) =>
  (n ?? 0).toLocaleString("es-PA", {
    style: "currency",
    currency: "USD",
    minimumFractionDigits: 2,
  });

const formatDate = (d) => {
  if (!d) return "—";
  const date = new Date(`${d}T00:00:00`);
  return date.toLocaleDateString("es-PA", {
    day: "numeric",
    month: "long",
    year: "numeric",
  });
};

export default function QuoteDocument({ doc }) {
  if (!doc) return null;

  return (
    <div
      style={{
        background: "#ffffff",
        color: INK,
        fontFamily: "'Barlow', sans-serif",
        maxWidth: 800,
        margin: "0 auto",
        padding: "40px 44px",
        boxSizing: "border-box",
      }}
    >
      {/* Franja superior */}
      <div style={{ height: 6, background: SIGNAL, margin: "-40px -44px 32px" }} />

      {/* Encabezado */}
      <div style={{ display: "flex", justifyContent: "space-between", gap: 24, alignItems: "flex-start" }}>
        <div style={{ display: "flex", gap: 14, alignItems: "center" }}>
          {doc.workshopLogo && (
            <img
              src={doc.workshopLogo}
              alt=""
              crossOrigin="anonymous"
              style={{ width: 56, height: 56, objectFit: "contain" }}
            />
          )}
          <div>
            <div style={{ fontSize: 22, fontWeight: 800, color: BRAND, lineHeight: 1.1 }}>
              {doc.workshopName || "Taller"}
            </div>
            <div style={{ fontSize: 12, color: MUTED, marginTop: 4, lineHeight: 1.5 }}>
              {doc.workshopRuc && (
                <div>
                  RUC {doc.workshopRuc}
                  {doc.workshopDv ? ` DV ${doc.workshopDv}` : ""}
                </div>
              )}
              {doc.workshopDescription && <div>{doc.workshopDescription}</div>}
              {doc.workshopAddress && <div>{doc.workshopAddress}</div>}
              <div>
                {[doc.workshopPhone, doc.workshopEmail].filter(Boolean).join(" · ")}
              </div>
            </div>
          </div>
        </div>

        <div style={{ textAlign: "right" }}>
          <div style={{ fontSize: 13, fontWeight: 700, letterSpacing: "0.16em", color: MUTED }}>
            COTIZACIÓN
          </div>
          <div style={{ fontSize: 28, fontWeight: 800, color: INK }}>
            N.º {String(doc.quoteNumber).padStart(4, "0")}
          </div>
          <div style={{ fontSize: 12, color: MUTED, marginTop: 6, lineHeight: 1.6 }}>
            <div>Fecha: {formatDate(doc.quoteDate)}</div>
            <div>
              Válida hasta:{" "}
              <strong style={{ color: INK }}>{formatDate(doc.validUntil)}</strong>
            </div>
          </div>
        </div>
      </div>

      {/* Cliente / vehículo */}
      <div
        style={{
          display: "flex",
          gap: 16,
          marginTop: 28,
          padding: "14px 16px",
          border: `1px solid ${BORDER}`,
          borderRadius: 10,
          fontSize: 13,
        }}
      >
        <div style={{ flex: 1 }}>
          <div style={{ fontSize: 10, fontWeight: 700, letterSpacing: "0.14em", color: MUTED, marginBottom: 4 }}>
            CLIENTE
          </div>
          <div style={{ fontWeight: 600 }}>{doc.clientName || "—"}</div>
        </div>
        <div style={{ flex: 1 }}>
          <div style={{ fontSize: 10, fontWeight: 700, letterSpacing: "0.14em", color: MUTED, marginBottom: 4 }}>
            VEHÍCULO
          </div>
          <div style={{ fontWeight: 600 }}>{doc.vehicleInfo || "—"}</div>
        </div>
      </div>

      {/* Ítems */}
      <table style={{ width: "100%", borderCollapse: "collapse", marginTop: 24, fontSize: 13 }}>
        <thead>
          <tr style={{ background: INK, color: "#ffffff" }}>
            <th style={{ textAlign: "left", padding: "10px 12px", fontWeight: 700, borderRadius: "8px 0 0 0" }}>
              Descripción
            </th>
            <th style={{ textAlign: "right", padding: "10px 12px", fontWeight: 700, width: 70 }}>Cant.</th>
            <th style={{ textAlign: "right", padding: "10px 12px", fontWeight: 700, width: 110 }}>Precio</th>
            <th style={{ textAlign: "right", padding: "10px 12px", fontWeight: 700, width: 110, borderRadius: "0 8px 0 0" }}>
              Total
            </th>
          </tr>
        </thead>
        <tbody>
          {(doc.items || []).map((item, i) => (
            <tr key={item.id ?? i} style={{ borderBottom: `1px solid ${BORDER}` }}>
              <td style={{ padding: "10px 12px" }}>{item.description}</td>
              <td style={{ padding: "10px 12px", textAlign: "right" }}>{Number(item.quantity)}</td>
              <td style={{ padding: "10px 12px", textAlign: "right" }}>{money(item.unitPrice)}</td>
              <td style={{ padding: "10px 12px", textAlign: "right", fontWeight: 600 }}>
                {money(item.lineTotal)}
              </td>
            </tr>
          ))}
        </tbody>
      </table>

      {/* Totales */}
      <div style={{ display: "flex", justifyContent: "flex-end", marginTop: 18 }}>
        <div style={{ width: 260, fontSize: 13 }}>
          <div style={{ display: "flex", justifyContent: "space-between", padding: "6px 12px", color: MUTED }}>
            <span>Subtotal</span>
            <span style={{ color: INK }}>{money(doc.subtotal)}</span>
          </div>
          <div style={{ display: "flex", justifyContent: "space-between", padding: "6px 12px", color: MUTED }}>
            <span>Impuesto</span>
            <span style={{ color: INK }}>{money(doc.tax)}</span>
          </div>
          <div
            style={{
              display: "flex",
              justifyContent: "space-between",
              padding: "10px 12px",
              marginTop: 6,
              background: BRAND,
              color: "#ffffff",
              borderRadius: 8,
              fontWeight: 800,
              fontSize: 15,
            }}
          >
            <span>TOTAL</span>
            <span>{money(doc.total)}</span>
          </div>
        </div>
      </div>

      {/* Recibido por */}
      {doc.notes && (
        <div style={{ marginTop: 26, fontSize: 12.5, lineHeight: 1.6 }}>
          <div style={{ fontSize: 10, fontWeight: 700, letterSpacing: "0.14em", color: MUTED, marginBottom: 6 }}>
            RECIBIDO POR
          </div>
          <div style={{ whiteSpace: "pre-wrap", color: INK }}>{doc.notes}</div>
        </div>
      )}

      {/* Pie */}
      <div
        style={{
          marginTop: 34,
          paddingTop: 14,
          borderTop: `1px solid ${BORDER}`,
          fontSize: 11,
          color: MUTED,
          display: "flex",
          justifyContent: "space-between",
          gap: 12,
        }}
      >
        <span>
          Esta cotización es informativa y no representa una factura. Precios
          sujetos a revisión del vehículo.
        </span>
        <span style={{ whiteSpace: "nowrap" }}>
          Generado con <strong style={{ color: BRAND }}>AutoClient</strong>
        </span>
      </div>
    </div>
  );
}
