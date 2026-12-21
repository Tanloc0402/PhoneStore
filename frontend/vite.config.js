import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig({
  plugins: [react()],
  server: { port: 5173, host: 'localhost' },
  build: {
    rolldownOptions: {
      output: {
        // Tach thu vien ra chunk rieng: trinh duyet cache lau dai, bundle ung dung nho hon.
        codeSplitting: {
          groups: [
            { name: 'react-vendor', test: /node_modules[\\/](react|react-dom|react-router|react-router-dom|scheduler|cookie|set-cookie-parser)[\\/]/ },
            { name: 'vendor', test: /node_modules[\\/](?!chart\.js|react-chartjs-2|@kurkle)/ },
          ],
        },
      },
    },
  },
});
