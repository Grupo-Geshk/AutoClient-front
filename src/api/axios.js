// src/api/axios.js
import axios from "axios";

// 🔒 Clave de almacenamiento local (debe coincidir con auth.js)
const TOKEN_KEY = "token";

// 🌐 Base de API - Priority: env var → development mode → production fallback
const API_BASE =
  import.meta.env.VITE_API_BASE_URL ||
  (import.meta.env.MODE === "development"
    ? "https://localhost:7127"
    : "https://autoclient-production.up.railway.app");

// 🔧 Configuración principal de Axios
const api = axios.create({
  baseURL: API_BASE,
  headers: { "Content-Type": "application/json" },
});

// 🔑 Interceptor para adjuntar token JWT
api.interceptors.request.use((config) => {
  const token = localStorage.getItem(TOKEN_KEY);
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

// 🚪 Rutas que viven sin sesión: un 401 aquí no debe expulsar a nadie, y
// redirigir desde /login provocaría un bucle de navegación.
const PUBLIC_PATHS = [/^\/$/, /^\/login$/, /^\/cotizacion\//];

const isPublicRoute = () =>
  PUBLIC_PATHS.some((re) => re.test(window.location.pathname));

// Varias peticiones en paralelo devuelven 401 a la vez (el dashboard lanza
// unas cuantas); sin esta bandera se dispararían N redirecciones.
let redirecting = false;

// 🔒 Interceptor de respuesta: traduce "token vencido o inválido" en cierre de
// sesión real. Antes el 401 solo llegaba al catch de cada página, que pintaba
// un toast genérico y dejaba la vista vacía sin sacar al usuario.
api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401 && !isPublicRoute() && !redirecting) {
      redirecting = true;
      localStorage.removeItem(TOKEN_KEY);
      // replace(): la sesión muerta no debe quedar en el historial del navegador
      window.location.replace("/login?expired=1");
    }
    return Promise.reject(error);
  },
);

export default api;
