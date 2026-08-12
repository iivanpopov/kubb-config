import { defineConfig, reactQueryPlugin } from '../src/index'

export default defineConfig({
  input: './example/openapi.yaml',
  output: { path: './example/generated', clean: true },
  baseURL: 'https://api.example.com',
  resolver: (name) => name.replaceAll(/api/gi, ''),
  client: 'fetch',
  plugins: [
    'zod',
    reactQueryPlugin({
      group: {
        type: 'tag',
      },
    }),
  ],
})
