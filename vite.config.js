import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import path from 'path';
import { fileURLToPath } from 'url';
import eslint from 'vite-plugin-eslint';


const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

export default defineConfig({
    base: '/',
    build: {
        chunkSizeWarningLimit: 1024,
    },
    resolve: {
        alias: {
            '@bastl-react': path.resolve(__dirname, './src/vendor/bastl-react'),
        },
    },
    plugins: [
        react(),
        eslint({
            overrideConfigFile: './eslint.config.js',
        }),
    ],
    
});
