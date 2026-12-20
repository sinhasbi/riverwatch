FROM node:24.24.0-bookworm-slim AS base
WORKDIR /app

FROM base AS build-inputs
COPY package.json package-lock.json ./
RUN npm ci --no-audit --no-fund
COPY . .

FROM build-inputs AS node-build
RUN npm run build -- --preset node-server

FROM build-inputs AS vercel-build
RUN npm run build -- --preset vercel

FROM base AS vercel-runtime
ENV NODE_ENV=production HOST=0.0.0.0 PORT=3000
COPY --from=vercel-build /app/.vercel/output ./.vercel/output
COPY scripts/serve-vercel.mjs ./scripts/serve-vercel.mjs
USER node
EXPOSE 3000
CMD ["node", "scripts/serve-vercel.mjs"]

FROM base AS smoke
COPY scripts/check-live.mjs ./scripts/check-live.mjs
USER node

FROM base AS runtime
ENV NODE_ENV=production NITRO_HOST=0.0.0.0 NITRO_PORT=3000
COPY --from=node-build /app/.output ./.output
USER node
EXPOSE 3000
CMD ["node", ".output/server/index.mjs"]
