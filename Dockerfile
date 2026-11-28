FROM node:22-alpine
WORKDIR /app
COPY --chown=node:node prototype ./prototype
COPY --chown=node:node preview ./preview
USER node
ENV PORT=8080
CMD ["node", "preview/server.mjs"]
