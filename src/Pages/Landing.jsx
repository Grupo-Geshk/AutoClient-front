// src/Pages/Landing.jsx
import { useMemo } from "react";
import { Link } from "react-router-dom";
import { motion } from "framer-motion";
import { isAuthenticated } from "@/api/auth";
import { getSubdomainFromToken } from "@/utils/jwt";
import {
  Wrench,
  Users,
  Car,
  FileText,
  BellRing,
  BarChart3,
  ClipboardList,
  Check,
  Banknote,
  Mail,
  ChevronRight,
} from "lucide-react";

const FEATURES = [
  {
    icon: Wrench,
    title: "Servicios en tiempo real",
    text: "Registra entradas, asigna trabajadores y marca servicios como completados con su historial completo.",
  },
  {
    icon: Users,
    title: "Clientes y sus autos",
    text: "Ficha por cliente con todos sus vehículos, servicios anteriores y datos de contacto siempre a mano.",
  },
  {
    icon: ClipboardList,
    title: "Cotizaciones compartibles",
    text: "Crea presupuestos con desglose de costos y compártelos por WhatsApp o correo con un link de solo lectura.",
  },
  {
    icon: FileText,
    title: "Facturación con PDF",
    text: "Genera facturas profesionales en PDF y envíalas por correo al cliente en un solo paso.",
  },
  {
    icon: BellRing,
    title: "Notificaciones automáticas",
    text: "Avisa al cliente cuando su auto está listo y recuérdale su próximo mantenimiento sin esfuerzo.",
  },
  {
    icon: BarChart3,
    title: "Panel de métricas",
    text: "Ingresos, carga operativa y servicios más solicitados por rango de fechas, en un dashboard claro.",
  },
];

const PLANS = [
  {
    name: "Básico",
    price: "24.99",
    tagline: "Para talleres que empiezan a organizarse",
    features: [
      "1 usuario administrador",
      "Clientes y vehículos ilimitados",
      "Registro de servicios",
      "Facturación en PDF",
      "Soporte por correo",
    ],
    highlighted: false,
  },
  {
    name: "Pro",
    price: "44.99",
    tagline: "El plan completo para el día a día del taller",
    features: [
      "Todo lo del plan Básico",
      "Cotizaciones compartibles",
      "Notificaciones automáticas a clientes",
      "Dashboard de métricas e ingresos",
      "Gestión de trabajadores",
      "Soporte prioritario",
    ],
    highlighted: true,
  },
  {
    name: "Empresarial",
    price: null,
    tagline: "Para grupos con varios talleres o sucursales",
    features: [
      "Todo lo del plan Pro",
      "Múltiples sucursales",
      "Personalización de marca y plantillas",
      "Acompañamiento en la migración de datos",
    ],
    highlighted: false,
  },
];

const CONTACT_URL = "https://www.grupogeshk.com/contactus";

const fadeUp = {
  initial: { opacity: 0, y: 24 },
  whileInView: { opacity: 1, y: 0 },
  viewport: { once: true, margin: "-80px" },
  transition: { duration: 0.5, ease: "easeOut" },
};

function Wordmark({ className = "" }) {
  return (
    <span
      className={`font-extrabold tracking-tight ${className}`}
      style={{ fontFamily: "var(--font-display)" }}
    >
      Auto<span className="text-signal">client</span>
    </span>
  );
}

