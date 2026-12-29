# EnerDeFi DMS Worker Service
# BullMQ + TypeScript + Redis for async document processing

FROM node:18-alpine AS builder
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci
COPY . .
RUN npm run build

FROM node:18-alpine
WORKDIR /app
ENV NODE_ENV=production
ENV REDIS_URL=redis://redis:6379
EXPOSE 3001
COPY --from=builder /app/dist ./dist
COPY --from=builder /app/node_modules ./node_modules
COPY .env.example .env
CMD ["node", "dist/index.js"]