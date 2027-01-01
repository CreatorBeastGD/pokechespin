# From the root of the repository:
#   docker build -f multiplayer/server/Dockerfile -t pokechespin-rooms .
FROM node:22-alpine AS build
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci --ignore-scripts --no-audit --no-fund
COPY . .
RUN npm run multiplayer:build

# Everything is in one file: no node_modules here.
FROM node:22-alpine
ENV NODE_ENV=production PORT=8787
COPY --from=build /app/multiplayer/server/dist/main.js /app/main.js
USER node
EXPOSE 8787
HEALTHCHECK --interval=30s --timeout=3s CMD wget -qO- "http://127.0.0.1:$PORT/health" || exit 1
CMD ["node", "/app/main.js"]
