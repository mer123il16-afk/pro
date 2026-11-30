FROM node:20-slim
RUN apt-get update && apt-get install -y --no-install-recommends python3 python3-pip python3-venv ca-certificates \
 && rm -rf /var/lib/apt/lists/*
WORKDIR /app
COPY package.json worker.js server.mjs ./
ENV PORT=7860 DATA=/tmp/data.json PYROOT=/tmp/pybots
USER node
CMD ["node", "server.mjs"]
