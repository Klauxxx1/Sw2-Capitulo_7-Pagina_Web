# --- ETAPA 1: Compilación ---
FROM node:22-alpine AS builder

WORKDIR /app

# Copiar archivos de dependencias
COPY package*.json ./

# Instalar todas las dependencias
RUN npm install

# Copiar el resto del código del proyecto
COPY . .

# Argumentos de compilación opcionales (para variables de entorno de frontend en Vite)
ARG APP_URL
ARG VITE_EMAILJS_SERVICE_ID
ARG VITE_EMAILJS_TEMPLATE_ID
ARG VITE_EMAILJS_PUBLIC_KEY

# Establecer variables de entorno para el proceso de compilación
ENV APP_URL=$APP_URL
ENV VITE_EMAILJS_SERVICE_ID=$VITE_EMAILJS_SERVICE_ID
ENV VITE_EMAILJS_TEMPLATE_ID=$VITE_EMAILJS_TEMPLATE_ID
ENV VITE_EMAILJS_PUBLIC_KEY=$VITE_EMAILJS_PUBLIC_KEY

# Compilar el frontend y el backend
RUN npm run build

# --- ETAPA 2: Producción ---
FROM node:22-alpine AS runner

WORKDIR /app

# Copiar dependencias y configuraciones
COPY package*.json ./

# Instalar solo las dependencias de producción para optimizar espacio
RUN npm install --omit=dev

# Copiar los compilados (frontend estático y servidor backend empaquetado)
COPY --from=builder /app/dist ./dist

# Exponer el puerto del servidor express
EXPOSE 3000

# Variables de entorno por defecto en producción
ENV NODE_ENV=production
ENV PORT=3000

# Comando para iniciar la aplicación
CMD ["node", "dist/server.cjs"]
