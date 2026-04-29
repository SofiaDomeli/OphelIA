FROM node:20.14.0-alpine
WORKDIR /app
RUN npm config set strict-ssl false
COPY package.json .
RUN npm install --legacy-peer-deps
COPY . .
CMD ["sh", "-c", "npm run migrate && npm run dev"]
