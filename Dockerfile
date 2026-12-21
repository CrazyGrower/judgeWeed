FROM node:22-bookworm-slim

# Chaîne de compilation de secours pour better-sqlite3 (binaire précompilé sinon).
RUN apt-get update && apt-get install -y --no-install-recommends python3 make g++ \
    && rm -rf /var/lib/apt/lists/*

WORKDIR /app
COPY package*.json ./
RUN npm ci --omit=dev
COPY . .

# Utilisateur non privilégié (uid 1000) : `data/` monté doit lui appartenir.
RUN mkdir -p /app/data && chown -R node:node /app
USER node

ENV PORT=3000
ENV DB_PATH=/app/data/judgeweed.db
EXPOSE 3000

HEALTHCHECK --interval=30s --timeout=3s --start-period=5s --retries=3 \
  CMD node -e "fetch('http://127.0.0.1:'+(process.env.PORT||3000)+'/api/health').then(r=>process.exit(r.ok?0:1)).catch(()=>process.exit(1))"

CMD ["node", "server.js"]
