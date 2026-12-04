const { HttpError } = require('./errors');

// Ambil header Idempotency-Key. Frontend membuat satu key (UUID) per "niat bayar",
// dan mengirim key yang SAMA kalau request diulang.
function readIdempotencyKey(req) {
  const key = req.get('Idempotency-Key');
  if (!key || key.length < 8 || key.length > 100) {
    throw new HttpError(400, 'Header Idempotency-Key wajib diisi (8-100 karakter)');
  }
  return key;
}

module.exports = { readIdempotencyKey };
