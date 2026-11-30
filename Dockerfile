FROM node:20-slim
WORKDIR /app
COPY package.json worker.js server.mjs ./
ENV PORT=7860 DATA=/tmp/data.json
USER node
CMD ["node", "server.mjs"]
