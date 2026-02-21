/**
 * V4.0 文件上传页面 - 固定6榜单上传入口
 * 支持6个固定榜单类型：达人榜、视频榜、直播榜、商品卡榜、新品榜、总榜
 */

import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useV4Store } from '@/stores/v4.0-store';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Upload, FileSpreadsheet, X, Check, AlertCircle, Loader2, Users, Video, Radio, CreditCard, Sparkles, Trophy, TrendingUp, Zap, Target, Search } from 'lucide-react';
import { ExcelParser } from '@/lib/v4.0/ExcelParser';
import { MultiRankAggregator, type ParsedRankData, type RankType } from '@/lib/v4.0/MultiRankAggregator';
import type { ExcelFileData } from '@/lib/v4.0/ExcelParser';

// Web Worker 阈值（2MB）
const WORKER_THRESHOLD = 2 * 1024 * 1024;

/**
 * 多对一列名映射配置
 * 支持原始技术表头（CSS类名）和中文表头
 */
const HEADER_MAPPING: Record<string, string[]> = {
  // 基础字段
  title: [
    '商品标题', 'Title', 'Product Name', 'Product Title', 'Name', 'title',
    'rank-m4b-overflow-text', 'content-Fz7q7d', 'overflow-text',
    'text-neutral-text1',  // ✅ GMV榜产品标题
  ],
  imageUrl: [
    '商品链接', '主图', 'Image', 'Image_URL', 'image_url', 'ImageURL', 'imageUrl',
    'rank-arco-image-img src', 'rank-arco-image-img', 'sc-dYzljZ src', 'core-image-img src',
    '图标', '商品图片',
  ],
  shopIcon: [
    '店铺图标', 'Shop Icon', 'shop_icon', 'Shop_Icon',
    'rank-arco-image-img src 2', 'rank-arco-image-img src 3',
  ],
  // 价格字段（可能有多个overflow-text，按顺序通常是第2个）
  price: [
    '价格范围', '价格', 'Price', 'price', 'Price Range',
    'rank-m4b-overflow-text 2', 'rank-m4b-overflow-text 3', 'rank-m4b-overflow-text.1',
  ],
  // 评分字段
  rating: [
    '商品评分', '商品评价', '评分', 'Rating', 'rating', 'Review', 'Reviews',
    'rank-m4b-overflow-text 3', 'rank-m4b-overflow-text 4', 'rank-m4b-overflow-text.2',
  ],
  // GMV字段（第一个wrap-value通常是GMV）
  gmv: [
    'GMV', '销售额', 'Sales Amount', 'gmv',
    'rank-arco-table-cell-wrap-value', 'rank-arco-table-cell-wrap-value.1',
    'core-table-cell-wrap-value', 'block',
  ],
  // 销量/点击量字段（第二个wrap-value）
  salesVolume: [
    '点击量', '销量', 'Sales', 'sales', 'Clicks', 'clicks', 'Click Count',
    'rank-arco-table-cell-wrap-value 2', 'rank-arco-table-cell-wrap-value 3',
    'rank-arco-table-cell-wrap-value.2', 'rank-arco-table-cell-wrap-value.1',
    'core-table-cell-wrap-value 2',
  ],
  // 店铺名称
  shopName: [
    '店铺名称', 'Shop Name', 'shop_name', 'Shop', '店铺',
    'rank-m4b-overflow-text 4', 'rank-m4b-overflow-text 5', 'rank-m4b-overflow-text.3', 'rank-m4b-overflow-text.4',
  ],
  // 点击率
  clickRate: [
    '点击率', 'Click Rate', 'click_rate', 'Click_Rate', 'CTR',
    'rank-arco-table-cell-wrap-value 3', 'rank-arco-table-cell-wrap-value.3',
  ],
  // 同类商品数量
  similarProductCount: [
    '同类商品数量', '同类产品数量', 'Similar Products', 'similar_products', 'Similar_Product_Count',
  ],
  // ✅ 新增：机会分数（商品机会榜特有）
  opportunityScore: [
    '机会分数', '机会分', 'Opportunity Score', 'opportunity_score', 'Opportunity_Score',
    '商品机会', '机会指数', 'Opportunity Index',
  ],
  // ✅ 新增：增长率（飙升榜特有）
  growthRate: [
    '增长率', '增长', 'Growth Rate', 'growth_rate', 'Growth_Rate',
    '飙升率', '涨幅', '增长率(%)', '增长(%)',
  ],
  // ✅ 新增：关键词榜单特有字段
  keyword: [
    '关键词', '搜索词', 'Keyword', 'keyword', 'Search Term', 'search_term',
  ],
  keywordSearchVolume: [
    '搜索量', 'Search Volume', 'search_volume', 'Search_Volume',
    '搜索次数', '查询量',
  ],
  keywordCompetition: [
    '在售商品', 'Competition', 'competition', '商品数', '竞争度',
    '在售商品数', 'Competing Products',
  ],
  keywordOpportunityScore: [
    '机会分数', '机会分', 'Opportunity Score', 'opportunity_score',
    '关键词机会分', '潜力分数',
  ],
  keywordClickCount: [
    '商品点击数', '点击数', 'Click Count', 'click_count', 'Clicks',
  ],
  keywordSalesIndex: [
    'SKU销售指数', '销售指数', 'Sales Index', 'sales_index', 'SKU Index',
  ],
  // flex字段（排名变化）
  flex: ['flex', 'flex ', 'Rank Change', 'rank_change'],
  // 视频链接 - 支持多种可能的列名格式
  videoLink1: [
    '视频链接1', 'Video Link 1', 'Video_Link_1', 'video_link_1',
    'rank-arco-table-cell 2', 'rank-arco-table-cell.1', // 原始CSS类名
    'video_1', 'Video1', 'video url 1', 'Video URL 1',
  ],
  videoLink2: [
    '视频链接2', 'Video Link 2', 'Video_Link_2', 'video_link_2',
    'rank-arco-table-cell 3', 'rank-arco-table-cell.2',
    'video_2', 'Video2', 'video url 2', 'Video URL 2',
  ],
  videoLink3: [
    '视频链接3', 'Video Link 3', 'Video_Link_3', 'video_link_3',
    'rank-arco-table-cell 4', 'rank-arco-table-cell.3',
    'video_3', 'Video3', 'video url 3', 'Video URL 3',
  ],
  videoLink4: [
    '视频链接4', 'Video Link 4', 'Video_Link_4', 'video_link_4',
    'rank-arco-table-cell 5', 'rank-arco-table-cell.4',
    'video_4', 'Video4', 'video url 4', 'Video URL 4',
  ],
  videoLink5: [
    '视频链接5', 'Video Link 5', 'Video_Link_5', 'video_link_5',
    'rank-arco-table-cell 6', 'rank-arco-table-cell.5',
    'video_5', 'Video5', 'video url 5', 'Video URL 5',
  ],
};

/**
 * 字段索引兜底配置
 * 当按名称找不到时，按列索引读取
 */
