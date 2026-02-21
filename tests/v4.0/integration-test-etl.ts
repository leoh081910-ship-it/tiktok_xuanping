/**
 * 集成测试：验证DataCleaningEngine + ScoringEngine + MultiRankAggregator
 * 测试完整的ETL流程
 */

import { ExcelParser, type RawProductRow } from '../../src/lib/v4.0/ExcelParser';
import { DataCleaningEngine } from '../../src/lib/v4.0/DataCleaningEngine';
import { MultiRankAggregator, type ParsedRankData, type RankedProduct } from '../../src/lib/v4.0/MultiRankAggregator';
import { ScoringEngine } from '../../src/lib/v4.0/ScoringEngine';

/**
 * 创建模拟原始数据（RawProductRow[]）
 */
function createMockRawData(): {
  influencerRows: RawProductRow[];
  videoRows: RawProductRow[];
  liveRows: RawProductRow[];
  cardRows: RawProductRow[];
  newRows: RawProductRow[];
  totalRows: RawProductRow[];
} {
  // 总榜原始数据
  const totalRows: RawProductRow[] = [
    {
      Product_ID: 'P001',
      Title: '奢华版手动卷笔刀 钛金属',
      Category: '文具',
      Price: '100-200',
      Currency: 'VND',
      Sales_Volume: '10万',
      GMV: '500万',
      Rank: '10',
      Rating: '4.5',
      Review_Count: '500',
      Image_URL: 'https://example.com/image1.jpg',
      Video_Link_1: 'https://tiktok.com/@user/video/1',
      Video_Link_2: 'https://tiktok.com/@user/video/2',
    },
    {
      Product_ID: 'P002',
      Title: '智能保温杯 不锈钢',
      Category: '杯具',
      Price: '50-100',
      Currency: 'VND',
      Sales_Volume: '8万',
      GMV: '200万',
      Rank: '25',
      Rating: '4.2',
      Review_Count: '300',
      Image_URL: 'https://example.com/image2.jpg',
    },
    {
      Product_ID: 'P003',
      Title: '无线蓝牙耳机 运动款',
      Category: '电子产品',
      Price: '200-500',
      Currency: 'VND',
      Sales_Volume: '6万',
      GMV: '300万',
      Rank: '50',
      Rating: '4.8',
      Review_Count: '800',
      Image_URL: 'https://example.com/image3.jpg',
      Video_Link_1: 'https://tiktok.com/@user/video/3',
    },
  ];

  // 达人榜原始数据
  const influencerRows: RawProductRow[] = [
    {
      Product_ID: 'P001',
      Title: '奢华版手动卷笔刀 钛金属',
      Rank: '15',
    },
    {
      Product_ID: 'P002',
      Title: '智能保温杯 不锈钢',
      Rank: '30',
    },
    {
      Product_ID: 'P003',
      Title: '无线蓝牙耳机 运动款',
      Rank: '8',
    },
  ];

  // 视频榜原始数据
  const videoRows: RawProductRow[] = [
    {
      Product_ID: 'P001',
      Title: '奢华版手动卷笔刀 钛金属',
      Rank: '8',
    },
    {
      Product_ID: 'P002',
      Title: '智能保温杯 不锈钢',
      Rank: '20',
    },
  ];

  // 直播榜原始数据
  const liveRows: RawProductRow[] = [
    {
      Product_ID: 'P001',
      Title: '奢华版手动卷笔刀 钛金属',
      Rank: '25',
    },
    {
      Product_ID: 'P003',
      Title: '无线蓝牙耳机 运动款',
      Rank: '5',
    },
  ];

  // 商品卡榜原始数据
  const cardRows: RawProductRow[] = [
    {
      Product_ID: 'P001',
      Title: '奢华版手动卷笔刀 钛金属',
      Rank: '20',
    },
  ];

  // 新品榜原始数据
  const newRows: RawProductRow[] = [
    {
      Product_ID: 'P002',
      Title: '智能保温杯 不锈钢',
      Rank: '50',
    },
  ];

  return {
    influencerRows,
    videoRows,
    liveRows,
    cardRows,
    newRows,
    totalRows,
  };
}

/**
 * 测试完整ETL流程
 */
