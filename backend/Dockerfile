FROM node:20-alpine

WORKDIR /app

# Update package index and install OpenSSL and curl for health checks
RUN apk update && apk add --no-cache openssl curl

# Copy package files
COPY package*.json ./

# Install all dependencies first (including dev dependencies for build)
RUN npm install

# Copy source code
COPY . .

# Generate Prisma client and build the application
RUN npx prisma generate && npm run build

# Remove dev dependencies for production
RUN npm install --only=production --ignore-scripts

# Expose port
EXPOSE 3000

# Health check
HEALTHCHECK --interval=30s --timeout=3s --start-period=5s --retries=3 \
  CMD curl -f http://localhost:3000/health || exit 1

# Start the application
CMD ["node", "dist/src/app.js"]