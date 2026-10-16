// src/utils/jwt.js
export const parseJwt = (token) => {
  try {
    const base64Payload = token.split('.')[1]
    const payload = atob(base64Payload)
    return JSON.parse(payload)
  } catch {
    return null
  }
}

// El backend valida `exp` con ValidateLifetime, pero el front nunca lo miraba:
// el token vencido seguía en localStorage y la app se creía con sesión.
export const isTokenExpired = (token) => {
  const payload = parseJwt(token)
  if (!payload) return true          // token ilegible = sesión inservible
  if (!payload.exp) return false     // sin exp no caduca; no inventamos vencimiento
  return payload.exp * 1000 <= Date.now()
}

export const getSubdomainFromToken = () => {
  const token = localStorage.getItem("token")
  if (!token) return null

  try {
    const payloadBase64 = token.split('.')[1]
    const decodedPayload = JSON.parse(atob(payloadBase64))
    return decodedPayload?.subdomain || null
  } catch (err) {
    console.error("Token inválido:", err)
    return null
  }
}

