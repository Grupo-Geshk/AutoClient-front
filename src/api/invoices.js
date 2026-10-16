// src/api/invoices.js
import api from "./axios";

// POST /invoices
export const createInvoice = (data) =>
  api.post("/invoices", data).then(r => r.data);

// POST /invoices/from-service/{serviceId}
export const createInvoiceFromService = (serviceId, data) =>
  api.post(`/invoices/from-service/${serviceId}`, data).then(r => r.data);

// GET /invoices?paymentType=contado|credito&search=
export const listInvoices = (params = {}) =>
  api.get("/invoices", { params }).then(r => r.data);

// GET /invoices/{id}
export const getInvoice = (id) =>
  api.get(`/invoices/${id}`).then(r => r.data);

// GET stream pdf (render del servidor; el front genera el PDF en el
// navegador con invoicePdfClient.js, esto queda como respaldo)
export const getInvoicePdf = (id) =>
  api.get(`/invoices/${id}/pdf`, { responseType: "blob" });
