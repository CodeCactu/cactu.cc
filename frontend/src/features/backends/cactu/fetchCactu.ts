import { clientConfig } from "@/config.client"

export type Init = Omit<RequestInit, `body`> & {
  body?: Record<string, unknown>
}

/** A request to the Cactu backend; an error response rejects with its status, instead of being read as data */
export default async function fetchCactu<T>( urn:string, { body, ...init }:Init = {} ) {
  const response = await fetch( clientConfig.BACKEND_ORIGIN + urn, { ...init, body:body && JSON.stringify( body ) } )
  if (!response.ok) throw new Error( `Cactu backend: ${init.method ?? `GET`} ${urn} failed with ${response.status}` )

  return response.json() as Promise<T>
}
