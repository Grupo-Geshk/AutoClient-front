// Marca y modelo se guardan en minúsculas (el backend normaliza al guardar).
// Estas funciones son el equivalente de AutoClient.Helpers.VehicleText.

// Clave para comparar/agrupar: "  SUZUKI " -> "suzuki"
export const normalizeVehicleText = (value) =>
  (value ?? "").toString().replace(/\s+/g, " ").trim().toLowerCase();

// Presentación: "land cruiser" -> "Land Cruiser"
export const formatVehicleText = (value) =>
  normalizeVehicleText(value)
    .split(" ")
    .map((word) => (word ? word[0].toUpperCase() + word.slice(1) : word))
    .join(" ");
