# Image backend: Node.js 20 + Express + Prisma
FROM node:20-bookworm-slim

# Prisma butuh OpenSSL, yang tidak ada di image "slim"
RUN apt-get update \
  && apt-get install -y --no-install-recommends openssl \
  && rm -rf /var/lib/apt/lists/*

WORKDIR /app

# Salin daftar dependency dulu supaya `npm ci` di-cache selama package*.json tidak berubah.
# Folder prisma ikut disalin karena `postinstall` menjalankan `prisma generate`.
COPY package.json package-lock.json ./
COPY prisma ./prisma
RUN npm ci

# Salin sisa kode
COPY . .

EXPOSE 3000

# Saat container mulai: terapkan migration, isi data demo (aman diulang, pakai upsert), lalu jalankan API
CMD ["sh", "-c", "npx prisma migrate deploy && npm run db:seed && npm start"]
