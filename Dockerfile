FROM node:22-alpine

WORKDIR /app

COPY . .

RUN npm ci

ENV DATABASE_URL=file:/app/data/grandpa.db
ENV NODE_ENV=production

# Optional sub-path, baked in at build time (see next.config.js).
ARG NEXT_PUBLIC_BASE_PATH=""
ENV NEXT_PUBLIC_BASE_PATH=${NEXT_PUBLIC_BASE_PATH}

RUN npm run build

# The standalone server serves neither of these on its own: copy the build's
# static assets and the public folder (logo, favicon) in beside it.
RUN cp -r .next/static .next/standalone/.next/ && cp -r public .next/standalone/public

RUN chmod +x entrypoint.sh

# Run as the unprivileged "node" user that ships with the base image. The data
# directory is created here so a fresh named volume inherits the right owner.
# If you bind-mount an existing host directory, make it writable by uid 1000.
RUN mkdir -p /app/data && chown -R node:node /app
USER node

EXPOSE 3847
ENV PORT=3847
ENV AUTH_SECURE_COOKIES=true

# Next's standalone server binds process.env.HOSTNAME, which Docker sets to the
# container ID — so without this it listens only on the container's own address
# and nothing on loopback can reach it, including the healthcheck below.
ENV HOSTNAME=0.0.0.0

HEALTHCHECK --interval=30s --timeout=5s --start-period=25s --retries=3 \
    CMD wget -qO- "http://127.0.0.1:3847${NEXT_PUBLIC_BASE_PATH}/api/health" >/dev/null 2>&1 || exit 1

# Applies migrations, then starts the server. JWT_SECRET must be supplied at
# runtime — the app refuses to sign tokens without it.
CMD ["./entrypoint.sh"]
