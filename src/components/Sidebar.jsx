// src/components/Sidebar.jsx
import { useEffect, useState } from "react";
import { NavLink, Link, useParams } from "react-router-dom";
import { LogOut } from "lucide-react";
import { logout, getProfile } from "@/api/auth";
import {
  CarIcon,
  ClientIcon,
  HomeIcon,
  ServicesIcon,
  CollaboratorIcon,
  InvoiceIcon,
  NotificationIcon,
  SettingsIcon,
} from "@/components/icons/SidebarIcon";

export default function Sidebar({ onLinkClick }) {
  const { subdomain } = useParams();
  const [workshopName, setWorkshopName] = useState("");

  useEffect(() => {
    let alive = true;
    getProfile()
      .then((res) => {
        if (alive) setWorkshopName(res.data?.workshopName || "");
      })
      .catch(() => {
        // fallback silencioso: se muestra el subdominio
      });
    return () => {
      alive = false;
    };
  }, []);

  const sections = [
    {
      title: "Operación",
      items: [
        { label: "Inicio", to: `/${subdomain}/dashboard`, icon: <HomeIcon className="w-4 h-4" /> },
        { label: "Servicios", to: `/${subdomain}/servicios`, icon: <ServicesIcon className="w-4 h-4" /> },
        { label: "Cotizaciones", to: `/${subdomain}/cotizaciones`, icon: <InvoiceIcon className="w-4 h-4" /> },
        { label: "Clientes", to: `/${subdomain}/clientes`, icon: <ClientIcon className="w-4 h-4" /> },
        { label: "Autos", to: `/${subdomain}/autos`, icon: <CarIcon className="w-4 h-4" /> },
      ],
    },
    {
      title: "Administración",
      items: [
        { label: "Trabajadores", to: `/${subdomain}/trabajadores`, icon: <CollaboratorIcon className="w-4 h-4" /> },
        { label: "Facturas", to: `/${subdomain}/facturas`, icon: <InvoiceIcon className="w-4 h-4" /> },
        { label: "Notificaciones", to: `/${subdomain}/notificaciones`, icon: <NotificationIcon className="w-4 h-4" /> },
      ],
    },
  ];

  const displayName = workshopName || subdomain || "Mi taller";

  return (
    <aside className="w-full h-full bg-sidebar text-sidebar-foreground border-r border-sidebar-border flex flex-col">
      {/* ===== Título / Marca ===== */}
      <div className="px-5 py-5 border-b border-sidebar-border shrink-0">
        <div className="flex items-center gap-3">
          <img
            src="/autoClientLogo.png"
            alt="AutoClient"
            className="w-10 h-10 object-contain shrink-0"
          />
          <div className="flex flex-col leading-none">
            <span
              className="font-extrabold text-xl tracking-tight text-brand"
              style={{ fontFamily: "var(--font-display)" }}
            >
              Auto<span className="text-signal">client</span>
            </span>
            <span className="mt-1 text-xs text-sidebar-foreground/60">
              Gestión de taller
            </span>
          </div>
        </div>
      </div>

      {/* ===== Contenido (única zona con scroll propio) ===== */}
      <nav className="px-3 py-4 overflow-y-auto flex-1 min-h-0 space-y-5">
        {sections.map((section) => (
          <div key={section.title}>
            <div className="px-3 pb-2 text-xs font-semibold text-sidebar-foreground/60">
              {section.title}
            </div>
            <ul className="space-y-0.5">
              {section.items.map((item) => (
                <li key={item.to}>
                  <NavLink
                    to={item.to}
                    onClick={onLinkClick}
                    className={({ isActive }) =>
                      [
                        // py mayor en el drawer móvil: objetivo táctil de ~44px
                        "group relative flex items-center gap-3 rounded-lg px-3 py-2.5 lg:py-2 text-[15px] lg:text-sm transition-colors duration-150",
                        "focus:outline-none focus-visible:ring-2 focus-visible:ring-sidebar-ring/50",
                        isActive
                          ? "bg-sidebar-accent text-sidebar-accent-foreground font-semibold"
                          : "text-sidebar-foreground/75 hover:bg-sidebar-accent/50 hover:text-sidebar-accent-foreground",
                      ].join(" ")
                    }
                  >
                    {({ isActive }) => (
                      <>
                        <span
                          className={`absolute left-0 top-1/2 -translate-y-1/2 h-5 w-1 rounded-r-full bg-signal origin-left transition-[opacity,transform] duration-200 ${
                            isActive ? "opacity-100 scale-y-100" : "opacity-0 scale-y-50 group-hover:opacity-40 group-hover:scale-y-75"
                          }`}
                        />
                        <span className="grid place-items-center w-7 h-7 transition-transform duration-200 group-hover:translate-x-0.5">
                          {item.icon}
                        </span>
                        <span className="truncate">{item.label}</span>
                      </>
                    )}
                  </NavLink>
                </li>
              ))}
            </ul>
          </div>
        ))}
      </nav>

      {/* ===== Perfil ===== */}
      <div className="border-t border-sidebar-border px-3 py-3 shrink-0 space-y-2">
        <Link
          to={`/${subdomain}/configuracion`}
          onClick={onLinkClick}
          className="flex items-center gap-3 rounded-lg px-2 py-2 hover:bg-sidebar-accent/50 transition-colors"
          title="Ver perfil y configuración"
        >
          <span className="w-9 h-9 rounded-full bg-brand text-brand-foreground grid place-items-center font-bold text-sm shrink-0">
            {displayName.charAt(0).toUpperCase()}
          </span>
          <span className="flex flex-col min-w-0 leading-tight">
            <span className="text-sm font-semibold truncate">{displayName}</span>
            <span className="text-xs text-sidebar-foreground/55 truncate">
              {subdomain} · Perfil y preferencias
            </span>
          </span>
          <SettingsIcon className="w-4 h-4 ml-auto shrink-0 text-sidebar-foreground/40" />
        </Link>

        <button
          onClick={logout}
          className="w-full inline-flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium text-sidebar-foreground/60 hover:bg-destructive/10 hover:text-destructive transition-colors"
        >
          <span className="grid place-items-center w-7 h-7">
            <LogOut className="w-4 h-4" />
          </span>
          Cerrar sesión
        </button>
      </div>
    </aside>
  );
}
