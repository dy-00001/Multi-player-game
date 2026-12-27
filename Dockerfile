FROM node:22-alpine
WORKDIR /app
COPY package*.json ./
RUN npm ci --omit=dev
COPY server ./server
COPY public ./public
RUN mkdir -p data && chown node:node data
USER node
ENV PORT=3000 DB_FILE=/app/data/bigtable.db
EXPOSE 3000
# Mount a persistent volume at /app/data or the game log is lost on every deploy.
CMD ["node", "--disable-warning=ExperimentalWarning", "server/index.js"]
