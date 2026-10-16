// src/components/Invoices/invoicePdfClient.js
// Exporta el documento de factura a PDF EN EL NAVEGADOR con html2pdf, igual
// que las cotizaciones (ver downloadQuotePdf.js): sin depender del motor
// gráfico del servidor. El onclone neutraliza los colores oklch de Tailwind
// v4 que html2canvas no sabe parsear.

const pdfOptions = (filename) => ({
  margin: 0,
  filename,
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
});

// Descarga el nodo como factura-XXXX.pdf
export async function downloadInvoicePdf(element, invoiceNumber) {
  const { default: html2pdf } = await import("html2pdf.js");
  await html2pdf()
    .set(pdfOptions(`factura-${String(invoiceNumber).padStart(4, "0")}.pdf`))
    .from(element)
    .save();
}

// Genera el PDF del nodo y abre el diálogo de impresión del navegador.
// El iframe se cuelga del body para que sobreviva a cambios de vista.
export async function printInvoicePdf(element) {
  const { default: html2pdf } = await import("html2pdf.js");
  const blobUrl = await html2pdf()
    .set(pdfOptions("factura.pdf"))
    .from(element)
    .toPdf()
    .output("bloburl");

  const iframe = document.createElement("iframe");
  iframe.style.display = "none";
  iframe.src = blobUrl;
  iframe.onload = () => {
    try {
      iframe.contentWindow?.focus();
      iframe.contentWindow?.print();
    } catch {
      window.open(blobUrl, "_blank");
    }
  };
  document.body.appendChild(iframe);
}