const INDEX_FALLBACK: Record<string, number> = {
  title: 3,        // 通常第4列是标题
  imageUrl: 2,     // 通常第3列是图片
  price: 4,        // 通常第5列是价格
  gmv: 6,          // 通常第7列是GMV
  salesVolume: 7,  // 通常第8列是销量
  shopName: 8,     // 通常第9列是店铺名
  rating: 5,       // 通常第6列是评分
  // ✅ 新增：关键词字段索引兜底
  keyword: 0,              // 第1列是关键词
  keywordSearchVolume: 2,  // 第3列是搜索量
  keywordCompetition: 3,   // 第4列是竞争度
  keywordOpportunityScore: 1, // 第2列是机会分数
};

/**
 * 必需字段列表（用于验证）
 */
const REQUIRED_FIELDS = ['title', 'price', 'gmv', 'salesVolume'];

// 进度状态
interface ParseProgress {
  current: number;
  total: number;
  percent: number;
  status?: string;
}

// 单个上传区域状态
interface UploadSlot {
  rankType: RankType;
  files: File[];  // ✅ 改为数组，支持多个文件
  isProcessing: boolean;
  isValid: boolean;
  error: string | null;
  parsedData: ParsedRankData[];  // ✅ 改为数组
  columnInfo: string[];
}

// 6榜单字段映射配置
const RANK_TYPE_CONFIG: Record<RankType, {
  name: string;
  icon: React.ReactNode;
  description: string;
  requiredColumns: string[];
  optionalColumns: string[];
  videoLinkColumns?: string[];
  rankFromIndex: boolean; // 排名从行号计算
}> = {
  influencer: {
    name: '达人榜',
    icon: <Users className="h-6 w-6" />,
    description: '达人带货榜单数据',
    requiredColumns: ['商品链接', '商品标题', '价格范围', 'GMV', '点击量', '店铺名称'],
    optionalColumns: ['flex', '图标', '商品范围', '视频数量', '点击率', '店铺图标', '同类商品数量', '视频链接1', '视频链接2', '视频链接3', '视频链接4'],
    videoLinkColumns: ['视频链接1', '视频链接2', '视频链接3', '视频链接4'],
    rankFromIndex: true,
  },
  video: {
    name: '视频榜',
    icon: <Video className="h-6 w-6" />,
    description: '视频带货榜单数据',
    requiredColumns: ['商品链接', '商品标题', '价格范围', '商品评分', 'GMV', '点击量', '店铺名称'],
    optionalColumns: ['flex', '图标', 'text-e87d7d', '点击率', '店铺图标', '同类商品数量', '视频链接1', '视频链接2', '视频链接3', '视频链接4', '视频链接5'],
    videoLinkColumns: ['视频链接1', '视频链接2', '视频链接3', '视频链接4', '视频链接5'],
    rankFromIndex: true,
  },
  live: {
    name: '直播榜',
    icon: <Radio className="h-6 w-6" />,
    description: '直播带货榜单数据',
    requiredColumns: ['商品链接', '商品标题', '价格范围', '商品评分', 'GMV', '点击量', '店铺名称'],
    optionalColumns: ['flex', 'w-[16px] src', 'rank-m4b-avatar-image src', 'rank-m4b-avatar-image src 2', 'rank-m4b-avatar-image src 3', 'rank-m4b-avatar-image src 4', '点击率', '同类产品数量', 'rank-m4b-avatar-text', 'rank-arco-image-img src 3'],
    rankFromIndex: true,
  },
  card: {
    name: '商品卡榜',
    icon: <CreditCard className="h-6 w-6" />,
    description: '商品卡带货榜单数据',
    requiredColumns: ['商品链接', '商品标题', '价格范围', '商品评分', 'GMV', '点击量', '店铺名称'],
    optionalColumns: ['flex', '图标', '点击率', '店铺图标', '同类商品数量', 'rank-arco-btn', 'rank-arco-btn 2'],
    rankFromIndex: true,
  },
  new: {
    name: '新品榜',
    icon: <Sparkles className="h-6 w-6" />,
    description: '新品榜单数据',
    requiredColumns: ['商品链接', '商品标题', '价格范围', '商品评分', 'GMV', '点击量', '店铺名称'],
    optionalColumns: ['flex', '图标', '点击率', '店铺图标', '同类商品数量'],
    rankFromIndex: true,
  },
  total: {
    name: '总榜',
    icon: <Trophy className="h-6 w-6" />,
    description: '销售总榜数据（主数据源）',
    requiredColumns: ['商品链接', '商品标题', '价格范围', '商品评分', 'GMV', '点击量', '店铺名称'],
    optionalColumns: ['flex', '图标', '点击率', '店铺图标', '同类商品数量'],
    rankFromIndex: true,
  },
  // ✅ 新增：GMV榜
  gmv: {
    name: 'GMV榜',
    icon: <TrendingUp className="h-6 w-6" />,
    description: 'GMV排行榜数据',
    requiredColumns: ['商品链接', '商品标题', '价格范围', 'GMV', '店铺名称'],
    optionalColumns: ['flex', '图标', '商品评分', '点击率', '店铺图标', '同类商品数量'],
    rankFromIndex: true,
  },
  // ✅ 新增：飙升榜
  surge: {
    name: '飙升榜',
    icon: <Zap className="h-6 w-6" />,
    description: '销量/排名飙升榜单数据',
    requiredColumns: ['商品链接', '商品标题', '价格范围', 'GMV', '店铺名称'],
    optionalColumns: ['flex', '图标', '增长率', '商品评分', '点击率', '店铺图标', '同类商品数量'],
    rankFromIndex: true,
  },
  // ✅ 新增：商品机会榜
  opportunity: {
    name: '机会榜',
    icon: <Target className="h-6 w-6" />,
    description: '商品机会榜单数据',
    requiredColumns: ['商品链接', '商品标题', '价格范围', '店铺名称'],
    optionalColumns: ['flex', '图标', '机会分数', '商品评分', '点击率', '店铺图标', '同类商品数量'],
    rankFromIndex: true,
  },
  // ✅ 新增：关键词榜单
  keyword: {
    name: '关键词榜',
    icon: <Search className="h-6 w-6" />,
    description: '热搜词/飙升词/高潜力词榜单',
    requiredColumns: ['关键词', 'Keyword', 'keyword'],  // ✅ 支持中英文
    optionalColumns: ['机会分数', '搜索量', '在售商品', '商品点击数', 'SKU销售指数'],
    rankFromIndex: true,
    isKeywordList: true, // 标记为关键词列表（非产品列表）
  },
};

/**
 * 周期类型
 * ✅ 新增：支持双周期对照分析
 */
export type PeriodType = 'current' | 'reference';

/**
 * 从文件名检测周期类型
 * 规则：
 * - 包含 "28天" 或 "28d" → reference（参考期）
 * - 包含 "7天" 或 "7d" → current（本期）
 * - 默认 → current
 */
export function detectPeriodType(fileName: string): PeriodType {
  if (!fileName) return 'current';

  const lower = fileName.toLowerCase();

  // 优先检测 28d（参考期）
  if (lower.includes('28天') || lower.includes('28d') || lower.includes('28-day')) {
    return 'reference';
  }

  // 7d 或其他默认为本期
  return 'current';
}

