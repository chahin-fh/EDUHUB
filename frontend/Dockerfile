FROM node:20-alpine AS deps
WORKDIR /app
COPY package*.json ./
RUN npm ci

FROM node:20-alpine AS builder
WORKDIR /app
COPY --from=deps /app/node_modules ./node_modules
COPY . .
ENV NEXT_TELEMETRY_DISABLED=1
<<<<<<< HEAD
# Adresse de l'API vue par le navigateur, figée dans le bundle au build
ARG NEXT_PUBLIC_API_BASE=http://localhost:5000
ENV NEXT_PUBLIC_API_BASE=$NEXT_PUBLIC_API_BASE
=======
# Rewrites are saved at build time, so set the backend host here.
ENV NEXT_PUBLIC_API_BASE=http://backend:5000
>>>>>>> 132e59ce9d70e5fb5bf860e9bd01c706a3b0b972
RUN npm run build

FROM node:20-alpine AS runner
WORKDIR /app
ENV NODE_ENV=production
ENV NEXT_TELEMETRY_DISABLED=1

COPY --from=builder /app/public ./public
COPY --from=builder /app/.next ./.next
COPY --from=builder /app/node_modules ./node_modules
COPY --from=builder /app/package.json ./package.json

EXPOSE 3000
CMD ["npm", "run", "start"]
