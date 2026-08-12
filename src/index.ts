import type { AdapterOasOptions } from '@kubb/adapter-oas'
import type { UserConfig as KubbConfig } from 'kubb'
import type { Plugin as KubbPlugin } from 'kubb/kit'

import { adapterOas } from '@kubb/adapter-oas'
import { pluginAxios } from '@kubb/plugin-axios'
import { pluginFetch } from '@kubb/plugin-fetch'
import { pluginReactQuery } from '@kubb/plugin-react-query'
import { pluginTs } from '@kubb/plugin-ts'
import { pluginZod } from '@kubb/plugin-zod'
import { compact } from 'es-toolkit/array'
import { toMerged } from 'es-toolkit/object'
import { defineConfig as _defineConfig } from 'kubb'

type DistributiveOmit<T, K extends keyof any> = T extends any ? Omit<T, K> : never
type Optional<T, K extends keyof T> = Omit<T, K> & Partial<Pick<T, K>>

export type ReactQueryOptions = DistributiveOmit<
  NonNullable<Parameters<typeof pluginReactQuery>[0]>,
  'baseURL'
>
export type ZodOptions = DistributiveOmit<NonNullable<Parameters<typeof pluginZod>[0]>, 'baseURL'>

export type Plugin =
  | 'react-query'
  | 'zod'
  | { name: 'react-query'; options?: Optional<ReactQueryOptions, 'output'> }
  | { name: 'zod'; options?: Optional<ZodOptions, 'output'> }
  | KubbPlugin

export type AxiosOptions = DistributiveOmit<
  NonNullable<Parameters<typeof pluginAxios>[0]>,
  'baseURL'
>
export type FetchOptions = DistributiveOmit<
  NonNullable<Parameters<typeof pluginFetch>[0]>,
  'baseURL'
>

export type Client =
  | 'axios'
  | 'fetch'
  | { name: 'axios'; options?: AxiosOptions }
  | { name: 'fetch'; options?: FetchOptions }

export type UserConfig = Omit<KubbConfig, 'plugins'> & {
  baseURL?: string
  adapter?: AdapterOasOptions
  client?: Client
  resolver?: (name: string) => string
  plugins?: Plugin[]
}

function withResolver<T extends { resolver?: any }>(config: UserConfig, options: T): T {
  if (!config.resolver || options.resolver?.name) return options

  return toMerged(options, {
    resolver: {
      name(this: any, name: string) {
        return config.resolver!(this.default?.name?.(name) ?? name)
      },
    },
  })
}

function buildPlugin<T extends Record<string, any>>(
  factory: (options: T) => KubbPlugin,
  config: UserConfig,
  defaults: Partial<T>,
  options: Partial<T> | undefined,
): KubbPlugin {
  return factory(toMerged(defaults, withResolver(config, options ?? {})) as T)
}

function processClient(client: Client | undefined, config: UserConfig): KubbPlugin {
  const spec = typeof client === 'string' ? { name: client, options: undefined } : client
  const defaults = { baseURL: config.baseURL, output: { path: './client.ts' } }

  if (!spec || spec.name === 'fetch') {
    return buildPlugin(pluginFetch, config, defaults, spec?.options)
  }

  return buildPlugin(pluginAxios, config, defaults, spec.options)
}

function processPlugin(plugin: Plugin, config: UserConfig): KubbPlugin | undefined {
  const spec = typeof plugin === 'string' ? { name: plugin, options: undefined } : plugin

  if (!('name' in spec)) return undefined

  if (spec.name === 'react-query') {
    return buildPlugin(
      pluginReactQuery,
      config,
      { output: { path: './hooks', mode: 'directory' } },
      spec.options,
    )
  }

  if (spec.name === 'zod') {
    return buildPlugin(
      pluginZod,
      config,
      { output: { path: './zod.ts' }, inferred: true },
      spec.options,
    )
  }

  return plugin as KubbPlugin
}

export function defineConfig(
  config: UserConfig,
  overrides: Omit<KubbConfig, 'input' | 'output'> = {},
): ReturnType<typeof _defineConfig> {
  const plugins: KubbPlugin[] = compact([
    buildPlugin(pluginTs, config, { output: { path: './types.ts' } }, {}),
    processClient(config.client, config),
    ...(config.plugins ?? []).map((plugin) => processPlugin(plugin, config)),
  ])

  return _defineConfig(
    toMerged(
      {
        input: config.input,
        output: toMerged({ format: false, clean: true, path: './generated/api' }, config.output),
        plugins,
        adapter: adapterOas(config.adapter),
      } satisfies KubbConfig,
      overrides,
    ),
  )
}

export function reactQueryPlugin(options?: Optional<ReactQueryOptions, 'output'>) {
  return { name: 'react-query' as const, options }
}

export function zodPlugin(options?: Optional<ZodOptions, 'output'>) {
  return { name: 'zod' as const, options }
}

export function axiosClient(options?: AxiosOptions) {
  return { name: 'axios' as const, options }
}

export function fetchClient(options?: FetchOptions) {
  return { name: 'fetch' as const, options }
}
