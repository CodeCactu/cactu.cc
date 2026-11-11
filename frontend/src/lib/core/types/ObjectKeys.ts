/* eslint-disable @typescript-eslint/no-explicit-any */

/* UTILS */

type AnyFn = (...params:any[]) => any

/** The depth one level down (`Prev[3]` is 2), so a recursive type stops at its limit even on a self-referencing object */
type Prev = [ never, 0, 1, 2, 3, 4, 5, 6, 7, 8, 9 ]

/** A key that can stand in a dotted path */
type PathKey = string | number

/**
 * Whether a value is an object to descend into: not a function or an array, which count as single values. An optional
 * property's `undefined` doesn't count
 */
type IsBranch<Value> = Exclude<Value, undefined> extends AnyFn | readonly unknown[] ? false : Exclude<Value, undefined> extends object ? true : false

/* MAIN TYPES */

type Paths<T, Stop = never, Depth extends number = 8> =
  | [Depth] extends [never]
    ? never
    : { [Key in keyof T]-?:Key extends PathKey
      ? `${Key}` | (T[Key] extends Stop ? never : IsBranch<T[Key]> extends true ? `${Key}.${Paths<Exclude<T[Key], undefined>, Stop, Prev[Depth]>}` : never)
      : never
    }[keyof T]

type Leaves<T, Filter = never, IsFilterExcluded extends boolean = false, Depth extends number = 8> =
  | [Depth] extends [never]
    ? never
    : { [Key in keyof T]-?:Key extends PathKey
      ? T[Key] extends Filter
        ? IsFilterExcluded extends true ? never : `${Key}`
        : IsBranch<T[Key]> extends true ? `${Key}.${Leaves<Exclude<T[Key], undefined>, Filter, IsFilterExcluded, Prev[Depth]>}` : `${Key}`
      : never
    }[keyof T]

type LeavesValues<T, Filter = never> = { [Path in Leaves<T, Filter>]:ValueFromKeysChain<T, Path> }

type DefinedValues<T, Values, Depth extends number = 8> =
  | [Depth] extends [never]
    ? never
    : T extends Values
      ? T
      : IsBranch<T> extends true ? { [Key in keyof T]:DefinedValues<T[Key], Values, Prev[Depth]> } : never

type ValueFromKeysChain<T, KeysChain extends string> =
  | KeysChain extends keyof T
    ? T[KeysChain]
    : KeysChain extends `${infer Key}.${infer Rest}`
      ? Key extends keyof T ? ValueFromKeysChain<T[Key], Rest> : never
      : never

type PlainObject = { [key:string]: unknown }

type DeepMerge<T, U> =
  | [T, U] extends [PlainObject, PlainObject]
    ? { [Key in keyof T | keyof U]:Key extends keyof U ? (Key extends keyof T ? DeepMerge<T[Key], U[Key]> : U[Key]) : Key extends keyof T ? T[Key] : never }
    : U

/*
  The examples below use:
  type Obj = { a:1, b:"two", next:{ c:3 }, otherNest:{ c:() => void } }
*/

/**
 * Every path to a property of `TObj`, nested keys joined with dots
 *
 * @template TObj The object whose paths are listed
 * @template ValueFilter Values whose own properties are not listed: such a value ends its path
 *
 * @example
 * ```ts
 * ObjectPaths<Obj> // "a" | "b" | "next" | "otherNest" | "next.c" | "otherNest.c"
 * ObjectPaths<Obj, { c:3 }> // "a" | "b" | "next" | "otherNest" | "otherNest.c"
 * ```
 */
export type ObjectPaths<TObj, ValueFilter = never> = Paths<TObj, ValueFilter>

/**
 * Every path to a leaf of `TObj` (a value that is not an object, or a function), nested keys joined with dots
 *
 * @template TObj The object whose leaves are listed
 * @template ValueFilter Values treated as leaves, even objects
 * @template ExcludeFilter Whether the leaves matching `ValueFilter` are left out instead
 *
 * @example
 * ```ts
 * ObjectLeaves<Obj> // "a" | "b" | "next.c" | "otherNest.c"
 * ObjectLeaves<Obj, number, true> // "b" | "otherNest.c"
 * ```
 */
export type ObjectLeaves<TObj, ValueFilter = never, ExcludeFilter extends boolean = false> = Leaves<TObj, ValueFilter, ExcludeFilter>

/**
 * `TObj` flattened: every leaf under its dotted path
 *
 * @template TObj The object to flatten
 * @template ValueFilter Values kept whole, even objects
 *
 * @example
 * ```ts
 * ObjectLeavesValues<Obj> // { a:1, b:"two", "next.c":3, "otherNest.c":() => void }
 * ```
 */
export type ObjectLeavesValues<TObj, ValueFilter = never> = LeavesValues<TObj, ValueFilter>

/**
 * `TObj` with every leaf that is not one of `Values` turned into `never`
 *
 * @template TObj The object to check
 * @template Values The values a leaf may have
 *
 * @example
 * ```ts
 * ObjectWithDefinedValues<Obj, number> // { a:1, b:never, next:{ c:3 }, otherNest:{ c:never } }
 * ObjectWithDefinedValues<Obj, number | string | (() => void)> // Obj
 * ```
 */
export type ObjectWithDefinedValues<TObj, Values = string | number> = DefinedValues<TObj, Values>

/**
 * An object of `Value`s nested in objects of the same kind, at any depth
 *
 * @example
 * ```ts
 * RecursiveObject<number> // { [key:string]: number | { [key:string]: number | … } }
 * ```
 */
export type RecursiveObject<Value> = { [key:string]: Value | RecursiveObject<Value> }

/**
 * The value under the dotted path `KeysChain` in `TObj`
 *
 * @example
 * ```ts
 * ObjectValueFromKeysChain<Obj, "next.c"> // 3
 * ```
 */
export type ObjectValueFromKeysChain<TObj extends Record<string, any>, KeysChain extends string> = ValueFromKeysChain<TObj, KeysChain>

/**
 * `T` and `U` merged deeply: objects under the same key are merged, and any other value of `U` replaces `T`'s
 *
 * @example
 * ```ts
 * ObjectsDeepMerge<Obj, { otherNest:"otherNest", d:4 }> // { a:1, b:"two", next:{ c:3 }, otherNest:"otherNest", d:4 }
 * ```
 */
export type ObjectsDeepMerge<T, U> = DeepMerge<T, U>

/**
 * `T` with only the properties whose values are `U` (fit within it)
 *
 * @example
 * ```ts
 * FilterObject<Obj, number> // { a:1 }
 * FilterObject<{ a:number, b:string | number, c:string }, number> // { a:number }
 * ```
 */
export type FilterObject<T extends Record<string, unknown>, U> = { [Key in keyof T as T[Key] extends U ? Key : never]:T[Key] }

/**
 * `T` with only the properties whose values can be `U` (include it)
 *
 * @example
 * ```ts
 * FilterObjectByInclude<{ a:number, b:string | number, c:string }, number> // { a:number, b:string | number }
 * ```
 */
export type FilterObjectByInclude<T extends Record<string, unknown>, U> = { [Key in keyof T as U extends T[Key] ? Key : never]:T[Key] }
