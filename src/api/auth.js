// src/api/auth.js
import api from "./axios"
import { isTokenExpired } from "@/utils/jwt"

// Equipo de confianza: tras el primer OTP, el back entrega un token que evita
// pedir el código en este navegador. Sobrevive al cerrar sesión a propósito.
const DEVICE_KEY = "deviceToken"

// Devuelve { token, ... } si el equipo es de confianza, o { needOtp, otpToken, email }
export const login = async ({ username, password }) => {
  const deviceToken = localStorage.getItem(DEVICE_KEY) || undefined
  const res = await api.post("/auth/login", { username, password, deviceToken })
  if (res.data?.token) localStorage.setItem("token", res.data.token)
  return res.data
}

export const verifyOtp = async ({ otpToken, code }) => {
  const res = await api.post("/auth/verify-otp", { otpToken, code })
  const { token, deviceToken } = res.data
  localStorage.setItem("token", token)
  if (deviceToken) localStorage.setItem(DEVICE_KEY, deviceToken)
  return res.data
}

export const getProfile = () => api.get("/auth/me")

// Cierra las demás sesiones; este equipo sigue dentro con el token nuevo
export const changePassword = async ({ currentPassword, newPassword }) => {
  const res = await api.post("/auth/change-password", { currentPassword, newPassword })
  localStorage.setItem("token", res.data.token)
  return res.data
}

// Invalida todos los tokens (incluido este) y los equipos de confianza
export const logoutAll = async () => {
  await api.post("/auth/logout-all")
  localStorage.removeItem(DEVICE_KEY)
  logout()
}
// Hay sesión solo si el token existe Y no venció. App.jsx reevalúa esto cada
// segundo, así que al pasar `exp` el guard de ruta manda al login por sí solo,
// incluso con la pestaña abierta sin tocar nada.
export const isAuthenticated = () => {
  const token = localStorage.getItem("token")
  return !!token && !isTokenExpired(token)
}
export const logout = () => {
  // Se conserva solo el token de equipo de confianza
  const device = localStorage.getItem(DEVICE_KEY)
  localStorage.clear()
  if (device) localStorage.setItem(DEVICE_KEY, device)
  window.location.href = "/"
}
