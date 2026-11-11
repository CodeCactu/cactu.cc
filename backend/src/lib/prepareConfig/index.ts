export type EnvVarKey = Uppercase<string>
export type EnvVarConfig = {
  rawValue: undefined | string
  description?: string
} & (
  {
    optional?: false
    parser?: (envValue:string) => unknown
  } | {
    optional: true
    parser?: (envValue:string) => unknown
  }
)

export type EnvVarsConfigs = Record<EnvVarKey, EnvVarConfig>

export type EnvObj<T extends EnvVarsConfigs = EnvVarsConfigs> = {
  [ Key in keyof T ]:T[Key] extends { parser: (envValue:string) => infer R }
    ? T[Key] extends { optional: true } ? undefined | R : R
    : T[Key] extends { optional: true } ? undefined | string : string
}

/** Reads the environment variables described by `envVarConfigs` into one object, parsing the set ones that have a parser */
export function prepareConfig<T extends EnvVarsConfigs>( envVarConfigs:T ) {
  type Key = Extract<keyof T, EnvVarKey>

  const envVars = {} as EnvObj<T>

  for (const envConfig of Object.entries( envVarConfigs )) {
    const [ varName, varConfig ] = envConfig as [ Key, EnvVarConfig ]
    const env = varConfig.rawValue

    envVars[ varName ] = (env !== undefined && varConfig.parser ? varConfig.parser( env ) : env) as typeof envVars[ Key ]
  }

  return [ envVars ] as const
}
