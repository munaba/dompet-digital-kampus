# Image frontend: build React (Vite), lalu sajikan hasil build dengan `vite preview`
FROM node:20-bookworm-slim

WORKDIR /app

# Install dependency dulu supaya ter-cache selama package*.json tidak berubah
COPY package.json package-lock.json ./
RUN npm ci

COPY . .

# Alamat API ditanam ke file JS saat build. Yang memanggil API adalah browser di laptop,
# jadi tetap pakai localhost (bukan nama service docker).
ARG VITE_API_URL=http://localhost:3000/api
ENV VITE_API_URL=$VITE_API_URL
RUN npm run build

EXPOSE 5173

# --host 0.0.0.0 supaya bisa diakses dari luar container; port 5173 sama dengan CORS_ORIGIN backend
CMD ["npm", "run", "preview", "--", "--host", "0.0.0.0", "--port", "5173"]
