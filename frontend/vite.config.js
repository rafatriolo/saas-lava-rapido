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
        clientes: resolve(__dirname, 'clientes.html'),
        veiculos: resolve(__dirname, 'veiculos.html'),
        servicos: resolve(__dirname, 'servicos.html'),
        checklist: resolve(__dirname, 'checklist.html'),
        fluxo: resolve(__dirname, 'fluxo.html'),
        comandas: resolve(__dirname, 'comandas.html'),
        whatsapp: resolve(__dirname, 'whatsapp.html'),
        fidelidade: resolve(__dirname, 'fidelidade.html'),
        caixa: resolve(__dirname, 'caixa.html'),
        estoque: resolve(__dirname, 'estoque.html'),
        relatorios: resolve(__dirname, 'relatorios.html')
      }
    }
  },
  server: {
    port: 5173
  }
});
