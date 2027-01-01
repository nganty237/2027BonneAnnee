FROM nginx/nginx-unprivileged:1.30.9-alpine

LABEL org.opencontainers.image.title="Vœux 2027" \
      org.opencontainers.image.description="Créateur de cartes de vœux photo"

COPY --chown=101:101 index.html /usr/share/nginx/html/index.html
COPY --chown=101:101 src/ /usr/share/nginx/html/src/
COPY --chown=101:101 assets/brand/mascotte-salut.png /usr/share/nginx/html/assets/brand/mascotte-salut.png
COPY nginx/default.conf /etc/nginx/conf.d/default.conf

EXPOSE 8080

HEALTHCHECK --interval=30s --timeout=3s --start-period=5s --retries=3 \
  CMD wget -q -O /dev/null http://127.0.0.1:8080/health || exit 1

USER 101:101
