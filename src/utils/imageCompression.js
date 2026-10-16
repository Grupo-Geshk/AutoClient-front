// Reduce resolución y peso de una imagen en el navegador antes de subirla.
// Una foto de celular (4000px, 3-8 MB) queda en ~1280px y ~100-250 KB.

export const IMAGE_PRESETS = {
  // Fotos de vehículos: WebP es el formato más liviano con buena calidad.
  vehicle: { maxSize: 1280, type: "image/webp", quality: 0.8 },
  // El logo se incrusta en los PDF de facturas/cotizaciones, y @react-pdf no
  // soporta WebP: se mantiene en PNG (conserva transparencia), solo se achica.
  logo: { maxSize: 600, type: "image/png" },
};

const loadImage = (file) =>
  new Promise((resolve, reject) => {
    const url = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      URL.revokeObjectURL(url);
      resolve(img);
    };
    img.onerror = () => {
      URL.revokeObjectURL(url);
      reject(new Error("Formato de imagen no soportado por el navegador"));
    };
    img.src = url;
  });

const toBlob = (canvas, type, quality) =>
  new Promise((resolve) => canvas.toBlob(resolve, type, quality));

const extensionFor = (type) => ({ "image/webp": "webp", "image/jpeg": "jpg", "image/png": "png" })[type];

export async function compressImage(file, { maxSize, type, quality } = IMAGE_PRESETS.vehicle) {
  // Formatos que el navegador no puede decodificar (p. ej. HEIC fuera de
  // Safari) se suben tal cual: peor peso, pero no bloquea al usuario.
  let img;
  try {
    img = await loadImage(file);
  } catch {
    return file;
  }

  const scale = Math.min(1, maxSize / Math.max(img.naturalWidth, img.naturalHeight));
  const width = Math.round(img.naturalWidth * scale);
  const height = Math.round(img.naturalHeight * scale);

  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext("2d");
  ctx.imageSmoothingQuality = "high";
  ctx.drawImage(img, 0, 0, width, height);

  let blob = await toBlob(canvas, type, quality);
  // Algunos Safari no codifican WebP y devuelven PNG (más pesado): usar JPEG.
  if (blob && blob.type !== type && type === "image/webp") {
    blob = await toBlob(canvas, "image/jpeg", quality);
  }
  // Si el resultado no mejora al original, se sube el original.
  if (!blob || blob.size >= file.size) return file;

  const baseName = file.name.replace(/\.[^.]+$/, "") || "imagen";
  return new File([blob], `${baseName}.${extensionFor(blob.type) || "img"}`, { type: blob.type });
}
