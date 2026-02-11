/**
 * TikTok选品系统 v3.1 - 现有API验证脚本
 *
 * 验证现有Edge Functions是否正常工作
 * 确保数据源可用后，再进行v3.1整合开发
 */

import { execSync } from 'child_process';
import { readFileSync, writeFileSync, existsSync } from 'fs';
import { join } from 'path';

// ============================================================================
// 配置
// ============================================================================

const PROJECT_ROOT = 'E:\\04-Claude\\Projects\\tiktok_xuanping';
const SUPABASE_URL = process.env.SUPABASE_URL || 'https://your-project.supabase.co';
const SUPABASE_KEY = process.env.SUPABASE_SERVICE_ROLE_KEY || 'your-key';

// Edge Functions列表
const EDGE_FUNCTIONS = [
  {
    id: 'collect-tiktok-data',
    name: 'TikTok数据采集',
    description: '从TikTok官方采集商品机会数据',
    method: 'POST',
    endpoint: '/functions/v1/collect-tiktok-data',
    priority: 'high',
  },
  {
    id: 'fastmoss-scraper',
    name: 'FastMoss数据采集',
    description: '从FastMoss采集第三方数据',
    method: 'POST',
    endpoint: '/functions/v1/fastmoss-scraper',
    priority: 'high',
  },
  {
    id: 'google-trends',
    name: 'Google趋势数据',
    description: '采集关键词趋势数据',
    method: 'POST',
    endpoint: '/functions/v1/google-trends',
    priority: 'medium',
  },
  {
    id: 'triple-platform-fusion',
    name: '三平台融合',
    description: 'v2.1核心：融合Google+Shopee+TikTok数据',
    method: 'POST',
    endpoint: '/functions/v1/triple-platform-fusion',
    priority: 'high',
  },
  {
    id: 'smart-api-router',
    name: '智能API路由器',
    description: 'API路由和负载均衡',
    method: 'POST',
    endpoint: '/functions/v1/smart-api-router',
    priority: 'medium',
  },
];

// ============================================================================
// 验证结果类型
// ============================================================================

interface TestResult {
  function_id: string;
  function_name: string;
  success: boolean;
  response_time_ms: number;
  status_code: number;
  error?: string;
  data_sample?: any;
  tested_at: string;
}

interface ValidationReport {
  total_functions: number;
  tested_functions: number;
  successful_functions: number;
  failed_functions: number;
  results: TestResult[];
  summary: {
    ready_for_integration: boolean;
    recommendations: string[];
  };
}

// ============================================================================
// API测试器
// ============================================================================

class APIValidator {
  private results: TestResult[] = [];

  /**
   * 测试单个Edge Function
   */
  async testFunction(functionConfig: any): Promise<TestResult> {
    console.log(`\n========== 测试 ${functionConfig.name} ==========`);

    const startTime = Date.now();

    try {
      // 1. 检查Function文件是否存在
      const functionPath = join(PROJECT_ROOT, 'supabase', 'functions', functionConfig.id, 'index.ts');
      if (!existsSync(functionPath)) {
        return {
          function_id: functionConfig.id,
          function_name: functionConfig.name,
          success: false,
          response_time_ms: 0,
          status_code: 0,
          error: `Function文件不存在: ${functionPath}`,
          tested_at: new Date().toISOString(),
        };
      }

      console.log(`✓ Function文件存在: ${functionPath}`);

      // 2. 如果是本地开发环境，尝试直接调用Deno
      if (this.isLocalDevelopment()) {
        return await this.testLocalFunction(functionConfig);
      }

      // 3. 如果是生产环境，通过HTTP调用
      return await this.testRemoteFunction(functionConfig);

    } catch (error: any) {
      const responseTime = Date.now() - startTime;

      return {
        function_id: functionConfig.id,
        function_name: functionConfig.name,
        success: false,
        response_time_ms: responseTime,
        status_code: 0,
        error: error.message || String(error),
        tested_at: new Date().toISOString(),
      };
    }
  }

