// src/pages/Services.jsx
// El título de la sección lo pone AppLayout; aquí solo el panel.
import ServicesPanel from "@/components/Services/panel/ServicesPanel";

export default function Services() {
  return (
    <div className="w-full mx-auto max-w-5xl">
      <ServicesPanel />
    </div>
  );
}
