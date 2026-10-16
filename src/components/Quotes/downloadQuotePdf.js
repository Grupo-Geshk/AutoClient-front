// src/components/Quotes/downloadQuotePdf.js
// Exporta el nodo del documento de cotización a PDF con html2pdf.
// Tailwind v4 define los colores del tema en oklch(), que el html2canvas
// embebido en html2pdf no sabe parsear (crash "unsupported color function
// oklch" al leer el fondo del body o los border-color globales). Por eso se
// inyecta en el CLON del documento un estilo que neutraliza esos globales
// con colores hex — el documento PDF ya usa solo estilos inline en hex.
export default async function downloadQuotePdf(element, quoteNumber) {
  const { default: html2pdf } = await import("html2pdf.js");
  await html2pdf()
    .set({
      margin: 0,
      filename: `cotizacion-${String(quoteNumber).padStart(4, "0")}.pdf`,
      image: { type: "jpeg", quality: 0.98 },
      html2canvas: {
        scale: 2,
        useCORS: true,
        backgroundColor: "#ffffff",
        onclone: (clonedDoc) => {
          const style = clonedDoc.createElement("style");
          style.textContent = `
            html, body { background: #ffffff !important; color: #0c1632 !important; }
            * {
              border-color: #0c1632 !important;
              outline-color: #0c1632 !important;
              box-shadow: none !important;
            }
          `;
          clonedDoc.head.appendChild(style);
        },
      },
      jsPDF: { unit: "mm", format: "a4", orientation: "portrait" },
    })
    .from(element)
    .save();
}
