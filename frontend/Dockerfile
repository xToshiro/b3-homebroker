# Stage 1: Build React SPA
FROM node:20-alpine AS build

WORKDIR /app

COPY package*.json ./
RUN npm install

COPY . .
RUN npm run build

# Stage 2: Serve React SPA using Nginx
FROM nginx:alpine

# Copy custom nginx configuration for SPA routing if needed
# (Using default nginx config which works fine for this dashboard layout)
COPY --from=build /app/dist /usr/share/nginx/html

EXPOSE 80

CMD ["nginx", "-g", "daemon off;"]
