# Multi-stage Dockerfile for Sidecar Architecture
# Main container: nginx (frontend)
# Sidecar containers: backend (Node.js) + Datadog serverless-init

# ============================================================
# Stage 1: Build the frontend
# ============================================================
FROM node:20-slim AS frontend-builder

# Accept build arguments for RUM configuration
ARG VITE_DD_RUM_APPLICATION_ID
ARG VITE_DD_RUM_CLIENT_TOKEN
ARG VITE_DD_SITE=datadoghq.com
ARG VITE_DD_SERVICE=datadog-cspm-report-generator
ARG VITE_DD_ENV=production
ARG VITE_DD_VERSION=1.0.1

# Set as environment variables for Vite build
ENV VITE_DD_RUM_APPLICATION_ID=$VITE_DD_RUM_APPLICATION_ID
ENV VITE_DD_RUM_CLIENT_TOKEN=$VITE_DD_RUM_CLIENT_TOKEN
ENV VITE_DD_SITE=$VITE_DD_SITE
ENV VITE_DD_SERVICE=$VITE_DD_SERVICE
ENV VITE_DD_ENV=$VITE_DD_ENV
ENV VITE_DD_VERSION=$VITE_DD_VERSION

WORKDIR /app

# Copy package files
COPY package*.json ./

# Install ALL dependencies (including dev dependencies for build)
RUN npm ci

# Copy source code
COPY . .

# Build the frontend application (Vite will use the ENV vars)
RUN npm run build

# ============================================================
# Stage 2: Nginx image for main container
# ============================================================
FROM nginx:alpine AS nginx-main

# Copy built frontend from builder stage
COPY --from=frontend-builder /app/dist /usr/share/nginx/html

# Copy nginx configuration for sidecar architecture
# Backend will be available at localhost:3002
COPY nginx.conf /etc/nginx/conf.d/default.conf

# Expose port 8080 (Cloud Run standard)
EXPOSE 8080

# Start nginx
CMD ["nginx", "-g", "daemon off;"]

# ============================================================
# Stage 3: Backend image for sidecar container
# ============================================================
FROM node:20-slim AS backend-sidecar

WORKDIR /app

# Copy package files for backend
COPY package*.json ./

# Install ONLY production dependencies
RUN npm ci --omit=dev

# Copy backend server files
COPY server/ ./server/

# Expose port 3002 (backend listens on localhost:3002)
EXPOSE 3002

# Set NODE_ENV to production
ENV NODE_ENV=production
ENV PORT=3002

# Health check
HEALTHCHECK --interval=30s --timeout=3s --start-period=5s --retries=3 \
  CMD node -e "require('http').get('http://localhost:3002/health', (r) => {process.exit(r.statusCode === 200 ? 0 : 1)})"

# Start the backend server
CMD ["node", "server/index.js"]

