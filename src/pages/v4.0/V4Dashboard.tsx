/**
 * V4.0 分析看板页面（真实数据版本）
 * 三维流量融合、商机分层、红蓝海罗盘、视频资产库、数据导出
 */

import { useMemo, useState } from 'react';
import type { ScoredProduct } from '@/types/v4.0';
import { useNavigate } from 'react-router-dom';
import { useV4Store } from '@/stores/v4.0-store';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Badge } from '@/components/ui/badge';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from '@/components/ui/collapsible';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import {
  Pagination,
  PaginationContent,
  PaginationItem,
  PaginationLink,
  PaginationNext,
  PaginationPrevious,
} from '@/components/ui/pagination';
import { ArrowLeft, Download, RefreshCw, CheckCircle, AlertCircle, FileSpreadsheet, ChevronDown, ChevronUp } from 'lucide-react';

// 集成组件
import { DataTable } from '@/components/v4.0/dashboard/DataTable';
import { DualPeriodDashboard } from '@/components/v4.0/dual-period';
// import { ExportButton } from '@/components/v4.0/export/ExportButton';  // 临时禁用，排查 500 错误

/**
 * 导出视频资产为Excel
 */
const exportVideoAssets = (products: ScoredProduct[]) => {
  // 筛选有视频链接的产品
  const productsWithVideos = products.filter(p => p.videoLinks && p.videoLinks.length > 0);

  if (productsWithVideos.length === 0) {
    alert('没有视频链接可导出');
    return;
  }

  // 构建CSV数据
  const MAX_VIDEO_LINKS = 50; // 最多支持50个视频链接

  const headers = [
    '产品标题',
    '产品图片',
    '总评分',
    '社交爆火',
    '价差套利',
    '市场验证',
    '视频榜排名',
    '达人榜排名',
    '直播榜排名',
    '商品卡榜排名',
    '新品榜排名',
    '总榜排名',
    '商机类型',
    '视频链接数量',
    ...Array.from({ length: MAX_VIDEO_LINKS }, (_, i) => `视频链接${i + 1}`),
  ];

  const rows = productsWithVideos.map(product => {
    const videoLinks = product.videoLinks || [];
    return [
      `"${(product.title || '').replace(/"/g, '""')}"`,  // 处理包含引号的标题
      product.imageUrl || '',
      product.scores.totalScore.toFixed(1),
      product.scores.socialBuzz.toFixed(1),
      product.scores.priceArbitrage.toFixed(1),
      product.scores.marketValidation.toFixed(1),
      product.videoRank || '',
      product.influencerRank || '',
      product.liveRank || '',
      product.cardRank || '',
      product.newRank || '',
      product.totalRank || '',
      product.opportunityLayer?.opportunityType || '',
      videoLinks.length,
      ...Array.from({ length: MAX_VIDEO_LINKS }, (_, i) => videoLinks[i] || ''),
    ];
  });

  // 组合CSV内容
  const csvContent = [
    headers.join(','),
    ...rows.map(row => row.join(',')),
  ].join('\n');

  // 添加BOM以支持Excel正确识别UTF-8
  const BOM = '\uFEFF';
  const blob = new Blob([BOM + csvContent], { type: 'text/csv;charset=utf-8;' });

  // 创建下载链接
  const link = document.createElement('a');
  link.href = URL.createObjectURL(blob);
  link.download = `视频资产_${new Date().toISOString().slice(0, 10)}_${productsWithVideos.length}个产品.csv`;
  link.click();
  URL.revokeObjectURL(link.href);

  console.log(`[Export] 导出视频资产: ${productsWithVideos.length} 个产品`);
};

/**
 * 导出数据明细为CSV
 */
const exportDataDetail = (products: ScoredProduct[]) => {
  if (products.length === 0) {
    alert('没有数据可导出');
    return;
  }

  // CSV 表头
  const headers = [
    '产品ID', '标题', '分类', '总评分', '社交爆火', '价差套利', '市场验证',
    '视觉趋势', '视频互动', '价格竞争力', '增长潜力', '评价质量',
    '商机类型', '总榜排名', '视频榜排名', '直播榜排名', '商品卡榜排名', '新品榜排名',
    '总销量', '总GMV', '价格', '评分', '评价数', '视频链接数'
  ];

  // CSV 数据行
  const rows = products.map(p => [
    p.id,
    `"${(p.title || '').replace(/"/g, '""')}"`,
    p.category || '',
    p.scores.totalScore.toFixed(1),
    p.scores.socialBuzz.toFixed(1),
    p.scores.priceArbitrage.toFixed(1),
    p.scores.marketValidation.toFixed(1),
    p.scores.visualTrendMatch.toFixed(1),
    p.scores.videoEngagement.toFixed(1),
    p.scores.priceCompetitiveness.toFixed(1),
    p.scores.growthPotential.toFixed(1),
    p.scores.reviewQuality.toFixed(1),
    p.opportunityLayer?.opportunityType || '',
    p.totalRank || '',
    p.videoRank || '',
    p.liveRank || '',
    p.cardRank || '',
    p.newRank || '',
    p.totalSales || '',
    p.totalGMV || '',
    p.price ? `${p.price.min}-${p.price.max}` : '',
    p.rating || '',
    p.reviewCount || '',
    p.videoLinks?.length || 0
  ]);

  // 组合CSV内容
  const csvContent = [headers.join(','), ...rows.map(row => row.join(','))].join('\n');

  // 添加BOM以支持Excel正确识别UTF-8
  const BOM = '\uFEFF';
  const blob = new Blob([BOM + csvContent], { type: 'text/csv;charset=utf-8;' });

  // 创建下载链接
  const link = document.createElement('a');
  link.href = URL.createObjectURL(blob);
  link.download = `数据明细_${new Date().toISOString().slice(0, 10)}_${products.length}个产品.csv`;
  link.click();
  URL.revokeObjectURL(link.href);

  console.log(`[Export] 导出数据明细: ${products.length} 个产品`);
};

/**
 * 导出商机分层数据为CSV
 */
const exportOpportunityData = (products: ScoredProduct[], type: 'dark_horse' | 'blue_ocean' | 'red_ocean' | 'live_driven') => {
  const typeNames = {
    dark_horse: '黑马商机',
    blue_ocean: '蓝海商机',
    red_ocean: '红海商机',
    live_driven: '直播驱动'
  };

  const filteredProducts = products.filter(p => p.opportunityLayer?.opportunityType === type);

  if (filteredProducts.length === 0) {
    alert(`没有${typeNames[type]}数据可导出`);
    return;
  }

  // CSV 表头
  const headers = [
    '产品ID', '标题', '分类', '总评分', '商机类型', '置信度', '行动建议', '推理依据'
  ];

  // CSV 数据行
  const rows = filteredProducts.map(p => [
    p.id,
    `"${(p.title || '').replace(/"/g, '""')}"`,
    p.category || '',
    p.scores.totalScore.toFixed(1),
    p.opportunityLayer?.opportunityType || '',
    p.opportunityLayer?.confidence || '',
    `"${(p.opportunityLayer?.actionItems?.join('; ') || '').replace(/"/g, '""')}"`,
    `"${(p.opportunityLayer?.reasoning || '').replace(/"/g, '""')}"`
  ]);

  // 组合CSV内容
  const csvContent = [headers.join(','), ...rows.map(row => row.join(','))].join('\n');

  // 添加BOM
  const BOM = '\uFEFF';
  const blob = new Blob([BOM + csvContent], { type: 'text/csv;charset=utf-8;' });

  // 创建下载链接
  const link = document.createElement('a');
  link.href = URL.createObjectURL(blob);
  link.download = `${typeNames[type]}_${new Date().toISOString().slice(0, 10)}_${filteredProducts.length}个产品.csv`;
  link.click();
  URL.revokeObjectURL(link.href);

  console.log(`[Export] 导出${typeNames[type]}: ${filteredProducts.length} 个产品`);
};

/**
 * 导出三维流量数据为CSV
 */
const exportThreeDimData = (products: ScoredProduct[]) => {
  if (products.length === 0) {
    alert('没有数据可导出');
    return;
  }

  // CSV 表头
  const headers = [
    '产品ID', '标题', '分类', '总销量',
    '视频销量', '视频占比%', '商品卡销量', '商品卡占比%', '直播销量', '直播占比%',
    '视频榜排名', '商品卡榜排名', '直播榜排名'
  ];

  // CSV 数据行
  const rows = products.map(p => {
    const totalSales = p.totalSales || 0;
    const videoSales = p.videoRank ? Math.round(totalSales * 0.4) : 0;
    const cardSales = p.cardRank ? Math.round(totalSales * 0.35) : 0;
    const liveSales = p.liveRank ? Math.round(totalSales * 0.25) : 0;

    return [
      p.id,
      `"${(p.title || '').replace(/"/g, '""')}"`,
      p.category || '',
      totalSales,
      videoSales,
      totalSales > 0 ? ((videoSales / totalSales) * 100).toFixed(1) : 0,
      cardSales,
      totalSales > 0 ? ((cardSales / totalSales) * 100).toFixed(1) : 0,
      liveSales,
      totalSales > 0 ? ((liveSales / totalSales) * 100).toFixed(1) : 0,
      p.videoRank || '',
      p.cardRank || '',
      p.liveRank || ''
    ];
  });

  // 组合CSV内容
  const csvContent = [headers.join(','), ...rows.map(row => row.join(','))].join('\n');

  // 添加BOM
  const BOM = '\uFEFF';
  const blob = new Blob([BOM + csvContent], { type: 'text/csv;charset=utf-8;' });

  // 创建下载链接
  const link = document.createElement('a');
  link.href = URL.createObjectURL(blob);
  link.download = `三维流量分析_${new Date().toISOString().slice(0, 10)}_${products.length}个产品.csv`;
  link.click();
  URL.revokeObjectURL(link.href);

  console.log(`[Export] 导出三维流量数据: ${products.length} 个产品`);
};

