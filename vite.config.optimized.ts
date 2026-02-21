import { defineConfig } from 'vite';
import path from 'path';

// https://vitejs.dev/config/
export default defineConfig(({ mode }) => {
  const plugins = [];

  // ============================================
  // 修复：优化开发服务器配置
  // ============================================

  // 修复 host 配置（避免 :: 端口问题）
  const server = {
    host: '0.0.0.0',  // 使用 localhost 而非 "::"
    port: 8082,
    strictPort: true,
    hmr: true, // 启用 HMR 提高性能
    watch: {
      // 监听文件范围，减少不必要的重载
      ignored: ['**/*.spec.ts', '**/*.test.ts', '**/*.stories.ts', 'node_modules', 'dist']
    }
  };

  // ============================================
  // 构建优化：减少开发时的资源消耗
  // ============================================

  const build = {
    outDir: 'dist',
    sourcemap: true,
    minify: true,
    rollupOptions: {
      output: {
        // 移除 console.log 以减小输出
        manualChunks: true,
        // 只在构建时显示警告和错误
        assetFileNames: [`.js`, `.css`],
      }
    },
    rollupOptions: {
      // 延迟加载
    buildDelay: 1000,
      maxParallelFileOps: 2,
    },
  };

  // ============================================
  // 其他优化
  // ============================================

  const optimizeDeps = {
    // 排除不必要的依赖
    exclude: [
      '**/*.spec.ts',
      '**/*.test.ts',
      '**/*.stories.ts',
      'src/**/__tests__',
    ],
  };

  // ============================================
  // 导出配置
  // ============================================

  return {
    plugins,
    server,
    build,
    optimizeDeps,

    // 清晰的日志级别
    clearScreen: true,
    logLevel: 'warn',
  };
});
