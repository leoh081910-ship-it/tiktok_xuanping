/**
 * TikTok选品系统 v3.1 - 简化API验证脚本
 *
 * 快速验证现有Edge Functions是否可用
 */

const EDGE_FUNCTIONS = [
  'collect-tiktok-data',
  'fastmoss-scraper',
  'google-trends',
  'triple-platform-fusion',
  'smart-api-router',
];

const PROJECT_ROOT = 'E:\\04-Claude\\Projects\\tiktok_xuanping';

console.log('========================================');
console.log('TikTok选品系统 v3.1 - API快速验证');
console.log('========================================');
console.log('');

let existingCount = 0;
let missingCount = 0;

const fs = require('fs');
const path = require('path');

for (const funcId of EDGE_FUNCTIONS) {
  const funcPath = path.join(PROJECT_ROOT, 'supabase', 'functions', funcId, 'index.ts');

  if (fs.existsSync(funcPath)) {
    existingCount++;
    console.log(`✅ ${funcId}`);
    console.log(`   路径: ${funcPath}`);

    // 读取文件大小
    const stats = fs.statSync(funcPath);
    console.log(`   大小: ${(stats.size / 1024).toFixed(1)} KB`);
    console.log('');
  } else {
    missingCount++;
    console.log(`❌ ${funcId} - 文件不存在`);
    console.log('');
  }
}

console.log('========================================');
console.log('验证总结:');
console.log('========================================');
console.log(`总API数: ${EDGE_FUNCTIONS.length}`);
console.log(`✅ 存在: ${existingCount}`);
console.log(`❌ 缺失: ${missingCount}`);
console.log('');

if (existingCount === EDGE_FUNCTIONS.length) {
  console.log('🎉 所有Edge Function文件都存在！');
  console.log('');
  console.log('下一步建议:');
  console.log('1. 部署Functions到Supabase');
  console.log('2. 测试实际API调用');
  console.log('3. 验证数据返回格式');
  console.log('4. 开始v3.1整合开发');
} else {
  console.log('⚠️ 有部分Edge Function文件缺失');
  console.log('');
  console.log('建议:');
  console.log('1. 检查项目结构');
  console.log('2. 从备份分支恢复缺失文件');
}

console.log('');
console.log('========================================');
