# Image backend: Node.js 20 + Express + Prisma
FROM node:20-alpine

# Prisma butuh OpenSSL
RUN apk add --no-cache openssl

WORKDIR /app

# Salin daftar dependency dulu supaya `npm ci` di-cache selama package*.json tidak berubah.
# Folder prisma ikut disalin karena `postinstall` menjalankan `prisma generate`.
COPY package*.json ./
COPY prisma ./prisma
RUN npm ci

# Salin kode yang dibutuhkan saat berjalan
COPY src ./src
COPY docs ./docs
COPY scripts ./scripts

EXPOSE 3000

# Saat container mulai: terapkan migration, isi data demo (aman diulang, pakai upsert), lalu jalankan API
CMD ["sh", "-c", "npx prisma migrate deploy && npm run db:seed && node src/server.js"]
