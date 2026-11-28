# Cloud image (Railway and similar hosts). The PC setup in deploy/ does not use this file.
# Zero npm dependencies: Node 22 and the repo are all it needs.
FROM node:22-slim
WORKDIR /app
COPY . .
ENV JAKESDATA_DATA=/data \
    JAKESDATA_CONFIG=/app/deploy/cloud/config.json \
    JAKESDATA_BIND=127.0.0.1 \
    JAKESDATA_PORT=4800 \
    JAKESDATA_CONNECTOR_BIND=0.0.0.0
# The host gives the public port in $PORT. Only the sign-in gateway listens on it; the app itself
# stays on 127.0.0.1:4800 inside the container.
CMD ["sh", "-c", "JAKESDATA_CONNECTOR_PORT=${PORT:-8080} exec node server/index.js"]
