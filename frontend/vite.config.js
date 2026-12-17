import { defineConfig } from 'vite'
export default defineConfig(({ mode }) => ({
  plugins:
    mode === 'localapp'
      ? [
          {
            name: 'local-workspace',
            transformIndexHtml: {
              order: 'pre',
              handler: (html) => html.replace('/src/main.jsx', '/src/preview.jsx'),
            },
          },
        ]
      : [],
  build: {
    rollupOptions: {
      output: {
        manualChunks(id) {
          if (/node_modules\/(react|react-dom|scheduler)\//.test(id)) return 'react-runtime'
        },
      },
    },
  },
  server: { proxy: { '/api': 'http://127.0.0.1:8080' } },
  preview: { proxy: { '/api': 'http://127.0.0.1:8080' } },
}))
