import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// data JS群とconfig.jsはリポジトリルートに置いたまま相対パスで読み込む
const dataScripts = {
  name: 'data-scripts',
  transformIndexHtml(html) {
    const tags = ['config.js','numbering-data.js','odakyu-numbering-data.js','jr-numbering-data.js','jr-screens-data.js','extra-numbering-data.js','new-numbering-data.js','other-numbering-data-1.js','other-numbering-data-2.js','other-numbering-data-3.js','other-numbering-data-4.js','other-numbering-data-5.js','other-numbering-data-6.js','other-numbering-data-7.js','other-numbering-data-8.js','other-numbering-data-9.js','other-numbering-data-10.js','other-numbering-data-11.js','other-numbering-data-12.js','other-numbering-data-13.js','other-numbering-data-14.js','other-numbering-data-15.js','other-numbering-data-16.js','other-numbering-data-17.js','west-numbering-data-1.js','west-numbering-data-2.js','west-numbering-data-3.js','west-numbering-data-4.js','west-numbering-data-5.js','route-icon-data.js']
      .map((src) => ({ tag: 'script', attrs: { src: './' + src }, injectTo: 'head' }));
    return { html, tags };
  },
};

export default defineConfig({
  base: './',
  plugins: [react(), dataScripts],
  build: {
    outDir: '../',
    emptyOutDir: false,
    assetsDir: 'assets',
    chunkSizeWarningLimit: 1600,
  },
});
