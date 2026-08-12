Just a config created to simplify configuration of code-generation with [kubb](https://kubb.dev).

> [!IMPORTANT]
> HIGHLY OPINIONATED!!!

## BEFORE

```ts
export default defineConfig({
  input: './openapi.yaml',
  output: {
    path: './generated/api',
    format: false,
    clean: true,
  },
  adapter: adapterOas(),
  plugins: [
    pluginTs({
      output: { path: './types.ts' },
      resolver: {
        name(name) {
          return (this.default?.name?.(name) ?? name).replace(/api/i, '')
        },
      },
    }),
    pluginFetch({
      baseURL: 'https://api.example.com',
      output: { path: './client.ts' },
      resolver: {
        name(name) {
          return (this.default?.name?.(name) ?? name).replace(/api/i, '')
        },
      },
    }),
    pluginReactQuery({
      baseURL: 'https://api.example.com',
      output: { path: './hooks', mode: 'directory' },
      resolver: {
        name(name) {
          return (this.default?.name?.(name) ?? name).replace(/api/i, '')
        },
      },
    }),
  ],
})
```

## AFTER

```ts
export default defineConfig({
  input: './openapi.yaml',
  baseURL: 'https://api.example.com',
  resolver: (name) => name.replace(/api/i, ''),
  plugins: ['react-query'],
})
```
