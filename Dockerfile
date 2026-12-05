FROM node:24-slim

WORKDIR /app
ENV NODE_ENV=production

COPY package.json package-lock.json ./
RUN npm ci --omit=dev && npm cache clean --force

COPY . .

# Cloud Run injects PORT (default 8080). Secrets are provided at runtime, never at build time.
ENV PORT=8080
EXPOSE 8080

USER node
CMD ["node", "server.js"]
