import { checkCors, withCors, withCorsHeaders } from "@fet/server"
import { createMinecraftEventEndpoint } from "@fet/minecraft/endpoints"
import logInfo from "@fet/loggers/logInfo"
import { getGameThumbnailEndpoint, getGamejamCategoriesEndpoint, getGamejamEndpoint, getGamejamGamesEndpoint, getGamejamsEndpoint, getMyCommentsEndpoint, getMyVotesEndpoint, updateGameThumbnailEndpoint, updateGamejamEndpoint, updateGamejamGamesEndpoint, updateMyCommentEndpoint, updateMyVotesEndpoint } from "@fet/games/endpoints"
import { withFrontendCacheInvalidation } from "@fet/frontend"
import { createUserSessionEndpoint, deleteUserSessionEndpoint, getUserAvatarEndpoint, getUserSessionEndpoint } from "@fet/auth/endpoints"
import { createLoginCodeEndpoint } from "@fet/auth/discordBot"
import { withAdmin, withAuth, withBot, withMinecraftServer } from "@fet/auth"

const server = Bun.serve({
  port: 3001,
  hostname: `0.0.0.0`,

  routes: {
    "/api/ping": Response.json({ message:`Pong` }),
    "/api/auth/sessions": {
      POST: withCors( createUserSessionEndpoint ),
    },
    "/api/auth/login-codes": {
      POST: withCors( withBot( createLoginCodeEndpoint ) ),
    },
    "/api/auth/sessions/@my": {
      GET: withCors( withAuth( getUserSessionEndpoint ) ),
      DELETE: withCors( deleteUserSessionEndpoint ),
    },
    "/api/minecraft/events": {
      POST: withCors( withMinecraftServer( createMinecraftEventEndpoint ) ),
    },
    "/api/users/:id/avatar": {
      GET: withCors( getUserAvatarEndpoint ),
    },
    "/api/gamejams": {
      GET: withCors( withAdmin( getGamejamsEndpoint ) ),
    },
    "/api/gamejams/:number": {
      GET: withCors( getGamejamEndpoint ),
      PUT: withCors( withAdmin( withFrontendCacheInvalidation( [ `gamejams` ], updateGamejamEndpoint ) ) ),
    },
    "/api/gamejams/:number/categories": {
      GET: withCors( getGamejamCategoriesEndpoint ),
    },
    "/api/gamejams/:number/games": {
      GET: withCors( getGamejamGamesEndpoint ),
      PUT: withCors( withAdmin( withFrontendCacheInvalidation( [ `gamejams` ], updateGamejamGamesEndpoint ) ) ),
    },
    "/api/gamejams/:number/games/:slug/thumbnail": {
      GET: withCors( getGameThumbnailEndpoint ),
      PUT: withCors( withAdmin( withFrontendCacheInvalidation( [ `gamejams` ], updateGameThumbnailEndpoint ) ) ),
    },
    "/api/gamejams/:number/votes/@my": {
      GET: withCors( withAuth( getMyVotesEndpoint ) ),
      PUT: withCors( withAuth( updateMyVotesEndpoint ) ),
    },
    "/api/gamejams/:number/comments/@my": {
      GET: withCors( withAuth( getMyCommentsEndpoint ) ),
      PUT: withCors( withAuth( updateMyCommentEndpoint ) ),
    },
  },

  fetch( req ) {
    if (req.method === `OPTIONS`) {
      const origin = checkCors( req )
      if (!origin) return new Response( null, { status:403 } )

      const res = new Response( null, { status:204 } )
      return origin === `SAME_ORIGIN` ? res : withCorsHeaders( origin, res )
    }

    return Response.json( { code:`NOT_FOUND` }, { status:404 } )
  },
})

logInfo( `Started on port ${server.port}` )
