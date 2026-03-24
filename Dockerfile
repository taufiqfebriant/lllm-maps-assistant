FROM oven/bun:1-alpine

WORKDIR /app

COPY package.json ./
COPY bun.lock ./

RUN bun install --frozen-lockfile

COPY src/ ./src/

EXPOSE 3000

CMD ["bun", "run", "--watch", "src/index.ts"]
