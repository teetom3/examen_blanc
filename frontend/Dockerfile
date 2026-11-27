# --- Étape 1 : build de l'application React ---
FROM node:20-alpine AS build

WORKDIR /app
COPY package*.json ./
RUN npm ci

COPY . .
ARG REACT_APP_API_URL=/api
# Pas de script en ligne dans index.html : indispensable pour la Content-Security-Policy (script-src 'self')
ENV INLINE_RUNTIME_CHUNK=false
ENV REACT_APP_API_URL=$REACT_APP_API_URL
ENV GENERATE_SOURCEMAP=false
RUN npm run build

# --- Étape 2 : service des fichiers statiques avec Nginx ---
FROM nginx:1.27-alpine

COPY nginx.conf /etc/nginx/conf.d/default.conf
COPY --from=build /app/build /usr/share/nginx/html

EXPOSE 80
