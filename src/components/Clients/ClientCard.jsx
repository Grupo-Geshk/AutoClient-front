// src/components/Clients/ClientCard.jsx
import { useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import AddVehicleModal from "../Car/AddVehicleModal";
import { CarIcon } from "@/components/icons/ClientsIcons";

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