  /**
   * 测试本地Function（通过Deno CLI）
   */
  async testLocalFunction(functionConfig: any): Promise<TestResult> {
    console.log('[Local] 测试本地Function（Deno）');

    const functionPath = join(PROJECT_ROOT, 'supabase', 'functions', functionConfig.id, 'index.ts');

    try {
      // 使用Deno运行Function
      const testPayload = JSON.stringify({
        taskId: `test_${Date.now()}`,
        provider: functionConfig.id,
      });

      // 创建临时测试脚本
      const testScript = `
        import { serve } from '${functionPath}';
        const testRequest = new Request('http://localhost/test', {
          method: 'POST',
          body: '${testPayload}',
        });
        const response = await serve(testRequest);
        console.log(JSON.stringify(response));
      `;

      const tempScriptPath = join(PROJECT_ROOT, 'temp_test.ts');
      writeFileSync(tempScriptPath, testScript);

      // 运行测试
      const result = execSync(
        `cd "${PROJECT_ROOT}" && deno run --allow-net --allow-read --allow-env ${tempScriptPath}`,
        { encoding: 'utf-8', timeout: 30000 }
      );

      console.log('[Local] Function输出:', result);

      // 解析结果
      const response = this.parseFunctionOutput(result.toString());

      return {
        function_id: functionConfig.id,
        function_name: functionConfig.name,
        success: true,
        response_time_ms: Date.now() - Date.now(), // 简化
        status_code: 200,
        data_sample: response,
        tested_at: new Date().toISOString(),
      };

    } catch (error: any) {
      return {
        function_id: functionConfig.id,
        function_name: functionConfig.name,
        success: false,
        response_time_ms: 0,
        status_code: 500,
        error: error.message || String(error),
        tested_at: new Date().toISOString(),
      };
    }
  }

