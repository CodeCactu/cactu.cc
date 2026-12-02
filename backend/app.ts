import { checkCors, withCors, withCorsHeaders } from "@fet/server"
import { deleteScanEndpoint, getScanEndpoint, getScanImageEndpoint, getScansEndpoint, saveScanEndpoint, updateScanVisibilityEndpoint } from "@fet/minecraft/satellite/endpoints"
import { createMinecraftEventEndpoint } from "@fet/minecraft/endpoints"
import logInfo from "@fet/loggers/logInfo"
import { getGameThumbnailEndpoint, getGamejamCategoriesEndpoint, getGamejamEndpoint, getGamejamGamesEndpoint, getGamejamResultsEndpoint, getGamejamVotesEndpoint, getGamejamsEndpoint, getMyCommentsEndpoint, getMyVotesEndpoint, updateGameThumbnailEndpoint, updateGamejamEndpoint, updateGamejamGamesEndpoint, updateMyCommentEndpoint, updateMyVotesEndpoint } from "@fet/games/endpoints"
import { withFrontendCacheInvalidation } from "@fet/frontend"
import { syncPermissions } from "@fet/auth/permissions/roles"
import { createSessionEndpoint, deleteSessionEndpoint, getAccountAvatarEndpoint, getPermissionsEndpoint, getSessionEndpoint } from "@fet/auth/endpoints"
import { createLoginCodeEndpoint } from "@fet/auth/cactuDiscordBot"
import { Account } from "@fet/auth/account"
import { withAuth } from "@fet/auth"

syncPermissions()
Account.syncServices()
Account.syncAdmins()

const server = Bun.serve({
  port: 3001,
  hostname: `0.0.0.0`,

  routes: {
    "/api/ping": Response.json({ message:`Pong` }), // Unversioned: it checks the server, not an API version.
    "/api/v1/auth/sessions": {
      POST: withCors( createSessionEndpoint ),
    },
    "/api/v1/auth/login-codes": {
      POST: withCors( withAuth( `auth.loginCodes.create`, createLoginCodeEndpoint ) ),
    },
    "/api/v1/auth/sessions/@my": {
      GET: withCors( withAuth( getSessionEndpoint ) ),
      DELETE: withCors( deleteSessionEndpoint ),
    },
    "/api/v1/auth/permissions": {
      GET: withCors( withAuth( getPermissionsEndpoint ) ),
    },
    "/api/v1/minecraft/events": {
      POST: withCors( withAuth( `minecraft.events.create`, createMinecraftEventEndpoint ) ),
    },
    "/api/v1/minecraft/satellite/scans": {
      GET: withCors( withAuth( `satellite.scans.read`, getScansEndpoint ) ),
    },
    "/api/v1/minecraft/satellite/scans/:id": {
      GET: withCors( withAuth( `satellite.scans.read`, getScanEndpoint ) ),
      PUT: withCors( withAuth( `satellite.scans.write`, saveScanEndpoint ) ),
      PATCH: withCors( withAuth( `satellite.scans.manage`, updateScanVisibilityEndpoint ) ),
      DELETE: withCors( withAuth( `satellite.scans.manage`, deleteScanEndpoint ) ),
    },
    "/api/v1/minecraft/satellite/scans/:id/image.png": {
      GET: withCors( withAuth( `satellite.scans.read`, getScanImageEndpoint ) ),
    },
    "/api/v1/accounts/:id/avatar": {
      GET: withCors( getAccountAvatarEndpoint ),
    },
    "/api/v1/gamejams": {
      GET: withCors( withAuth( `gamejams.manage`, getGamejamsEndpoint ) ),
    },
    "/api/v1/gamejams/:number": {
      GET: withCors( getGamejamEndpoint ),
      PUT: withCors( withAuth( `gamejams.manage`, withFrontendCacheInvalidation( [ `gamejams` ], updateGamejamEndpoint ) ) ),
    },
    "/api/v1/gamejams/:number/categories": {
      GET: withCors( getGamejamCategoriesEndpoint ),
    },
    "/api/v1/gamejams/:number/games": {
      GET: withCors( getGamejamGamesEndpoint ),
      PUT: withCors( withAuth( `gamejams.manage`, withFrontendCacheInvalidation( [ `gamejams` ], updateGamejamGamesEndpoint ) ) ),
    },
    "/api/v1/gamejams/:number/games/:slug/thumbnail": {
      GET: withCors( getGameThumbnailEndpoint ),
      PUT: withCors( withAuth( `gamejams.manage`, withFrontendCacheInvalidation( [ `gamejams` ], updateGameThumbnailEndpoint ) ) ),
    },
    "/api/v1/gamejams/:number/votes": {
      GET: withCors( withAuth( `gamejams.manage`, getGamejamVotesEndpoint ) ),
    },
    "/api/v1/gamejams/:number/results": {
      GET: withCors( withAuth( `gamejams.manage`, getGamejamResultsEndpoint ) ),
    },
    "/api/v1/gamejams/:number/votes/@my": {
      GET: withCors( withAuth( `gamejams.vote`, getMyVotesEndpoint ) ),
      PUT: withCors( withAuth( `gamejams.vote`, updateMyVotesEndpoint ) ),
    },
    "/api/v1/gamejams/:number/comments/@my": {
      GET: withCors( withAuth( `gamejams.vote`, getMyCommentsEndpoint ) ),
      PUT: withCors( withAuth( `gamejams.vote`, updateMyCommentEndpoint ) ),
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
