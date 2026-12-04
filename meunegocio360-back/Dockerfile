# Imagem do microsserviço Núcleo: multi-stage, sem depender de arquivos fora desta pasta.

FROM node:24-alpine AS build
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci --omit=dev

FROM node:24-alpine
WORKDIR /app
ENV NODE_ENV=production
COPY --from=build /app/node_modules ./node_modules
COPY package.json knexfile.js ./
COPY db db
COPY src src
USER node
EXPOSE 8080
# Aplica as migrations pendentes e sobe a API na porta informada pelo Render (RNF-BE-31).
CMD ["sh", "-c", "node_modules/.bin/knex migrate:latest && exec node src/server.js"]
