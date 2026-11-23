import { clientConfig } from "@/config.client"

export type Init = Omit<RequestInit, `body`> & {
  body?: Record<string, unknown>

  /** The server render the load is for: within it, the same GET is sent once and its answer shared */
  renderRequest?: Request
}

export type LoadOptions = Pick<Init, `renderRequest`>

const answersByRequest = new WeakMap<Request, Map<string, Promise<unknown>>>()

/** An error response of the Cactu backend */
export class CactuError extends Error {
  constructor( readonly status:number, message:string ) {
    super( message )
  }
}

/** A request to the Cactu backend; an error response rejects with a `CactuError`, instead of being read as data */
export default function fetchCactu<T>( urn:string, { renderRequest, ...init }:Init = {} ) {
  if (!renderRequest || (init.method ?? `GET`) !== `GET`) return sendToCactu<T>( urn, init )

  const answers = answersByRequest.get( renderRequest ) ?? new Map<string, Promise<unknown>>()
  const knownAnswer = answers.get( urn )
  if (knownAnswer) return knownAnswer as Promise<T>

  const answer = sendToCactu<T>( urn, init )
  answers.set( urn, answer )
  answersByRequest.set( renderRequest, answers )

  return answer
}

async function sendToCactu<T>( urn:string, { body, ...init }:Omit<Init, `renderRequest`> ) {
  const response = await fetch( clientConfig.BACKEND_ORIGIN + urn, { ...init, body:body && JSON.stringify( body ) } )
  if (!response.ok) throw new CactuError( response.status, `Cactu backend: ${init.method ?? `GET`} ${urn} failed with ${response.status}` )

  return response.status === 204 ? undefined as T : response.json() as Promise<T>
}
