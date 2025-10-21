FROM node:18-alpine
WORKDIR /app
COPY package.json .
COPY tsconfig.json .
COPY src ./src
RUN mkdir -p tokens
RUN npm install
RUN npm run build
RUN rm -r -f ./src
ENV TZ="America/Guayaquil"
CMD ["node","dist/main.js"]