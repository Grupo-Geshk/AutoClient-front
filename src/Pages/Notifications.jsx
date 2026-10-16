// src/Pages/Notifications.jsx
import { useState } from "react";
import AutomationsTab from "../components/Notifications/AutomationsTab";
import ManualTab from "../components/Notifications/ManualTab";
import HistoryTab from "../components/Notifications/HistoryTab";

const TABS = [
  { value: "manual", label: "Manual" },
  { value: "automations", label: "Automatizaciones" },
  { value: "history", label: "Historial" },
];

export default function NotificationsPage() {
  const [activeTab, setActiveTab] = useState("manual");

  return (
    <section className="max-w-7xl mx-auto">
      {/* El título lo pone AppLayout */}
      <div className="mb-5">
        <p className="text-sm text-muted-foreground">
          Gestiona las comunicaciones por correo electrónico con clientes
        </p>
      </div>

      {/* Pestañas: mismo control segmentado que Servicios */}
      <div role="tablist" aria-label="Secciones de notificaciones" className="mb-6 inline-flex max-w-full overflow-x-auto rounded-lg bg-muted p-1">
        {TABS.map((t) => {
          const active = activeTab === t.value;
          return (
            <button
              key={t.value}
              role="tab"
              aria-selected={active}
              onClick={() => setActiveTab(t.value)}
              className={`pressable whitespace-nowrap rounded-md px-4 h-9 text-sm font-semibold ${
                active ? "bg-card text-foreground shadow-sm" : "text-muted-foreground hover:text-foreground"
              }`}
            >
              {t.label}
            </button>
          );
        })}
      </div>

      {/* key: cada pestaña entra con la misma animación que las secciones */}
      <div key={activeTab} className="animate-enter" role="tabpanel">
        {activeTab === "automations" && <AutomationsTab />}
        {activeTab === "manual" && <ManualTab />}
        {activeTab === "history" && <HistoryTab />}
      </div>
    </section>
  );
}
