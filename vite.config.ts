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
    port: 5173,  // 使用 Vite 默认端口
    strictPort: false,  // 如果端口被占用，自动尝试下一个
    hmr: true, // 启用 HMR 提高性能
    watch: {
      // 监听文件范围，减少不必要的重载
      ignored: ['**/*.spec.ts', '**/*.test.ts', '**/*.stories.ts', 'node_modules', 'dist']
    }
  };

  // ============================================
  // 路径别名配置（支持 @/ 路径）
  // ============================================

  const resolve = {
    alias: {
      '@': path.resolve(__dirname, './src'),
    },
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
        // 资源文件命名模式
        assetFileNames: 'assets/[name].[hash][extname]',
        chunkFileNames: 'assets/[name].[hash].js',
        entryFileNames: 'assets/[name].[hash].js',
      },
      // 延迟加载
      maxParallelFileOps: 2,
    },
  };

  // ============================================
  // 依赖优化配置
  // ============================================

  // 移除 optimizeDeps.exclude 配置，使用 Vite 默认行为
  // Vite 会自动处理测试文件和 Storybook 文件

  // ============================================
  // 导出配置
  // ============================================

  return {
    plugins,
    resolve,
    server,
    build,

    // 清晰的日志级别
    clearScreen: true,
    logLevel: 'warn',
  };
});
