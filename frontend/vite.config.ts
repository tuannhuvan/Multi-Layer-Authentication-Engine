
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig({
  plugins: [react()],
  server: {
    host: '0.0.0.0',
    port: 8080,
    strictPort: true,
    proxy: {
      // Mock API hiện tại: giữ nguyên để không ảnh hưởng các chức năng demo.
      '/api': {
        target: 'http://127.0.0.1:18080',
        changeOrigin: true,
      },

      // FastAPI thật: chỉ dùng cho các chức năng đã tích hợp.
      '/auth-api': {
        target: 'http://127.0.0.1:8000',
        changeOrigin: true,
        rewrite: (path) => path.replace(/^\/auth-api/, ''),
      },
    },
  },
});