/**
 * 导出红蓝海图数据为CSV
 */
const exportCompassData = (products: ScoredProduct[]) => {
  if (products.length === 0) {
    alert('没有数据可导出');
    return;
  }

  // CSV 表头
  const headers = [
    '产品ID', '标题', '分类', '总评分',
    '竞争度(排名倒数)', '市场验证分', '商机类型',
    '总榜排名', '总销量', '总GMV', '价格'
  ];

  // CSV 数据行
  const rows = products.map(p => {
    // 计算竞争度：排名越靠前竞争度越高
    const competitionScore = p.totalRank ? Math.max(0, 100 - p.totalRank) : 50;

    return [
      p.id,
      `"${(p.title || '').replace(/"/g, '""')}"`,
      p.category || '',
      p.scores.totalScore.toFixed(1),
      competitionScore.toFixed(1),
      p.scores.marketValidation.toFixed(1),
      p.opportunityLayer?.opportunityType || '',
      p.totalRank || '',
      p.totalSales || '',
      p.totalGMV || '',
      p.price ? `${p.price.min}-${p.price.max}` : ''
    ];
  });

  // 组合CSV内容
  const csvContent = [headers.join(','), ...rows.map(row => row.join(','))].join('\n');

  // 添加BOM
  const BOM = '\uFEFF';
  const blob = new Blob([BOM + csvContent], { type: 'text/csv;charset=utf-8;' });

  // 创建下载链接
  const link = document.createElement('a');
  link.href = URL.createObjectURL(blob);
  link.download = `红蓝海图_${new Date().toISOString().slice(0, 10)}_${products.length}个产品.csv`;
  link.click();
  URL.revokeObjectURL(link.href);

  console.log(`[Export] 导出红蓝海图数据: ${products.length} 个产品`);
};

