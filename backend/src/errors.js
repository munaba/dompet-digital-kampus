const { ZodError } = require('zod');

// Lempar ini dari route: throw new HttpError(409, 'Kursi sudah diambil')
class HttpError extends Error {
  constructor(status, message) {
    super(message);
    this.status = status;
  }
}

// Semua error dikirim dalam format yang sama: { error: "pesan" }
// supaya frontend cukup menampilkan data.error.
function errorHandler(err, req, res, next) {
  if (err instanceof ZodError) {
    const first = err.issues[0];
    return res.status(400).json({ error: `${first.path.join('.') || 'input'}: ${first.message}` });
  }
  if (err instanceof HttpError) {
    return res.status(err.status).json({ error: err.message });
  }
  if (err.type === 'entity.parse.failed') {
    return res.status(400).json({ error: 'Body bukan JSON yang valid' });
  }
  console.error(err);
  res.status(500).json({ error: 'Terjadi kesalahan di server' });
}

module.exports = { HttpError, errorHandler };
