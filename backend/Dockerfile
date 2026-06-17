FROM node:20-alpine AS builder
WORKDIR /app
COPY package*.json ./
RUN ["npm", "ci"]

FROM node:20-alpine AS runner
WORKDIR /app

RUN addgroup -S appgroup && adduser -S appuser -G appgroup
USER appuser

COPY --from=builder /app/node_modules ./node_modules
COPY package*.json ./
COPY server.js ./

EXPOSE 3000
CMD ["npm", "start"]