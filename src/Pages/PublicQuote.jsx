// src/Pages/PublicQuote.jsx
// Vista pública e inmutable de una cotización compartida por link.
// Solo lectura y descarga en PDF: sin datos internos ni acciones de gestión.
import { useEffect, useRef, useState } from "react";
import { useParams } from "react-router-dom";
import { Download, Loader2 } from "lucide-react";
import { getPublicQuote } from "@/api/quotes";
import QuoteDocument from "@/components/Quotes/QuoteDocument";
import QuoteDocumentPDF from "@/components/Quotes/QuoteDocumentPDF";
import downloadQuotePdf from "@/components/Quotes/downloadQuotePdf";

export default function PublicQuote() {
  const { token } = useParams();
  const [doc, setDoc] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [downloading, setDownloading] = useState(false);
  const docRef = useRef(null);

  useEffect(() => {
    let alive = true;
    (async () => {
      try {
        const data = await getPublicQuote(token);
        if (alive) setDoc(data);
      } catch {
        if (alive) setError("Esta cotización no existe o el enlace no es válido.");
      } finally {
        if (alive) setLoading(false);
      }
    })();
    return () => {
      alive = false;
    };
  }, [token]);

  const handleDownload = async () => {
    if (!docRef.current || downloading) return;
    try {
      setDownloading(true);
      await downloadQuotePdf(docRef.current, doc.quoteNumber);
    } catch (err) {
      console.error("Error generando PDF:", err);
    } finally {
      setDownloading(false);
    }
  };

  return (
    <div className="min-h-screen bg-muted/60 py-8 px-4">
      <div className="max-w-[840px] mx-auto space-y-4">
        {/* Barra superior */}
        <div className="flex items-center justify-between gap-3">
          <span
            className="font-extrabold text-lg tracking-tight text-brand"
            style={{ fontFamily: "var(--font-display)" }}
          >
            Auto<span className="text-signal">client</span>
          </span>
          {doc && (
            <button
              onClick={handleDownload}
              disabled={downloading}
              className="inline-flex items-center gap-2 rounded-lg bg-brand text-brand-foreground font-semibold px-4 py-2 text-sm hover:bg-brand/90 transition disabled:opacity-60"
            >
              {downloading ? (
                <Loader2 size={16} className="animate-spin" />
              ) : (
                <Download size={16} />
              )}
              Descargar PDF
            </button>
          )}
        </div>

        {loading ? (
          <div className="rounded-2xl bg-card border border-border p-16 text-center text-muted-foreground">
            <Loader2 className="mx-auto mb-3 animate-spin" />
            Cargando cotización…
          </div>
        ) : error ? (
          <div className="rounded-2xl bg-card border border-border p-16 text-center space-y-2">
            <h1 className="text-xl font-bold">Cotización no disponible</h1>
            <p className="text-sm text-muted-foreground">{error}</p>
          </div>
        ) : (
          <>
            {/* Documento (estilo suave, solo en pantalla) */}
            <div className="rounded-2xl overflow-hidden shadow-lg border border-border bg-white">
              <QuoteDocument doc={doc} />
            </div>

            {/* Documento oculto en formato factura: solo se captura al descargar el PDF */}
            <div style={{ position: "absolute", left: -99999, top: 0 }} aria-hidden="true">
              <div ref={docRef}>
                <QuoteDocumentPDF doc={doc} />
              </div>
            </div>
            <p className="text-center text-xs text-muted-foreground pb-6">
              ¿Preguntas sobre esta cotización? Contacta directamente a{" "}
              <strong>{doc.workshopName}</strong>
              {doc.workshopPhone ? ` · ${doc.workshopPhone}` : ""}.
            </p>
          </>
        )}
      </div>
    </div>
  );
}
