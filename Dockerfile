FROM node:24-bookworm-slim AS frontend
WORKDIR /build/frontend
COPY frontend/package*.json ./
RUN npm ci --include=dev --no-audit --no-fund
COPY frontend/ ./
ARG VITE_API_BASE_URL=/api/v1
ARG VITE_FORUM_EMAIL=
ARG VITE_FORUM_PHONE=
ARG VITE_FORUM_FACEBOOK=
ARG VITE_FORUM_INSTAGRAM=
ARG VITE_FORUM_LINKEDIN=
ENV VITE_API_BASE_URL=$VITE_API_BASE_URL VITE_FORUM_EMAIL=$VITE_FORUM_EMAIL VITE_FORUM_PHONE=$VITE_FORUM_PHONE VITE_FORUM_FACEBOOK=$VITE_FORUM_FACEBOOK VITE_FORUM_INSTAGRAM=$VITE_FORUM_INSTAGRAM VITE_FORUM_LINKEDIN=$VITE_FORUM_LINKEDIN
RUN npm run build

FROM node:24-bookworm-slim AS production
ENV NODE_ENV=production
WORKDIR /app/backend
COPY backend/package*.json ./
RUN npm ci --omit=dev --no-audit --no-fund && npm cache clean --force
COPY --chown=node:node backend/ ./
COPY --from=frontend --chown=node:node /build/frontend/dist /app/frontend/dist
# Retained only for explicitly opted-in local example seeds.
COPY --chown=node:node frontend/package.json /app/frontend/package.json
COPY --chown=node:node frontend/src/data /app/frontend/src/data
RUN mkdir -p /app/backend/uploads && chown -R node:node /app/backend/uploads
USER node
EXPOSE 5050
HEALTHCHECK --interval=30s --timeout=5s --start-period=15s CMD node -e "fetch('http://127.0.0.1:'+(process.env.PORT||5050)+'/health/ready').then(r=>process.exit(r.ok?0:1)).catch(()=>process.exit(1))"
CMD ["node", "server.js"]
