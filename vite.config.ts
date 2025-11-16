import path from 'path';
import { defineConfig, loadEnv } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig(({ mode }) => {
    const env = loadEnv(mode, '.', '');
    return {
      server: {
        port: 3000,
        host: '0.0.0.0',
      },
      plugins: [react()],
      define: {
        'process.env.API_KEY': JSON.stringify(env.GEMINI_API_KEY),
        'process.env.GEMINI_API_KEY': JSON.stringify(env.GEMINI_API_KEY),
        'process.env.DD_API_KEY': JSON.stringify(env.DD_API_KEY),
        'process.env.DD_APP_KEY': JSON.stringify(env.DD_APP_KEY)
      },
      envPrefix: ['VITE_', 'DD_'],
      resolve: {
        alias: {
          '@': path.resolve(__dirname, './src'),
          '@components': path.resolve(__dirname, './src/components'),
          '@config': path.resolve(__dirname, './src/config'),
          '@types': path.resolve(__dirname, './src/types'),
          '@services': path.resolve(__dirname, './src/services'),
          '@utils': path.resolve(__dirname, './src/utils'),
        }
      }
    };
});
