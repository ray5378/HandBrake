FROM node:20-alpine AS builder

WORKDIR /app

RUN apk add --no-cache \
    handbrake-cli \
    ffmpeg \
    python3 \
    make \
    g++

COPY backend/package*.json ./backend/
COPY frontend/package*.json ./frontend/

WORKDIR /app/backend
RUN npm ci --only=production

WORKDIR /app/frontend
RUN npm ci

COPY frontend/vite.config.js ./
COPY frontend/tailwind.config.js ./
COPY frontend/src ./src
COPY frontend/index.html ./
COPY frontend/public ./public
COPY frontend/postcss.config.js ./

RUN npm run build

FROM node:20-alpine

WORKDIR /app

RUN apk add --no-cache \
    handbrake-cli \
    ffmpeg \
    dumb-init

COPY --from=builder /app/backend /app/backend
COPY --from=builder /app/frontend/dist /app/frontend/dist

ENV NODE_ENV=production
ENV PORT=3000

EXPOSE 3000

USER node

CMD ["dumb-init", "node", "/app/backend/server.js"]
