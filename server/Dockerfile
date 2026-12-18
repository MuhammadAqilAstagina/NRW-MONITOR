FROM node:24-slim AS client-build
WORKDIR /build/client
COPY client/package*.json ./
RUN npm ci
COPY client/ ./
RUN npm run build

FROM node:24-slim
WORKDIR /app
RUN apt-get update -y && apt-get install -y --no-install-recommends openssl && rm -rf /var/lib/apt/lists/*
COPY server/package*.json ./
RUN npm ci
COPY server/ ./
COPY --from=client-build /build/client/dist ./public
RUN npx prisma generate
ENV CLIENT_DIST=/app/public
EXPOSE 3001
CMD ["npm", "start"]
