/**
 * v4.0 类型定义
 * 从"数据处理脚本"升级为"标准化可视化SaaS工具"
 */

// 从核心库导入关键类型
import type { ScoredProduct } from '@/lib/v4.0/ScoringEngine';
import type { AggregatedProduct } from '@/lib/v4.0/MultiRankAggregator';
import type { CleanedProduct } from '@/lib/v4.0/DataCleaningEngine';

// 重新导出，方便其他模块使用
export type { ScoredProduct, AggregatedProduct, CleanedProduct };

// ============ 原始数据类型 ============

/**
 * 原始Excel数据结构
 * 从上传的Excel文件解析得到
 */
export interface RawExcelData {
  fileName: string;
  sheets: Record<string, any[]>;
  uploadedAt: string;
  fileSize: number;
}

/**
 * 周期类型
 */
export type PeriodType = 'current' | 'reference';

/**
 * 周期数据
 * 单个周期的解析数据
 */
export interface PeriodData {
  files: any[];  // ParsedRankData[] (循环引用，用any避免)
  dateRange?: string;
  periodType: PeriodType;
}

/**
 * 双周期原始数据
 * ✅ 新增：支持本期数据 vs 参考数据对比
 */
export interface DualPeriodRawData {
  // 本期数据 (7d) - 主数据源
  currentPeriod: PeriodData;
  
  // 参考数据 (28d) - 对比数据源
  referencePeriod: PeriodData;
  
  // 兼容旧格式
  parsedFiles?: any[];
  fileName: string;
  uploadedAt: string;
  fileSize: number;
}

/**
 * 原始商品数据行
 * Excel中的单行数据
 */
export interface RawProductRow {
  // 基础信息
  Product_ID?: string;
  Title?: string;
  Category?: string;

  // 价格信息
  Price?: string;
  Currency?: string;

  // 销量信息
  Sales_Volume?: string;
  GMV?: string;

  // 排名信息
  Rank?: string;

  // 评分信息
  Rating?: string;
  Review_Count?: string;

  // 增长率信息
  Growth_Rate?: string;

  // 视频资产
  Image_URL?: string;
  Video_Link_1?: string;
  Video_Link_2?: string;
  // ... 支持无限视频链接

  // 任何其他字段
  [key: string]: any;
}

// ============ 清洗后数据类型 ============

/**
 * 价格区间
 */
export interface PriceRange {
  min: number;
  max: number;
  median: number;
  currency: string;
}

/**
 * 视频资产
 */
export interface VideoAssets {
  totalUniqueLinks: number;
  links: string[];
}

/**
 * 商品实体（清洗后）
 */
export interface Product {
  id: string;
  title: string;
  category: string;

  // 价格
  price: PriceRange;

  // 销量
  salesVolume: number;
  gmv: number;

  // 排名
  rank: number;

  // 评分
  rating: number;
  reviewCount: number;

  // 增长率
  growthRate: number;

  // 视频资产
  imageUrl: string;
  videoAssets: VideoAssets;

  // 来源
  sourceFile: string;
  sourceType: 'video' | 'card' | 'total'; // 视频榜/商品卡榜/销售总榜
}

/**
 * 榜单数据
 */
export interface RankingData {
  id: string;
  rank: number;
  productId: string;
  country: string;
  date: string;
  sourceType: 'video' | 'card' | 'total';
}

/**
 * 清洗后的数据
 */
export interface CleanData {
  products: Product[];
  rankingData: RankingData[];
  metadata: {
    totalRecords: number;
    sourceFiles: string[];
    processedAt: string;
    countries: string[];
  };
}

// ============ 评分数据类型 ============

/**
 * 八维度评分
 */
export interface ProductScores {
  productId: string;

  // 八维度评分（0-100）
  socialBuzz: number;        // 社交爆火 (25%)
  priceArbitrage: number;    // 价差套利 (20%)
  marketValidation: number;  // 市场验证 (15%)
  visualTrendMatch: number;  // 视觉趋势匹配 (10%)
  videoEngagement: number;   // 视频 engagement (10%)
  priceCompetitiveness: number; // 价格竞争力 (10%)
  growthPotential: number;   // 增长潜力 (5%)
  reviewQuality: number;     // 评价质量 (5%)

