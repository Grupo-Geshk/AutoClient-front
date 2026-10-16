// src/api/quotes.js
import api from "./axios";

// GET /quotes?status=pending|approved|rejected
export const listQuotes = (status) =>
  api
    .get("/quotes", { params: status ? { status } : {} })
    .then((r) => r.data);

// GET /quotes/{id}
export const getQuote = (id) => api.get(`/quotes/${id}`).then((r) => r.data);

// POST /quotes
export const createQuote = (data) =>
  api.post("/quotes", data).then((r) => r.data);

// PUT /quotes/{id} (solo pendientes)
export const updateQuote = (id, data) =>
  api.put(`/quotes/${id}`, data).then((r) => r.data);

// POST /quotes/{id}/approve — aprobación digital con un click
export const approveQuote = (id) =>
  api.post(`/quotes/${id}/approve`).then((r) => r.data);

// POST /quotes/{id}/reject
export const rejectQuote = (id) =>
  api.post(`/quotes/${id}/reject`).then((r) => r.data);

// DELETE /quotes/{id}
export const deleteQuote = (id) => api.delete(`/quotes/${id}`);

// GET /quotes/public/{token} — vista pública sin auth
export const getPublicQuote = (token) =>
  api.get(`/quotes/public/${token}`).then((r) => r.data);

// Link público compartible
export const getQuoteShareUrl = (shareToken) =>
  `${window.location.origin}/cotizacion/${shareToken}`;
