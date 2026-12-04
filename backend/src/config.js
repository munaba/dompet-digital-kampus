require('dotenv').config();

if (!process.env.JWT_SECRET) {
  throw new Error('JWT_SECRET belum diisi. Salin backend/.env.example menjadi backend/.env');
}

module.exports = {
  port: Number(process.env.PORT) || 3000,
  jwtSecret: process.env.JWT_SECRET,
  corsOrigin: process.env.CORS_ORIGIN || 'http://localhost:5173',
};
