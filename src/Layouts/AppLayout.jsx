import { useEffect, useState } from "react";
import { Outlet, useLocation, useParams, Link, NavLink } from "react-router-dom";
import Sidebar from "@/components/Sidebar";
import { Menu as MenuIcon, Building2 } from "lucide-react";
import { CarIcon, ClientIcon, HomeIcon, ServicesIcon } from "@/components/icons/SidebarIcon";

// Mapa de títulos para cada ruta final
const TITLES = {
  dashboard: "Inicio",
  servicios: "Servicios",
  cotizaciones: "Cotizaciones",
  clientes: "Clientes",
  autos: "Autos",
  trabajadores: "Trabajadores",
  facturas: "Facturación",
  notificaciones: "Notificaciones",
  configuracion: "Perfil y configuración",
};

// Accesos de la barra inferior en móvil: lo que se usa a diario en el taller.
// El resto de secciones quedan en el menú lateral ("Más").
const MOBILE_TABS = [
  { label: "Inicio", path: "dashboard", Icon: HomeIcon },
  { label: "Servicios", path: "servicios", Icon: ServicesIcon },
  { label: "Autos", path: "autos", Icon: CarIcon },
  { label: "Clientes", path: "clientes", Icon: ClientIcon },
];

export default function AppLayout() {
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const location = useLocation();
  const { subdomain } = useParams();

  // Mapear a título: usa el primer segmento después del subdominio, así las
  // rutas anidadas (/clientes/{id}, /autos/{id}) conservan el título de sección
  const segments = location.pathname.split("/").filter(Boolean);
  const sectionSegment = segments[1]; // [0] = subdominio
  const pageTitle = TITLES[sectionSegment] || "Panel";

  // Drawer móvil: Esc lo cierra y el fondo no scrollea mientras está abierto
  useEffect(() => {
    if (!sidebarOpen) return;
    const onKey = (e) => e.key === "Escape" && setSidebarOpen(false);
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    window.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener("keydown", onKey);
    };
  }, [sidebarOpen]);

  // Al cambiar de sección la página arranca arriba (si no, hereda el scroll)
  useEffect(() => {
    window.scrollTo({ top: 0 });
  }, [location.pathname]);

  return (
    <div className="min-h-screen flex bg-background">
      {/* Sidebar desktop: fijo a la altura del viewport, no scrollea con la página */}
      <aside className="hidden lg:block w-72 shrink-0 sticky top-0 h-screen">
        <Sidebar onLinkClick={() => setSidebarOpen(false)} />
      </aside>

      {/* Drawer móvil (siempre montado para poder animar entrada y salida) */}
      <div
        className={`lg:hidden fixed inset-0 z-40 bg-ink/60 backdrop-blur-sm transition-opacity duration-300 ${
          sidebarOpen ? "opacity-100" : "opacity-0 pointer-events-none"
        }`}
        onClick={() => setSidebarOpen(false)}
        aria-hidden="true"
      />
      <aside
        className={`lg:hidden fixed left-0 top-0 z-50 h-full w-[min(18rem,85vw)] shadow-2xl transition-transform duration-300 ease-[var(--ease-out)] ${
          sidebarOpen ? "translate-x-0" : "-translate-x-full"
        }`}
        role="dialog"
        aria-modal="true"
        aria-label="Menú de navegación"
        inert={!sidebarOpen}
      >
        <Sidebar onLinkClick={() => setSidebarOpen(false)} />
      </aside>

      {/* Contenido */}
      <main className="flex-1 min-h-screen min-w-0">
        <header className="sticky top-0 z-30 bg-background/85 backdrop-blur border-b border-border px-4 sm:px-6 lg:px-8 h-14 sm:h-16 flex items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            {/* Botón menú móvil */}
            <button
              className="lg:hidden pressable inline-flex items-center justify-center rounded-lg border border-border bg-card w-10 h-10 shadow-sm hover:bg-muted"
              onClick={() => setSidebarOpen(true)}
              aria-label="Abrir menú"
              aria-expanded={sidebarOpen}
            >
              <MenuIcon size={18} />
            </button>

            <h1 key={pageTitle} className="animate-fade text-xl sm:text-2xl font-bold text-foreground truncate">
              {pageTitle}
            </h1>
          </div>

          {/* Chip con subdominio (en móvil solo el ícono, para no apretar el título) */}
          {subdomain && (
            <Link
              to={`/${subdomain}/dashboard`}
              className="pressable shrink-0 inline-flex items-center gap-1.5 text-xs font-semibold rounded-full border border-brand/20 bg-brand-muted text-brand px-2.5 sm:px-3 py-1.5 hover:bg-brand/10"
              title={`${subdomain} · volver al inicio`}
            >
              <Building2 size={14} />
              <span className="hidden sm:inline">{subdomain}</span>
            </Link>
          )}
        </header>

        {/* key: cada sección entra con un fade sutil; los cambios de query
            (?q=, filtros) no la vuelven a animar */}
        <div
          key={location.pathname}
          className="animate-route mx-auto w-full max-w-[1440px] px-4 sm:px-6 lg:px-8 pt-5 sm:pt-6 pb-28 lg:pb-10"
        >
          <Outlet />
        </div>
      </main>

      {/* Barra inferior móvil */}
      <nav
        className="lg:hidden fixed bottom-0 inset-x-0 z-30 border-t border-border bg-card/95 backdrop-blur pb-[env(safe-area-inset-bottom)]"
        aria-label="Navegación principal"
      >
        <ul className="grid grid-cols-5">
          {MOBILE_TABS.map((tab) => {
            const { label, path, Icon } = tab;
            return (
              <li key={path}>
                <NavLink
                  to={`/${subdomain}/${path}`}
                  className={({ isActive }) =>
                    `pressable relative flex flex-col items-center justify-center gap-1 h-16 text-xs font-medium ${
                      isActive ? "text-brand" : "text-muted-foreground"
                    }`
                  }
                >
                  {({ isActive }) => (
                    <>
                      <span
                        className={`absolute top-0 h-0.5 w-8 rounded-b-full bg-signal transition-opacity duration-200 ${
                          isActive ? "opacity-100" : "opacity-0"
                        }`}
                      />
                      <Icon className="w-5 h-5" />
                      {label}
                    </>
                  )}
                </NavLink>
              </li>
            );
          })}
          <li>
            <button
              onClick={() => setSidebarOpen(true)}
              className="pressable w-full flex flex-col items-center justify-center gap-1 h-16 text-xs font-medium text-muted-foreground"
              aria-label="Más secciones"
            >
              <MenuIcon className="w-5 h-5" />
              Más
            </button>
          </li>
        </ul>
      </nav>
    </div>
  );
}
