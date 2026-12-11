FROM golang:1.27.1-trixie AS check
RUN apt-get update && apt-get install -y --no-install-recommends python3 && rm -rf /var/lib/apt/lists/*
WORKDIR /site
COPY . .
RUN scripts/check --publish /public

FROM caddy:2.11.9
COPY Caddyfile /etc/caddy/Caddyfile
COPY --from=check /public /srv
CMD ["caddy", "run", "--config", "/etc/caddy/Caddyfile", "--adapter", "caddyfile"]
