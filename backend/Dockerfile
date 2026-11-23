FROM oven/bun:1.4.4-alpine AS build

WORKDIR /app

COPY package.json bun.lock tsconfig.json ./

RUN bun install --frozen-lockfile

COPY app.ts ./
COPY src ./src
COPY tools/apiKeys.ts ./tools/

# Bundle the app with its dependencies; only sharp stays outside, as it loads native binaries
RUN bun build app.ts tools/apiKeys.ts --target=bun --minify --sourcemap=linked --external=sharp --outdir=release

WORKDIR /app/release

RUN echo '{}' > package.json \
  && bun add sharp@$(bun --print 'require( "../node_modules/sharp/package.json" ).version')



FROM oven/bun:1.4.4-alpine AS runtime

WORKDIR /usr/src/app

ENV NODE_ENV=production
ENV HOST=0.0.0.0

COPY --from=build /app/release ./

EXPOSE 3001

CMD [ "bun", "app.js" ]
