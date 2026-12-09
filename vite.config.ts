import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig({
  plugins: [react()],
  server: {
    host: '127.0.0.1',
    port: 5173,
    watch: {
      /* .shots 里是截图脚本用的 Chrome 用户目录，扩展自己写 HTML 会触发整页 reload。 */
      ignored: ['**/.shots/**', '**/dist/**'],
    },
  },
});
