FROM oven/bun:1.4.4-alpine AS build

WORKDIR /app

COPY package.json bun.lock ./

RUN bun install --frozen-lockfile

COPY . .

RUN bun run build

# Bundle the server with its dependencies; only sharp stays outside, as it loads native binaries
RUN bun build dist/server/entry.mjs --target=bun --splitting --minify --sourcemap=linked --external=sharp --outdir=release/server \
  && cp -r dist/client release/client

WORKDIR /app/release

RUN echo '{}' > package.json \
  && bun add sharp@$(bun --print 'require( "../node_modules/sharp/package.json" ).version')



FROM oven/bun:1.4.4-alpine AS runtime

WORKDIR /app

ENV NODE_ENV=production
ENV HOST=0.0.0.0
ENV PORT=3000

COPY --from=build /app/release ./

USER bun

EXPOSE 3000

CMD [ "bun", "server/entry.js" ]