  // 综合评分
  totalScore: number;
}

/**
 * 三维流量融合结果
 */
export interface ThreeDimFusionResult {
  productId: string;
  totalSales: number;

  // 三个维度
  videoSales: number;        // 视频带货销量
  cardSales: number;         // 商品卡销量
  liveSales: number;         // 直播带货销量（推算）

  // 占比
  videoRatio: number;        // 视频占比
  cardRatio: number;         // 商品卡占比
  liveRatio: number;         // 直播占比
}

/**
 * 商机类型
 */
export type OpportunityType =
  | 'dark_horse'       // 黑马：高增长、低竞争
  | 'blue_ocean'       // 蓝海：低竞争、高评分
  | 'red_ocean'        // 红海：高销量、高竞争
  | 'live_driven';     // 直播驱动：高直播占比

/**
 * 商机分层结果
 */
export interface OpportunityLayer {
  productId: string;
  opportunityType: OpportunityType;
  confidence: number;        // 置信度 (0-100)
  actionItems: string[];     // 行动建议
  reasoning: string;         // 推理依据
}

/**
 * 红蓝海罗盘数据点
 */
export interface RedBlueOceanPoint {
  productId: string;
  x: number;  // 竞争度 (0-100)
  y: number;  // 机会度 (0-100)
  quadrant: 'q1' | 'q2' | 'q3' | 'q4'; // 象限
  label: string;
  salesVolume: number;
}

/**
 * 红蓝海罗盘结果
 */
export interface RedBlueOceanResult {
  points: RedBlueOceanPoint[];
  quadrantCounts: {
    q1: number;  // 高竞争高机会
    q2: number;  // 低竞争高机会（蓝海）
    q3: number;  // 低竞争低机会
    q4: number;  // 高竞争低机会（红海）
  };
}

/**
 * 评分后的数据
 * ✅ 修复：products 类型改为 ScoredProduct[]，包含完整产品信息和评分
 */
export interface ScoredData {
  products: ScoredProduct[];
  threeDimFusion: ThreeDimFusionResult[];
  opportunityLayers: OpportunityLayer[];
  redBlueOcean: RedBlueOceanResult;
  metadata: {
    processedAt: string;
    totalProducts: number;
    sourceFiles: string[];
  };
}

// ============ ETL进度类型 ============

/**
 * ETL阶段
 */
export type ETLStage = 'extract' | 'transform' | 'score' | 'load';

/**
 * ETL进度状态
 */
export interface ETLProgress {
  stage: ETLStage;
  progress: number;  // 0-100
  message: string;
  error?: string;
  startTime: string;
  endTime?: string;
}

/**
 * ETL阶段详情
 */
export interface ETLStageDetail {
  stage: ETLStage;
  name: string;
  description: string;
  status: 'pending' | 'processing' | 'completed' | 'error';
  progress: number;
  duration?: number;
}

// ============ UI状态类型 ============

/**
 * v4.0应用状态
 */
export interface V4AppState {
  // 数据状态
  rawData: DualPeriodRawData | null;
  cleanData: CleanData | null;
  scoredData: ScoredData | null;

  // UI状态
  currentStep: 'upload' | 'processing' | 'dashboard';
  etlProgress: ETLProgress;
  etlStages: ETLStageDetail[];

  // 错误状态
  error: string | null;

  // 加载状态
  isLoading: boolean;
}

// ============ 导出选项类型 ============

/**
 * 导出格式
 */
export type ExportFormat = 'csv' | 'excel' | 'json';

/**
 * 导出选项
 */
export interface ExportOptions {
  format: ExportFormat;
  includeScores: boolean;
  includeThreeDimFusion: boolean;
  includeOpportunityLayers: boolean;
  filterByOpportunityType?: OpportunityType;
  minScore?: number;
}

/**
 * 导出结果
 */
export interface ExportResult {
  success: boolean;
  fileUrl: string;
  fileName: string;
  recordCount: number;
  exportedAt: string;
}
