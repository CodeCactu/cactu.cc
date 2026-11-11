/// <reference types="bun" />
import { describe, expectTypeOf, test } from "bun:test"
import type {
  FilterObject,
  FilterObjectByInclude,
  ObjectLeaves,
  ObjectLeavesValues,
  ObjectPaths,
  ObjectsDeepMerge,
  ObjectValueFromKeysChain,
  ObjectWithDefinedValues,
  RecursiveObject,
} from "./ObjectKeys"

/*
  Type tests: the assertions are checked by TypeScript, not at run time. `bun test --check` (or `bun run check`) fails on
  a wrong one; a plain `bun test` only runs them as empty tests
*/

type Callback = () => void
type Obj = { a: 1, b: `two`, next: { c: 3 }, otherNest: { c: Callback } }
type Dictionary = { title: string, account: { guest: string, login: string }, list: string[], optional?: { deep: string } }
type Tree = { name: string, child: Tree }

describe( `ObjectPaths`, () => {
  test( `lists every path, nested keys joined with dots`, () => {
    expectTypeOf<ObjectPaths<Obj>>().toEqualTypeOf<`a` | `b` | `next` | `otherNest` | `next.c` | `otherNest.c`>()
  } )

  test( `doesn't list the properties of a value matching the filter`, () => {
    expectTypeOf<ObjectPaths<Obj, { c: 3 }>>().toEqualTypeOf<`a` | `b` | `next` | `otherNest` | `otherNest.c`>()
  } )

  test( `takes arrays as single values and descends into optional objects`, () => {
    expectTypeOf<ObjectPaths<Dictionary>>().toEqualTypeOf<`title` | `account` | `account.guest` | `account.login` | `list` | `optional` | `optional.deep`>()
  } )
} )

describe( `ObjectLeaves`, () => {
  test( `lists the paths to values that aren't objects, functions included`, () => {
    expectTypeOf<ObjectLeaves<Obj>>().toEqualTypeOf<`a` | `b` | `next.c` | `otherNest.c`>()
  } )

  test( `leaves out the values matching the filter when asked`, () => {
    expectTypeOf<ObjectLeaves<Obj, number, true>>().toEqualTypeOf<`b` | `otherNest.c`>()
  } )

  test( `takes a value matching the filter as a leaf, even an object`, () => {
    expectTypeOf<ObjectLeaves<Obj, { c: 3 }>>().toEqualTypeOf<`a` | `b` | `next` | `otherNest.c`>()
  } )

  test( `lists a translation dictionary's text keys`, () => {
    expectTypeOf<ObjectLeaves<Dictionary>>().toEqualTypeOf<`title` | `account.guest` | `account.login` | `list` | `optional.deep`>()
  } )

  test( `stops at the depth limit on a self-referencing object`, () => {
    expectTypeOf<`child.child.name`>().toExtend<ObjectLeaves<Tree>>()
  } )
} )

describe( `ObjectLeavesValues`, () => {
  test( `flattens the object, every leaf under its path`, () => {
    expectTypeOf<ObjectLeavesValues<Obj>>().toEqualTypeOf<{ a: 1, b: `two`, "next.c": 3, "otherNest.c": Callback }>()
  } )

  test( `keeps a value matching the filter whole`, () => {
    expectTypeOf<ObjectLeavesValues<Obj, { c: 3 }>>().toEqualTypeOf<{ a: 1, b: `two`, next: { c: 3 }, "otherNest.c": Callback }>()
  } )
} )

describe( `ObjectWithDefinedValues`, () => {
  test( `turns the leaves that aren't one of the values into never`, () => {
    expectTypeOf<ObjectWithDefinedValues<Obj, number>>().toEqualTypeOf<{ a: 1, b: never, next: { c: 3 }, otherNest: { c: never } }>()
  } )

  test( `keeps the object when every leaf is one of the values`, () => {
    expectTypeOf<ObjectWithDefinedValues<Obj, number | string | Callback>>().toEqualTypeOf<Obj>()
  } )
} )

describe( `RecursiveObject`, () => {
  test( `accepts values nested at any depth`, () => {
    expectTypeOf<{ a: { b: { c: { d: { e: { f: { g: 1 } } } } } } }>().toExtend<RecursiveObject<number>>()
  } )

  test( `rejects values of another type`, () => {
    expectTypeOf<{ a: { b: `text` } }>().not.toExtend<RecursiveObject<number>>()
  } )
} )

describe( `ObjectValueFromKeysChain`, () => {
  test( `gives the value under a dotted path`, () => {
    expectTypeOf<ObjectValueFromKeysChain<Obj, `next.c`>>().toEqualTypeOf<3>()
    expectTypeOf<ObjectValueFromKeysChain<Dictionary, `account.login`>>().toEqualTypeOf<string>()
  } )

  test( `gives never for a path that isn't there`, () => {
    expectTypeOf<ObjectValueFromKeysChain<Obj, `next.d`>>().toBeNever()
  } )

  test( `finds a key with a dot in its name`, () => {
    expectTypeOf<ObjectValueFromKeysChain<{ "a.b": 1 }, `a.b`>>().toEqualTypeOf<1>()
  } )
} )

describe( `ObjectsDeepMerge`, () => {
  test( `merges objects under the same key, and lets the second's other values win`, () => {
    expectTypeOf<ObjectsDeepMerge<Obj, { otherNest: `otherNest`, d: 4 }>>().toEqualTypeOf<{ a: 1, b: `two`, next: { c: 3 }, otherNest: `otherNest`, d: 4 }>()
    expectTypeOf<ObjectsDeepMerge<Obj, { next: { e: 5 } }>>().toEqualTypeOf<{ a: 1, b: `two`, next: { c: 3, e: 5 }, otherNest: { c: Callback } }>()
  } )
} )

describe( `FilterObject`, () => {
  test( `keeps the properties whose values fit within the filter`, () => {
    expectTypeOf<FilterObject<Obj, number>>().toEqualTypeOf<{ a: 1 }>()
    expectTypeOf<FilterObject<{ a: number, b: string | number, c: string }, number>>().toEqualTypeOf<{ a: number }>()
  } )
} )

describe( `FilterObjectByInclude`, () => {
  test( `keeps the properties whose values can be the filter`, () => {
    expectTypeOf<FilterObjectByInclude<{ a: number, b: string | number, c: string }, number>>().toEqualTypeOf<{ a: number, b: string | number }>()
  } )
} )
