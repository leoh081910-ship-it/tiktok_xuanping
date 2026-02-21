/**
 * POC测试：验证Plan C多榜单关联架构
 * 测试目标：验证标题匹配准确率和关联逻辑
 */

import { ExcelParser, type RawProductRow } from '../../src/lib/v4.0/ExcelParser';
import { MultiRankAggregator, type ParsedRankData, type RankedProduct } from '../../src/lib/v4.0/MultiRankAggregator';

/**
 * 创建模拟数据（用于POC测试）
 */
function createMockData(): {
  influencerData: ParsedRankData;
  videoData: ParsedRankData;
  liveData: ParsedRankData;
  cardData: ParsedRankData;
  newData: ParsedRankData;
  totalData: ParsedRankData;
} {
  // 总榜数据（主数据源）
  const totalData: ParsedRankData = {
    fileName: 'VM热门销售产品-总榜-7天.xlsx',
    rankType: 'total',
    dateRange: '7天',
    products: [
      {
        title: '奢华版手动卷笔刀 钛金属',
        rank: 10,
        salesVolume: 100000,
        gmv: 5000000,
        rating: 4.5,
        reviewCount: 500,
        imageUrl: 'https://example.com/image1.jpg',
        category: '文具',
        price: '100-200',
      },
      {
        title: '智能保温杯 不锈钢',
        rank: 25,
        salesVolume: 80000,
        gmv: 2000000,
        rating: 4.2,
        reviewCount: 300,
        imageUrl: 'https://example.com/image2.jpg',
        category: '杯具',
        price: '50-100',
      },
      {
        title: '无线蓝牙耳机 运动款',
        rank: 50,
        salesVolume: 60000,
        gmv: 3000000,
        rating: 4.8,
        reviewCount: 800,
        imageUrl: 'https://example.com/image3.jpg',
        category: '电子产品',
        price: '200-500',
      },
    ],
  };

  // 达人榜数据
  const influencerData: ParsedRankData = {
    fileName: 'VM热门销售产品-达人带货榜-7天.xlsx',
    rankType: 'influencer',
    dateRange: '7天',
    products: [
      {
        title: '奢华版手动卷笔刀 钛金属',
        rank: 15,
      },
      {
        title: '智能保温杯 不锈钢',
        rank: 30,
      },
      {
        title: '无线蓝牙耳机 运动款',
        rank: 8,
      },
    ],
  };

  // 视频榜数据
  const videoData: ParsedRankData = {
    fileName: 'VM热门销售产品-视频榜-7天.xlsx',
    rankType: 'video',
    dateRange: '7天',
    products: [
      {
        title: '奢华版手动卷笔刀 钛金属',
        rank: 8,
      },
      {
        title: '智能保温杯 不锈钢',
        rank: 20,
      },
    ],
  };

  // 直播榜数据
  const liveData: ParsedRankData = {
    fileName: 'VM热门销售产品-直播榜-7天.xlsx',
    rankType: 'live',
    dateRange: '7天',
    products: [
      {
        title: '奢华版手动卷笔刀 钛金属',
        rank: 25,
      },
      {
        title: '无线蓝牙耳机 运动款',
        rank: 5,
      },
    ],
  };

  // 商品卡榜数据
  const cardData: ParsedRankData = {
    fileName: 'VM热门销售产品-商品卡榜-7天.xlsx',
    rankType: 'card',
    dateRange: '7天',
    products: [
      {
        title: '奢华版手动卷笔刀 钛金属',
        rank: 20,
      },
    ],
  };

  // 新品榜数据
  const newData: ParsedRankData = {
    fileName: 'VM热门销售产品-新品榜-7天.xlsx',
    rankType: 'new',
    dateRange: '7天',
    products: [
      {
        title: '智能保温杯 不锈钢',
        rank: 50,
      },
    ],
  };

  return {
    influencerData,
    videoData,
    liveData,
    cardData,
    newData,
    totalData,
  };
}

/**
 * 测试标题标准化
 */
