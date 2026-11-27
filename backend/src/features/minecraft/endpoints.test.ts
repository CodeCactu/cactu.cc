import test, { after, describe } from "node:test"
import assert from "node:assert"

type BotAnswer = { status: number }

const botAnswer:BotAnswer = { status:204 }
const botRequests:{ path: string, authorization: null | string, body: Record<string, unknown> }[] = []
const bot = Bun.serve({
  port: 0,
  async fetch( req ) {
    botRequests.push({ path:new URL( req.url ).pathname, authorization:req.headers.get( `authorization` ), body:await req.json() })
    return new Response( null, { status:botAnswer.status } )
  },
})

process.env.CACTU_BOT_ORIGIN = `http://localhost:${bot.port}`
process.env.CACTU_BOT_SECRET = `bot-secret-bot-secret-bot-secret-bot-secret`
process.env.CACTU_DISCORD_GUILD_ID = `315215466215899146`

const { createMinecraftEventEndpoint } = await import( `./endpoints` )

const player = {
  uuid: `069a79f4-44e9-4726-a5be-fca90e38aaf5`,
  name: `Notch`,
  skinUrl: `http://textures.minecraft.net/texture/292009a4925b58f02c77dadc3ecef07ea4c7472f64e0fdc32ce5522489362680`,
}

const EXAMPLE_DATA = {
  advancement: {
    key: `minecraft:story/mine_diamond`,
    title: { translate:`advancements.story.mine_diamond.title` },
    description: { translate:`advancements.story.mine_diamond.description` },
    frame: `task`,
  },
  death: {
    message: {
      translate: `death.attack.mob`,
      with: [
        { text:`Notch`, insertion:`Notch`, hoverEvent:{ action:`show_entity` }, clickEvent:{ action:`suggest_command` } },
        { translate:`entity.minecraft.zombie`, hoverEvent:{ action:`show_entity` } },
      ],
    },
    cause: `minecraft:mob_attack`,
    killer: { type:`minecraft:zombie`, player:null },
    world: `world`,
    location: { x:120, y:64, z:-340 },
  },
  join: { firstJoin:true },
  quit: {},
}

after( () => bot.stop() )

describe( `createMinecraftEventEndpoint`, () => {
  for (const [ type, data ] of Object.entries( EXAMPLE_DATA )) {
    test( `passes the example ${type} event to the bot`, async() => {
      const event = createEvent( type, data )
      const res = await sendEvent( event )

      assert.equal( res.status, 204 )
      assert.deepEqual( botRequests.at( -1 ), {
        path: `/api/${process.env.CACTU_DISCORD_GUILD_ID}/minecraft/events`,
        authorization: `Bearer ${process.env.CACTU_BOT_SECRET}`,
        body: event,
      } )
    } )
  }

  test( `passes a duplicate only once`, async() => {
    const event = createEvent( `join`, { firstJoin:false } )
    const botRequestCount = botRequests.length

    assert.equal( (await sendEvent( event )).status, 204 )
    assert.equal( (await sendEvent( event )).status, 204 )
    assert.equal( botRequests.length, botRequestCount + 1 )
  } )

  test( `accepts and drops an unknown type`, async() => {
    const botRequestCount = botRequests.length
    const res = await sendEvent( createEvent( `chat`, { message:`hi` } ) )

    assert.equal( res.status, 204 )
    assert.equal( botRequests.length, botRequestCount )
  } )

  test( `refuses a broken payload`, async() => {
    const botRequestCount = botRequests.length

    assert.equal( (await sendEvent( `not an event` )).status, 400 )
    assert.equal( (await sendEvent( createEvent( `join`, { firstJoin:`yes` } ) )).status, 400 )
    assert.equal( (await sendEvent({ ...createEvent( `quit`, {} ), id:`1` })).status, 400 )
    assert.equal( botRequests.length, botRequestCount )
  } )

  test( `asks for a retry while the bot fails, then delivers the retry`, async() => {
    const event = createEvent( `quit`, {} )

    botAnswer.status = 500
    assert.equal( (await sendEvent( event )).status, 502 )

    botAnswer.status = 204
    assert.equal( (await sendEvent( event )).status, 204 )
    assert.deepEqual( botRequests.at( -1 )?.body, event )
  } )

  test( `does not ask for a retry when the bot rejects the event`, async() => {
    botAnswer.status = 400
    const res = await sendEvent( createEvent( `join`, { firstJoin:true } ) )
    botAnswer.status = 204

    assert.equal( res.status, 204 )
  } )
} )

function createEvent( type:string, data:unknown ) {
  return { id:crypto.randomUUID(), type, occurredAt:`2026-11-16T18:42:07.123456Z`, player, data }
}

function sendEvent( body:unknown ) {
  const req = new Request( `http://localhost/api/v1/minecraft/events`, { method:`POST`, body:JSON.stringify( body ) } )
  return createMinecraftEventEndpoint({ req:req as Bun.BunRequest<`/api/v1/minecraft/events`>, server:bot })
}
