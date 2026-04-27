FROM node:22-alpine

WORKDIR /app

# Copy package config
COPY package.json package-lock.json ./

# Install dependencies including Prisma
RUN npm ci

# Copy Prisma schema and generate client
COPY prisma ./prisma/
RUN npx prisma generate

# Copy source code
COPY . .

# Build TypeScript to JavaScript
RUN npm run build

# Expose the API port
EXPOSE 3001

# Start the Node.js API
CMD ["npm", "start"]
