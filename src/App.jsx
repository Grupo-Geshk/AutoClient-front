// src/App.jsx
import { useEffect, useMemo, useState } from "react";
import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";
import { ToastContainer } from "react-toastify";
import "react-toastify/dist/ReactToastify.css";
import { isAuthenticated } from "@/api/auth";
import { getSubdomainFromToken } from "@/utils/jwt";

import AppLayout from "@/Layouts/AppLayout";
import Invoices from "@/Pages/Invoices";
import Login from "@/pages/Login";
import Dashboard from "@/pages/Dashboard";
import Services from "@/pages/Services";
import ClientPage from "@/pages/ClientPage";
import Car from "@/pages/Car";
import WorkersPage from "@/pages/WorkersPage";
import Notifications from "@/Pages/Notifications";
import WorkshopProfile from "@/Pages/WorkshopProfile";
import Landing from "@/Pages/Landing";
import Quotes from "@/Pages/Quotes";
import PublicQuote from "@/Pages/PublicQuote";
import ClientDetail from "@/Pages/ClientDetail";
import VehicleDetail from "@/Pages/VehicleDetail";
import VehicleStats from "@/Pages/VehicleStats";

export default function App() {
  const [auth, setAuth] = useState(isAuthenticated());
  const subdomain = useMemo(() => getSubdomainFromToken(), []);

  useEffect(() => {
    const interval = setInterval(() => setAuth(isAuthenticated()), 1000);
    return () => clearInterval(interval);
  }, []);

  return (
    <BrowserRouter>
      <ToastContainer
        position="top-right"
        autoClose={5000}
        hideProgressBar={false}
        newestOnTop
        closeOnClick
        rtl={false}
        pauseOnFocusLoss
        draggable
        pauseOnHover
        theme="light"
      />
      <Routes>
        {/* Raíz: landing pública (se adapta si hay sesión) */}
        <Route path="/" element={<Landing />} />

        {/* Login: si ya hay sesión, directo al panel */}
        <Route
          path="/login"
          element={
            auth && subdomain ? (
              <Navigate to={`/${subdomain}/dashboard`} />
            ) : (
              <Login />
            )
          }
        />

        {/* Vista pública inmutable de cotización (link compartido, sin auth) */}
        <Route path="/cotizacion/:token" element={<PublicQuote />} />

        {/* Agrupación por subdominio con AppLayout */}
        <Route
          path="/:subdomain"
          element={auth ? <AppLayout /> : <Navigate to="/login" />}
        >
          <Route
            path="dashboard"
            element={<Dashboard />}
            handle={{ title: "Inicio" }}
          />
          <Route
            path="servicios"
            element={<Services />}
            handle={{ title: "Servicios" }}
          />
          <Route
            path="cotizaciones"
            element={<Quotes />}
            handle={{ title: "Cotizaciones" }}
          />
          <Route
            path="clientes"
            element={<ClientPage />}
            handle={{ title: "Clientes" }}
          />
          <Route
            path="clientes/:clientId"
            element={<ClientDetail />}
            handle={{ title: "Detalle de cliente" }}
          />
          <Route
            path="autos"
            element={<Car />}
            handle={{ title: "Autos" }}
          />
          <Route
            path="autos/estadisticas"
            element={<VehicleStats />}
            handle={{ title: "Estadísticas de autos" }}
          />
          <Route
            path="autos/:vehicleId"
            element={<VehicleDetail />}
            handle={{ title: "Detalle de vehículo" }}
          />
          <Route
            path="trabajadores"
            element={<WorkersPage />}
            handle={{ title: "Trabajadores" }}
          />
          <Route
            path="facturas"
            element={<Invoices />}
            handle={{ title: "Facturación" }}
          />
          <Route
            path="notificaciones"
            element={<Notifications  />}
            handle={{ title: "Notificaciones" }}
          />
          <Route
            path="configuracion"
            element={<WorkshopProfile />}
            handle={{ title: "Configuración" }}
          />
          {/* Cualquier otra de ese subdominio manda a dashboard */}
          <Route index element={<Navigate to="dashboard" />} />
          <Route path="*" element={<Navigate to="dashboard" />} />
        </Route>

        {/* Catch-all global */}
        <Route path="*" element={<Navigate to="/" />} />
      </Routes>
    </BrowserRouter>
  );
}