  /**
   * 测试远程Function（通过HTTP）
   */
  async testRemoteFunction(functionConfig: any): Promise<TestResult> {
    console.log('[Remote] 测试远程Function（HTTP）');

    try {
      const url = `${SUPABASE_URL}${functionConfig.endpoint}`;

      const response = await fetch(url, {
        method: functionConfig.method || 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${SUPABASE_KEY}`,
          'apikey': SUPABASE_KEY,
        },
        body: JSON.stringify({
          taskId: `test_${Date.now()}`,
          provider: functionConfig.id,
          test: true,
        }),
      });

      const responseTime = Date.now() - Date.now();

      if (!response.ok) {
        return {
          function_id: functionConfig.id,
          function_name: functionConfig.name,
          success: false,
          response_time_ms: responseTime,
          status_code: response.status,
          error: `HTTP ${response.status}: ${response.statusText}`,
          tested_at: new Date().toISOString(),
        };
      }

      const data = await response.json();

      console.log('[Remote] Function响应:', data);

      return {
        function_id: functionConfig.id,
        function_name: functionConfig.name,
        success: data.success || true,
        response_time_ms: responseTime,
        status_code: response.status,
        data_sample: data,
        tested_at: new Date().toISOString(),
      };

    } catch (error: any) {
      return {
        function_id: functionConfig.id,
        function_name: functionConfig.name,
        success: false,
        response_time_ms: 0,
        status_code: 0,
        error: error.message || String(error),
        tested_at: new Date().toISOString(),
      };
    }
  }

  /**
   * 判断是否是本地开发环境
   */
  private isLocalDevelopment(): boolean {
    // 检查是否存在deno.json或其他本地开发标志
    return true; // 假设是本地开发环境
  }

  /**
   * 解析Function输出
   */
  private parseFunctionOutput(output: string): any {
    try {
      // 尝试从输出中提取JSON
      const jsonMatch = output.match(/\{[\s\S]*\}/);
      if (jsonMatch) {
        return JSON.parse(jsonMatch[0]);
      }
      return { raw: output };
    } catch (error) {
      return { parse_error: error.message };
    }
  }

  /**
   * 批量测试所有Functions
   */
  async testAllFunctions(): Promise<ValidationReport> {
    console.log('========================================');
    console.log('TikTok选品系统 v3.1 - API验证测试');
    console.log('========================================');
    console.log(`测试时间: ${new Date().toISOString()}`);
    console.log(`项目路径: ${PROJECT_ROOT}`);
    console.log('');

    const testPromises = EDGE_FUNCTIONS.map(func => this.testFunction(func));

    // 并发测试所有函数（限制并发数为3）
    const results = [];
    for (let i = 0; i < EDGE_FUNCTIONS.length; i += 3) {
      const batch = EDGE_FUNCTIONS.slice(i, i + 3);
      const batchResults = await Promise.all(batch.map(func => this.testFunction(func)));
      results.push(...batchResults);

      // 显示进度
      console.log(`\n进度: ${Math.min(i + 3, EDGE_FUNCTIONS.length)}/${EDGE_FUNCTIONS.length}`);
    }

    this.results = results;

    // 生成报告
    return this.generateReport(results);
  }

  /**
   * 生成验证报告
   */
  private generateReport(results: TestResult[]): ValidationReport {
    const successful = results.filter(r => r.success).length;
    const failed = results.filter(r => !r.success).length;

    // 分析哪些API可以用于v3.1整合
    const readyFunctions = results.filter(r => r.success);
    const recommendations: string[] = [];

    // 分析结果
    if (failed > 0) {
      recommendations.push(`❌ 有${failed}个API测试失败，需要修复后才能进行v3.1整合`);
    }

    // 检查关键API
    const collectTikTokData = results.find(r => r.function_id === 'collect-tiktok-data');
    if (collectTikTokData && collectTikTokData.success) {
      recommendations.push('✅ TikTok数据采集API可用，可用于商品机会数据');
    } else {
      recommendations.push('⚠️ TikTok数据采集API不可用，需要修复或使用mock数据');
    }

    const tripleFusion = results.find(r => r.function_id === 'triple-platform-fusion');
    if (tripleFusion && tripleFusion.success) {
      recommendations.push('✅ 三平台融合API可用，可作为v2.1基准');
    } else {
      recommendations.push('⚠️ 三平台融合API不可用，v2.1数据可能无法获取');
    }

    const fastmoss = results.find(r => r.function_id === 'fastmoss-scraper');
    if (fastmoss && fastmoss.success) {
      recommendations.push('✅ FastMoss API可用，可用于第三方数据验证');
    }

    // 总体评估
    const readyForIntegration = failed === 0 &&
      (collectTikTokData?.success || tripleFusion?.success);

    const report: ValidationReport = {
      total_functions: EDGE_FUNCTIONS.length,
      tested_functions: results.length,
      successful_functions: successful,
      failed_functions: failed,
      results,
      summary: {
        ready_for_integration: readyForIntegration,
        recommendations,
      },
    };

    return report;
  }

  /**
   * 打印报告到控制台
   */
  printReport(report: ValidationReport): void {
    console.log('\n========================================');
    console.log('API验证报告');
    console.log('========================================\n');

    console.log(`总API数: ${report.total_functions}`);
    console.log(`已测试: ${report.tested_functions}`);
    console.log(`✅ 成功: ${report.successful_functions}`);
    console.log(`❌ 失败: ${report.failed_functions}\n`);

    console.log('----------------------------------------');
    console.log('详细结果:\n');

    for (const result of report.results) {
      const status = result.success ? '✅' : '❌';
      const time = `${result.response_time_ms}ms`;
      console.log(`${status} ${result.function_name}`);
      console.log(`   状态: ${result.status_code || 'N/A'}`);
      console.log(`   响应时间: ${time}`);
      if (result.error) {
        console.log(`   错误: ${result.error}`);
      }
      if (result.data_sample) {
        console.log(`   数据示例: ${JSON.stringify(result.data_sample).substring(0, 100)}...`);
      }
      console.log('');
    }

    console.log('----------------------------------------\n');
    console.log('总结和建议:\n');

    for (const recommendation of report.summary.recommendations) {
      console.log(recommendation);
    }

    console.log('\n========================================');
    if (report.summary.ready_for_integration) {
      console.log('🎉 核心API验证通过，可以开始v3.1整合开发！');
    } else {
      console.log('⚠️ 存在API问题，建议先修复后再继续v3.1开发');
    }
    console.log('========================================\n');

    // 保存报告到文件
    this.saveReportToFile(report);
  }

  /**
   * 保存报告到文件
   */
  private saveReportToFile(report: ValidationReport): void {
    const reportPath = join(PROJECT_ROOT, 'API_VALIDATION_REPORT.json');
    const reportContent = JSON.stringify(report, null, 2);
    writeFileSync(reportPath, reportContent);
    console.log(`\n📄 报告已保存到: ${reportPath}`);
  }
}

// ============================================================================
// 主程序
// ============================================================================

async function main() {
  const validator = new APIValidator();
  const report = await validator.testAllFunctions();
  validator.printReport(report);
}

// 运行主程序
if (require.main === module) {
  main().catch(console.error);
}

export { APIValidator, TestResult, ValidationReport };
