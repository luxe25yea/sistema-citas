# syntax=docker/dockerfile:1

# ---------- Etapa 1: compilar la SPA ----------
FROM node:22-alpine AS build
WORKDIR /app

# Copiamos primero los manifiestos para aprovechar la caché de capas
COPY package.json package-lock.json* ./
RUN npm ci || npm install --no-audit --no-fund

COPY . .
RUN npm run build

# ---------- Etapa 2: servir con nginx ----------
FROM nginx:1.27-alpine

COPY nginx.conf /etc/nginx/conf.d/default.conf
COPY --from=build /app/dist /usr/share/nginx/html

EXPOSE 80

HEALTHCHECK --interval=15s --timeout=3s --start-period=10s --retries=3 \
    CMD wget -q -O /dev/null http://127.0.0.1/ || exit 1

CMD ["nginx", "-g", "daemon off;"]