export default function Landing() {
  // Sesión activa: en vez de login/solicitar acceso se ofrece ir al panel
  const panelUrl = useMemo(() => {
    if (!isAuthenticated()) return null;
    const subdomain = getSubdomainFromToken();
    return subdomain ? `/${subdomain}/dashboard` : null;
  }, []);

  return (
    <div className="min-h-screen bg-background text-foreground">
      {/* ============ NAV ============ */}
      <header className="sticky top-0 z-40 bg-background/85 backdrop-blur border-b border-border">
        <nav className="max-w-6xl mx-auto px-4 sm:px-6 py-3.5 flex items-center justify-between">
          <a href="#inicio" className="flex items-center gap-2.5">
            <img src="/autoClientLogo.png" alt="AutoClient" className="w-9 h-9 object-contain" />
            <Wordmark className="text-xl text-brand" />
          </a>
          <div className="hidden md:flex items-center gap-6 text-sm font-medium text-muted-foreground">
            <a href="#caracteristicas" className="hover:text-foreground transition-colors">Características</a>
            <a href="#precios" className="hover:text-foreground transition-colors">Precios</a>
            <a href="#contacto" className="hover:text-foreground transition-colors">Contacto</a>
          </div>
          <div className="flex items-center gap-3">
            {panelUrl ? (
              <Link
                to={panelUrl}
                className="inline-flex items-center gap-1 text-sm font-semibold rounded-lg bg-brand text-brand-foreground px-4 py-2 hover:bg-brand/90 transition"
              >
                Ir a mi panel <ChevronRight size={15} />
              </Link>
            ) : (
              <>
                <Link
                  to="/login"
                  className="text-sm font-semibold text-brand hover:underline underline-offset-4"
                >
                  Iniciar sesión
                </Link>
                <a
                  href="#contacto"
                  className="hidden sm:inline-flex items-center gap-1 text-sm font-semibold rounded-lg bg-brand text-brand-foreground px-4 py-2 hover:bg-brand/90 transition"
                >
                  Solicitar acceso
                </a>
              </>
            )}
          </div>
        </nav>
      </header>

      {/* ============ HERO ============ */}
      <section id="inicio" className="blueprint-surface text-white relative overflow-hidden">
        <div className="absolute top-0 left-0 right-0 h-1.5 bg-signal" />
        <div className="max-w-6xl mx-auto px-4 sm:px-6 py-20 sm:py-28 grid lg:grid-cols-2 gap-12 items-center">
          <motion.div
            initial={{ opacity: 0, y: 24 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6, ease: "easeOut" }}
            className="space-y-6"
          >
            <p className="inline-flex items-center gap-2 text-sm font-semibold text-signal">
              <Wrench size={14} /> Software de gestión para talleres
            </p>
            <h1
              className="text-4xl sm:text-5xl font-bold leading-[1.1]"
              style={{ fontFamily: "var(--font-display)" }}
            >
              Tu taller, organizado
              <span className="text-signal"> de punta a punta.</span>
            </h1>
            <p className="text-lg text-white/70 max-w-lg">
              Clientes, autos, servicios, cotizaciones y facturación en un solo
              panel. AutoClient le da a tu taller la organización de una empresa
              grande, sin la complejidad.
            </p>
            <div className="flex flex-wrap gap-3 pt-2">
              <a
                href="#contacto"
                className="inline-flex items-center gap-1.5 rounded-lg bg-signal text-signal-foreground font-semibold px-6 py-3 hover:brightness-105 transition"
              >
                Solicitar acceso <ChevronRight size={17} />
              </a>
              <a
                href="#caracteristicas"
                className="inline-flex items-center rounded-lg border border-white/25 text-white font-semibold px-6 py-3 hover:bg-white/10 transition"
              >
                Ver características
              </a>
            </div>
          </motion.div>

          {/* Mock visual: tarjeta resumen */}
          <motion.div
            initial={{ opacity: 0, y: 32 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.7, delay: 0.15, ease: "easeOut" }}
            className="hidden lg:block"
          >
            <div className="rounded-2xl bg-white text-foreground shadow-2xl p-6 space-y-5 rotate-1">
              <div className="flex items-center justify-between">
                <span className="text-sm font-semibold text-muted-foreground">
                  Resumen del mes
                </span>
                <span className="text-xs rounded-full bg-brand-muted text-brand font-semibold px-2.5 py-1">
                  taller.demo
                </span>
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div className="rounded-xl blueprint-surface text-white p-4">
                  <p className="text-xs text-white/60">Ingresos</p>
                  <p className="text-2xl font-bold" style={{ fontFamily: "var(--font-display)" }}>$4,830.50</p>
                </div>
                <div className="rounded-xl border border-border p-4">
                  <p className="text-xs text-muted-foreground">Servicios</p>
                  <p className="text-2xl font-bold text-brand" style={{ fontFamily: "var(--font-display)" }}>37</p>
                </div>
              </div>
              <div className="space-y-2">
                {[
                  ["Cambio de aceite, Toyota Hilux", "Completado"],
                  ["Frenos delanteros, Kia Sportage", "En proceso"],
                  ["Cotización #218, Nissan Frontier", "Enviada"],
                ].map(([label, state]) => (
                  <div key={label} className="flex items-center justify-between rounded-lg bg-muted px-3 py-2 text-sm">
                    <span className="truncate">{label}</span>
                    <span className="text-xs font-semibold text-brand shrink-0 ml-3">{state}</span>
                  </div>
                ))}
              </div>
            </div>
          </motion.div>
        </div>
      </section>

      {/* ============ CARACTERÍSTICAS ============ */}
      <section id="caracteristicas" className="max-w-6xl mx-auto px-4 sm:px-6 py-20 sm:py-24">
        <motion.div {...fadeUp} className="max-w-2xl mb-12 space-y-3">
          <p className="text-sm font-semibold text-brand">Características</p>
          <h2 className="text-3xl sm:text-4xl font-bold">
            Todo lo que tu taller necesita, sin hojas de cálculo
          </h2>
          <p className="text-muted-foreground">
            Cada módulo está pensado para el flujo real de un taller: recibir el
            auto, cotizar, reparar, facturar y avisar al cliente.
          </p>
        </motion.div>

        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-6">
          {FEATURES.map(({ icon: Icon, title, text }, i) => (
            <motion.div
              key={title}
              {...fadeUp}
              transition={{ ...fadeUp.transition, delay: (i % 3) * 0.08 }}
              className="rounded-2xl border border-border bg-card p-6 space-y-3 hover:shadow-md hover:border-brand/30 transition"
            >
              <span className="w-11 h-11 rounded-xl bg-brand-muted grid place-items-center">
                <Icon size={20} className="text-brand" />
              </span>
              <h3 className="text-lg font-bold">{title}</h3>
              <p className="text-sm text-muted-foreground leading-relaxed">{text}</p>
            </motion.div>
          ))}
        </div>
      </section>

      {/* ============ PRECIOS ============ */}
      <section id="precios" className="bg-muted/50 border-y border-border">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 py-20 sm:py-24">
          <motion.div {...fadeUp} className="max-w-2xl mb-12 space-y-3">
            <p className="text-sm font-semibold text-brand">Precios</p>
            <h2 className="text-3xl sm:text-4xl font-bold">Planes simples, por taller</h2>
            <p className="text-muted-foreground">
              Precios mensuales en USD. Sin permanencia: puedes cambiar de plan
              o cancelar cuando quieras.
            </p>
          </motion.div>

          <div className="grid md:grid-cols-3 gap-6 items-stretch">
            {PLANS.map((plan, i) => (
              <motion.div
                key={plan.name}
                {...fadeUp}
                transition={{ ...fadeUp.transition, delay: i * 0.08 }}
                className={`rounded-2xl p-7 flex flex-col gap-5 ${
                  plan.highlighted
                    ? "blueprint-surface text-white shadow-xl relative overflow-hidden"
                    : "bg-card border border-border"
                }`}
              >
                {plan.highlighted && (
                  <>
                    <div className="absolute top-0 left-0 right-0 h-1 bg-signal" />
                    <span className="absolute top-4 right-4 text-xs font-bold bg-signal text-signal-foreground rounded-full px-2.5 py-1">
                      Recomendado
                    </span>
                  </>
                )}
                <div className="space-y-1">
                  <h3 className="text-xl font-bold" style={{ fontFamily: "var(--font-display)" }}>
                    {plan.name}
                  </h3>
                  <p className={`text-sm ${plan.highlighted ? "text-white/60" : "text-muted-foreground"}`}>
                    {plan.tagline}
                  </p>
                </div>
                <div className="flex items-baseline gap-1">
                  {plan.price ? (
                    <>
                      <span className="text-4xl font-bold tabular-nums" style={{ fontFamily: "var(--font-display)" }}>
                        ${plan.price}
                      </span>
                      <span className={`text-sm ${plan.highlighted ? "text-white/60" : "text-muted-foreground"}`}>
                        /mes
                      </span>
                    </>
                  ) : (
                    <span className="text-2xl font-bold" style={{ fontFamily: "var(--font-display)" }}>
                      A tu medida
                    </span>
                  )}
                </div>
                <ul className="space-y-2.5 flex-1">
                  {plan.features.map((f) => (
                    <li key={f} className="flex items-start gap-2.5 text-sm">
                      <Check size={16} className={`mt-0.5 shrink-0 ${plan.highlighted ? "text-signal" : "text-brand"}`} />
                      <span className={plan.highlighted ? "text-white/85" : ""}>{f}</span>
                    </li>
                  ))}
                </ul>
                <a
                  href="#contacto"
                  className={`inline-flex items-center justify-center gap-1.5 rounded-lg font-semibold px-4 py-2.5 transition ${
                    plan.highlighted
                      ? "bg-signal text-signal-foreground hover:brightness-105"
                      : "bg-brand text-brand-foreground hover:bg-brand/90"
                  }`}
                >
                  {plan.price ? "Contratar este plan" : "Conversemos"}
                  <ChevronRight size={16} />
                </a>
              </motion.div>
            ))}
          </div>

          {/* Nota de pago */}
          <motion.div
            {...fadeUp}
            className="mt-10 rounded-2xl border border-brand/20 bg-brand-muted/60 p-6 flex flex-col sm:flex-row gap-4 sm:items-center"
          >
            <span className="w-11 h-11 rounded-xl bg-brand grid place-items-center shrink-0">
              <Banknote size={20} className="text-brand-foreground" />
            </span>
            <div className="text-sm leading-relaxed">
              <p className="font-semibold text-foreground">¿Cómo se paga?</p>
              <p className="text-muted-foreground">
                El pago se realiza por <strong>transferencia bancaria</strong> y te
                enviamos el <strong>recibo directamente a tu correo</strong>. Para
                activar tu cuenta o renovar tu plan,{" "}
                <a href="#contacto" className="text-brand font-semibold hover:underline">
                  comunícate con nosotros
                </a>{" "}
                y te acompañamos en el proceso.
              </p>
            </div>
          </motion.div>
        </div>
      </section>

      {/* ============ CONTACTO ============ */}
      <section id="contacto" className="max-w-6xl mx-auto px-4 sm:px-6 py-20 sm:py-24">
        <div className="rounded-3xl blueprint-surface text-white relative overflow-hidden px-6 sm:px-12 py-14 text-center">
          <div className="absolute top-0 left-0 right-0 h-1.5 bg-signal" />
          <motion.div {...fadeUp} className="max-w-xl mx-auto space-y-5">
            <h2 className="text-3xl sm:text-4xl font-bold" style={{ fontFamily: "var(--font-display)" }}>
              ¿Listo para ordenar tu taller?
            </h2>
            <p className="text-white/70">
              Escríbenos y te creamos el acceso de tu taller. Nosotros lo dejamos
              configurado y te explicamos el proceso de pago por transferencia.
            </p>
            <div className="flex flex-wrap justify-center gap-3 pt-2">
              <a
                href={CONTACT_URL}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-2 rounded-lg bg-signal text-signal-foreground font-semibold px-6 py-3 hover:brightness-105 transition"
              >
                <Mail size={17} /> Contactar a Geshk
              </a>
              <Link
                to={panelUrl ?? "/login"}
                className="inline-flex items-center gap-2 rounded-lg border border-white/25 text-white font-semibold px-6 py-3 hover:bg-white/10 transition"
              >
                {panelUrl ? "Ir a mi panel" : "Ya tengo cuenta"}
              </Link>
            </div>
          </motion.div>
        </div>
      </section>

      {/* ============ FOOTER ============ */}
      <footer className="border-t border-border">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 py-8 flex flex-col sm:flex-row items-center justify-between gap-4">
          <div className="flex items-center gap-2.5">
            <img src="/autoClientLogo.png" alt="AutoClient" className="w-7 h-7 object-contain" />
            <Wordmark className="text-base text-brand" />
          </div>
          <div className="flex items-center gap-6 text-sm text-muted-foreground">
            <a href="#caracteristicas" className="hover:text-foreground transition-colors">Características</a>
            <a href="#precios" className="hover:text-foreground transition-colors">Precios</a>
            <a href={CONTACT_URL} target="_blank" rel="noreferrer" className="hover:text-foreground transition-colors">
              Contacto
            </a>
          </div>
          <p className="text-xs text-muted-foreground">
            © {new Date().getFullYear()} Powered by <strong>Geshk</strong>
          </p>
        </div>
      </footer>
    </div>
  );
}
