/**
 * V4.0 数据处理页面（真实ETL版本）
 * 展示ETL进度（4阶段）、实时状态更新、错误处理
 */

import { useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useV4Store, getCurrentETLStage, getTotalProgress } from '@/stores/v4.0-store';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Progress } from '@/components/ui/progress';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { ArrowLeft, CheckCircle, XCircle, Loader2 } from 'lucide-react';
import { DataCleaningEngine } from '@/lib/v4.0/DataCleaningEngine';
import { MultiRankAggregator } from '@/lib/v4.0/MultiRankAggregator';
import { ScoringEngine } from '@/lib/v4.0/ScoringEngine';
import { savePeriodData } from '@/lib/v4.0/PeriodDataService';
import type { ParsedRankData, AggregatedProduct, ScoredProduct } from '@/types/v4.0';

export default function V4DataProcessing() {
  const navigate = useNavigate();
  const {
    currentStep,
    etlProgress,
    etlStages,
    error,
    isLoading,
    setError,
    setCurrentStep,
    initETLStages,
    setETLProgress,
    updateETLStage,
  } = useV4Store();

  const currentETLStage = getCurrentETLStage(useV4Store.getState());
  const totalProgress = getTotalProgress(useV4Store.getState());

  /**
   * ✅ 真实ETL处理流程
   */
  useEffect(() => {
    if (currentStep !== 'processing') return;

    const runETL = async () => {
      // 初始化ETL阶段
      initETLStages();

      try {
        // 从V4Store获取 rawData（包含双周期数据）
        const { rawData } = useV4Store.getState();
        const currentPeriodFiles = (rawData as any)?.currentPeriod?.files as ParsedRankData[] | undefined;
        const referencePeriodFiles = (rawData as any)?.referencePeriod?.files as ParsedRankData[] | undefined;

        // 兼容旧格式：如果没有双周期数据，使用 parsedFiles
        let parsedFiles = (rawData as any)?.parsedFiles as ParsedRankData[] | undefined;
        if (!parsedFiles || parsedFiles.length === 0) {
          parsedFiles = currentPeriodFiles || [];
        }

        if (!parsedFiles || parsedFiles.length === 0) {
          throw new Error('没有可处理的文件数据');
        }

        console.log('[ETL] 双周期数据检测:', {
          currentPeriod: `${currentPeriodFiles?.length || 0}个文件`,
          referencePeriod: `${referencePeriodFiles?.length || 0}个文件`,
          total: `${parsedFiles.length}个文件`,
        });

        // 🔍 调试日志：验证榜单数据
        console.log('[Test V4DataProcessing] ParsedFiles:', parsedFiles.map(f => ({
          fileName: f.fileName,
          rankType: f.rankType,
          productsCount: f.products.length,
        })));

        // 🔍 新增：检查图片URL提取情况
        let totalImages = 0;
        parsedFiles.forEach(f => {
          const images = f.products.filter(p => p.imageUrl).length;
          totalImages += images;
          console.log(`[Image Extraction] ${f.fileName}: ${images}/${f.products.length} 个产品有图片`);
          if (images > 0) {
            console.log(`[Image Extraction] ${f.fileName} 第一张图片URL:`, f.products.find(p => p.imageUrl)?.imageUrl);
          }
        });
        console.log(`[Image Extraction] 总计: ${totalImages} 个产品有图片`);

        // ✅ 阶段1: Extract（数据清洗）
        updateETLStage('extract', { status: 'processing', progress: 0 });
        const startTime1 = Date.now();

        // 批量清洗所有榜单的产品
        const allProducts = parsedFiles.flatMap(f => f.products);
        const cleanedProducts = DataCleaningEngine.cleanProducts(allProducts);

        updateETLStage('extract', { status: 'completed', progress: 100, duration: (Date.now() - startTime1) / 1000 });
        setETLProgress({
          stage: 'extract',
          progress: 100,
          message: `清洗完成：${cleanedProducts.length}个产品`,
          startTime: new Date().toISOString(),
        });

        // ✅ 阶段2: Transform（榜单关联）
        updateETLStage('transform', { status: 'processing', progress: 0 });
        const startTime2 = Date.now();

        // ✅ 修复：按榜单类型分组，支持多个相同类型的榜单
        const rankMap = new Map<string, ParsedRankData[]>();
        for (const file of parsedFiles) {
          if (!rankMap.has(file.rankType)) {
            rankMap.set(file.rankType, []);
          }
          rankMap.get(file.rankType)!.push(file);
        }

        // 🔍 调试日志：验证榜单分组
        console.log('[Test V4DataProcessing] RankMap:', Array.from(rankMap.entries()).map(([type, files]) => ({
          type,
          count: files.length,
          totalProducts: files.reduce((sum, f) => sum + f.products.length, 0)
        })));

        // ✅ 合并相同类型的榜单（例如5个total榜单合并为1个）
        const emptyRank: ParsedRankData = {
          fileName: 'empty',
          rankType: 'total',
          dateRange: '7天',
          products: [],
        };

        const mergeRankDataList = (files: ParsedRankData[] | undefined, defaultRank: ParsedRankData): ParsedRankData => {
          if (!files || files.length === 0) return defaultRank;
          if (files.length === 1) return files[0];

          // 合并多个相同类型的榜单
          const mergedProducts = new Map<string, any>(); // 使用标题去重
          const allSourceFiles: string[] = [];

          for (const file of files) {
            allSourceFiles.push(file.fileName);
            for (const product of file.products) {
              const normalizedTitle = MultiRankAggregator.normalizeTitle(product.title);
              if (!mergedProducts.has(normalizedTitle)) {
                mergedProducts.set(normalizedTitle, product);
              } else {
                // 如果产品已存在，合并视频链接
                const existing = mergedProducts.get(normalizedTitle);
                if (product.videoLinks && product.videoLinks.length > 0) {
                  if (!existing.videoLinks) {
                    existing.videoLinks = [];
                  }
                  for (const link of product.videoLinks) {
                    if (!existing.videoLinks.includes(link)) {
                      existing.videoLinks.push(link);
                    }
                  }
                }
              }
            }
          }

          return {
            fileName: `${files.length}个文件合并`,
            rankType: files[0].rankType,
            dateRange: files[0].dateRange,
            products: Array.from(mergedProducts.values()),
          };
        };

        const influencerData = mergeRankDataList(rankMap.get('influencer'), emptyRank);
        const videoData = mergeRankDataList(rankMap.get('video'), emptyRank);
        const liveData = mergeRankDataList(rankMap.get('live'), emptyRank);
        const cardData = mergeRankDataList(rankMap.get('card'), emptyRank);
        const newData = mergeRankDataList(rankMap.get('new'), { ...emptyRank, rankType: 'new' });
        const totalData = mergeRankDataList(rankMap.get('total'), emptyRank);

        // ✅ 新增：合并新榜单数据
        const gmvData = mergeRankDataList(rankMap.get('gmv'), { ...emptyRank, rankType: 'gmv' });
        const surgeData = mergeRankDataList(rankMap.get('surge'), { ...emptyRank, rankType: 'surge' });
        const opportunityData = mergeRankDataList(rankMap.get('opportunity'), { ...emptyRank, rankType: 'opportunity' });
        const keywordData = mergeRankDataList(rankMap.get('keyword'), { ...emptyRank, rankType: 'keyword' }); // ✅ 新增

        const aggregatedProducts = MultiRankAggregator.aggregateRankData(
          influencerData,
          videoData,
          liveData,
          cardData,
          newData,
          totalData,
          gmvData,          // ✅ 新增
          surgeData,        // ✅ 新增
          opportunityData,  // ✅ 新增
          keywordData       // ✅ 新增：关键词榜单
        );

        // 🔍 调试日志：验证关联结果
        console.log('[Test V4DataProcessing] Aggregated products:', aggregatedProducts.length);
        console.log('[Test V4DataProcessing] First aggregated product:', aggregatedProducts[0]);

        // ✅ 检查：如果没有产品，提前返回
        if (aggregatedProducts.length === 0) {
          throw new Error('关联后产品数量为0，请检查上传的榜单数据');
        }

        updateETLStage('transform', { status: 'completed', progress: 100, duration: (Date.now() - startTime2) / 1000 });
        setETLProgress({
          stage: 'transform',
          progress: 100,
          message: `关联完成：${aggregatedProducts.length}个产品`,
          startTime: new Date().toISOString(),
        });

        // ✅ 阶段3: Score（评分 + 差异对比）
        updateETLStage('score', { status: 'processing', progress: 0 });
        const startTime3 = Date.now();

        // ✅ 新增：如果有参考期数据，计算差异对比
        let diffMap: Map<string, any> | null = null;
        if (referencePeriodFiles && referencePeriodFiles.length > 0) {
          console.log('[ETL] 计算差异对比...');

          // 处理参考期数据
          const refRankMap = new Map<string, ParsedRankData[]>();
          for (const file of referencePeriodFiles) {
            if (!refRankMap.has(file.rankType)) {
              refRankMap.set(file.rankType, []);
            }
            refRankMap.get(file.rankType)!.push(file);
          }

          // 合并参考期榜单
          const emptyRefRank: ParsedRankData = {
            fileName: 'empty',
            rankType: 'total',
            dateRange: '28天',
            products: [],
          };

          const mergeRefRankDataList = (files: ParsedRankData[] | undefined): ParsedRankData => {
            if (!files || files.length === 0) return emptyRefRank;
            if (files.length === 1) return files[0];

            const mergedProducts = new Map<string, any>();
            for (const file of files) {
              for (const product of file.products) {
                const normalizedTitle = MultiRankAggregator.normalizeTitle(product.title);
                if (!mergedProducts.has(normalizedTitle)) {
                  mergedProducts.set(normalizedTitle, product);
                }
              }
            }

            return {
              fileName: `${files.length}个参考文件合并`,
              rankType: files[0].rankType,
              dateRange: files[0].dateRange,
              products: Array.from(mergedProducts.values()),
            };
          };

          const refInfluencerData = mergeRefRankDataList(refRankMap.get('influencer'));
          const refVideoData = mergeRefRankDataList(refRankMap.get('video'));
          const refLiveData = mergeRefRankDataList(refRankMap.get('live'));
          const refCardData = mergeRefRankDataList(refRankMap.get('card'));
          const refNewData = mergeRefRankDataList(refRankMap.get('new'), { ...emptyRefRank, rankType: 'new' });
          const refTotalData = mergeRefRankDataList(refRankMap.get('total'));

          // ✅ 新增：合并参考期新榜单数据
          const refGmvData = mergeRefRankDataList(refRankMap.get('gmv'), { ...emptyRefRank, rankType: 'gmv' });
          const refSurgeData = mergeRefRankDataList(refRankMap.get('surge'), { ...emptyRefRank, rankType: 'surge' });
          const refOpportunityData = mergeRefRankDataList(refRankMap.get('opportunity'), { ...emptyRefRank, rankType: 'opportunity' });
          const refKeywordData = mergeRefRankDataList(refRankMap.get('keyword'), { ...emptyRefRank, rankType: 'keyword' }); // ✅ 新增

          const referenceAggregated = MultiRankAggregator.aggregateRankData(
            refInfluencerData,
            refVideoData,
            refLiveData,
            refCardData,
            refNewData,
            refTotalData,
            refGmvData,          // ✅ 新增
            refSurgeData,        // ✅ 新增
            refOpportunityData,  // ✅ 新增
            refKeywordData       // ✅ 新增：关键词榜单
          );

          // 计算差异
          diffMap = MultiRankAggregator.computeDiffData(aggregatedProducts, referenceAggregated);

          console.log('[ETL] 差异对比完成:', {
            totalProducts: diffMap.size,
            newEntries: Array.from(diffMap.values()).filter(d => d.isNewEntry).length,
            rising: Array.from(diffMap.values()).filter(d => d.growthRate && d.growthRate > 50).length,
          });
        }

        // 批量评分 + 添加差异数据
        const scoredProducts = aggregatedProducts.map((product, index) => {
          const scored = ScoringEngine.scoreProduct(product);

          // 添加差异数据
          if (diffMap) {
            const title = MultiRankAggregator.normalizeTitle(product.title);
            const diffData = diffMap.get(title);
            if (diffData) {
              scored.diffData = diffData;
            }
          }

          return scored;
        });

        // 🔍 调试日志：验证评分结果
        console.log('[Test V4DataProcessing] Scored products:', scoredProducts.length);
        if (scoredProducts.length > 0) {
          console.log('[Test V4DataProcessing] First scored product:', scoredProducts[0]);
          console.log('[Test V4DataProcessing] First diffData:', scoredProducts[0].diffData);
        }

        updateETLStage('score', { status: 'completed', progress: 100, duration: (Date.now() - startTime3) / 1000 });
        setETLProgress({
          stage: 'score',
          progress: 100,
          message: `评分完成：${scoredProducts.length}个产品`,
          startTime: new Date().toISOString(),
        });

        // ✅ 阶段4: Load（保存到Store + 数据库）
        updateETLStage('load', { status: 'processing', progress: 0 });
        const { setScoredData } = useV4Store.getState();

        // 4.1 保存到前端 Store
        setScoredData({
          products: scoredProducts,
          threeDimFusion: [],  // TODO: 暂不需要
          opportunityLayers: [],  // TODO: 暂不需要
          redBlueOcean: [],  // TODO: 暂不需要
          metadata: {
            totalProducts: scoredProducts.length,
            processedAt: new Date().toISOString(),
            sourceFiles: parsedFiles.map(f => f.fileName),
          },
        });

        updateETLStage('load', { status: 'processing', progress: 50 });

        // 4.2 保存到数据库（双周期支持）
        console.log('[ETL] 开始保存到数据库...');

        // 保存本期数据
        if (currentPeriodFiles && currentPeriodFiles.length > 0) {
          const currentResult = await savePeriodData(
            currentPeriodFiles.map(f => f.fileName),
            scoredProducts.filter(p => !p.diffData?.isNewEntry || p.diffData.referencePeriodId === null),
            'ALL'
          );
          console.log('[ETL] 本期数据保存结果:', currentResult);
        }

        // 保存参考期数据（如果有）
        if (referencePeriodFiles && referencePeriodFiles.length > 0) {
          // 参考期产品需要重新评分
          const refAllProducts = referencePeriodFiles.flatMap(f => f.products);
          const refCleanedProducts = DataCleaningEngine.cleanProducts(refAllProducts);

          // 简化处理：直接聚合参考期数据
          const refRankMap = new Map<string, ParsedRankData[]>();
          for (const file of referencePeriodFiles) {
            if (!refRankMap.has(file.rankType)) {
              refRankMap.set(file.rankType, []);
            }
            refRankMap.get(file.rankType)!.push(file);
          }

          const mergeRefRankDataList = (files: ParsedRankData[] | undefined): ParsedRankData => {
            const empty: ParsedRankData = { fileName: 'empty', rankType: 'total', dateRange: '28天', products: [] };
            if (!files || files.length === 0) return empty;
            if (files.length === 1) return files[0];

            const mergedProducts = new Map<string, any>();
            for (const file of files) {
              for (const product of file.products) {
                const normalizedTitle = MultiRankAggregator.normalizeTitle(product.title);
                if (!mergedProducts.has(normalizedTitle)) {
                  mergedProducts.set(normalizedTitle, product);
                }
              }
            }
            return {
              fileName: `${files.length}个参考文件合并`,
              rankType: files[0].rankType,
              dateRange: files[0].dateRange,
              products: Array.from(mergedProducts.values()),
            };
          };

          const refAggregated = MultiRankAggregator.aggregateRankData(
            mergeRefRankDataList(refRankMap.get('influencer')),
            mergeRefRankDataList(refRankMap.get('video')),
            mergeRefRankDataList(refRankMap.get('live')),
            mergeRefRankDataList(refRankMap.get('card')),
            mergeRefRankDataList(refRankMap.get('new')),
            mergeRefRankDataList(refRankMap.get('total')),
            mergeRefRankDataList(refRankMap.get('gmv')),
            mergeRefRankDataList(refRankMap.get('surge')),
            mergeRefRankDataList(refRankMap.get('opportunity')),
            mergeRefRankDataList(refRankMap.get('keyword'))
          );

          const refScored = refAggregated.map(p => ScoringEngine.scoreProduct(p));

          const refResult = await savePeriodData(
            referencePeriodFiles.map(f => f.fileName),
            refScored,
            'ALL'
          );
          console.log('[ETL] 参考期数据保存结果:', refResult);
        }

        updateETLStage('load', { status: 'completed', progress: 100 });
        setETLProgress({
          stage: 'load',
          progress: 100,
          message: '加载完成（含数据库保存）',
          startTime: new Date().toISOString(),
        });

        console.log('[ETL] 处理完成', scoredProducts.length, '个产品');

        // 完成，跳转到dashboard
        setTimeout(() => {
          setCurrentStep('dashboard');
          navigate('/v4.0/dashboard');
        }, 1000);
      } catch (err) {
        console.error('[ETL] 处理失败:', err);
        setError(err instanceof Error ? err.message : '处理失败');
      }
    };

    runETL();
  }, [currentStep]);

  /**
   * 返回上传页面
   */
  const goBack = () => {
    navigate('/v4.0/upload');
  };

  /**
   * 重试
   */
  const retry = () => {
    setError(null);
    initETLStages();
    // 重新触发处理
    window.location.reload();
  };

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
              <p className="text-sm text-muted-foreground">数据处理中</p>
            </div>
            <Button variant="outline" onClick={goBack}>
              <ArrowLeft className="mr-2 h-4 w-4" />
              返回
            </Button>
          </div>
        </div>
      </header>

      <main className="container mx-auto px-4 py-12">
        {/* Progress Steps */}
        <div className="max-w-4xl mx-auto mb-12">
          <div className="flex items-center justify-between">
            {[
              { step: '1', title: '数据上传', active: true },
              { step: '2', title: '数据处理', active: true },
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

        <div className="max-w-4xl mx-auto space-y-6">
          {/* Overall Progress */}
          <Card>
            <CardHeader>
              <CardTitle>总处理进度</CardTitle>
              <CardDescription>
                {isLoading ? '处理中...' : error ? '处理失败' : '处理完成'}
              </CardDescription>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                <Progress value={totalProgress} className="h-3" />
                <div className="flex justify-between text-sm text-muted-foreground">
                  <span>{totalProgress}% 完成</span>
                  <span>{etlStages.filter((s) => s.status === 'completed').length} / 4 阶段</span>
                </div>
              </div>
            </CardContent>
          </Card>

          {/* ETL Stages */}
          <div className="space-y-4">
            {etlStages.map((stage) => (
              <Card key={stage.stage}>
                <CardContent className="pt-6">
                  <div className="flex items-start gap-4">
                    {/* Status Icon */}
                    <div className="mt-1">
                      {stage.status === 'pending' && (
                        <div className="w-6 h-6 rounded-full bg-gray-200" />
                      )}
                      {stage.status === 'processing' && (
                        <Loader2 className="h-6 w-6 text-blue-600 animate-spin" />
                      )}
                      {stage.status === 'completed' && (
                        <CheckCircle className="h-6 w-6 text-green-600" />
                      )}
                      {stage.status === 'error' && (
                        <XCircle className="h-6 w-6 text-red-600" />
                      )}
                    </div>

                    {/* Stage Info */}
                    <div className="flex-1">
                      <div className="flex items-center justify-between mb-2">
                        <h3 className="font-semibold">{stage.name}</h3>
                        {stage.status === 'processing' && (
                          <span className="text-sm text-muted-foreground">
                            {stage.progress.toFixed(0)}%
                          </span>
                        )}
                      </div>
                      <p className="text-sm text-muted-foreground mb-3">
                        {stage.description}
                      </p>

                      {/* Progress Bar */}
                      {stage.status === 'processing' && (
                        <Progress value={stage.progress} className="h-2" />
                      )}

                      {/* Duration */}
                      {stage.status === 'completed' && stage.duration && (
                        <p className="text-xs text-muted-foreground mt-1">
                          耗时: {stage.duration.toFixed(2)}s
                        </p>
                      )}
                    </div>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>

          {/* Error Alert */}
          {error && (
            <Alert variant="destructive">
              <XCircle className="h-4 w-4" />
              <AlertTitle>处理失败</AlertTitle>
              <AlertDescription>
                {error}
                <div className="mt-3 flex gap-2">
                  <Button variant="outline" size="sm" onClick={retry}>
                    重试
                  </Button>
                  <Button variant="outline" size="sm" onClick={goBack}>
                    返回上传
                  </Button>
                </div>
              </AlertDescription>
            </Alert>
          )}

          {/* Tips */}
          <Card>
            <CardHeader>
              <CardTitle>处理说明</CardTitle>
            </CardHeader>
            <CardContent>
              <ul className="space-y-2 text-sm text-muted-foreground">
                <li>
                  <strong>数据提取</strong>: 解析Excel文件，提取原始数据
                </li>
                <li>
                  <strong>数据清洗</strong>: 单位对齐（万/k转换）、价格中值提取、视频链接提取
                </li>
                <li>
                  <strong>数据评分</strong>: 八维度评分、三维流量融合、商机分层
                </li>
                <li>
                  <strong>数据加载</strong>: IndexedDB本地存储 + Supabase云端同步（支持双周期对比）
                </li>
              </ul>
            </CardContent>
          </Card>
        </div>
      </main>
    </div>
  );
}
