function safeFloat(v) {
  if (v === undefined || v === null || v === '') return null;
  const n = Number.parseFloat(v);
  return Number.isNaN(n) ? null : n;
}

function safeInt(v) {
  if (v === undefined || v === null || v === '') return null;
  const n = Number.parseInt(v, 10);
  return Number.isNaN(n) ? null : n;
}

function apiResponse(res, { success = true, data = null, message = null, error = null, status = 200, meta = null } = {}) {
  const payload = { success };
  if (data !== null) payload.data = data;
  if (message !== null) payload.message = message;
  if (error !== null) payload.error = error;
  if (meta !== null) payload.meta = meta;
  return res.status(status).json(payload);
}

module.exports = { safeFloat, safeInt, apiResponse };