export default function V4Dashboard() {
  const navigate = useNavigate();
  const { scoredData, rawData, reset } = useV4Store();

  /**
   * 分页状态
   */
  const [threeDimPage, setThreeDimPage] = useState(1);
  const [videoAssetsPage, setVideoAssetsPage] = useState(1);
  const itemsPerPage = 20;
  const videoAssetsPerPage = 12; // 视频资产每页12个（3*4）

  /**
   * 红蓝海图选中产品状态
   */
  const [selectedProduct, setSelectedProduct] = useState<ScoredProduct | null>(null);
  const [isProductDialogOpen, setIsProductDialogOpen] = useState(false);

  /**
   * 产品详情面板状态
   * ✅ 新增：默认显示评分排名第一的产品
   */
  const [diagnosticProduct, setDiagnosticProduct] = useState<ScoredProduct | null>(null);
  const [productSearchQuery, setProductSearchQuery] = useState('');

  // ✅ 初始化：设置默认产品为评分排名第一的产品
  useMemo(() => {
    if (scoredData?.products?.length > 0 && !diagnosticProduct) {
      // 按总评分排序，取第一名
      const topProduct = [...scoredData.products].sort((a, b) => b.scores.totalScore - a.scores.totalScore)[0];
      setDiagnosticProduct(topProduct);
    }
  }, [scoredData?.products, diagnosticProduct]);

  // ✅ 产品搜索功能
  const handleProductSearch = () => {
    if (!productSearchQuery.trim() || !scoredData?.products) return;

    const query = productSearchQuery.toLowerCase().trim();
    const matched = scoredData.products.find(p =>
      p.title.toLowerCase().includes(query)
    );

    if (matched) {
      setDiagnosticProduct(matched);
    } else {
      alert(`未找到包含"${productSearchQuery}"的产品`);
    }
  };

  /**
   * 商机分层展开状态
   */
  const [expandedOpportunities, setExpandedOpportunities] = useState({
    darkHorse: false,
    blueOcean: false,
    redOcean: false,
    liveDriven: false,
  });

  const toggleOpportunity = (type: keyof typeof expandedOpportunities) => {
    setExpandedOpportunities(prev => ({
      ...prev,
      [type]: !prev[type]
    }));
  };

  /**
   * ✅ 从真实数据计算统计
   */
  const stats = useMemo(() => {
    if (!scoredData || !scoredData.products || scoredData.products.length === 0) {
      console.log('[Test V4Dashboard] No data available');
      return {
        totalProducts: 0,
        avgScore: 0,
        highScoreCount: 0,
        darkHorseCount: 0,
        blueOceanCount: 0,
        redOceanCount: 0,
        liveDrivenCount: 0,
      };
    }

    const products = scoredData.products;
    const totalProducts = products.length;
    const avgScore = products.reduce((sum, p) => sum + p.scores.totalScore, 0) / totalProducts;
    const highScoreCount = products.filter(p => p.scores.totalScore >= 80).length;

    // 🔍 新增：检查图片URL在最终数据中的情况
    const productsWithImages = products.filter(p => p.imageUrl).length;
    console.log(`[Image Dashboard] 有图片的产品: ${productsWithImages}/${totalProducts}`);
    if (productsWithImages > 0) {
      console.log(`[Image Dashboard] 第一张图片URL:`, products.find(p => p.imageUrl)?.imageUrl);
      console.log(`[Image Dashboard] 前3个产品的图片情况:`, products.slice(0, 3).map(p => ({
        title: p.title.slice(0, 30),
        hasImage: !!p.imageUrl,
        imageUrl: p.imageUrl || 'null'
      })));
    }

    // 商机类型统计
    let darkHorseCount = 0;
    let blueOceanCount = 0;
    let redOceanCount = 0;
    let liveDrivenCount = 0;

    products.forEach(p => {
      const oppType = p.opportunityLayer?.opportunityType;
      if (oppType === 'dark_horse') darkHorseCount++;
      if (oppType === 'blue_ocean') blueOceanCount++;
      if (oppType === 'red_ocean') redOceanCount++;
      if (oppType === 'live_driven') liveDrivenCount++;
    });

    // ✅ 新增：新榜单统计
    const gmvCount = products.filter(p => p.gmvRank).length;
    const surgeCount = products.filter(p => p.surgeRank).length;
    const opportunityCount = products.filter(p => p.opportunityRank).length;

    const result = {
      totalProducts,
      avgScore,
      highScoreCount,
      darkHorseCount,
      blueOceanCount,
      redOceanCount,
      liveDrivenCount,
      // ✅ 新增榜单统计
      gmvCount,
      surgeCount,
      opportunityCount,
    };

    // 🔍 调试日志：验证统计结果
    console.log('[Test V4Dashboard] Stats:', result);

    return result;
  }, [scoredData]);


  /**
   * 重新开始
   */
  const handleRestart = () => {
    reset();
    navigate('/v4.0/upload');
  };

  // 检查是否有数据
  const hasData = scoredData && scoredData.products && scoredData.products.length > 0;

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
              <p className="text-sm text-muted-foreground">分析看板</p>
            </div>
            <div className="flex gap-2">
              <Button variant="outline" onClick={handleRestart}>
                <RefreshCw className="mr-2 h-4 w-4" />
                重新开始
              </Button>
              {/* <ExportButton disabled={!hasData} />  临时禁用，排查 500 错误 */}
            </div>
          </div>
        </div>
      </header>

      <main className="container mx-auto px-4 py-12">
        {/* ✅ 产品详情面板（原数据诊断面板） */}
        {hasData && scoredData.products.length > 0 && diagnosticProduct && (
          <Card className="mb-8 border-blue-200 bg-blue-50">
            <CardHeader>
              <div className="flex items-center justify-between">
                <CardTitle className="text-blue-900">🔍 产品详情面板</CardTitle>
                <div className="flex items-center gap-2">
                  {/* ✅ 产品搜索功能 */}
                  <div className="flex items-center gap-2">
                    <input
                      type="text"
                      placeholder="搜索产品名称..."
                      value={productSearchQuery}
                      onChange={(e) => setProductSearchQuery(e.target.value)}
                      onKeyDown={(e) => e.key === 'Enter' && handleProductSearch()}
                      className="px-3 py-1.5 text-sm border rounded-md w-64"
                    />
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={handleProductSearch}
                    >
                      搜索
                    </Button>
                  </div>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => {
                      console.log('[Diagnostic] Selected Product Full Data:', diagnosticProduct);
                      alert('已打印当前产品的完整数据到控制台，按F12查看');
                    }}
                  >
                    查看控制台日志
                  </Button>
                </div>
              </div>
              <CardDescription className="text-blue-700">
                当前展示: <strong>{diagnosticProduct.title}</strong> (综合评分: {diagnosticProduct.scores.totalScore.toFixed(1)})
              </CardDescription>
            </CardHeader>
            <CardContent>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-sm">
                {/* ✅ 产品原始数据详情 */}
                <div>
                  <h4 className="font-semibold mb-2 text-blue-900">产品原始数据</h4>
                  {(() => {
                    const p = diagnosticProduct;

                    // 检测该产品存在于哪些榜单（同时处理undefined和null）
                    const inInfluencer = p.influencerRank != null;
                    const inVideo = p.videoRank != null;
                    const inLive = p.liveRank != null;
                    const inCard = p.cardRank != null;
                    const inNew = p.newRank != null;
                    const inTotal = p.totalRank != null;
                    // ✅ 新增榜单检测
                    const inGmv = p.gmvRank != null;
                    const inSurge = p.surgeRank != null;
                    const inOpportunity = p.opportunityRank != null;

                    const inRanks = [];
                    if (inTotal) inRanks.push('销售总榜');
                    if (inInfluencer) inRanks.push('达人榜');
                    if (inVideo) inRanks.push('视频榜');
                    if (inLive) inRanks.push('直播榜');
                    if (inCard) inRanks.push('商品卡榜');
                    if (inNew) inRanks.push('新品榜');
                    // ✅ 新增榜单
                    if (inGmv) inRanks.push('GMV榜');
                    if (inSurge) inRanks.push('飙升榜');
                    if (inOpportunity) inRanks.push('机会榜');

                    return (
                      <div className="bg-white p-3 rounded border text-xs space-y-1">
                        <div><strong>标题:</strong> {p.title}</div>
                        <div><strong>所在榜单:</strong> {inRanks.length > 0 ? inRanks.join(', ') : '⚠️ 未识别到任何榜单'}</div>
                        <div><strong>总榜排名:</strong> {p.totalRank ?? 'null'}</div>
                        <div><strong>总销量:</strong> {p.totalSales ? p.totalSales.toLocaleString() : 'null'}</div>
                        <div><strong>总GMV:</strong> {p.totalGMV ? p.totalGMV.toLocaleString() : 'null'}</div>
                        <div><strong>评分:</strong> {p.rating ?? 'null'}</div>
                        <div><strong>评价数:</strong> {p.reviewCount ?? 'null'}</div>
                        <div><strong>价格:</strong> {p.price ? `${p.price.min.toLocaleString()}-${p.price.max.toLocaleString()} ₫` : 'null'}</div>
                        {/* ✅ 新增榜单字段显示 */}
                        {(inGmv || inSurge || inOpportunity) && (
                          <>
                            <div className="border-t pt-1 mt-1 text-blue-700">
                              <strong>新榜单数据:</strong>
                            </div>
                            {inGmv && <div><strong>GMV榜排名:</strong> #{p.gmvRank} (GMV: {p.gmvValue?.toLocaleString() ?? 'null'})</div>}
                            {inSurge && <div><strong>飙升榜排名:</strong> #{p.surgeRank} (增长率: {p.surgeRate ? `${p.surgeRate > 0 ? '+' : ''}${p.surgeRate.toFixed(0)}%` : 'null'})</div>}
                            {inOpportunity && <div><strong>机会榜排名:</strong> #{p.opportunityRank} (分数: {p.opportunityScore?.toFixed(1) ?? 'null'})</div>}
                          </>
                        )}
                        <div className={`border-t pt-1 mt-1 ${p.imageUrl ? 'text-green-600' : 'text-red-600'}`}>
                          <strong>图片URL:</strong> {p.imageUrl ? '✅ 有' : '❌ 无'}
                        </div>
                        {p.imageUrl && (
                          <div className="text-xs break-all text-blue-600">
                            {p.imageUrl.length > 50 ? p.imageUrl.slice(0, 50) + '...' : p.imageUrl}
                          </div>
                        )}
                        <div className={p.videoLinks && p.videoLinks.length > 0 ? 'text-green-600' : 'text-gray-400'}>
                          <strong>视频链接:</strong> {p.videoLinks?.length || 0} 个
                        </div>
                      </div>
                    );
                  })()}
                </div>

                {/* 榜单覆盖情况 */}
                <div>
                  <h4 className="font-semibold mb-2 text-blue-900">榜单覆盖情况</h4>
                  {(() => {
                    // ✅ 修复：检查整个数据集中是否有产品存在于各个榜单
                    const products = scoredData.products;

                    const rankStats = [
                      {
                        name: '达人榜',
                        hasProducts: products.some(p => p.influencerRank != null),
                        productCount: products.filter(p => p.influencerRank != null).length
                      },
                      {
                        name: '视频榜',
                        hasProducts: products.some(p => p.videoRank != null),
                        productCount: products.filter(p => p.videoRank != null).length
                      },
                      {
                        name: '直播榜',
                        hasProducts: products.some(p => p.liveRank != null),
                        productCount: products.filter(p => p.liveRank != null).length
                      },
                      {
                        name: '商品卡榜',
                        hasProducts: products.some(p => p.cardRank != null),
                        productCount: products.filter(p => p.cardRank != null).length
                      },
                      {
                        name: '新品榜',
                        hasProducts: products.some(p => p.newRank != null),
                        productCount: products.filter(p => p.newRank != null).length
                      },
                      {
                        name: '销售总榜',
                        hasProducts: products.some(p => p.totalRank != null),
                        productCount: products.filter(p => p.totalRank != null).length
                      },
                      // ✅ 新增榜单统计
                      {
                        name: 'GMV榜',
                        hasProducts: products.some(p => p.gmvRank != null),
                        productCount: products.filter(p => p.gmvRank != null).length
                      },
                      {
                        name: '飙升榜',
                        hasProducts: products.some(p => p.surgeRank != null),
                        productCount: products.filter(p => p.surgeRank != null).length
                      },
                      {
                        name: '机会榜',
                        hasProducts: products.some(p => p.opportunityRank != null),
                        productCount: products.filter(p => p.opportunityRank != null).length
                      },
                    ];

                    return (
                      <div className="bg-white p-3 rounded border text-xs space-y-1">
                        {rankStats.map(r => (
                          <div key={r.name} className="flex justify-between">
                            <span>{r.name}:</span>
                            <span className={r.hasProducts ? 'text-green-600' : 'text-red-600'}>
                              {r.hasProducts ? `✅ 已上传 (${r.productCount}个产品)` : '❌ 未上传'}
                            </span>
                          </div>
                        ))}
                      </div>
                    );
                  })()}
                </div>

                {/* ✅ 评分详情（8维度） */}
                <div>
                  <h4 className="font-semibold mb-2 text-blue-900">评分详情（8维度）</h4>
                  {(() => {
                    const s = diagnosticProduct.scores;
                    const scores = [
                      { name: '社交爆火 (25%)', value: s.socialBuzz },
                      { name: '价差套利 (20%)', value: s.priceArbitrage },
                      { name: '市场验证 (15%)', value: s.marketValidation },
                      { name: '视觉趋势 (10%)', value: s.visualTrendMatch },
                      { name: '视频互动 (10%)', value: s.videoEngagement },
                      { name: '价格竞争力 (10%)', value: s.priceCompetitiveness },
                      { name: '增长潜力 (5%)', value: s.growthPotential },
                      { name: '评价质量 (5%)', value: s.reviewQuality },
                    ];
                    return (
                      <div className="bg-white p-3 rounded border text-xs space-y-1">
                        {scores.map(sc => (
                          <div key={sc.name} className="flex justify-between">
                            <span>{sc.name}:</span>
                            <span className={sc.value > 0 ? 'text-green-600' : 'text-red-600'}>
                              {sc.value.toFixed(1)}
                            </span>
                          </div>
                        ))}
                        <div className="border-t pt-1 mt-1 flex justify-between font-bold">
                          <span>总分:</span>
                          <span className="text-blue-600">{s.totalScore.toFixed(1)}</span>
                        </div>
                      </div>
                    );
                  })()}
                </div>

                {/* ✅ 渠道表现分析 */}
                <div>
                  <h4 className="font-semibold mb-2 text-blue-900">渠道表现评分</h4>
                  {(() => {
                    const p = diagnosticProduct;
                    const cp = p.channelPerformance;
                    return (
                      <div className="bg-white p-3 rounded border text-xs space-y-1">
                        <div className="flex justify-between">
                          <span>达人渠道:</span>
                          <span className={cp.influencerScore > 0 ? 'text-green-600' : 'text-red-600'}>
                            {cp.influencerScore.toFixed(1)} (排名: {cp.influencerRank ?? '无'})
                          </span>
                        </div>
                        <div className="flex justify-between">
                          <span>视频渠道:</span>
                          <span className={cp.videoScore > 0 ? 'text-green-600' : 'text-red-600'}>
                            {cp.videoScore.toFixed(1)} (排名: {cp.videoRank ?? '无'})
                          </span>
                        </div>
                        <div className="flex justify-between">
                          <span>直播渠道:</span>
                          <span className={cp.liveScore > 0 ? 'text-green-600' : 'text-red-600'}>
                            {cp.liveScore.toFixed(1)} (排名: {cp.liveRank ?? '无'})
                          </span>
                        </div>
                        <div className="flex justify-between">
                          <span>商品卡渠道:</span>
                          <span className={cp.cardScore > 0 ? 'text-green-600' : 'text-red-600'}>
                            {cp.cardScore.toFixed(1)} (排名: {cp.cardRank ?? '无'})
                          </span>
                        </div>
                        <div className="border-t pt-1 mt-1 flex justify-between font-bold">
                          <span>最强渠道:</span>
                          <span className="text-blue-600">
                            {cp.bestChannel === 'video' ? '视频' :
                             cp.bestChannel === 'influencer' ? '达人' :
                             cp.bestChannel === 'live' ? '直播' :
                             cp.bestChannel === 'card' ? '商品卡' : '总榜'}
                          </span>
                        </div>
                      </div>
                    );
                  })()}
                </div>
              </div>

              {/* ✅ 数据质量警告 */}
              {diagnosticProduct.totalRank === null && (
                <Alert className="mt-4 bg-red-50 border-red-200">
                  <AlertCircle className="h-4 w-4 text-red-600" />
                  <AlertTitle className="text-red-900">缺少销售总榜数据</AlertTitle>
                  <AlertDescription className="text-red-700">
                    <p className="mb-2">
                      <strong>totalRank = null</strong>，说明没有上传"销售总榜"或文件名未被识别。
                    </p>
                    <p className="text-sm">
                      请确保上传的Excel文件名包含以下关键词之一：
                      <code className="ml-1 px-1 bg-white rounded">销售总榜</code>
                      <code className="ml-1 px-1 bg-white rounded">总榜</code>
                      <code className="ml-1 px-1 bg-white rounded">total</code>
                    </p>
                  </AlertDescription>
                </Alert>
              )}

              {(diagnosticProduct.title === '产品1' || diagnosticProduct.title.includes('产品')) && (
                <Alert className="mt-4 bg-yellow-50 border-yellow-200">
                  <AlertCircle className="h-4 w-4 text-yellow-600" />
                  <AlertTitle className="text-yellow-900">产品标题未正确提取</AlertTitle>
                  <AlertDescription className="text-yellow-700">
                    <p className="mb-2">
                      产品标题显示为"产品1..."，说明Excel列名未被识别。
                    </p>
                    <p className="text-sm">
                      请检查Excel文件是否包含以下列名（任意一个）：
                      <code className="ml-1 px-1 bg-white rounded">Title</code>
                      <code className="ml-1 px-1 bg-white rounded">Product Title</code>
                      <code className="ml-1 px-1 bg-white rounded">Product Name</code>
                      <code className="ml-1 px-1 bg-white rounded">Name</code>
                    </p>
                  </AlertDescription>
                </Alert>
              )}

              {scoredData.products.length > 1 &&
               scoredData.products[0].scores.totalScore === scoredData.products[1].scores.totalScore && (
                <Alert className="mt-4 bg-yellow-50 border-yellow-200">
                  <AlertCircle className="h-4 w-4 text-yellow-600" />
                  <AlertTitle className="text-yellow-900">评分完全相同</AlertTitle>
                  <AlertDescription className="text-yellow-700">
                    <p className="mb-2">
                      所有产品的评分都相同（{scoredData.products[0].scores.totalScore.toFixed(1)}分），
                      这是因为输入数据字段都是null，评分基于默认值计算。
                    </p>
                    <p className="text-sm">
                      请上传完整的榜单数据（特别是销售总榜）以获得差异化评分。
                    </p>
                  </AlertDescription>
                </Alert>
              )}
            </CardContent>
          </Card>
        )}
        {/* Stats Cards */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
          <Card>
            <CardHeader className="pb-3">
              <CardDescription>总商品数</CardDescription>
              <CardTitle className="text-3xl">{stats.totalProducts.toLocaleString()}</CardTitle>
            </CardHeader>
          </Card>
          <Card>
            <CardHeader className="pb-3">
              <CardDescription>平均评分</CardDescription>
              <CardTitle className="text-3xl">{stats.avgScore.toFixed(1)}</CardTitle>
            </CardHeader>
          </Card>
          <Card>
            <CardHeader className="pb-3">
              <CardDescription>高评分商品</CardDescription>
              <CardTitle className="text-3xl">{stats.highScoreCount.toLocaleString()}</CardTitle>
            </CardHeader>
          </Card>
          <Card>
            <CardHeader className="pb-3">
              <CardDescription>黑马商机</CardDescription>
              <CardTitle className="text-3xl text-green-600">{stats.darkHorseCount.toLocaleString()}</CardTitle>
            </CardHeader>
          </Card>
        </div>

        {/* 数据诊断提示 */}
        {(stats.blueOceanCount === 0 && stats.darkHorseCount === 0 && stats.liveDrivenCount === 0) && (
          <Alert className="mb-8 bg-yellow-50 border-yellow-200">
            <AlertTitle className="text-yellow-800">💡 数据分析提示</AlertTitle>
            <AlertDescription className="text-yellow-700">
              <p className="mb-2">当前所有产品都归为<strong>"红海商机"</strong>，可能原因：</p>
              <ul className="list-disc list-inside space-y-1 text-sm">
                <li>只有1种榜单类型（需要：视频榜、商品卡榜、直播榜、销售总榜）</li>
                <li>产品评分未达到"黑马"或"蓝海"的阈值（≥70分）</li>
                <li>直播占比低于50%（未达到"直播驱动"标准）</li>
              </ul>
              <p className="mt-2 text-sm">
                建议上传完整的6种榜单以获得更准确的三维流量融合分析。
              </p>
            </AlertDescription>
          </Alert>
        )}

        {/* Main Content Tabs */}
        {hasData ? (
          <Tabs defaultValue="data" className="space-y-6">
            <TabsList className="grid w-full grid-cols-6">
              <TabsTrigger value="data">数据明细</TabsTrigger>
              <TabsTrigger value="opportunity">商机分层</TabsTrigger>
              <TabsTrigger value="three-dim">三维流量</TabsTrigger>
              <TabsTrigger value="compass">红蓝海图</TabsTrigger>
              <TabsTrigger value="video">视频资产</TabsTrigger>
              <TabsTrigger value="dual-period">双周期对比</TabsTrigger>
            </TabsList>

            {/* 数据明细 */}
            <TabsContent value="data">
              <div className="space-y-4">
                <div className="flex justify-end">
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => exportDataDetail(scoredData.products)}
                    className="gap-2"
                  >
                    <Download className="w-4 h-4" />
                    导出数据明细
                  </Button>
                </div>
                <DataTable products={scoredData.products} />
              </div>
            </TabsContent>

            {/* 商机分层 */}
            <TabsContent value="opportunity">
              <div className="space-y-4">
                {/* 导出按钮区域 */}
                <div className="flex flex-wrap justify-end gap-2">
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => exportOpportunityData(scoredData.products, 'dark_horse')}
                    className="gap-2 border-green-200 hover:bg-green-50"
                  >
                    <Download className="w-4 h-4" />
                    导出黑马
                  </Button>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => exportOpportunityData(scoredData.products, 'blue_ocean')}
                    className="gap-2 border-blue-200 hover:bg-blue-50"
                  >
                    <Download className="w-4 h-4" />
                    导出蓝海
                  </Button>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => exportOpportunityData(scoredData.products, 'red_ocean')}
                    className="gap-2 border-red-200 hover:bg-red-50"
                  >
                    <Download className="w-4 h-4" />
                    导出红海
                  </Button>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => exportOpportunityData(scoredData.products, 'live_driven')}
                    className="gap-2 border-purple-200 hover:bg-purple-50"
                  >
                    <Download className="w-4 h-4" />
                    导出直播驱动
                  </Button>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  {/* 黑马 */}
                  <Card className="border-green-500">
                  <Collapsible open={expandedOpportunities.darkHorse} onOpenChange={() => toggleOpportunity('darkHorse')}>
                    <CardHeader>
                      <CollapsibleTrigger className="w-full cursor-pointer">
                        <div className="flex items-center justify-between">
                          <CardTitle className="text-green-700">🐴 黑马商机</CardTitle>
                          <div className="flex items-center gap-2">
                            <Badge variant="secondary" className="bg-green-100 text-green-800">
                              {stats.darkHorseCount}
                            </Badge>
                            {expandedOpportunities.darkHorse ? (
                              <ChevronUp className="h-5 w-5 text-green-600" />
                            ) : (
                              <ChevronDown className="h-5 w-5 text-green-600" />
                            )}
                          </div>
                        </div>
                        <CardDescription className="text-left mt-2">高增长 + 低竞争 → 早期进入，抢占先机</CardDescription>
                      </CollapsibleTrigger>
                    </CardHeader>
                    <CollapsibleContent>
                      <CardContent>
                        <div className="space-y-3 max-h-[400px] overflow-y-auto">
                          {scoredData.products
                            .filter(p => p.opportunityLayer?.opportunityType === 'dark_horse')
                            .map((product, idx) => (
                            <div key={`dark-${idx}`} className="p-3 bg-green-50 rounded-lg">
                              <div className="flex gap-3">
                                {/* 产品图片 */}
                                <div className="w-16 h-16 bg-white rounded overflow-hidden flex-shrink-0">
                                  {product.imageUrl ? (
                                    <img
                                      src={product.imageUrl}
                                      alt={product.title}
                                      className="w-full h-full object-cover"
                                      onError={(e) => {
                                        (e.target as HTMLImageElement).outerHTML = '<div class="w-full h-full flex items-center justify-center bg-green-100 text-green-400 text-2xl">🐴</div>';
                                      }}
                                    />
                                  ) : (
                                    <div className="w-full h-full flex items-center justify-center bg-green-100 text-2xl">🐴</div>
                                  )}
                                </div>
                                {/* 产品信息 */}
                                <div className="flex-1 min-w-0">
                                  <p className="font-medium truncate" title={product.title}>
                                    {product.title}
                                  </p>
                                  <div className="flex items-center gap-2 mt-1">
                                    <Badge className="text-xs">{product.scores.totalScore.toFixed(1)}</Badge>
                                    {product.videoRank && <Badge variant="outline" className="text-xs">视频#{product.videoRank}</Badge>}
                                  </div>
                                  <p className="text-xs text-muted-foreground mt-1">
                                    {product.opportunityLayer?.actionItems?.[0] || '快速跟进，推出类似产品'}
                                  </p>
                                </div>
                              </div>
                            </div>
                          ))}
                          {stats.darkHorseCount === 0 && (
                            <p className="text-sm text-muted-foreground text-center py-4">暂无黑马商机</p>
                          )}
                        </div>
                      </CardContent>
                    </CollapsibleContent>
                  </Collapsible>
                </Card>

                {/* 蓝海 */}
                <Card className="border-blue-500">
                  <Collapsible open={expandedOpportunities.blueOcean} onOpenChange={() => toggleOpportunity('blueOcean')}>
                    <CardHeader>
                      <CollapsibleTrigger className="w-full cursor-pointer">
                        <div className="flex items-center justify-between">
                          <CardTitle className="text-blue-700">🌊 蓝海商机</CardTitle>
                          <div className="flex items-center gap-2">
                            <Badge variant="secondary" className="bg-blue-100 text-blue-800">
                              {stats.blueOceanCount}
                            </Badge>
                            {expandedOpportunities.blueOcean ? (
                              <ChevronUp className="h-5 w-5 text-blue-600" />
                            ) : (
                              <ChevronDown className="h-5 w-5 text-blue-600" />
                            )}
                          </div>
                        </div>
                        <CardDescription className="text-left mt-2">低竞争 + 高评分 → 市场空白，潜力巨大</CardDescription>
                      </CollapsibleTrigger>
                    </CardHeader>
                    <CollapsibleContent>
                      <CardContent>
                        <div className="space-y-3 max-h-[400px] overflow-y-auto">
                          {scoredData.products
                            .filter(p => p.opportunityLayer?.opportunityType === 'blue_ocean')
                            .map((product, idx) => (
                            <div key={`blue-${idx}`} className="p-3 bg-blue-50 rounded-lg">
                              <div className="flex gap-3">
                                {/* 产品图片 */}
                                <div className="w-16 h-16 bg-white rounded overflow-hidden flex-shrink-0">
                                  {product.imageUrl ? (
                                    <img
                                      src={product.imageUrl}
                                      alt={product.title}
                                      className="w-full h-full object-cover"
                                      onError={(e) => {
                                        (e.target as HTMLImageElement).outerHTML = '<div class="w-full h-full flex items-center justify-center bg-blue-100 text-blue-400 text-2xl">🌊</div>';
                                      }}
                                    />
                                  ) : (
                                    <div className="w-full h-full flex items-center justify-center bg-blue-100 text-2xl">🌊</div>
                                  )}
                                </div>
                                {/* 产品信息 */}
                                <div className="flex-1 min-w-0">
                                  <p className="font-medium truncate" title={product.title}>
                                    {product.title}
                                  </p>
                                  <div className="flex items-center gap-2 mt-1">
                                    <Badge className="text-xs">{product.scores.totalScore.toFixed(1)}</Badge>
                                    {product.videoRank && <Badge variant="outline" className="text-xs">视频#{product.videoRank}</Badge>}
                                  </div>
                                  <p className="text-xs text-muted-foreground mt-1">
                                    {product.opportunityLayer?.actionItems?.[0] || '深入研究市场需求'}
                                  </p>
                                </div>
                              </div>
                            </div>
                          ))}
                          {stats.blueOceanCount === 0 && (
                            <p className="text-sm text-muted-foreground text-center py-4">暂无蓝海商机</p>
                          )}
                        </div>
                      </CardContent>
                    </CollapsibleContent>
                  </Collapsible>
                </Card>

                {/* 红海 */}
                <Card className="border-red-500">
                  <Collapsible open={expandedOpportunities.redOcean} onOpenChange={() => toggleOpportunity('redOcean')}>
                    <CardHeader>
                      <CollapsibleTrigger className="w-full cursor-pointer">
                        <div className="flex items-center justify-between">
                          <CardTitle className="text-red-700">🔴 红海商机</CardTitle>
                          <div className="flex items-center gap-2">
                            <Badge variant="secondary" className="bg-red-100 text-red-800">
                              {stats.redOceanCount}
                            </Badge>
                            {expandedOpportunities.redOcean ? (
                              <ChevronUp className="h-5 w-5 text-red-600" />
                            ) : (
                              <ChevronDown className="h-5 w-5 text-red-600" />
                            )}
                          </div>
                        </div>
                        <CardDescription className="text-left mt-2">高销量 + 高竞争 → 需要差异化突破</CardDescription>
                      </CollapsibleTrigger>
                    </CardHeader>
                    <CollapsibleContent>
                      <CardContent>
                        <div className="space-y-3 max-h-[400px] overflow-y-auto">
                          {scoredData.products
                            .filter(p => p.opportunityLayer?.opportunityType === 'red_ocean')
                            .map((product, idx) => (
                            <div key={`red-${idx}`} className="p-3 bg-red-50 rounded-lg">
                              <div className="flex gap-3">
                                {/* 产品图片 */}
                                <div className="w-16 h-16 bg-white rounded overflow-hidden flex-shrink-0">
                                  {product.imageUrl ? (
                                    <img
                                      src={product.imageUrl}
                                      alt={product.title}
                                      className="w-full h-full object-cover"
                                      onError={(e) => {
                                        (e.target as HTMLImageElement).outerHTML = '<div class="w-full h-full flex items-center justify-center bg-red-100 text-red-400 text-2xl">🔴</div>';
                                      }}
                                    />
                                  ) : (
                                    <div className="w-full h-full flex items-center justify-center bg-red-100 text-2xl">🔴</div>
                                  )}
                                </div>
                                {/* 产品信息 */}
                                <div className="flex-1 min-w-0">
                                  <p className="font-medium truncate" title={product.title}>
                                    {product.title}
                                  </p>
                                  <div className="flex items-center gap-2 mt-1">
                                    <Badge className="text-xs">{product.scores.totalScore.toFixed(1)}</Badge>
                                    {product.totalRank && <Badge variant="outline" className="text-xs">总榜#{product.totalRank}</Badge>}
                                  </div>
                                  <p className="text-xs text-muted-foreground mt-1">
                                    {product.opportunityLayer?.actionItems?.[0] || '寻找细分市场'}
                                  </p>
                                </div>
                              </div>
                            </div>
                          ))}
                          {stats.redOceanCount === 0 && (
                            <p className="text-sm text-muted-foreground text-center py-4">暂无红海商机</p>
                          )}
                        </div>
                      </CardContent>
                    </CollapsibleContent>
                  </Collapsible>
                </Card>

                {/* 直播驱动 */}
                <Card className="border-purple-500">
                  <Collapsible open={expandedOpportunities.liveDriven} onOpenChange={() => toggleOpportunity('liveDriven')}>
                    <CardHeader>
                      <CollapsibleTrigger className="w-full cursor-pointer">
                        <div className="flex items-center justify-between">
                          <CardTitle className="text-purple-700">📺 直播驱动商机</CardTitle>
                          <div className="flex items-center gap-2">
                            <Badge variant="secondary" className="bg-purple-100 text-purple-800">
                              {stats.liveDrivenCount}
                            </Badge>
                            {expandedOpportunities.liveDriven ? (
                              <ChevronUp className="h-5 w-5 text-purple-600" />
                            ) : (
                              <ChevronDown className="h-5 w-5 text-purple-600" />
                            )}
                          </div>
                        </div>
                        <CardDescription className="text-left mt-2">高直播占比 → 直播带货潜力巨大</CardDescription>
                      </CollapsibleTrigger>
                    </CardHeader>
                    <CollapsibleContent>
                      <CardContent>
                        <div className="space-y-3 max-h-[400px] overflow-y-auto">
                          {scoredData.products
                            .filter(p => p.opportunityLayer?.opportunityType === 'live_driven')
                            .map((product, idx) => (
                            <div key={`live-${idx}`} className="p-3 bg-purple-50 rounded-lg">
                              <div className="flex gap-3">
                                {/* 产品图片 */}
                                <div className="w-16 h-16 bg-white rounded overflow-hidden flex-shrink-0">
                                  {product.imageUrl ? (
                                    <img
                                      src={product.imageUrl}
                                      alt={product.title}
                                      className="w-full h-full object-cover"
                                      onError={(e) => {
                                        (e.target as HTMLImageElement).outerHTML = '<div class="w-full h-full flex items-center justify-center bg-purple-100 text-purple-400 text-2xl">📺</div>';
                                      }}
                                    />
                                  ) : (
                                    <div className="w-full h-full flex items-center justify-center bg-purple-100 text-2xl">📺</div>
                                  )}
                                </div>
                                {/* 产品信息 */}
                                <div className="flex-1 min-w-0">
                                  <p className="font-medium truncate" title={product.title}>
                                    {product.title}
                                  </p>
                                  <div className="flex items-center gap-2 mt-1">
                                    <Badge className="text-xs">{product.scores.totalScore.toFixed(1)}</Badge>
                                    {product.liveRank && <Badge variant="outline" className="text-xs">直播#{product.liveRank}</Badge>}
                                  </div>
                                  <p className="text-xs text-muted-foreground mt-1">
                                    {product.opportunityLayer?.actionItems?.[0] || 'BD达人合作，不要自己播'}
                                  </p>
                                </div>
                              </div>
                            </div>
                          ))}
                          {stats.liveDrivenCount === 0 && (
                            <p className="text-sm text-muted-foreground text-center py-4">暂无直播驱动商机</p>
                          )}
                        </div>
                      </CardContent>
                    </CollapsibleContent>
                  </Collapsible>
                </Card>
              </div>
              </div>
            </TabsContent>

            {/* 三维流量 */}
            <TabsContent value="three-dim">
              <Card>
                <CardHeader>
                  <div className="flex justify-between items-start">
                    <div>
                      <CardTitle>渠道表现分析</CardTitle>
                      <CardDescription>达人榜 + 视频榜 + 商品卡榜 + 直播榜 → 渠道分布</CardDescription>
                    </div>
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => exportThreeDimData(scoredData.products)}
                      className="gap-2"
                    >
                      <Download className="w-4 h-4" />
                      导出三维流量
                    </Button>
                  </div>
                </CardHeader>
                <CardContent>
                  {/* 分页信息 */}
                  {(() => {
                    const filteredProducts = scoredData.products.filter(p => p.channelPerformance && (
                      p.influencerRank || p.videoRank || p.cardRank || p.liveRank
                    ));
                    const totalPages = Math.ceil(filteredProducts.length / itemsPerPage);
                    const startIndex = (threeDimPage - 1) * itemsPerPage;
                    const paginatedProducts = filteredProducts.slice(startIndex, startIndex + itemsPerPage);

                    return (
                      <>
                        <div className="flex justify-between items-center mb-4">
                          <p className="text-sm text-muted-foreground">
                            共 {filteredProducts.length} 个产品，第 {threeDimPage} / {Math.max(1, totalPages)} 页
                          </p>
                        </div>

                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                          {paginatedProducts.map((product, idx) => {
                        const cp = product.channelPerformance;
                        return (
                          <div key={`fusion-${idx}`} className="p-4 border rounded-lg">
                            <div className="flex gap-3">
                              {/* 产品图片 */}
                              <div className="w-20 h-20 bg-gray-100 rounded overflow-hidden flex-shrink-0">
                                {product.imageUrl ? (
                                  <img
                                    src={product.imageUrl}
                                    alt={product.title}
                                    className="w-full h-full object-cover"
                                    onError={(e) => {
                                      (e.target as HTMLImageElement).outerHTML = '<div class="w-full h-full flex items-center justify-center bg-gradient-to-br from-blue-50 to-purple-50 text-2xl">📊</div>';
                                    }}
                                  />
                                ) : (
                                  <div className="w-full h-full flex items-center justify-center bg-gradient-to-br from-blue-50 to-purple-50 text-2xl">📊</div>
                                )}
                              </div>

                              {/* 产品信息和渠道分析 */}
                              <div className="flex-1 min-w-0">
                                <h4 className="font-medium text-sm mb-1 truncate" title={product.title}>
                                  {product.title}
                                </h4>
                                <p className="text-xs text-muted-foreground mb-2">
                                  最强渠道: <span className={`font-semibold ${
                                    cp.bestChannel === 'influencer' ? 'text-blue-600' :
                                    cp.bestChannel === 'video' ? 'text-green-600' :
                                    cp.bestChannel === 'card' ? 'text-orange-600' :
                                    cp.bestChannel === 'live' ? 'text-purple-600' :
                                    'text-gray-600'
                                  }`}>
                                    {cp.bestChannel === 'influencer' ? '达人' :
                                      cp.bestChannel === 'video' ? '视频' :
                                      cp.bestChannel === 'card' ? '商品卡' :
                                      cp.bestChannel === 'live' ? '直播' :
                                      cp.bestChannel === 'total' ? '总榜' : '新品'}
                                  </span>
                                </p>

                                {/* 渠道评分条（紧凑版） */}
                                <div className="space-y-1">
                                  {cp.influencerScore > 0 && (
                                    <div className="flex items-center gap-1">
                                      <span className="text-xs w-8 text-blue-600">达人</span>
                                      <div className="flex-1 h-2 bg-gray-100 rounded-full overflow-hidden">
                                        <div className="h-full bg-blue-500" style={{ width: `${cp.influencerScore}%` }} />
                                      </div>
                                      <span className="text-xs w-10 text-right">{product.influencerRank ? `#${product.influencerRank}` : '-'}</span>
                                    </div>
                                  )}
                                  {cp.videoScore > 0 && (
                                    <div className="flex items-center gap-1">
                                      <span className="text-xs w-8 text-green-600">视频</span>
                                      <div className="flex-1 h-2 bg-gray-100 rounded-full overflow-hidden">
                                        <div className="h-full bg-green-500" style={{ width: `${cp.videoScore}%` }} />
                                      </div>
                                      <span className="text-xs w-10 text-right">{product.videoRank ? `#${product.videoRank}` : '-'}</span>
                                    </div>
                                  )}
                                  {cp.cardScore > 0 && (
                                    <div className="flex items-center gap-1">
                                      <span className="text-xs w-8 text-orange-600">商品卡</span>
                                      <div className="flex-1 h-2 bg-gray-100 rounded-full overflow-hidden">
                                        <div className="h-full bg-orange-500" style={{ width: `${cp.cardScore}%` }} />
                                      </div>
                                      <span className="text-xs w-10 text-right">{product.cardRank ? `#${product.cardRank}` : '-'}</span>
                                    </div>
                                  )}
                                  {cp.liveScore > 0 && (
                                    <div className="flex items-center gap-1">
                                      <span className="text-xs w-8 text-purple-600">直播</span>
                                      <div className="flex-1 h-2 bg-gray-100 rounded-full overflow-hidden">
                                        <div className="h-full bg-purple-500" style={{ width: `${cp.liveScore}%` }} />
                                      </div>
                                      <span className="text-xs w-10 text-right">{product.liveRank ? `#${product.liveRank}` : '-'}</span>
                                    </div>
                                  )}
                                </div>
                              </div>
                            </div>
                          </div>
                        );
                      })}
                        </div>

                        {/* 分页控件 */}
                        {filteredProducts.length > itemsPerPage && (
                          <div className="mt-6">
                            <Pagination>
                              <PaginationContent>
                                <PaginationItem>
                                  <PaginationPrevious
                                    onClick={() => setThreeDimPage(p => Math.max(1, p - 1))}
                                    className={threeDimPage <= 1 ? 'pointer-events-none opacity-50' : 'cursor-pointer'}
                                  />
                                </PaginationItem>
                                {Array.from({ length: Math.min(5, totalPages) }, (_, i) => {
                                  let pageNum;
                                  if (totalPages <= 5) {
                                    pageNum = i + 1;
                                  } else if (threeDimPage <= 3) {
                                    pageNum = i + 1;
                                  } else if (threeDimPage >= totalPages - 2) {
                                    pageNum = totalPages - 4 + i;
                                  } else {
                                    pageNum = threeDimPage - 2 + i;
                                  }
                                  return (
                                    <PaginationItem key={pageNum}>
                                      <PaginationLink
                                        isActive={threeDimPage === pageNum}
                                        onClick={() => setThreeDimPage(pageNum)}
                                        className="cursor-pointer"
                                      >
                                        {pageNum}
                                      </PaginationLink>
                                    </PaginationItem>
                                  );
                                })}
                                <PaginationItem>
                                  <PaginationNext
                                    onClick={() => setThreeDimPage(p => Math.min(totalPages, p + 1))}
                                    className={threeDimPage >= totalPages ? 'pointer-events-none opacity-50' : 'cursor-pointer'}
                                  />
                                </PaginationItem>
                              </PaginationContent>
                            </Pagination>
                          </div>
                        )}
                      </>
                    );
                  })()}

                  {(() => {
                    const filteredProducts = scoredData.products.filter(p => p.channelPerformance && (
                      p.influencerRank || p.videoRank || p.cardRank || p.liveRank
                    ));
                    if (filteredProducts.length === 0) {
                      return (
                        <div className="text-center py-12 text-muted-foreground">
                          <CheckCircle className="h-16 w-16 mx-auto mb-4 text-gray-400" />
                          <p className="mb-4 text-lg font-semibold">暂无渠道数据</p>
                          <p className="text-sm max-w-md mx-auto">
                            需要上传多个榜单（达人榜、视频榜、商品卡榜、直播榜）才能进行渠道对比分析。
                            <br />
                            当前只有 {scoredData.products.length > 0 && scoredData.products[0].influencerRank ? '达人榜' : '部分'} 数据。
                          </p>
                        </div>
                      );
                    }
                    return null;
                  })()}
                </CardContent>
              </Card>
            </TabsContent>

            {/* 红蓝海图 */}
            <TabsContent value="compass">
              <Card>
                <CardHeader>
                  <div className="flex justify-between items-start">
                    <div>
                      <CardTitle>红蓝海罗盘</CardTitle>
                      <CardDescription>竞争度（横轴）vs 机会度（纵轴）→ 快速定位市场空白</CardDescription>
                    </div>
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => exportCompassData(scoredData.products)}
                      className="gap-2"
                    >
                      <Download className="w-4 h-4" />
                      导出红蓝海图
                    </Button>
                  </div>
                </CardHeader>
                <CardContent>
                  {/* 图例 */}
                  <div className="flex flex-wrap gap-4 mb-6 justify-center text-sm">
                    <div className="flex items-center gap-2">
                      <div className="w-4 h-4 rounded-full bg-green-500"></div>
                      <span>黑马商机（高增长+低竞争）</span>
                    </div>
                    <div className="flex items-center gap-2">
                      <div className="w-4 h-4 rounded-full bg-blue-500"></div>
                      <span>蓝海商机（低竞争+高评分）</span>
                    </div>
                    <div className="flex items-center gap-2">
                      <div className="w-4 h-4 rounded-full bg-red-500"></div>
                      <span>红海商机（高销量+高竞争）</span>
                    </div>
                    <div className="flex items-center gap-2">
                      <div className="w-4 h-4 rounded-full bg-purple-500"></div>
                      <span>直播驱动（高直播占比）</span>
                    </div>
                  </div>

                  {/* 散点图容器 */}
                  <div className="relative w-full aspect-[4/3] max-h-[600px] border rounded-lg bg-gradient-to-br from-blue-50 to-purple-50 p-4">
                    {/* 坐标轴标签 */}
                    <div className="absolute bottom-2 left-1/2 -translate-x-1/2 text-sm text-muted-foreground">
                      ← 竞争度低（排名靠后） | 竞争度高（排名靠前） →
                    </div>
                    <div className="absolute left-2 top-1/2 -translate-y-1/2 -rotate-90 text-sm text-muted-foreground whitespace-nowrap">
                      ← 机会度低 | 机会度高（评分高） →
                    </div>

                    {/* 产品散点 */}
                    <div className="w-full h-full relative">
                      {scoredData.products.slice(0, 200).map((product, idx) => {
                        const oppType = product.opportunityLayer?.opportunityType || 'red_ocean';
                        const score = product.scores.totalScore;

                        // 计算竞争度（基于总榜排名，排名越靠前竞争越激烈）
                        // 假设榜单最多1000个产品
                        const competitionLevel = product.totalRank
                          ? Math.max(0, 100 - (product.totalRank / 1000 * 100))
                          : 50; // 没有排名默认中等竞争

                        // 计算机会度（基于评分）
                        const opportunityLevel = score;

                        // 颜色映射
                        const getColor = (type: string) => {
                          switch (type) {
                            case 'dark_horse': return 'bg-green-500 hover:bg-green-600';
                            case 'blue_ocean': return 'bg-blue-500 hover:bg-blue-600';
                            case 'live_driven': return 'bg-purple-500 hover:bg-purple-600';
                            default: return 'bg-red-500 hover:bg-red-600';
                          }
                        };

                        return (
                          <div
                            key={`compass-${idx}`}
                            className={`absolute w-3 h-3 rounded-full cursor-pointer ${getColor(oppType)} transition-transform hover:scale-150`}
                            style={{
                              left: `${competitionLevel}%`,
                              top: `${100 - opportunityLevel}%`,
                              transform: 'translate(-50%, -50%)',
                            }}
                            title={`${product.title}\n竞争度: ${competitionLevel.toFixed(0)}%\n机会度: ${opportunityLevel.toFixed(0)}%\n评分: ${score.toFixed(1)}`}
                            onClick={() => {
                              setSelectedProduct(product);
                              setIsProductDialogOpen(true);
                            }}
                          />
                        );
                      })}
                    </div>

                    {/* 分区线 */}
                    <div className="absolute inset-0 pointer-events-none">
                      {/* 垂直中线 */}
                      <div className="absolute left-1/2 top-0 bottom-0 w-px bg-gray-300 border-l border-dashed border-gray-400"></div>
                      {/* 水平中线 */}
                      <div className="absolute top-1/2 left-0 right-0 h-px bg-gray-300 border-t border-dashed border-gray-400"></div>
                    </div>

                    {/* 分区标签 */}
                    <div className="absolute top-4 right-4 text-xs text-green-700 bg-green-100 px-2 py-1 rounded">
                      高机会 + 低竞争 = 黑马区
                    </div>
                    <div className="absolute bottom-4 left-4 text-xs text-red-700 bg-red-100 px-2 py-1 rounded">
                      低机会 + 高竞争 = 红海区
                    </div>
                  </div>

                  {scoredData.products.length > 200 && (
                    <p className="text-center text-sm text-muted-foreground mt-4">
                      仅显示前 200 个产品的散点分布（共 {scoredData.products.length} 个）
                    </p>
                  )}

                  {/* 产品详情弹窗 */}
                  <Dialog open={isProductDialogOpen} onOpenChange={setIsProductDialogOpen}>
                    <DialogContent className="max-w-md">
                      <DialogHeader>
                        <DialogTitle>商品详情</DialogTitle>
                        <DialogDescription>
                          点击散点图上的点查看商品详细信息
                        </DialogDescription>
                      </DialogHeader>
                      {selectedProduct && (
                        <div className="space-y-4">
                          {/* 产品图片 */}
                          <div className="aspect-square bg-gray-100 rounded-lg overflow-hidden">
                            {selectedProduct.imageUrl ? (
                              <img
                                src={selectedProduct.imageUrl}
                                alt={selectedProduct.title}
                                className="w-full h-full object-cover"
                                onError={(e) => {
                                  (e.target as HTMLImageElement).style.display = 'none';
                                }}
                              />
                            ) : (
                              <div className="w-full h-full flex items-center justify-center bg-gradient-to-br from-blue-50 to-purple-50">
                                <span className="text-4xl">📦</span>
                              </div>
                            )}
                          </div>

                          {/* 产品标题 */}
                          <h3 className="font-semibold text-lg">{selectedProduct.title}</h3>

                          {/* 商机类型 */}
                          <div className="flex items-center gap-2">
                            <span className="text-sm text-muted-foreground">商机类型:</span>
                            <Badge className={
                              selectedProduct.opportunityLayer?.opportunityType === 'dark_horse' ? 'bg-green-100 text-green-800' :
                              selectedProduct.opportunityLayer?.opportunityType === 'blue_ocean' ? 'bg-blue-100 text-blue-800' :
                              selectedProduct.opportunityLayer?.opportunityType === 'live_driven' ? 'bg-purple-100 text-purple-800' :
                              'bg-red-100 text-red-800'
                            }>
                              {selectedProduct.opportunityLayer?.opportunityType === 'dark_horse' ? '🐴 黑马' :
                               selectedProduct.opportunityLayer?.opportunityType === 'blue_ocean' ? '🌊 蓝海' :
                               selectedProduct.opportunityLayer?.opportunityType === 'live_driven' ? '📺 直播驱动' :
                               '🔴 红海'}
                            </Badge>
                          </div>

                          {/* 评分 */}
                          <div className="grid grid-cols-2 gap-2 text-sm">
                            <div className="flex justify-between">
                              <span className="text-muted-foreground">总评分:</span>
                              <span className="font-semibold">{selectedProduct.scores.totalScore.toFixed(1)}</span>
                            </div>
                            <div className="flex justify-between">
                              <span className="text-muted-foreground">社交爆火:</span>
                              <span>{selectedProduct.scores.socialBuzz.toFixed(1)}</span>
                            </div>
                            <div className="flex justify-between">
                              <span className="text-muted-foreground">价差套利:</span>
                              <span>{selectedProduct.scores.priceArbitrage.toFixed(1)}</span>
                            </div>
                            <div className="flex justify-between">
                              <span className="text-muted-foreground">市场验证:</span>
                              <span>{selectedProduct.scores.marketValidation.toFixed(1)}</span>
                            </div>
                          </div>

                          {/* 榜单排名 */}
                          <div className="flex flex-wrap gap-2">
                            {selectedProduct.totalRank && (
                              <Badge variant="outline">总榜 #{selectedProduct.totalRank}</Badge>
                            )}
                            {selectedProduct.videoRank && (
                              <Badge variant="outline">视频榜 #{selectedProduct.videoRank}</Badge>
                            )}
                            {selectedProduct.influencerRank && (
                              <Badge variant="outline">达人榜 #{selectedProduct.influencerRank}</Badge>
                            )}
                            {selectedProduct.liveRank && (
                              <Badge variant="outline">直播榜 #{selectedProduct.liveRank}</Badge>
                            )}
                          </div>

                          {/* 操作建议 */}
                          {selectedProduct.opportunityLayer?.actionItems && (
                            <div className="bg-gray-50 p-3 rounded-lg">
                              <p className="text-sm text-muted-foreground mb-1">操作建议:</p>
                              <p className="text-sm">{selectedProduct.opportunityLayer.actionItems[0]}</p>
                            </div>
                          )}
                        </div>
                      )}
                    </DialogContent>
                  </Dialog>
                </CardContent>
              </Card>
            </TabsContent>

            {/* 视频资产 */}
            <TabsContent value="video">
              <Card>
                <CardHeader>
                  <div className="flex items-center justify-between">
                    <div>
                      <CardTitle>视频资产库</CardTitle>
                      <CardDescription>所有产品的视频链接（来自视频榜）</CardDescription>
                    </div>
                    <div className="flex items-center gap-3">
                      <Badge variant="secondary">
                        {scoredData.products.filter(p => p.videoLinks && p.videoLinks.length > 0).length} 个产品有视频
                      </Badge>
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => exportVideoAssets(scoredData.products)}
                        className="gap-2"
                      >
                        <FileSpreadsheet className="w-4 h-4" />
                        导出视频资产
                      </Button>
                    </div>
                  </div>
                </CardHeader>
                <CardContent>
                  {/* 分页信息 */}
                  {(() => {
                    const videoProducts = scoredData.products.filter(p => p.videoLinks && p.videoLinks.length > 0);
                    const totalVideoPages = Math.ceil(videoProducts.length / videoAssetsPerPage);
                    const startVideoIndex = (videoAssetsPage - 1) * videoAssetsPerPage;
                    const paginatedVideoProducts = videoProducts.slice(startVideoIndex, startVideoIndex + videoAssetsPerPage);

                    return (
                      <>
                        <div className="flex justify-between items-center mb-4">
                          <p className="text-sm text-muted-foreground">
                            共 {videoProducts.length} 个产品，第 {videoAssetsPage} / {Math.max(1, totalVideoPages)} 页
                          </p>
                        </div>

                        {/* 视频资产网格 */}
                        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                          {paginatedVideoProducts.map((product, idx) => (
                        <div key={`video-${idx}`} className="border rounded-lg overflow-hidden hover:shadow-md transition-shadow">
                          {/* 产品图片 */}
                          <div className="aspect-square bg-gray-100 relative">
                            {product.imageUrl ? (
                              <img
                                src={product.imageUrl}
                                alt={product.title}
                                className="w-full h-full object-cover"
                                onError={(e) => {
                                  console.warn(`[Image Load Error] Product: ${product.title.slice(0, 30)}... URL: ${product.imageUrl}`);
                                  // 设置一个默认图片
                                  const target = e.target as HTMLImageElement;
                                  target.style.display = 'none';
                                  // 显示占位符
                                  if (target.nextElementSibling) {
                                    (target.nextElementSibling as HTMLElement).style.display = 'flex';
                                  }
                                }}
                                onLoad={() => {
                                  console.log(`[Image Load Success] ${product.title.slice(0, 30)}...`);
                                }}
                              />
                            ) : null}
                            {/* 占位符（当图片加载失败或没有图片时显示） */}
                            <div
                              className={`w-full h-full flex items-center justify-center bg-gradient-to-br from-blue-50 to-purple-50 ${product.imageUrl ? 'hidden' : ''}`}
                              id={`placeholder-${idx}`}
                            >
                              <div className="text-center">
                                <span className="text-4xl">📦</span>
                                {!product.imageUrl && (
                                  <p className="text-xs text-gray-400 mt-1">无图片URL</p>
                                )}
                              </div>
                            </div>
                            {/* 视频数量角标 */}
                            <div className="absolute top-2 right-2 bg-blue-600 text-white text-xs px-2 py-1 rounded-full">
                              {product.videoLinks?.length || 0} 个视频
                            </div>
                          </div>

                          {/* 产品信息 */}
                          <div className="p-3">
                            <h4 className="font-medium text-sm mb-2 line-clamp-2" title={product.title}>
                              {product.title}
                            </h4>

                            {/* 榜单标签 */}
                            <div className="flex flex-wrap gap-1 mb-2">
                              {product.videoRank && (
                                <Badge variant="outline" className="text-xs">视频榜 #{product.videoRank}</Badge>
                              )}
                              {product.influencerRank && (
                                <Badge variant="outline" className="text-xs">达人榜 #{product.influencerRank}</Badge>
                              )}
                              {product.totalRank && (
                                <Badge variant="outline" className="text-xs">总榜 #{product.totalRank}</Badge>
                              )}
                            </div>

                            {/* 评分 */}
                            <div className="flex items-center justify-between text-sm">
                              <span className="text-muted-foreground">评分</span>
                              <span className={`font-semibold ${
                                product.scores.totalScore >= 80 ? 'text-green-600' :
                                product.scores.totalScore >= 60 ? 'text-blue-600' :
                                'text-orange-600'
                              }`}>
                                {product.scores.totalScore.toFixed(1)}
                              </span>
                            </div>

                            {/* 视频链接列表（展开） */}
                            <details className="mt-2">
                              <summary className="text-xs text-blue-600 cursor-pointer hover:underline">
                                查看视频链接 ({product.videoLinks?.length || 0})
                              </summary>
                              <div className="mt-2 space-y-1 max-h-32 overflow-y-auto">
                                {product.videoLinks?.map((link, linkIdx) => (
                                  <a
                                    key={`link-${linkIdx}`}
                                    href={link}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    className="block text-xs text-blue-600 hover:underline truncate"
                                    title={link}
                                  >
                                    {link.length > 50 ? link.slice(0, 50) + '...' : link}
                                  </a>
                                ))}
                              </div>
                            </details>
                          </div>
                        </div>
                      ))}
                        </div>

                        {/* 分页控件 */}
                        {videoProducts.length > videoAssetsPerPage && (
                          <div className="mt-6">
                            <Pagination>
                              <PaginationContent>
                                <PaginationItem>
                                  <PaginationPrevious
                                    onClick={() => setVideoAssetsPage(p => Math.max(1, p - 1))}
                                    className={videoAssetsPage <= 1 ? 'pointer-events-none opacity-50' : 'cursor-pointer'}
                                  />
                                </PaginationItem>
                                {Array.from({ length: Math.min(5, totalVideoPages) }, (_, i) => {
                                  let pageNum;
                                  if (totalVideoPages <= 5) {
                                    pageNum = i + 1;
                                  } else if (videoAssetsPage <= 3) {
                                    pageNum = i + 1;
                                  } else if (videoAssetsPage >= totalVideoPages - 2) {
                                    pageNum = totalVideoPages - 4 + i;
                                  } else {
                                    pageNum = videoAssetsPage - 2 + i;
                                  }
                                  return (
                                    <PaginationItem key={pageNum}>
                                      <PaginationLink
                                        isActive={videoAssetsPage === pageNum}
                                        onClick={() => setVideoAssetsPage(pageNum)}
                                        className="cursor-pointer"
                                      >
                                        {pageNum}
                                      </PaginationLink>
                                    </PaginationItem>
                                  );
                                })}
                                <PaginationItem>
                                  <PaginationNext
                                    onClick={() => setVideoAssetsPage(p => Math.min(totalVideoPages, p + 1))}
                                    className={videoAssetsPage >= totalVideoPages ? 'pointer-events-none opacity-50' : 'cursor-pointer'}
                                  />
                                </PaginationItem>
                              </PaginationContent>
                            </Pagination>
                          </div>
                        )}
                      </>
                    );
                  })()}

                  {(() => {
                    const videoProducts = scoredData.products.filter(p => p.videoLinks && p.videoLinks.length > 0);
                    if (videoProducts.length === 0) {
                      return (
                        <div className="text-center py-12 text-muted-foreground">
                          <CheckCircle className="h-16 w-16 mx-auto mb-4 text-gray-400" />
                          <p className="mb-4 text-lg font-semibold">暂无视频链接</p>
                          <p className="text-sm max-w-md mx-auto">
                            上传的视频榜文件中没有包含视频链接数据
                          </p>
                        </div>
                      );
                    }
                    return null;
                  })()}
                </CardContent>
              </Card>
            </TabsContent>

            {/* 双周期对比 */}
            <TabsContent value="dual-period">
              <DualPeriodDashboard />
            </TabsContent>
          </Tabs>
        ) : (
          <Card>
            <CardContent className="text-center py-12">
              <p className="text-muted-foreground">暂无数据，请先上传文件并处理</p>
              <Button className="mt-4" onClick={() => navigate('/v4.0/upload')}>
                去上传文件
              </Button>
            </CardContent>
          </Card>
        )}
      </main>
    </div>
  );
}
