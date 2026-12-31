# pokechespin.pokebattler.com. The original site does not use this file.
#   docker build --platform linux/amd64 -t pokechespin:$(cat VERSION) .
#   docker run --rm -p 3000:3000 pokechespin:$(cat VERSION)
FROM node:24-alpine AS build
WORKDIR /build
COPY package.json package-lock.json ./
# No install scripts: nothing in the build needs one.
RUN npm ci --ignore-scripts --no-audit --no-fund
COPY . .
RUN npm run build:pokebattler

FROM node:24-alpine
WORKDIR /srv
ENV NODE_ENV=production NEXT_TELEMETRY_DISABLED=1 HOSTNAME=0.0.0.0 PORT=3000
# Nothing is installed or run as root here, so the package managers can go.
RUN rm -rf /usr/local/lib/node_modules/npm /usr/local/bin/npm /usr/local/bin/npx /opt/yarn* /usr/local/bin/yarn* /usr/local/bin/corepack /usr/local/lib/node_modules/corepack
COPY --from=build /build/.next/standalone ./
COPY --from=build /build/.next/static ./.next/static
COPY --from=build /build/public ./public
COPY LICENSE.md VERSION ./
USER node
EXPOSE 3000
CMD ["node", "server.js"]
