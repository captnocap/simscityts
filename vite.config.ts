import { defineConfig } from 'vite';
import { resolve } from 'path';
import { generateCity } from './server/generator';

export default defineConfig({
  base: '/',
  root: './src',
  publicDir: './public',
  resolve: {
    alias: {
      '@': resolve(__dirname, 'src/scripts'),
    },
  },
  build: {
    outDir: '../dist',
    emptyOutDir: true,
  },
  server: {
    host: '127.0.0.1',
    port: 3000,
  },
  plugins: [
    {
      name: 'city-api',
      configureServer(server) {
        server.middlewares.use('/api/generate', (req, res) => {
          const url = new URL(req.url || '/', 'http://localhost');
          const size = parseInt(url.searchParams.get('size') || '48');

          const placements = generateCity(size);

          res.setHeader('Content-Type', 'application/json');
          res.end(JSON.stringify(placements));
        });
      },
    },
  ],
});