function testNormalizeTitle() {
  console.log('=== 测试标题标准化 ===');

  const testCases = [
    {
      input: '奢华版手动卷笔刀 钛金属',
      expected: '奢华版手动卷笔刀 钛金属',
    },
    {
      input: '奢华版手动卷笔刀  钛金属',
      expected: '奢华版手动卷笔刀 钛金属',
    },
    {
      input: '奢华版手动卷笔刀 钛金属！！！',
      expected: '奢华版手动卷笔刀 钛金属',
    },
    {
      input: 'LUXURY Manual Pencil Sharpener',
      expected: 'luxury manual pencil sharpener',
    },
  ];

  let passCount = 0;
  for (const testCase of testCases) {
    const result = MultiRankAggregator.normalizeTitle(testCase.input);
    const pass = result === testCase.expected;
    if (pass) passCount++;
    console.log(`${pass ? '✅' : '❌'} "${testCase.input}" → "${result}" ${pass ? '' : `(期望: "${testCase.expected}")`}`);
  }

  console.log(`通过率: ${passCount}/${testCases.length} (${(passCount / testCases.length * 100).toFixed(0)}%)\n`);
}

/**
 * 测试多榜单关联
 */
function testAggregateRankData() {
  console.log('=== 测试多榜单关联 ===');

  const mockData = createMockData();

  // 执行关联
  const aggregatedProducts = MultiRankAggregator.aggregateRankData(
    mockData.influencerData,
    mockData.videoData,
    mockData.liveData,
    mockData.cardData,
    mockData.newData,
    mockData.totalData
  );

  console.log(`\n总产品数: ${aggregatedProducts.length}\n`);

  // 打印每个产品的聚合结果
  for (const product of aggregatedProducts) {
    console.log(`产品: "${product.title}"`);
    console.log(`  总榜: #${product.totalRank} (${product.totalSales}件)`);
    console.log(`  达人榜: ${product.influencerRank ? `#${product.influencerRank}` : '未上榜'}`);
    console.log(`  视频榜: ${product.videoRank ? `#${product.videoRank}` : '未上榜'}`);
    console.log(`  直播榜: ${product.liveRank ? `#${product.liveRank}` : '未上榜'}`);
    console.log(`  商品卡榜: ${product.cardRank ? `#${product.cardRank}` : '未上榜'}`);
    console.log(`  新品榜: ${product.newRank ? `#${product.newRank}` : '未上榜'}`);
    console.log(`  最强渠道: ${product.channelPerformance.bestChannel} (${product.channelPerformance.bestScore.toFixed(0)}分)`);
    console.log(`  来源文件: ${product.sourceFiles.length}个`);
    console.log('');
  }
}

/**
 * 测试商机类型检测
 */
function testDetectOpportunityType() {
  console.log('=== 测试商机类型检测 ===');

  const mockData = createMockData();

  // 执行关联
  const aggregatedProducts = MultiRankAggregator.aggregateRankData(
    mockData.influencerData,
    mockData.videoData,
    mockData.liveData,
    mockData.cardData,
    mockData.newData,
    mockData.totalData
  );

  // 检测商机类型
  for (const product of aggregatedProducts) {
    const scores = {
      productId: product.title,
      totalScore: 75,
      socialBuzz: 80,
      priceArbitrage: 70,
      marketValidation: 75,
      visualTrendMatch: 60,
      videoEngagement: 60,
      priceCompetitiveness: 70,
      growthPotential: 65,
      reviewQuality: 80,
    };

    const opportunityType = MultiRankAggregator.detectOpportunityType(product, scores);
    const actionItems = MultiRankAggregator.generateActionItems(opportunityType, product, scores);

    console.log(`产品: "${product.title}"`);
    console.log(`  商机类型: ${opportunityType}`);
    console.log(`  行动建议:`);
    actionItems.forEach(action => console.log(`    - ${action}`));
    console.log('');
  }
}

/**
 * 运行所有POC测试
 */
export function runPOCTest() {
  console.log('\n========================================');
  console.log('  Plan C POC 测试');
  console.log('========================================\n');

  testNormalizeTitle();
  testAggregateRankData();
  testDetectOpportunityType();

  console.log('========================================');
  console.log('  POC 测试完成');
  console.log('========================================\n');
}

// 自动运行测试
runPOCTest();