export default function V4FileUpload() {
  const navigate = useNavigate();
  const { setRawData, setCurrentStep, setError } = useV4Store();

  // 9个固定上传槽位（6个原有 + 3个新增）
  const [uploadSlots, setUploadSlots] = useState<Record<RankType, UploadSlot>>({
    influencer: { rankType: 'influencer', files: [], isProcessing: false, isValid: false, error: null, parsedData: [], columnInfo: [] },
    video: { rankType: 'video', files: [], isProcessing: false, isValid: false, error: null, parsedData: [], columnInfo: [] },
    live: { rankType: 'live', files: [], isProcessing: false, isValid: false, error: null, parsedData: [], columnInfo: [] },
    card: { rankType: 'card', files: [], isProcessing: false, isValid: false, error: null, parsedData: [], columnInfo: [] },
    new: { rankType: 'new', files: [], isProcessing: false, isValid: false, error: null, parsedData: [], columnInfo: [] },
    total: { rankType: 'total', files: [], isProcessing: false, isValid: false, error: null, parsedData: [], columnInfo: [] },
    // ✅ 新增榜单槽位
    gmv: { rankType: 'gmv', files: [], isProcessing: false, isValid: false, error: null, parsedData: [], columnInfo: [] },
    surge: { rankType: 'surge', files: [], isProcessing: false, isValid: false, error: null, parsedData: [], columnInfo: [] },
    opportunity: { rankType: 'opportunity', files: [], isProcessing: false, isValid: false, error: null, parsedData: [], columnInfo: [] },
    // ✅ 新增：关键词榜单槽位
    keyword: { rankType: 'keyword', files: [], isProcessing: false, isValid: false, error: null, parsedData: [], columnInfo: [] },
  });

  const [isProcessingAll, setIsProcessingAll] = useState(false);
  const [progress, setProgress] = useState<ParseProgress>({ current: 0, total: 0, percent: 0 });
  const [isDragging, setIsDragging] = useState<RankType | null>(null);

  /**
   * 验证列是否匹配预期（使用多对一映射）
   * 检查是否至少有一个必需字段能被映射到
   */
  const validateColumns = (headers: string[], rankType: RankType): { isValid: boolean; missing: string[]; matchedFields: string[] } => {
    const matchedFields: string[] = [];
    const missing: string[] = [];

    // ✅ 修复：关键词榜单使用不同的必需字段
    const requiredFields = rankType === 'keyword'
      ? ['keyword']  // 关键词榜单只需要关键词字段
      : REQUIRED_FIELDS;  // 其他榜单需要title, price, gmv, salesVolume

    // 检查每个必需字段是否有至少一个可能的列名存在于headers中
    for (const fieldKey of requiredFields) {
      const possibleHeaders = HEADER_MAPPING[fieldKey] || [];
      const hasMatch = possibleHeaders.some(h => headers.includes(h));

      if (hasMatch) {
        matchedFields.push(fieldKey);
      } else if (INDEX_FALLBACK[fieldKey] !== undefined) {
        // 如果没有直接匹配，但可以在索引位置找到，也算匹配
        const fallbackIndex = INDEX_FALLBACK[fieldKey];
        if (fallbackIndex < headers.length) {
          matchedFields.push(fieldKey);
          console.log(`[Validation] ${fieldKey} will use index fallback at ${fallbackIndex}`);
        } else {
          missing.push(fieldKey);
        }
      } else {
        missing.push(fieldKey);
      }
    }

    // 视频榜和达人榜需要视频链接
    if (rankType === 'video' || rankType === 'influencer') {
      const hasVideoLink = ['视频链接1', 'Video Link 1', 'Video_Link_1'].some(h => headers.includes(h));
      if (hasVideoLink) {
        matchedFields.push('videoLinks');
      }
    }

    return {
      isValid: missing.length === 0 || matchedFields.length >= 3, // 至少匹配3个核心字段就算有效
      missing,
      matchedFields,
    };
  };

  /**
   * 智能查找字段值
   * 1. 先尝试所有可能的列名
   * 2. 如果找不到，按索引兜底
   */
  const findColumnValue = (
    row: any,
    fieldKey: string,
    headers?: string[],
    rowIndex?: number
  ): any => {
    // 方法1：尝试所有可能的列名
    const possibleHeaders = HEADER_MAPPING[fieldKey];
    if (possibleHeaders) {
      for (const header of possibleHeaders) {
        if (row[header] !== undefined && row[header] !== '') {
          return row[header];
        }
      }
    }

    // 方法2：按索引兜底（如果提供了headers）
    if (headers && INDEX_FALLBACK[fieldKey] !== undefined) {
      const fallbackIndex = INDEX_FALLBACK[fieldKey];
      if (fallbackIndex < headers.length) {
        const headerAtIndex = headers[fallbackIndex];
        if (row[headerAtIndex] !== undefined && row[headerAtIndex] !== '') {
          console.log(`[Index Fallback] ${fieldKey}: using column at index ${fallbackIndex} (${headerAtIndex})`);
          return row[headerAtIndex];
        }
      }
    }

    return undefined;
  };

  /**
   * 提取字段（兼容旧代码）
   */
  const extractField = (row: any, columnName: string, headers?: string[]): any => {
    // 如果是标准字段名，使用智能查找
    if (HEADER_MAPPING[columnName]) {
      return findColumnValue(row, columnName, headers);
    }
    // 否则直接匹配
    return row[columnName];
  };

  /**
   * 验证是否是视频相关的链接（包括视频播放链接和视频封面图片）
   * ✅ 更新：同时接受视频页面链接和TikTok CDN的视频封面图片
   */
  const isValidVideoLink = (url: string, imageUrl?: string): boolean => {
    if (!url || !url.startsWith('http')) return false;
    
    // 1. 视频链接不能等于产品主图链接
    if (imageUrl && url === imageUrl) return false;
    
    const urlLower = url.toLowerCase();
    
    // 2. 排除其他类型的图片链接（店铺图标、其他产品图片等）
    const imageDomains = [
      'ibyteimg.com',      // 产品图片域名
      'shopify.com',       // 店铺图片
      'amazonaws.com',     // AWS图片
    ];
    const isOtherImage = imageDomains.some(domain => urlLower.includes(domain));
    if (isOtherImage) return false;
    
    // 3. 排除有图片扩展名的非视频平台URL
    const imageExtensions = ['.jpg', '.jpeg', '.png', '.gif', '.webp', '.bmp', '.svg'];
    const hasImageExtension = imageExtensions.some(ext => urlLower.includes(ext));
    if (hasImageExtension && !urlLower.includes('tiktok') && !urlLower.includes('douyin')) {
      return false;
    }
    
    // 4. 接受真正的视频页面链接
    const videoPageDomains = [
      'tiktok.com', '/video/', '/v/', '/shorts/', '/reels/', '/vm.', '/t/',
      'douyin.com', 'kuaishou.com', 'youtube.com', 'youtu.be', 'instagram.com'
    ];
    const hasVideoPage = videoPageDomains.some(pattern => urlLower.includes(pattern));
    if (hasVideoPage) return true;
    
    // 5. ✅ 新增：接受TikTok/抖音CDN的视频封面图片链接
    // 这些通常是Excel中"视频链接"列存储的内容
    const videoThumbnailDomains = [
      'tiktokcdn.com',      // TikTok CDN
      'byteimg.com',        // TikTok图片服务
      'p16-sign',           // TikTok图片节点
      'p16-oec',            // TikTok图片节点
    ];
    const hasVideoThumbnail = videoThumbnailDomains.some(domain => urlLower.includes(domain));
    
    return hasVideoThumbnail;
  };

  /**
   * 提取视频链接（使用多对一映射 + 智能搜索 + 视频验证）
   */
  const extractVideoLinks = (row: any, headers?: string[], imageUrl?: string): string[] => {
    const links: string[] = [];
    const seen = new Set<string>();

    // 方法1：使用预定义的列名映射
    for (let i = 1; i <= 5; i++) {
      const link = findColumnValue(row, `videoLink${i}`, headers);
      if (typeof link === 'string' && link.trim()) {
        const trimmed = link.trim();
        if (isValidVideoLink(trimmed, imageUrl) && !seen.has(trimmed)) {
          links.push(trimmed);
          seen.add(trimmed);
        }
      }
    }

    // 方法2：如果headers提供，搜索包含'video'或'url'的列名
    if (links.length === 0 && headers) {
      const videoColumnPatterns = ['video', 'url', 'link', '视频', '链接'];
      for (const header of headers) {
        const headerLower = header.toLowerCase();
        if (videoColumnPatterns.some(pattern => headerLower.includes(pattern))) {
          const value = row[header];
          if (typeof value === 'string' && value.trim()) {
            const trimmed = value.trim();
            if (isValidVideoLink(trimmed, imageUrl) && !seen.has(trimmed)) {
              links.push(trimmed);
              seen.add(trimmed);
            }
          }
        }
      }
    }

    // 方法3：兜底 - 查找任何包含视频域名的字段
    if (links.length === 0) {
      const videoDomains = ['tiktok.com', 'douyin.com', 'kuaishou.com', 'youtube.com', 'youtu.be'];
      for (const [key, value] of Object.entries(row)) {
        if (typeof value === 'string') {
          const trimmed = value.trim();
          if (isValidVideoLink(trimmed, imageUrl) && !seen.has(trimmed)) {
            links.push(trimmed);
            seen.add(trimmed);
          }
        }
      }
    }

    return links;
  };

  /**
   * 解析TikTok价格格式
   * 格式："60.000₫ ~ 60.000₫" 或 "60.000₫"
   */
  const parseTikTokPrice = (priceStr: string): { min: number; max: number; cny: number } | undefined => {
    if (!priceStr || typeof priceStr !== 'string') return undefined;

    // 提取数字（越南格式使用.作为千分位）
    const numMatches = priceStr.match(/(\d{1,3}(?:\.\d{3})+)/g);
    if (numMatches && numMatches.length >= 2) {
      const min = parseFloat(numMatches[0].replace(/\./g, ''));
      const max = parseFloat(numMatches[1].replace(/\./g, ''));
      if (!isNaN(min) && !isNaN(max)) {
        // 越南盾转人民币（假设汇率：1 VND = 0.00029 CNY）
        return { min, max, cny: ((min + max) / 2) * 0.00029 };
      }
    } else if (numMatches && numMatches.length === 1) {
      const price = parseFloat(numMatches[0].replace(/\./g, ''));
      if (!isNaN(price)) {
        return { min: price, max: price, cny: price * 0.00029 };
      }
    }

    return undefined;
  };

  /**
   * 解析TikTok评分格式
   * 格式："4.8/5(535 条评价)"
   */
  const parseTikTokRating = (ratingStr: string): { rating: number; reviewCount: number } => {
    if (!ratingStr || typeof ratingStr !== 'string') {
      return { rating: 0, reviewCount: 0 };
    }

    const ratingMatch = ratingStr.match(/(\d+\.?\d*)\/5/);
    const countMatch = ratingStr.match(/(\d+)\s*条评价/);

    return {
      rating: ratingMatch ? parseFloat(ratingMatch[1]) : 0,
      reviewCount: countMatch ? parseInt(countMatch[1], 10) : 0,
    };
  };

  /**
   * 解析TikTok GMV格式
   * 格式："$32万 ~ $55万" 或 "$32万" 或普通数字
   */
  const parseTikTokGMV = (gmvStr: string): number => {
    if (!gmvStr || typeof gmvStr !== 'string') return 0;

    // 提取数字范围
    const rangeMatch = gmvStr.match(/\$(\d+\.?\d*)\s*万\s*~\s*\$(\d+\.?\d*)\s*万/);
    if (rangeMatch) {
      const min = parseFloat(rangeMatch[1]) * 10000;
      const max = parseFloat(rangeMatch[2]) * 10000;
      return (min + max) / 2;
    }

    // 单一值（带$和万）
    const singleMatch = gmvStr.match(/\$(\d+\.?\d*)\s*万/);
    if (singleMatch) {
      return parseFloat(singleMatch[1]) * 10000;
    }

    // ✅ 新增：处理普通数字（GMV榜可能是排名评分）
    const plainNumber = parseFloat(gmvStr.replace(/[^0-9.\-]/g, ''));
    if (!isNaN(plainNumber)) {
      return plainNumber;
    }

    return 0;
  };

  /**
   * 解析TikTok点击量/销量格式
   * 格式："67万 ~ 114万" 或 "67万"
   */
  const parseTikTokVolume = (volumeStr: string): number => {
    if (!volumeStr || typeof volumeStr !== 'string') return 0;

    // 提取数字范围
    const rangeMatch = volumeStr.match(/(\d+\.?\d*)\s*万\s*~\s*(\d+\.?\d*)\s*万/);
    if (rangeMatch) {
      const min = parseFloat(rangeMatch[1]) * 10000;
      const max = parseFloat(rangeMatch[2]) * 10000;
      return (min + max) / 2;
    }

    // 单一值
    const singleMatch = volumeStr.match(/(\d+\.?\d*)\s*万/);
    if (singleMatch) {
      return parseFloat(singleMatch[1]) * 10000;
    }

    // 直接数字
    const numMatch = volumeStr.match(/(\d+)/);
    if (numMatch) {
      return parseInt(numMatch[1], 10);
    }

    return 0;
  };

  /**
   * 解析点击率
   * 格式："6.0%"
   */
  const parseClickRate = (rateStr: string): number => {
    if (!rateStr || typeof rateStr !== 'string') return 0;
    const match = rateStr.match(/(\d+\.?\d*)%/);
    return match ? parseFloat(match[1]) : 0;
  };

  /**
   * ✅ 新增：转换关键词榜单数据
   * 关键词榜单的数据结构不同（关键词 vs 产品）
   * 注意：关键词榜单有前导行（日期范围、类目），实际表头在第4行
   */
  const convertKeywordRankData = (excelData: ExcelFileData, sheet: any, rawHeaders: string[]): ParsedRankData => {
    // 检测关键词类型
    const fileName = excelData.fileName.toLowerCase();
    let keywordType: 'high_potential' | 'rising' | 'top_search' = 'top_search';
    if (fileName.includes('high_potential') || fileName.includes('高潜力')) {
      keywordType = 'high_potential';
    } else if (fileName.includes('rising') || fileName.includes('飙升')) {
      keywordType = 'rising';
    }

    // ✅ 修复：找到真正的表头行（包含"关键词"的行）
    let headerRowIndex = 0;
    let actualHeaders: string[] = rawHeaders;
    let dataRows = sheet.rows;

    // 遍历前10行，找到包含"关键词"的表头行
    for (let i = 0; i < Math.min(10, sheet.rows.length); i++) {
      const row = sheet.rows[i];
      const rowValues = Object.values(row).map(v => String(v).toLowerCase());
      if (rowValues.some(v => v.includes('关键词') || v.includes('keyword'))) {
        headerRowIndex = i;
        // 从这一行提取表头
        actualHeaders = Object.keys(row);
        // 数据从下一行开始
        dataRows = sheet.rows.slice(i + 1);
        console.log(`[Convert Keyword] Found header at row ${i}, headers:`, actualHeaders);
        break;
      }
    }

    console.log(`[Convert Keyword] Type: ${keywordType}, Data rows: ${dataRows.length}`);

    const products = dataRows.map((row: any, index: number) => {
      // 提取关键词字段（使用实际表头）
      const keyword = extractField(row, 'keyword', actualHeaders) || `关键词${index + 1}`;

      // 解析搜索量（使用实际表头）
      const searchVolumeStr = extractField(row, 'keywordSearchVolume', actualHeaders);
      const searchVolume = searchVolumeStr != null && searchVolumeStr !== '' ? parseInt(String(searchVolumeStr).replace(/,/g, ''), 10) : undefined;

      // 解析竞争度（在售商品数）
      const competitionStr = extractField(row, 'keywordCompetition', actualHeaders);
      const competition = competitionStr != null && competitionStr !== '' ? parseInt(String(competitionStr).replace(/,/g, ''), 10) : undefined;

      // 解析机会分数
      const opportunityScoreStr = extractField(row, 'keywordOpportunityScore', actualHeaders);
      const opportunityScore = opportunityScoreStr != null && opportunityScoreStr !== '' ? parseFloat(opportunityScoreStr) : undefined;

      // 解析商品点击数
      const clickCountStr = extractField(row, 'keywordClickCount', actualHeaders);
      const clickCount = clickCountStr != null && clickCountStr !== '' ? parseInt(String(clickCountStr).replace(/,/g, ''), 10) : undefined;

      // 解析SKU销售指数
      const salesIndexStr = extractField(row, 'keywordSalesIndex', actualHeaders);
      const salesIndex = salesIndexStr != null && salesIndexStr !== '' ? parseFloat(salesIndexStr) : undefined;

      // 调试：第一个关键词
      if (index === 0) {
        console.log(`[Convert Keyword] First keyword:`, {
          keyword: keyword.slice(0, 30),
          searchVolume,
          competition,
          opportunityScore,
          clickCount,
          salesIndex,
        });
      }

      // 将关键词作为产品标题存储（便于后续匹配）
      return {
        title: keyword, // 关键词作为标题
        rank: index + 1, // 排名 = 行号
        keywordSearchVolume: searchVolume,
        keywordCompetition: competition,
        keywordOpportunityScore: opportunityScore,
        keywordClickCount: clickCount,
        keywordSalesIndex: salesIndex,
        keywordType: keywordType,
        // 其他字段为空
        imageUrl: undefined,
        price: undefined,
        rating: undefined,
        gmv: undefined,
        salesVolume: undefined,
      };
    });

    return {
      fileName: excelData.fileName,
      rankType: 'keyword',
      dateRange: '7天',
      products,
    };
  };

  /**
   * 将 ExcelFileData 转换为 ParsedRankData
   * 使用多对一字段映射配置（支持原始CSS类名和中文表头）
   */
  const convertToParsedRankData = (excelData: ExcelFileData, rankType: RankType): ParsedRankData => {
    const config = RANK_TYPE_CONFIG[rankType];
    const sheet = excelData.sheets[0]; // 使用第一个sheet
    const headers = sheet.headers;

    console.log(`[Convert] ${config.name} - ${sheet.rows.length} rows`);
    console.log(`[Convert] Headers:`, headers);

    // ✅ 新增：关键词榜单特殊处理
    if (rankType === 'keyword') {
      return convertKeywordRankData(excelData, sheet, headers);
    }

    return {
      fileName: excelData.fileName,
      rankType,
      dateRange: '7天', // 默认7天
      products: sheet.rows.map((row, index) => {
        // 排名 = 行号 + 1（表格按第1名到最后1名排列）
        const rank = config.rankFromIndex ? index + 1 : undefined;

        // 提取基础字段（使用智能查找 + 索引兜底）
        const title = extractField(row, 'title', headers) || `产品${index + 1}`;
        const imageUrl = extractField(row, 'imageUrl', headers);
        const shopName = extractField(row, 'shopName', headers);
        const shopIcon = extractField(row, 'shopIcon', headers);

        // 解析价格
        const priceStr = extractField(row, 'price', headers);
        const price = parseTikTokPrice(priceStr);

        // 解析评分和评价数
        const ratingStr = extractField(row, 'rating', headers);
        const { rating, reviewCount } = parseTikTokRating(ratingStr);

        // 解析GMV
        const gmvStr = extractField(row, 'gmv', headers);
        const gmv = parseTikTokGMV(gmvStr);

        // 解析销量/点击量
        const volumeStr = extractField(row, 'salesVolume', headers);
        const salesVolume = parseTikTokVolume(volumeStr);

        // 解析点击率
        const clickRateStr = extractField(row, 'clickRate', headers);
        const clickRate = parseClickRate(clickRateStr);

        // ✅ 新增：解析机会分数（商品机会榜特有）
        const opportunityScoreStr = extractField(row, 'opportunityScore', headers);
        const opportunityScore = opportunityScoreStr != null && opportunityScoreStr !== '' ? parseFloat(opportunityScoreStr) : undefined;

        // ✅ 新增：解析增长率（飙升榜特有）
        const growthRateStr = extractField(row, 'growthRate', headers);
        const growthRate = growthRateStr != null && growthRateStr !== '' ? parseFloat(String(growthRateStr).replace('%', '')) : undefined;

        // 提取视频链接（传递图片URL用于去重验证）
        const videoLinks = extractVideoLinks(row, headers, imageUrl);

        // 调试：第一个产品（详细日志）
        if (index === 0) {
          console.log(`[Convert] First product in ${config.name}:`, {
            rank,
            title: title.slice(0, 30),
            imageUrl: imageUrl ? 'YES' : 'NO',
            price,
            rating,
            reviewCount,
            gmv,
            salesVolume,
            videoLinks: videoLinks.length,
            videoLinksDetail: videoLinks.slice(0, 2), // 前2个视频链接
          });

          // 如果是达人榜或视频榜，输出更多调试信息
          if (rankType === 'influencer' || rankType === 'video') {
            console.log(`[Video Debug] ${config.name} 原始行数据:`, Object.keys(row).slice(0, 20));
            // 查找所有可能包含视频URL的字段
            const possibleVideoFields = Object.entries(row).filter(([k, v]) => {
              return typeof v === 'string' && v.startsWith('http');
            });
            console.log(`[Video Debug] ${config.name} 找到 ${possibleVideoFields.length} 个URL字段:`,
              possibleVideoFields.map(([k, v]) => ({ key: k, value: (v as string).slice(0, 50) }))
            );
          }
        }

        return {
          title,
          rank,
          imageUrl,
          price,
          rating,
          reviewCount,
          gmv,
          salesVolume,
          shopName,
          shopIcon,
          clicks: salesVolume, // 点击量 = 销量
          clickRate,
          videoLinks,
          similarProductCount: parseInt(extractField(row, 'similarProductCount', headers) || '0', 10) || undefined,
          // ✅ 新增：机会分数和增长率
          opportunityScore,
          growthRate,
        };
      }),
    };
  };

  /**
   * 使用Web Worker解析大文件
   */
  const parseFileWithWorker = (file: File): Promise<ExcelFileData> => {
    return new Promise((resolve, reject) => {
      const worker = new Worker(new URL('../../workers/parser-worker.ts', import.meta.url), {
        type: 'module'
      });

      worker.onmessage = (e) => {
        const message = e.data;
        if (message.type === 'success') {
          resolve(message.result);
          worker.terminate();
        } else if (message.type === 'error') {
          reject(new Error(message.error));
          worker.terminate();
        }
      };

      worker.onerror = (error) => {
        reject(new Error(`Worker error: ${error.message}`));
        worker.terminate();
      };

      const reader = new FileReader();
      reader.onload = () => {
        worker.postMessage({
          type: 'parse',
          fileData: reader.result,
          fileName: file.name
        });
      };
      reader.onerror = () => {
        reject(new Error('文件读取失败'));
        worker.terminate();
      };
      reader.readAsArrayBuffer(file);
    });
  };

  /**
   * 使用主线程解析小文件
   */
  const parseFileWithMainThread = async (file: File): Promise<ExcelFileData> => {
    return await ExcelParser.parseFile(file);
  };

  /**
   * 处理文件上传（支持多文件）
   */
  const handleFileSelect = async (newFile: File, rankType: RankType) => {
    // 检查是否已存在同名文件
    const currentFiles = uploadSlots[rankType].files;
    const alreadyExists = currentFiles.some(f => f.name === newFile.name && f.size === newFile.size);

    if (alreadyExists) {
      setUploadSlots(prev => ({
        ...prev,
        [rankType]: {
          ...prev[rankType],
          error: '文件已存在',
        }
      }));
      return;
    }

    // 添加到文件列表
    setUploadSlots(prev => ({
      ...prev,
      [rankType]: {
        ...prev[rankType],
        files: [...prev[rankType].files, newFile],
        isProcessing: true,
        error: null,
      }
    }));

    try {
      // 解析文件
      let excelData: ExcelFileData;
      if (newFile.size > WORKER_THRESHOLD) {
        excelData = await parseFileWithWorker(newFile);
      } else {
        excelData = await parseFileWithMainThread(newFile);
      }

      // 验证列
      const sheet = excelData.sheets[0];
      const validation = validateColumns(sheet.headers, rankType);

      if (!validation.isValid) {
        // 移除刚才添加的文件
        setUploadSlots(prev => ({
          ...prev,
          [rankType]: {
            ...prev[rankType],
            files: prev[rankType].files.filter(f => f !== newFile),
            isProcessing: false,
            error: `缺少必需列: ${validation.missing.join(', ')} (已匹配: ${validation.matchedFields.join(', ') || '无'})`,
            columnInfo: sheet.headers,
          }
        }));
        return;
      }

      // 记录匹配的字段（用于调试）
      console.log(`[Validation] ${rankType} 已匹配字段:`, validation.matchedFields);

      // 转换为ParsedRankData
      const parsedData = convertToParsedRankData(excelData, rankType);

      // 添加到解析数据列表
      setUploadSlots(prev => ({
        ...prev,
        [rankType]: {
          ...prev[rankType],
          isProcessing: false,
          isValid: true,
          parsedData: [...prev[rankType].parsedData, parsedData],
          columnInfo: sheet.headers,
          error: null,
        }
      }));

    } catch (error) {
      // 移除刚才添加的文件
      setUploadSlots(prev => ({
        ...prev,
        [rankType]: {
          ...prev[rankType],
          files: prev[rankType].files.filter(f => f !== newFile),
          isProcessing: false,
          error: error instanceof Error ? error.message : '解析失败',
        }
      }));
    }
  };

  /**
   * 移除单个文件
   */
  const removeFile = (rankType: RankType, fileToRemove: File) => {
    setUploadSlots(prev => {
      const newFiles = prev[rankType].files.filter(f => f !== fileToRemove);
      const newParsedData = prev[rankType].parsedData.filter(d => d.fileName !== fileToRemove.name);

      return {
        ...prev,
        [rankType]: {
          ...prev[rankType],
          files: newFiles,
          parsedData: newParsedData,
          isValid: newParsedData.length > 0,
          error: null,
        }
      };
    });
  };

  /**
   * 清空某个榜单类型的所有文件
   */
  const clearRankType = (rankType: RankType) => {
    setUploadSlots(prev => ({
      ...prev,
      [rankType]: {
        ...prev[rankType],
        files: [],
        parsedData: [],
        isValid: false,
        error: null,
        columnInfo: [],
      }
    }));
  };

  /**
   * 移除文件（兼容旧版本）
        ...prev[rankType],
        file: null,
        isValid: false,
        error: null,
        parsedData: null,
        columnInfo: [],
      }
    }));
  };

  /**
   * 处理拖拽事件
   */
  const handleDragOver = (e: React.DragEvent, rankType: RankType) => {
    e.preventDefault();
    setIsDragging(rankType);
  };

  const handleDragLeave = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(null);
  };

  const handleDrop = (e: React.DragEvent, rankType: RankType) => {
    e.preventDefault();
    setIsDragging(null);

    const files = Array.from(e.dataTransfer.files);
    // ✅ 支持多文件上传
    for (const file of files) {
      if (file.name.endsWith('.xls') || file.name.endsWith('.xlsx')) {
        handleFileSelect(file, rankType);
      }
    }
  };

  /**
   * 开始数据处理
   */
  const startProcessing = () => {
    // 收集所有有效的parsedData（支持多个文件）
    const validData: ParsedRankData[] = [];

    for (const rankTypeStr in uploadSlots) {
      const rankType = rankTypeStr as RankType;
      const slot = uploadSlots[rankType];
      // ✅ 添加该榜单类型的所有解析数据
      for (const data of slot.parsedData) {
        validData.push(data);
      }
    }

    if (validData.length === 0) {
      setError('请至少上传一个有效的榜单文件');
      return;
    }

    // ✅ 新增：按周期类型分组（双周期对照）
    const currentPeriodFiles: typeof validData = [];
    const referencePeriodFiles: typeof validData = [];

    for (const data of validData) {
      const periodType = detectPeriodType(data.fileName);
      if (periodType === 'current') {
        currentPeriodFiles.push(data);
      } else {
        referencePeriodFiles.push(data);
      }
    }

    // 创建合并数据
    const mergedFileName = validData.length === 1
      ? validData[0].fileName
      : `${validData.length}个榜单文件`;

    const totalSize = validData.reduce((sum, d) => sum + (uploadSlots[d.rankType].files.reduce((s, f) => s + f.size, 0) || 0), 0);

    // 保存到Store（双周期格式）
    setRawData({
      fileName: mergedFileName,
      sheets: {},
      uploadedAt: new Date().toISOString(),
      fileSize: totalSize,
      // ✅ 双周期数据结构
      currentPeriod: {
        files: currentPeriodFiles,
        periodType: 'current',
      },
      referencePeriod: {
        files: referencePeriodFiles,
        periodType: 'reference',
      },
      // 兼容旧格式
      parsedFiles: validData,
    } as any);

    console.log('[StartProcessing] 双周期分组结果:', {
      fileName: mergedFileName,
      currentPeriod: `${currentPeriodFiles.length}个文件`,
      referencePeriod: `${referencePeriodFiles.length}个文件`,
      totalProducts: validData.reduce((sum, f) => sum + f.products.length, 0),
    });

    // 进入处理步骤
    setCurrentStep('processing');
    navigate('/v4.0/processing');
  };

  /**
   * 重置所有
   */
  const resetAll = () => {
    setUploadSlots({
      influencer: { rankType: 'influencer', files: [], isProcessing: false, isValid: false, error: null, parsedData: [], columnInfo: [] },
      video: { rankType: 'video', files: [], isProcessing: false, isValid: false, error: null, parsedData: [], columnInfo: [] },
      live: { rankType: 'live', files: [], isProcessing: false, isValid: false, error: null, parsedData: [], columnInfo: [] },
      card: { rankType: 'card', files: [], isProcessing: false, isValid: false, error: null, parsedData: [], columnInfo: [] },
      new: { rankType: 'new', files: [], isProcessing: false, isValid: false, error: null, parsedData: [], columnInfo: [] },
      total: { rankType: 'total', files: [], isProcessing: false, isValid: false, error: null, parsedData: [], columnInfo: [] },
      // ✅ 新增榜单槽位
      gmv: { rankType: 'gmv', files: [], isProcessing: false, isValid: false, error: null, parsedData: [], columnInfo: [] },
      surge: { rankType: 'surge', files: [], isProcessing: false, isValid: false, error: null, parsedData: [], columnInfo: [] },
      opportunity: { rankType: 'opportunity', files: [], isProcessing: false, isValid: false, error: null, parsedData: [], columnInfo: [] },
      // ✅ 新增：关键词榜单槽位
      keyword: { rankType: 'keyword', files: [], isProcessing: false, isValid: false, error: null, parsedData: [], columnInfo: [] },
    });
    setError(null);
  };

  // 计算统计数据
  const validSlots = Object.values(uploadSlots).filter(s => s.isValid);
  const totalProducts = validSlots.reduce((sum, s) => sum + s.parsedData.reduce((ps, d) => ps + d.products.length, 0), 0);

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 via-white to-purple-50">
      {/* Header */}
      <header className="border-b bg-white/80 backdrop-blur-sm sticky top-0 z-50">
        <div className="container mx-auto px-4 py-4">
          <div className="flex items-center justify-between">
            <div>
              <h1 className="text-2xl font-bold bg-gradient-to-r from-blue-600 to-purple-600 bg-clip-text text-transparent">
                TikTok选品系统 v4.0
              </h1>
              <p className="text-sm text-muted-foreground">固定榜单上传（10个入口）</p>
            </div>
            <div className="flex gap-2">
              <Button variant="outline" onClick={() => navigate('/v4.0')}>
                返回首页
              </Button>
            </div>
          </div>
        </div>
      </header>

      <main className="container mx-auto px-4 py-8">
        {/* Progress Steps */}
        <div className="max-w-4xl mx-auto mb-8">
          <div className="flex items-center justify-between">
            {[
              { step: '1', title: '数据上传', active: true },
              { step: '2', title: '数据处理', active: false },
              { step: '3', title: '分析看板', active: false },
            ].map((item, index) => (
              <div key={item.step} className="flex-1 flex items-center">
                <div className="flex-1">
                  <div className={`flex items-center justify-center w-10 h-10 rounded-full ${
                    item.active ? 'bg-gradient-to-br from-blue-600 to-purple-600 text-white' : 'bg-gray-200 text-gray-600'
                  } font-semibold`}>
                    {item.step}
                  </div>
                  <p className={`text-sm text-center mt-2 ${item.active ? 'font-semibold' : ''}`}>
                    {item.title}
                  </p>
                </div>
                {index < 2 && (
                  <div className={`flex-1 h-0.5 mx-2 ${item.active ? 'bg-gradient-to-r from-blue-600 to-purple-600' : 'bg-gray-200'}`} />
                )}
              </div>
            ))}
          </div>
        </div>

        <div className="max-w-6xl mx-auto space-y-6">
          {/* 统计信息 */}
          {validSlots.length > 0 && (
            <Card className="bg-gradient-to-r from-blue-50 to-purple-50 border-blue-200">
              <CardContent className="py-4">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-4">
                    <div className="text-center">
                      <p className="text-2xl font-bold text-blue-600">{validSlots.length}</p>
                      <p className="text-xs text-muted-foreground">已上传榜单</p>
                    </div>
                    <div className="h-8 w-px bg-gray-300" />
                    <div className="text-center">
                      <p className="text-2xl font-bold text-purple-600">{totalProducts.toLocaleString()}</p>
                      <p className="text-xs text-muted-foreground">总产品数</p>
                    </div>
                  </div>
                  <Button variant="outline" onClick={resetAll}>
                    重置所有
                  </Button>
                </div>
              </CardContent>
            </Card>
          )}

          {/* 9个上传区域 - 3x3 网格 */}
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-3 gap-4">
            {(Object.keys(RANK_TYPE_CONFIG) as RankType[]).map((rankType) => {
              const slot = uploadSlots[rankType];
              const config = RANK_TYPE_CONFIG[rankType];

              return (
                <Card
                  key={rankType}
                  className={`transition-all ${
                    isDragging === rankType
                      ? 'border-blue-500 bg-blue-50 ring-2 ring-blue-200'
                      : slot.isValid
                      ? 'border-green-300 bg-green-50/30'
                      : slot.error
                      ? 'border-red-300 bg-red-50/30'
                      : ''
                  }`}
                  onDragOver={(e) => handleDragOver(e, rankType)}
                  onDragLeave={handleDragLeave}
                  onDrop={(e) => handleDrop(e, rankType)}
                >
                  <CardHeader className="pb-3">
                    <div className="flex items-center gap-3">
                      <div className={`p-2 rounded-lg ${
                        slot.isValid
                          ? 'bg-green-100 text-green-600'
                          : slot.error
                          ? 'bg-red-100 text-red-600'
                          : 'bg-blue-100 text-blue-600'
                      }`}>
                        {config.icon}
                      </div>
                      <div>
                        <CardTitle className="text-base">{config.name}</CardTitle>
                        <CardDescription className="text-xs">{config.description}</CardDescription>
                      </div>
                    </div>
                  </CardHeader>

                  <CardContent>
                    {slot.files.length === 0 ? (
                      // 空状态 - 上传区域
                      <div className="border-2 border-dashed border-gray-200 rounded-lg p-6 text-center hover:border-gray-300 transition-colors">
                        <Upload className="h-8 w-8 mx-auto mb-2 text-gray-400" />
                        <p className="text-sm text-gray-600 mb-2">拖拽文件到此处，或点击选择</p>
                        <input
                          type="file"
                          accept=".xls,.xlsx"
                          multiple
                          className="hidden"
                          id={`file-upload-${rankType}`}
                          onChange={(e) => {
                            if (e.target.files) {
                              Array.from(e.target.files).forEach(file => {
                                if (file.name.endsWith('.xls') || file.name.endsWith('.xlsx')) {
                                  handleFileSelect(file, rankType);
                                }
                              });
                            }
                          }}
                        />
                        <label htmlFor={`file-upload-${rankType}`}>
                          <Button variant="outline" size="sm" asChild>
                            <span>选择文件（可多选）</span>
                          </Button>
                        </label>
                      </div>
                    ) : (
                      // 已上传状态 - 文件列表
                      <div className="space-y-3">
                        {/* 文件列表 */}
                        <div className="space-y-2">
                          {slot.files.map((file, index) => (
                            <div key={index} className="flex items-center justify-between p-2 bg-white rounded-lg border">
                              <div className="flex items-center gap-2 min-w-0 flex-1">
                                <FileSpreadsheet className="h-4 w-4 text-green-600 flex-shrink-0" />
                                <div className="min-w-0">
                                  <p className="text-sm font-medium truncate">{file.name}</p>
                                  <p className="text-xs text-muted-foreground">
                                    {(file.size / 1024).toFixed(1)} KB
                                  </p>
                                </div>
                              </div>
                              <Button
                                variant="ghost"
                                size="sm"
                                onClick={() => removeFile(rankType, file)}
                                disabled={slot.isProcessing}
                              >
                                <X className="h-3 w-3" />
                              </Button>
                            </div>
                          ))}
                        </div>

                        {/* 添加更多文件按钮 */}
                        <div className="pt-2 border-t">
                          <input
                            type="file"
                            accept=".xls,.xlsx"
                            multiple
                            className="hidden"
                            id={`file-add-${rankType}`}
                            onChange={(e) => {
                              if (e.target.files) {
                                Array.from(e.target.files).forEach(file => {
                                  if (file.name.endsWith('.xls') || file.name.endsWith('.xlsx')) {
                                    handleFileSelect(file, rankType);
                                  }
                                });
                              }
                            }}
                          />
                          <label htmlFor={`file-add-${rankType}`}>
                            <Button variant="outline" size="sm" asChild className="w-full">
                              <span>+ 添加更多文件</span>
                            </Button>
                          </label>
                        </div>

                        {/* 统计信息 */}
                        <div className="text-sm text-muted-foreground text-center">
                          共 {slot.files.length} 个文件 · {slot.parsedData.reduce((sum, d) => sum + d.products.length, 0)} 行数据
                        </div>

                        {/* 状态指示 */}
                        {slot.isProcessing ? (
                          <div className="flex items-center gap-2 text-sm text-blue-600 justify-center">
                            <Loader2 className="h-4 w-4 animate-spin" />
                            <span>解析中...</span>
                          </div>
                        ) : slot.error ? (
                          <div className="flex items-start gap-2 text-sm text-red-600">
                            <AlertCircle className="h-4 w-4 mt-0.5 flex-shrink-0" />
                            <span>{slot.error}</span>
                          </div>
                        ) : slot.isValid ? (
                          <div className="flex items-center gap-2 text-sm text-green-600 justify-center">
                            <Check className="h-4 w-4" />
                            <span>验证通过</span>
                          </div>
                        ) : null}

                        {/* 列信息 */}
                        {slot.columnInfo.length > 0 && (
                          <div className="text-xs text-muted-foreground">
                            <p>检测到 {slot.columnInfo.length} 列</p>
                            <p className="truncate">{slot.columnInfo.slice(0, 5).join(', ')}{slot.columnInfo.length > 5 ? '...' : ''}</p>
                          </div>
                        )}
                      </div>
                    )}
                  </CardContent>
                </Card>
              );
            })}
          </div>

          {/* 操作按钮 */}
          {validSlots.length > 0 && (
            <div className="flex justify-center gap-4 pt-4">
              <Button
                size="lg"
                onClick={startProcessing}
                className="px-8"
              >
                开始数据处理
              </Button>
              <Button
                size="lg"
                variant="outline"
                onClick={resetAll}
              >
                重新上传
              </Button>
            </div>
          )}

          {/* 字段映射说明 */}
          <Card>
            <CardHeader>
              <CardTitle>字段映射说明</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6 text-sm">
                <div>
                  <h4 className="font-semibold mb-2 text-blue-600">必需列</h4>
                  <ul className="space-y-1 text-muted-foreground">
                    <li>• 商品链接 - 产品图片URL</li>
                    <li>• 商品标题 - 产品名称</li>
                    <li>• 价格范围 - 价格区间（如 60.000₫ ~ 60.000₫）</li>
                    <li>• 商品评分 - 评分和评价数（如 4.8/5(535 条评价)）</li>
                    <li>• GMV - 销售额（如 $32万 ~ $55万）</li>
                    <li>• 点击量 - 销量/点击量（如 67万 ~ 114万）</li>
                    <li>• 店铺名称 - 店铺信息</li>
                  </ul>
                </div>
                <div>
                  <h4 className="font-semibold mb-2 text-purple-600">排名计算规则</h4>
                  <ul className="space-y-1 text-muted-foreground">
                    <li>• <strong>排名 = 行号</strong>（第1行=第1名，以此类推）</li>
                    <li>• flex 字段仅表示排名变化，不参与评分</li>
                    <li>• 所有榜单统一使用行号作为排名</li>
                    <li>• 视频链接列（视频榜/达人榜特有）</li>
                  </ul>
                </div>
              </div>
            </CardContent>
          </Card>

          {/* 使用提示 */}
          <Card>
            <CardHeader>
              <CardTitle>使用提示</CardTitle>
            </CardHeader>
            <CardContent>
              <ul className="space-y-2 text-sm text-muted-foreground">
                <li className="flex items-start gap-2">
                  <AlertCircle className="h-4 w-4 mt-0.5" />
                  <span>请确保每个榜单上传到对应的入口，数据才能正确关联</span>
                </li>
                <li className="flex items-start gap-2">
                  <AlertCircle className="h-4 w-4 mt-0.5" />
                  <span>总榜是评分的主要数据源，建议优先上传</span>
                </li>
                <li className="flex items-start gap-2">
                  <AlertCircle className="h-4 w-4 mt-0.5" />
                  <span>支持拖拽上传和点击选择两种方式</span>
                </li>
                <li className="flex items-start gap-2">
                  <AlertCircle className="h-4 w-4 mt-0.5" />
                  <span>文件格式：.xls 或 .xlsx，从TikTok榜单页面导出</span>
                </li>
              </ul>
            </CardContent>
          </Card>
        </div>
      </main>
    </div>
  );
}
