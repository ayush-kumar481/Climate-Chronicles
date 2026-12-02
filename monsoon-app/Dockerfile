FROM node:20-bookworm-slim

WORKDIR /app
COPY monsoon-app/package.json monsoon-app/package-lock.json ./
RUN npm ci

COPY monsoon-app/ ./
ARG NEXT_PUBLIC_API_BASE_URL=http://localhost:5000
ENV NEXT_PUBLIC_API_BASE_URL=${NEXT_PUBLIC_API_BASE_URL}
ENV HOSTNAME=0.0.0.0

RUN npm run build
EXPOSE 3000
CMD ["npm", "run", "start", "--", "--hostname", "0.0.0.0"]
