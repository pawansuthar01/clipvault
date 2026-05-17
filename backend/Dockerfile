FROM node:18-alpine

WORKDIR /app

# Install system dependencies
RUN apk add --no-cache ffmpeg python3 py3-pip && \
    pip install yt-dlp

# Copy package files
COPY package*.json ./

# Install dependencies
RUN npm ci --only=production

# Copy built code (or source for ts-node)
COPY . .

# Build TypeScript
RUN npm run build

# Expose port
EXPOSE 5000

# Start server
CMD ["node", "dist/server.js"]
