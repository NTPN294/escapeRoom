# --- Stap 1: Angular-app bouwen ---
FROM node:22-alpine AS build
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci
COPY . .
RUN npm run build

# --- Stap 2: serveren met nginx ---
FROM nginx:alpine
# nginx vult ${N8N_URL} in bij het opstarten (via /etc/nginx/templates)
COPY docker/default.conf.template /etc/nginx/templates/default.conf.template
COPY --from=build /app/dist/escaperoom/browser /usr/share/nginx/html
ENV N8N_URL=http://192.168.1.46:5678
EXPOSE 80
