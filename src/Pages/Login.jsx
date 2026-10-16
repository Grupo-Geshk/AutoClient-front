// src/pages/Login.jsx
import { useState } from "react";
import { login, verifyOtp } from "@/api/auth";
import { getSubdomainFromToken } from "@/utils/jwt";
import { Wrench, Users, FileText, ChevronRight, ArrowLeft, MailCheck } from "lucide-react";

const FEATURES = [
  { icon: Wrench, text: "Controla los servicios de tu taller en tiempo real" },
  { icon: Users, text: "Historial completo de clientes y sus vehículos" },
  { icon: FileText, text: "Facturación y reportes en un solo lugar" },
];

export default function Login() {
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState("");
  // ?expired=1 lo pone el interceptor de axios al cerrar la sesión vencida
  const expired = new URLSearchParams(window.location.search).has("expired");

  // Segundo paso: código enviado al correo del taller (solo en equipos nuevos)
  const [otp, setOtp] = useState(null); // { otpToken, email }
  const [code, setCode] = useState("");
  const [resent, setResent] = useState(false);

  const enter = () => {
    const subdomain = getSubdomainFromToken();
    if (!subdomain) throw new Error("No se pudo obtener subdominio");
    window.location.href = `/${subdomain}/dashboard`;
  };
  const messageOf = (err) =>
    err.response?.data?.message ||
    (err.response ? "Error al iniciar sesión" : "No hay conexión con el servidor. Inténtalo de nuevo.");

  const handleLogin = async (e) => {
    e?.preventDefault();
    setErrorMsg("");
    setLoading(true);
    try {
      const data = await login({ username, password });
      if (data?.needOtp) {
        setOtp({ otpToken: data.otpToken, email: data.email });
        setCode("");
        return true;
      }
      enter();
    } catch (err) {
      setErrorMsg(messageOf(err));
    } finally {
      setLoading(false);
    }
  };

  const handleVerify = async (e) => {
    e.preventDefault();
    setErrorMsg("");
    setLoading(true);
    try {
      await verifyOtp({ otpToken: otp.otpToken, code: code.trim() });
      enter();
    } catch (err) {
      setErrorMsg(messageOf(err));
    } finally {
      setLoading(false);
    }
  };

  const resend = async () => {
    if (!(await handleLogin())) return;
    setResent(true);
    setTimeout(() => setResent(false), 4000);
  };

  const backToPassword = () => {
    setOtp(null);
    setCode("");
    setErrorMsg("");
  };

  return (
    <div className="min-h-screen flex bg-background">
      {/* Panel de marca */}
      <div className="hidden lg:flex lg:w-1/2 blueprint-surface text-white flex-col justify-between p-12 relative overflow-hidden">
        {/* Franja ámbar decorativa */}
        <div className="absolute top-0 left-0 right-0 h-1.5 bg-signal" />

        <div className="flex items-center gap-3">
          <div className="w-12 h-12 rounded-xl bg-white/95 grid place-items-center shadow-lg">
            <img src="/autoClientLogo.png" alt="AutoClient" className="w-9 h-9 object-contain" />
          </div>
          <span
            className="font-extrabold text-2xl tracking-tight"
            style={{ fontFamily: "var(--font-display)" }}
          >
            Auto<span className="text-signal">client</span>
          </span>
        </div>

        <div className="max-w-md space-y-8">
          <h2
            className="text-4xl font-bold leading-tight"
            style={{ fontFamily: "var(--font-display)" }}
          >
            Tu taller, organizado
            <span className="text-signal"> de punta a punta.</span>
          </h2>
          <ul className="space-y-4">
            {FEATURES.map(({ icon: Icon, text }) => (
              <li key={text} className="flex items-center gap-3 text-white/80">
                <span className="w-9 h-9 rounded-lg bg-white/10 grid place-items-center shrink-0">
                  <Icon size={17} className="text-signal" />
                </span>
                <span className="text-sm">{text}</span>
              </li>
            ))}
          </ul>
        </div>

        <p className="text-xs text-white/40 tracking-wide">
          Powered by <strong className="text-white/70">Geshk</strong> · Gestión de talleres
        </p>
      </div>

      {/* Formulario */}
      <div className="flex-1 flex items-center justify-center px-4 py-12">
        <div className="w-full max-w-sm">
          {/* Logo en móvil */}
          <div className="lg:hidden flex flex-col items-center gap-3 mb-8">
            <div className="w-14 h-14 rounded-2xl bg-ink grid place-items-center shadow-md">
              <img src="/autoClientLogo.png" alt="AutoClient" className="w-9 h-9 object-contain" />
            </div>
            <span
              className="font-extrabold text-2xl tracking-tight text-brand"
              style={{ fontFamily: "var(--font-display)" }}
            >
              Auto<span className="text-signal">client</span>
            </span>
          </div>

          {otp ? (
            <form onSubmit={handleVerify} className="animate-enter space-y-5">
              <button
                type="button"
                onClick={backToPassword}
                className="inline-flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground"
              >
                <ArrowLeft size={15} /> Volver
              </button>

              <div className="space-y-1.5">
                <span className="grid h-11 w-11 place-items-center rounded-xl bg-brand-muted text-brand">
                  <MailCheck size={20} />
                </span>
                <h1 className="pt-2 text-3xl font-bold text-foreground">Revisa tu correo</h1>
                <p className="text-sm text-muted-foreground">
                  Te enviamos un código de 6 dígitos{otp.email ? <> a <strong className="text-foreground">{otp.email}</strong></> : ""}.
                  Solo se pide la primera vez en este equipo.
                </p>
              </div>

              {errorMsg && (
                <p role="alert" className="text-sm text-destructive bg-destructive/5 border border-destructive/30 rounded-lg px-3 py-2">
                  {errorMsg}
                </p>
              )}

              <div className="space-y-1.5">
                <label htmlFor="code" className="text-sm font-medium text-foreground">
                  Código
                </label>
                <input
                  id="code"
                  inputMode="numeric"
                  autoComplete="one-time-code"
                  autoFocus
                  maxLength={6}
                  placeholder="000000"
                  value={code}
                  onChange={(e) => setCode(e.target.value.replace(/\D/g, "").slice(0, 6))}
                  className="w-full p-3 rounded-lg border border-input bg-card text-center font-display text-2xl font-bold tracking-[0.4em] tabular-nums focus:ring-2 focus:ring-ring/40 focus:border-brand outline-none transition-shadow"
                />
              </div>

              <button
                type="submit"
                disabled={loading || code.length !== 6}
                className="w-full py-3 rounded-lg bg-brand text-brand-foreground font-semibold hover:bg-brand/90 active:scale-[0.99] transition disabled:opacity-60 inline-flex items-center justify-center gap-1.5"
              >
                {loading ? "Verificando..." : "Verificar y entrar"}
              </button>

              <p className="text-center text-sm text-muted-foreground" aria-live="polite">
                {resent ? (
                  "Te enviamos un código nuevo."
                ) : (
                  <>
                    ¿No te llegó? Revisa spam o{" "}
                    <button type="button" onClick={resend} disabled={loading} className="font-semibold text-brand hover:underline disabled:opacity-60">
                      envía otro código
                    </button>
                  </>
                )}
              </p>
            </form>
          ) : (
          <form onSubmit={handleLogin} className="space-y-5">
            <div className="space-y-1.5">
              <h1 className="text-3xl font-bold text-foreground">Inicia sesión</h1>
              <p className="text-sm text-muted-foreground">
                Ingresa tus credenciales para acceder al panel de tu taller.
              </p>
            </div>

            {/* Llegó redirigido por sesión vencida: explica el porqué en vez de
                dejarlo frente a un login que él no pidió. */}
            {expired && !errorMsg && (
              <p className="text-sm text-amber-700 bg-amber-50 border border-amber-200 rounded-lg px-3 py-2">
                Tu sesión expiró por inactividad. Vuelve a iniciar sesión para
                continuar.
              </p>
            )}

            {errorMsg && (
              <p className="text-sm text-destructive bg-destructive/5 border border-destructive/30 rounded-lg px-3 py-2">
                {errorMsg}
              </p>
            )}

            <div className="space-y-1.5">
              <label htmlFor="username" className="text-sm font-medium text-foreground">
                Usuario
              </label>
              <input
                id="username"
                type="text"
                placeholder="taller.ejemplo"
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                autoComplete="username"
                className="w-full p-3 rounded-lg border border-input bg-card focus:ring-2 focus:ring-ring/40 focus:border-brand outline-none transition-shadow"
              />
            </div>

            <div className="space-y-1.5">
              <label htmlFor="password" className="text-sm font-medium text-foreground">
                Contraseña
              </label>
              <input
                id="password"
                type="password"
                placeholder="••••••••"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                autoComplete="current-password"
                className="w-full p-3 rounded-lg border border-input bg-card focus:ring-2 focus:ring-ring/40 focus:border-brand outline-none transition-shadow"
              />
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full py-3 rounded-lg bg-brand text-brand-foreground font-semibold hover:bg-brand/90 active:scale-[0.99] transition disabled:opacity-60 inline-flex items-center justify-center gap-1.5"
            >
              {loading ? "Entrando..." : "Entrar"}
              {!loading && <ChevronRight size={16} />}
            </button>

            <div className="text-center">
              <a
                href="https://www.grupogeshk.com/contactus"
                target="_blank"
                rel="noreferrer"
                className="text-xs text-brand hover:underline"
              >
                ¿Problemas para iniciar sesión? Contáctanos
              </a>
            </div>

            <div className="lg:hidden flex items-center pt-2">
              <div className="flex-grow h-px bg-border" />
              <span className="mx-2 text-xs text-muted-foreground">
                Powered by <strong>Geshk</strong>
              </span>
              <div className="flex-grow h-px bg-border" />
            </div>
          </form>
          )}
        </div>
      </div>
    </div>
  );
}
