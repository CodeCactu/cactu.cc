import test, { describe } from "node:test"
import assert from "node:assert"
import { convertHexToRgb, measureLightness, mix, mixToRgb, liftToFloor } from "."

describe( `colours`, () => {
  test( `convertHexToRgb reads the channels`, () => assert.deepEqual( convertHexToRgb( `#ff8000` ), [ 255, 128, 0 ] ) )
  test( `mix moves one colour towards another`, () => assert.equal( mix( `#000000`, `#ffffff`, 0.5 ), `#808080` ) )
  test( `mixToRgb gives a CSS rgb()`, () => assert.equal( mixToRgb( `#000000`, `#ff0000`, 1 ), `rgb( 255, 0, 0 )` ) )
  test( `measureLightness runs from black to white`, () => assert.deepEqual( [ `#000000`, `#ffffff` ].map( measureLightness ).map( Math.round ), [ 0, 100 ] ) )
  test( `liftToFloor brightens a dark colour up to the floor`, () => assert.ok( measureLightness( liftToFloor( `#0a0814`, 15 ) ) >= 15 ) )
  test( `liftToFloor keeps a light enough colour`, () => assert.equal( liftToFloor( `#808080`, 15 ), `#808080` ) )
} )
