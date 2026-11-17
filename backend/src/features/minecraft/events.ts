import z from "zod"

const playerScheme = z.object({
  uuid: z.uuid(),
  name: z.string(),
})

const eventFields = {
  id: z.uuid(),
  occurredAt: z.iso.datetime(),
  player: playerScheme.extend({
    skinUrl: z.url().nullable(),
  }),
}

export const minecraftEventEnvelopeScheme = z.object({
  id: z.uuid(),
  type: z.string(),
})

export const minecraftEventScheme = z.discriminatedUnion( `type`, [
  z.object({
    ...eventFields,
    type: z.literal( `advancement` ),
    data: z.object({
      key: z.string(),
      title: z.json(),
      description: z.json(),
      frame: z.enum([ `task`, `goal`, `challenge` ]),
    }),
  }),
  z.object({
    ...eventFields,
    type: z.literal( `death` ),
    data: z.object({
      message: z.json(),
      cause: z.string(),
      killer: z.object({
        type: z.string(),
        player: playerScheme.nullable(),
      }).nullable(),
      world: z.string(),
      location: z.object({
        x: z.int(),
        y: z.int(),
        z: z.int(),
      }),
    }),
  }),
  z.object({
    ...eventFields,
    type: z.literal( `join` ),
    data: z.object({
      firstJoin: z.boolean(),
    }),
  }),
  z.object({
    ...eventFields,
    type: z.literal( `quit` ),
    data: z.object({}),
  }),
] )

export type MinecraftEvent = z.infer<typeof minecraftEventScheme>

export const MINECRAFT_EVENT_TYPES:ReadonlySet<string> = new Set( minecraftEventScheme.options.map( option => option.shape.type.value ) )
