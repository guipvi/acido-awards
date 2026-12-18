FROM node:22-bookworm-slim AS build
WORKDIR /app
COPY package*.json ./
RUN npm ci
COPY . .
RUN npm run build

FROM node:22-bookworm-slim AS runtime
WORKDIR /app
ENV NODE_ENV=production
COPY package*.json ./
RUN npm ci --omit=dev && npm cache clean --force
COPY server ./server
COPY --from=build /app/web/dist ./web/dist
ENV PORT=3000
ENV DB_PATH=/app/data/acido.sqlite
ENV APP_TZ=America/Sao_Paulo
ENV EVENT_YEAR=2026
ENV ENABLE_MOCK=true
ENV AUTO_SEED_SCENARIO=etapa1
EXPOSE 3000
VOLUME ["/app/data"]
CMD ["node", "--disable-warning=ExperimentalWarning", "server/index.js"]