function testFullETLFlow() {
  console.log('=== 测试完整ETL流程 ===\n');

  const rawData = createMockRawData();

  // Step 1: 清洗数据（使用DataCleaningEngine）
  console.log('Step 1: 清洗数据');
  const totalCleaned = DataCleaningEngine.cleanProducts(
    rawData.totalRows,
    'VM热门销售产品-总榜-7天.xlsx',
    'total'
  );

  const influencerCleaned = DataCleaningEngine.cleanProducts(
    rawData.influencerRows,
    'VM热门销售产品-达人带货榜-7天.xlsx',
    'influencer' as any
  );

  const videoCleaned = DataCleaningEngine.cleanProducts(
    rawData.videoRows,
    'VM热门销售产品-视频榜-7天.xlsx',
    'video' as any
  );

  const liveCleaned = DataCleaningEngine.cleanProducts(
    rawData.liveRows,
    'VM热门销售产品-直播榜-7天.xlsx',
    'live' as any
  );

  const cardCleaned = DataCleaningEngine.cleanProducts(
    rawData.cardRows,
    'VM热门销售产品-商品卡榜-7天.xlsx',
    'card' as any
  );

  const newCleaned = DataCleaningEngine.cleanProducts(
    rawData.newRows,
    'VM热门销售产品-新品榜-7天.xlsx',
    'new' as any
  );

  console.log(`  总榜清洗后: ${totalCleaned.length}个产品`);
  console.log(`  达人榜清洗后: ${influencerCleaned.length}个产品`);
  console.log(`  视频榜清洗后: ${videoCleaned.length}个产品`);
  console.log(`  直播榜清洗后: ${liveCleaned.length}个产品`);
  console.log(`  商品卡榜清洗后: ${cardCleaned.length}个产品`);
  console.log(`  新品榜清洗后: ${newCleaned.length}个产品\n`);

  // Step 2: 转换为RankedProduct格式
  console.log('Step 2: 转换为RankedProduct格式');
  const toRankedProduct = (cleaned: typeof totalCleaned[0], rank: number): RankedProduct => ({
    title: cleaned.title,
    rank,
    salesVolume: cleaned.salesVolume,
    gmv: cleaned.gmv,
    rating: cleaned.rating,
    reviewCount: cleaned.reviewCount,
    imageUrl: cleaned.imageUrl,
    category: cleaned.category,
    price: cleaned.price ? `${cleaned.price.min}-${cleaned.price.max}` : undefined,
  });

  const totalData: ParsedRankData = {
    fileName: 'VM热门销售产品-总榜-7天.xlsx',
    rankType: 'total',
    dateRange: '7天',
    products: totalCleaned.map(p => toRankedProduct(p, p.rank)),
  };

  const influencerData: ParsedRankData = {
    fileName: 'VM热门销售产品-达人带货榜-7天.xlsx',
    rankType: 'influencer',
    dateRange: '7天',
    products: influencerCleaned.map(p => toRankedProduct(p, p.rank)),
  };

  const videoData: ParsedRankData = {
    fileName: 'VM热门销售产品-视频榜-7天.xlsx',
    rankType: 'video',
    dateRange: '7天',
    products: videoCleaned.map(p => toRankedProduct(p, p.rank)),
  };

  const liveData: ParsedRankData = {
    fileName: 'VM热门销售产品-直播榜-7天.xlsx',
    rankType: 'live',
    dateRange: '7天',
    products: liveCleaned.map(p => toRankedProduct(p, p.rank)),
  };

  const cardData: ParsedRankData = {
    fileName: 'VM热门销售产品-商品卡榜-7天.xlsx',
    rankType: 'card',
    dateRange: '7天',
    products: cardCleaned.map(p => toRankedProduct(p, p.rank)),
  };

  const newData: ParsedRankData = {
    fileName: 'VM热门销售产品-新品榜-7天.xlsx',
    rankType: 'new',
    dateRange: '7天',
    products: newCleaned.map(p => toRankedProduct(p, p.rank)),
  };

  console.log(`  总榜转换: ${totalData.products.length}个产品`);
  console.log(`  达人榜转换: ${influencerData.products.length}个产品`);
  console.log(`  视频榜转换: ${videoData.products.length}个产品`);
  console.log(`  直播榜转换: ${liveData.products.length}个产品`);
  console.log(`  商品卡榜转换: ${cardData.products.length}个产品`);
  console.log(`  新品榜转换: ${newData.products.length}个产品\n`);

  // Step 3: 关联多个榜单（使用MultiRankAggregator）
  console.log('Step 3: 关联多个榜单（Plan C）');
  const aggregatedProducts = MultiRankAggregator.aggregateRankData(
    influencerData,
    videoData,
    liveData,
    cardData,
    newData,
    totalData
  );

  console.log(`  关联后产品数: ${aggregatedProducts.length}个\n`);

  // Step 4: 评分（使用ScoringEngine）
  console.log('Step 4: 评分（ScoringEngine）');
  const scoredProducts = aggregatedProducts.map(product => ScoringEngine.scoreProduct(product));

  console.log(`  评分后产品数: ${scoredProducts.length}个\n`);

  // Step 5: 展示结果
  console.log('Step 5: 展示评分结果\n');
  for (const product of scoredProducts) {
    console.log(`产品: "${product.title}"`);
    console.log(`  总榜排名: #${product.totalRank} (${product.totalSales}件)`);
    console.log(`  达人榜: ${product.influencerRank ? `#${product.influencerRank}` : '未上榜'}`);
    console.log(`  视频榜: ${product.videoRank ? `#${product.videoRank}` : '未上榜'}`);
    console.log(`  直播榜: ${product.liveRank ? `#${product.liveRank}` : '未上榜'}`);
    console.log(`  商品卡榜: ${product.cardRank ? `#${product.cardRank}` : '未上榜'}`);
    console.log(`  新品榜: ${product.newRank ? `#${product.newRank}` : '未上榜'}`);
    console.log(`  综合评分: ${product.scores.totalScore.toFixed(0)}分`);
    console.log(`  商机类型: ${product.opportunityLayer.opportunityType}`);
    console.log(`  行动建议:`);
    product.opportunityLayer.actionItems.forEach(action => console.log(`    - ${action}`));
    console.log(`  推理依据: ${product.opportunityLayer.reasoning}`);
    console.log('');
  }
}

/**
 * 运行集成测试
 */
export function runIntegrationTest() {
  console.log('\n========================================');
  console.log('  ETL集成测试');
  console.log('========================================\n');

  testFullETLFlow();

  console.log('========================================');
  console.log('  集成测试完成');
  console.log('========================================\n');
}

// 自动运行测试
runIntegrationTest();
