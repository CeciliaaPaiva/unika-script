FROM node:20-alpine
RUN npm install -g pnpm@9

WORKDIR /app

COPY .npmrc pnpm-lock.yaml pnpm-workspace.yaml package.json ./
COPY packages/db/package.json ./packages/db/
COPY apps/script/package.json ./apps/script/

RUN pnpm install --frozen-lockfile

COPY tsconfig.base.json ./
COPY packages/db ./packages/db
COPY apps/script ./apps/script

# Generate Prisma Client and compile @unika/db so dist/index.js exists
RUN node_modules/.bin/prisma generate --schema=packages/db/prisma/schema.prisma
RUN cd packages/db && /app/node_modules/.bin/tsc

CMD ["node_modules/.bin/tsx", "apps/script/src/index.ts"]
