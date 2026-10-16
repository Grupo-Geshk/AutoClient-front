// src/Pages/ClientDetail.jsx
// Página de detalle de cliente (reemplaza al antiguo ClientDetailsModal):
// información de contacto + vehículos. Editar y añadir vehículo siguen
// siendo diálogos ligeros; cada vehículo navega a su propia página.
import { useEffect, useState } from "react";
import { useNavigate, useParams, Link } from "react-router-dom";
import { ArrowLeft, Pencil, Plus, Car as CarIcon, Phone, Mail, MessageCircle, MapPin, ChevronRight, Wrench } from "lucide-react";
import PlateBadge from "@/components/ui/PlateBadge";
import { DetailSkeleton } from "@/components/ui/Skeletons";
import { isOverdue } from "@/utils/vehicleFilters";
import { getClientById } from "@/api/clients";
import { getVehiclesByClient } from "@/api/vehicles";
import EditClientModal from "@/components/Clients/EditClientModal";
import AddVehicleModal from "@/components/Car/AddVehicleModal";
import { formatVehicleText } from "@/utils/vehicleText";

export default function ClientDetail() {
  const { subdomain, clientId } = useParams();
  const navigate = useNavigate();

  const [client, setClient] = useState(null);
  const [vehicles, setVehicles] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [editOpen, setEditOpen] = useState(false);
  const [addVehicleOpen, setAddVehicleOpen] = useState(false);

  const fetchAll = async () => {
    try {
      setLoading(true);
      const res = await getClientById(clientId);
      setClient(res.data);
      const v = await getVehiclesByClient(clientId);
      setVehicles(v || []);
    } catch {
      setError("No se pudo cargar el cliente.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchAll();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [clientId]);

  if (loading) return <DetailSkeleton />;

  if (error || !client) {
    return (
      <div className="rounded-2xl border border-border bg-card p-16 text-center space-y-3">
        <h3 className="text-lg font-bold">Cliente no encontrado</h3>
        <p className="text-sm text-muted-foreground">{error}</p>
        <button
          onClick={() => navigate(`/${subdomain}/clientes`)}
          className="inline-flex items-center gap-1.5 text-sm font-semibold text-brand hover:underline"
        >
          <ArrowLeft size={15} /> Volver a Clientes
        </button>
      </div>
    );
  }

  const initials = (client.name || "?")
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((w) => w[0]?.toUpperCase())
    .join("");
  const phoneDigits = (client.phone || "").replace(/\D/g, "");
  // Números locales de Panamá (7-8 dígitos) se completan con el código de país
  const waNumber = phoneDigits.length > 0 && phoneDigits.length <= 8 ? `507${phoneDigits}` : phoneDigits;
  const inShop = vehicles.filter((v) => v.pendingServices > 0).length;
  const goBack = () => (window.history.state?.idx > 0 ? navigate(-1) : navigate(`/${subdomain}/clientes`));

  const action =
    "pressable inline-flex h-10 items-center justify-center gap-1.5 rounded-lg border border-border bg-card px-3.5 text-sm font-semibold hover:bg-muted";

  return (
    <div className="space-y-5">
      <nav aria-label="Ruta" className="flex items-center gap-1.5 text-sm text-muted-foreground">
        <button onClick={goBack} className="inline-flex items-center gap-1 hover:text-foreground transition-colors">
          <ArrowLeft size={15} /> Clientes
        </button>
        <ChevronRight size={14} className="text-muted-foreground/60" />
        <span className="truncate font-semibold text-foreground">{client.name}</span>
      </nav>

      {/* Encabezado horizontal: identidad + contacto como acciones */}
      <section className="rounded-2xl border border-border bg-card p-4 sm:p-6">
        <div className="flex flex-col gap-5 sm:flex-row sm:items-start">
          <div className="grid h-16 w-16 shrink-0 place-items-center rounded-2xl bg-brand font-display text-2xl font-bold text-brand-foreground">
            {initials}
          </div>

          <div className="min-w-0 flex-1">
            <h2 className="text-2xl font-bold leading-tight">{client.name}</h2>
            <dl className="mt-2 flex flex-wrap gap-x-5 gap-y-1.5 text-sm text-muted-foreground">
              <div className="inline-flex items-center gap-1.5">
                <dt className="sr-only">Teléfono</dt>
                <Phone size={14} />
                <dd className="text-foreground">{client.phone || "Sin teléfono"}</dd>
              </div>
              <div className="inline-flex min-w-0 items-center gap-1.5">
                <dt className="sr-only">Correo</dt>
                <Mail size={14} className="shrink-0" />
                <dd className="truncate text-foreground">{client.email || "Sin correo"}</dd>
              </div>
              {client.address && (
                <div className="inline-flex min-w-0 items-center gap-1.5">
                  <dt className="sr-only">Dirección</dt>
                  <MapPin size={14} className="shrink-0" />
                  <dd className="truncate text-foreground">{client.address}</dd>
                </div>
              )}
            </dl>
          </div>

          <button onClick={() => setEditOpen(true)} className={`${action} self-start`}>
            <Pencil size={15} /> Editar
          </button>
        </div>

        {/* Contactar: los avisos al cliente se hacen desde aquí */}
        <div className="mt-5 grid grid-cols-3 gap-2 border-t border-border pt-5 sm:flex">
          <a
            href={phoneDigits ? `tel:${phoneDigits}` : undefined}
            aria-disabled={!phoneDigits}
            className={`${action} ${!phoneDigits ? "pointer-events-none opacity-40" : ""}`}
          >
            <Phone size={16} /> Llamar
          </a>
          <a
            href={waNumber ? `https://wa.me/${waNumber}` : undefined}
            target="_blank"
            rel="noreferrer"
            aria-disabled={!waNumber}
            className={`${action} ${!waNumber ? "pointer-events-none opacity-40" : "hover:border-emerald-600/30 hover:bg-emerald-50 hover:text-emerald-800"}`}
          >
            <MessageCircle size={16} /> WhatsApp
          </a>
          <a
            href={client.email ? `mailto:${client.email}` : undefined}
            aria-disabled={!client.email}
            className={`${action} ${!client.email ? "pointer-events-none opacity-40" : ""}`}
          >
            <Mail size={16} /> Correo
          </a>
        </div>
      </section>

      {/* Vehículos */}
      <section>
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
          <div>
            <h3 className="text-lg font-bold">Vehículos</h3>
            <p className="text-sm text-muted-foreground">
              {vehicles.length} {vehicles.length === 1 ? "registrado" : "registrados"}
              {inShop > 0 && `, ${inShop} en taller`}
            </p>
          </div>
          <button
            onClick={() => setAddVehicleOpen(true)}
            className="pressable inline-flex h-10 items-center gap-1.5 rounded-lg bg-brand px-4 text-sm font-semibold text-brand-foreground shadow-sm hover:bg-brand/90"
          >
            <Plus size={16} /> Añadir vehículo
          </button>
        </div>

        {vehicles.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-border bg-card p-10 text-center">
            <CarIcon className="mx-auto text-muted-foreground" size={28} />
            <p className="mt-2 font-semibold">Sin vehículos todavía</p>
            <p className="mt-1 text-sm text-muted-foreground">Añade el primero para poder registrarle servicios.</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
            {vehicles.map((v, i) => {
              const overdue = isOverdue(v);
              return (
                <Link
                  key={v.id}
                  to={`/${subdomain}/autos/${v.id}`}
                  style={{ "--i": i }}
                  className="animate-enter lift group flex items-center gap-4 rounded-xl border border-border bg-card p-3 hover:border-brand/30"
                >
                  <div className="h-16 w-20 shrink-0 overflow-hidden rounded-lg bg-muted">
                    {v.imageUrl ? (
                      <img src={v.imageUrl} alt="" loading="lazy" className="h-full w-full object-cover" />
                    ) : (
                      <div className="grid h-full w-full place-items-center text-muted-foreground/50">
                        <CarIcon size={22} strokeWidth={1.5} />
                      </div>
                    )}
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <PlateBadge size="sm">{v.plateNumber}</PlateBadge>
                      {v.pendingServices > 0 && (
                        <span className="rounded-full bg-amber-50 px-2 py-px text-xs font-semibold text-amber-800 ring-1 ring-amber-600/20">
                          En taller
                        </span>
                      )}
                    </div>
                    <p className="mt-1 truncate font-semibold transition-colors group-hover:text-brand">
                      {[formatVehicleText(v.brand), formatVehicleText(v.model), v.year].filter(Boolean).join(" ")}
                    </p>
                    <p className="flex flex-wrap gap-x-3 text-xs text-muted-foreground">
                      {v.lastMileage != null && <span>{Number(v.lastMileage).toLocaleString("es-PA")} km</span>}
                      {v.nextServiceDate && (
                        <span className={`inline-flex items-center gap-1 ${overdue ? "font-semibold text-destructive" : "text-brand"}`}>
                          <Wrench size={12} />
                          {overdue ? "Revisión vencida" : "Revisión"}{" "}
                          {new Date(v.nextServiceDate)
                            .toLocaleDateString("es-PA", { month: "short", year: "numeric", timeZone: "UTC" })
                            .replace(".", "")}
                        </span>
                      )}
                    </p>
                  </div>
                  <ChevronRight
                    size={18}
                    className="shrink-0 text-muted-foreground transition-transform duration-200 group-hover:translate-x-0.5"
                  />
                </Link>
              );
            })}
          </div>
        )}
      </section>

      {/* Diálogos ligeros */}
      <EditClientModal isOpen={editOpen} client={client} onClose={() => setEditOpen(false)} onUpdated={fetchAll} />

      <AddVehicleModal
        isOpen={addVehicleOpen}
        onClose={() => setAddVehicleOpen(false)}
        onVehicleAdded={fetchAll}
        initialClient={client}
      />
    </div>
  );
}
