FROM node:20-alpine

RUN apk add --no-cache openssl

WORKDIR /app

COPY package*.json ./
COPY prisma ./prisma
RUN npm ci

COPY src ./src
COPY docs ./docs
COPY scripts ./scripts

EXPOSE 3000

CMD ["sh", "-c", "npx prisma migrate deploy && npm run db:seed && node src/server.js"]
