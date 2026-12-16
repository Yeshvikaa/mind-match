import path from 'path';
import { fileURLToPath } from 'url';
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const shimPath = path.resolve(__dirname, 'web-shims.js');

export default defineConfig({
  base: process.env.VITE_BASE || './',
  plugins: [react()],
  define: {
    __DEV__: JSON.stringify(process.env.NODE_ENV !== 'production'),
    global: 'globalThis',
    'process.env.VITE_API_URL': JSON.stringify(process.env.VITE_API_URL || ''),
  },
  resolve: {
    dedupe: ['react', 'react-dom'],
    alias: [
      { find: /^react-native$/, replacement: shimPath },
      { find: 'react-native/Libraries/Utilities/codegenNativeComponent', replacement: shimPath },
      { find: 'react-native/Libraries/Utilities/codegenNativeCommands', replacement: shimPath },
      { find: 'react-native/Libraries/ReactNative/AppContainer', replacement: shimPath },
    ],
    extensions: ['.web.tsx', '.web.ts', '.web.jsx', '.web.js', '.tsx', '.ts', '.jsx', '.js'],
  },
  optimizeDeps: {
    include: ['react', 'react-dom', 'react-dom/client', 'react-native-web'],
  },
  server: {
    port: 5173,
  },
});
