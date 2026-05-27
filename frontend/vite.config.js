import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { fileURLToPath } from 'node:url';
import { dirname, resolve } from 'node:path';

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

export default defineConfig({
  plugins: [react()],
  build: {
    rollupOptions: {
      input: {
        main: resolve(__dirname, 'index.html'),
        atendimentos: resolve(__dirname, 'atendimentos.html'),
        clientes: resolve(__dirname, 'clientes.html')
      }
    }
  },
  server: {
    port: 5173
  }
});
