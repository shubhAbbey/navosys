# syntax=docker/dockerfile:1

FROM node:22-alpine AS builder
WORKDIR /app
RUN apk add --no-cache build-base gcc autoconf automake zlib-dev libpng-dev vips-dev git
COPY cms/package.json cms/package-lock.json* ./
RUN npm ci
COPY cms ./
ENV NODE_ENV=production
RUN npm run build

FROM node:22-alpine AS runner
WORKDIR /app
RUN apk add --no-cache vips wget
ENV NODE_ENV=production
ENV HOST=0.0.0.0
ENV PORT=1337

COPY --from=builder /app ./
RUN mkdir -p /app/public/uploads && chown -R node:node /app

USER node
EXPOSE 1337

HEALTHCHECK --interval=30s --timeout=5s --start-period=30s --retries=3 \
  CMD wget -qO- http://127.0.0.1:1337/_health >/dev/null || exit 1

CMD ["npm", "run", "start"]
