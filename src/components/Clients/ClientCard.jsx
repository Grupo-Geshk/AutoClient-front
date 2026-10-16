// src/components/Clients/ClientCard.jsx
import { useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import AddVehicleModal from "../Car/AddVehicleModal";
import { Plus } from "lucide-react";
import { CarIcon } from "@/components/icons/ClientsIcons";

// Columnas de la vista Lista: el encabezado y las filas comparten la rejilla.
const CLIENT_ROW_GRID =
  "sm:grid sm:grid-cols-[2.5rem_minmax(0,1.3fr)_minmax(0,1.2fr)_minmax(0,0.8fr)_5.5rem_auto] sm:gap-4";

export function ClientListHeader() {
  return (
    <div
      className={`hidden ${CLIENT_ROW_GRID} items-center border-b border-border bg-muted/40 px-4 py-2.5 text-xs font-semibold text-muted-foreground`}
    >
      <span />
      <span>Nombre</span>
      <span>Correo</span>
      <span>Teléfono</span>
      <span>Vehículos</span>
      <span className="w-9" />
    </div>
  );
}

// Fila de la vista Lista. Es un div con rol de enlace (no <a>/<button>) porque
// contiene el botón de añadir vehículo.
export function ClientRow({ client, onReloadClients, style }) {
  const navigate = useNavigate();
  const { subdomain } = useParams();
  const [addVehicleOpen, setAddVehicleOpen] = useState(false);
  const initial = client.name ? client.name.charAt(0).toUpperCase() : "?";
  const goToDetail = () => navigate(`/${subdomain}/clientes/${client.id}`);
  const vehicles = client.vehiclesCount ?? 0;

  return (
    <li style={style} className="animate-enter">
      <div
        role="link"
        tabIndex={0}
        onClick={goToDetail}
        onKeyDown={(e) => {
          if (e.target === e.currentTarget && e.key === "Enter") goToDetail();
        }}
        className={`group flex cursor-pointer items-center gap-3 px-4 py-3 transition-colors hover:bg-muted/50 ${CLIENT_ROW_GRID}`}
      >
        <div className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-brand font-display text-lg font-bold text-brand-foreground">
          {initial}
        </div>

        <div className="min-w-0 flex-1">
          <div className="truncate font-semibold group-hover:text-brand">{client.name}</div>
          {/* Móvil: contacto y vehículos debajo del nombre */}
          <div className="truncate text-xs text-muted-foreground sm:hidden">
            {[client.phone, `${vehicles} ${vehicles === 1 ? "vehículo" : "vehículos"}`].filter(Boolean).join(" · ")}
          </div>
        </div>

        <div className="hidden truncate text-sm text-muted-foreground sm:block">{client.email || "Sin correo"}</div>
        <div className="hidden truncate text-sm tabular-nums sm:block">
          {client.phone || <span className="text-muted-foreground">Sin registrar</span>}
        </div>
        <div className="hidden text-sm tabular-nums sm:block">{vehicles}</div>

        <button
          onClick={(e) => {
            e.stopPropagation();
            setAddVehicleOpen(true);
          }}
          className="pressable grid h-9 w-9 shrink-0 place-items-center rounded-lg border border-border text-muted-foreground hover:bg-muted hover:text-foreground"
          aria-label={`Añadir vehículo a ${client.name}`}
          title="Añadir vehículo"
        >
          <Plus size={16} />
        </button>
      </div>

      <AddVehicleModal
        isOpen={addVehicleOpen}
        onClose={() => setAddVehicleOpen(false)}
        onVehicleAdded={() => onReloadClients?.()}
        initialClient={client}
      />
    </li>
  );
}

export default function ClientCard({ client, onReloadClients, style }) {
  const navigate = useNavigate();
  const { subdomain } = useParams();
  const [addVehicleOpen, setAddVehicleOpen] = useState(false);

  // Inicial del nombre
  const initial = client.name ? client.name.charAt(0).toUpperCase() : "?";

  const goToDetail = () => navigate(`/${subdomain}/clientes/${client.id}`);

  const handleAddVehicle = (e) => {
    e.stopPropagation();
    setAddVehicleOpen(true);
  };

  return (
    <>
      <div
        role="link"
        tabIndex={0}
        style={style}
        className="animate-enter lift bg-card border border-border rounded-2xl p-5 w-full cursor-pointer hover:border-brand/30 relative group"
        onClick={goToDetail}
        onKeyDown={(e) => {
          if (e.target === e.currentTarget && e.key === "Enter") goToDetail();
        }}
      >
        {/* Contenido principal */}
        <div className="flex items-start gap-4 mb-5">
          <div className="w-14 h-14 flex items-center justify-center rounded-full bg-brand text-brand-foreground font-display font-bold text-2xl flex-shrink-0 transition-transform duration-200 group-hover:scale-105">
            {initial}
          </div>

          <div className="flex-1 min-w-0 pt-1">
            <h3 className="text-lg sm:text-xl font-bold text-foreground mb-0.5 truncate group-hover:text-brand transition-colors">
              {client.name}
            </h3>
            <p className="text-sm text-muted-foreground truncate">
              {client.email || "Sin correo"}
            </p>
            {client.phone && (
              <p className="text-sm text-muted-foreground truncate">
                {client.phone}
              </p>
            )}
          </div>
        </div>

        {/* Acciones */}
        <div className="flex items-center justify-between pt-4 border-t border-border">
          <span className="text-xs text-muted-foreground font-medium inline-flex items-center gap-1">
            Ver detalle
            <span aria-hidden="true" className="transition-transform duration-200 group-hover:translate-x-0.5">→</span>
          </span>
          <button
            onClick={handleAddVehicle}
            className="pressable inline-flex items-center gap-2 h-9 px-3 rounded-lg text-sm font-semibold border border-border hover:bg-muted"
          >
            <span className="w-5 h-5">
              <CarIcon />
            </span>
            <span>Añadir vehículo</span>
          </button>
        </div>
      </div>

      {/* Diálogo ligero para añadir vehículo */}
      <AddVehicleModal
        isOpen={addVehicleOpen}
        onClose={() => setAddVehicleOpen(false)}
        onVehicleAdded={() => onReloadClients?.()}
        initialClient={client}
      />
    </>
  );
}
