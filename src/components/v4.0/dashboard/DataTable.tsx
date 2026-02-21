/**
 * 数据明细表格组件
 * 展示评分后的产品数据，支持筛选、排序、分页
 * 增强版：显示产品图片、视频链接数量、榜单排名、图片点击放大
 */

import { useState, useMemo } from 'react';
import type { ScoredProduct } from '@/types/v4.0';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent, CardHeader } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { ArrowUpDown, ArrowUp, ArrowDown, Filter, ChevronLeft, ChevronRight, ZoomIn, X, Search } from 'lucide-react';

interface DataTableProps {
  products: ScoredProduct[];
}

type SortField = 'totalScore' | 'socialBuzz' | 'priceArbitrage' | 'marketValidation' | 'gmvValue' | 'surgeRate' | 'opportunityScore';
type SortOrder = 'asc' | 'desc' | null;

const PAGE_SIZE = 50;

export function DataTable({ products }: DataTableProps) {
  const [sortField, setSortField] = useState<SortField>('totalScore');
  const [sortOrder, setSortOrder] = useState<SortOrder>('desc');
  const [filterType, setFilterType] = useState<string>('all');
  const [titleFilter, setTitleFilter] = useState<string>('');
  const [currentPage, setCurrentPage] = useState(1);
  const [zoomedImage, setZoomedImage] = useState<string | null>(null);

  // 筛选
  const filteredProducts = useMemo(() => {
    let filtered = products;

    // 商机类型筛选
    if (filterType !== 'all') {
      filtered = filtered.filter(p => p.opportunityLayer?.opportunityType === filterType);
    }

    // 产品标题筛选
    if (titleFilter.trim()) {
      const keyword = titleFilter.toLowerCase().trim();
      filtered = filtered.filter(p =>
        p.title.toLowerCase().includes(keyword)
      );
    }

    return filtered;
  }, [products, filterType, titleFilter]);

  // 排序
  const sortedProducts = useMemo(() => {
    const sorted = [...filteredProducts].sort((a, b) => {
      let aVal: number;
      let bVal: number;

      // ✅ 支持scores字段和直接字段
      if (['totalScore', 'socialBuzz', 'priceArbitrage', 'marketValidation'].includes(sortField)) {
        aVal = a.scores[sortField as keyof typeof a.scores] as number;
        bVal = b.scores[sortField as keyof typeof b.scores] as number;
      } else {
        // 直接字段：gmvValue, surgeRate, opportunityScore
        aVal = (a[sortField] as number) || 0;
        bVal = (b[sortField] as number) || 0;
      }

      return sortOrder === 'asc' ? aVal - bVal : bVal - aVal;
    });
    return sorted;
  }, [filteredProducts, sortField, sortOrder]);

  // 分页数据
  const paginatedProducts = useMemo(() => {
    const startIndex = (currentPage - 1) * PAGE_SIZE;
    const endIndex = startIndex + PAGE_SIZE;
    return sortedProducts.slice(startIndex, endIndex);
  }, [sortedProducts, currentPage]);

  // 总页数
  const totalPages = Math.ceil(sortedProducts.length / PAGE_SIZE);

  // 排序按钮
  const toggleSort = (field: SortField) => {
    if (sortField === field) {
      setSortOrder(sortOrder === 'asc' ? 'desc' : 'asc');
    } else {
      setSortField(field);
      setSortOrder('desc');
    }
  };

  // 排序图标
  const SortIcon = ({ field }: { field: SortField }) => {
    if (sortField !== field) return <ArrowUpDown className="h-4 w-4 opacity-50" />;
    return sortOrder === 'asc' ? <ArrowUp className="h-4 w-4" /> : <ArrowDown className="h-4 w-4" />;
  };

  // 商机类型颜色
  const getOpportunityBadge = (type?: string) => {
    const variants: Record<string, { variant: 'default' | 'secondary' | 'destructive' | 'outline', className: string }> = {
      dark_horse: { variant: 'default', className: 'bg-green-100 text-green-800 hover:bg-green-200' },
      blue_ocean: { variant: 'default', className: 'bg-blue-100 text-blue-800 hover:bg-blue-200' },
      red_ocean: { variant: 'default', className: 'bg-red-100 text-red-800 hover:bg-red-200' },
      live_driven: { variant: 'default', className: 'bg-purple-100 text-purple-800 hover:bg-purple-200' },
    };
    return variants[type || { variant: 'secondary', className: '' }];
  };

  // 图片点击放大
  const handleImageClick = (imageUrl: string) => {
    setZoomedImage(imageUrl);
  };

  // 重置到第一页（当筛选或排序改变时）
  const resetToFirstPage = () => {
    setCurrentPage(1);
  };

  return (
    <>
      <Card>
        <CardHeader>
          <div className="flex items-center justify-between">
            <div>
              <h3 className="text-lg font-semibold">数据明细</h3>
              <p className="text-sm text-muted-foreground">
                共 {filteredProducts.length} 个产品
                {filterType !== 'all' && `（类型：${filterType}）`}
                {titleFilter && `（标题："${titleFilter}"）`}
                <span className="ml-2 text-blue-600">
                  第 {(currentPage - 1) * PAGE_SIZE + 1}-{Math.min(currentPage * PAGE_SIZE, filteredProducts.length)} 条
                </span>
              </p>
            </div>
            <div className="flex items-center gap-3">
              {/* 产品标题筛选 */}
              <div className="flex items-center gap-2">
                <Search className="h-4 w-4 text-muted-foreground" />
                <Input
                  type="text"
                  placeholder="搜索产品标题..."
                  value={titleFilter}
                  onChange={(e) => {
                    setTitleFilter(e.target.value);
                    resetToFirstPage();
                  }}
                  className="w-48 h-8 text-sm"
                />
                {titleFilter && (
                  <Button
                    variant="ghost"
                    size="icon"
                    className="h-6 w-6"
                    onClick={() => {
                      setTitleFilter('');
                      resetToFirstPage();
                    }}
                  >
                    <X className="h-3 w-3" />
                  </Button>
                )}
              </div>

              {/* 商机类型筛选 */}
              <div className="flex items-center gap-2">
                <Filter className="h-4 w-4 text-muted-foreground" />
                <select
                  className="border rounded px-2 py-1 text-sm h-8"
                  value={filterType}
                  onChange={(e) => {
                    setFilterType(e.target.value);
                    resetToFirstPage();
                  }}
                >
                  <option value="all">全部类型</option>
                  <option value="dark_horse">黑马商机</option>
                  <option value="blue_ocean">蓝海商机</option>
                  <option value="red_ocean">红海商机</option>
                  <option value="live_driven">直播驱动</option>
                </select>
              </div>
            </div>
          </div>
        </CardHeader>
        <CardContent>
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b bg-gray-50">
                  <th className="p-2 text-left font-semibold sticky left-0 bg-gray-50">排名</th>
                  <th className="p-2 text-left font-semibold">图片</th>
                  <th className="p-2 text-left font-semibold">产品标题</th>
                  <th className="p-2 text-left font-semibold">榜单</th>
                  <th className="p-2 text-left font-semibold">
                    <button onClick={() => { toggleSort('totalScore'); resetToFirstPage(); }} className="flex items-center gap-1 hover:text-blue-600">
                      总评分
                      <SortIcon field="totalScore" />
                    </button>
                  </th>
                  <th className="p-2 text-left font-semibold">
                    <button onClick={() => { toggleSort('socialBuzz'); resetToFirstPage(); }} className="flex items-center gap-1 hover:text-blue-600">
                      社交爆火
                      <SortIcon field="socialBuzz" />
                    </button>
                  </th>
                  <th className="p-2 text-left font-semibold">
                    <button onClick={() => { toggleSort('priceArbitrage'); resetToFirstPage(); }} className="flex items-center gap-1 hover:text-blue-600">
                      价差套利
                      <SortIcon field="priceArbitrage" />
                    </button>
                  </th>
                  <th className="p-2 text-left font-semibold">
                    <button onClick={() => { toggleSort('marketValidation'); resetToFirstPage(); }} className="flex items-center gap-1 hover:text-blue-600">
                      市场验证
                      <SortIcon field="marketValidation" />
                    </button>
                  </th>
                  {/* ✅ 新增：销售单价列 */}
                  <th className="p-2 text-left font-semibold text-emerald-700">
                    销售单价
                  </th>
                  {/* ✅ 新增：总销量列 */}
                  <th className="p-2 text-left font-semibold text-blue-700">
                    总销量
                  </th>
                  {/* ✅ 新增榜单数据列 */}
                  <th className="p-2 text-left font-semibold">
                    <button onClick={() => { toggleSort('gmvValue'); resetToFirstPage(); }} className="flex items-center gap-1 hover:text-yellow-600 text-yellow-700">
                      GMV
                      <SortIcon field="gmvValue" />
                    </button>
                  </th>
                  <th className="p-2 text-left font-semibold">
                    <button onClick={() => { toggleSort('surgeRate'); resetToFirstPage(); }} className="flex items-center gap-1 hover:text-red-600 text-red-700">
                      飙升率
                      <SortIcon field="surgeRate" />
                    </button>
                  </th>
                  <th className="p-2 text-left font-semibold">
                    <button onClick={() => { toggleSort('opportunityScore'); resetToFirstPage(); }} className="flex items-center gap-1 hover:text-indigo-600 text-indigo-700">
                      机会分
                      <SortIcon field="opportunityScore" />
                    </button>
                  </th>
                  {/* ✅ 新增：关键词数据列 */}
                  <th className="p-2 text-left font-semibold text-cyan-700">
                    搜索量
                  </th>
                  <th className="p-2 text-left font-semibold text-cyan-700">
                    竞争度
                  </th>
                  <th className="p-2 text-left font-semibold">视频</th>
                  <th className="p-2 text-left font-semibold">商机类型</th>
                  <th className="p-2 text-left font-semibold">行动建议</th>
                </tr>
              </thead>
              <tbody>
                {paginatedProducts.map((product, index) => {
                  const globalIndex = (currentPage - 1) * PAGE_SIZE + index;
                  return (
                    <tr key={`product-${globalIndex}-${product.title.slice(0, 20)}`} className="border-b hover:bg-blue-50 transition-colors">
                      <td className="p-2 font-medium">{globalIndex + 1}</td>
                      {/* 产品图片 - 支持点击放大 */}
                      <td className="p-2">
                        <div
                          className="w-16 h-16 bg-gray-100 rounded overflow-hidden flex-shrink-0 cursor-pointer hover:ring-2 hover:ring-blue-400 transition-all relative group"
                          onClick={() => product.imageUrl && handleImageClick(product.imageUrl)}
                          title={product.imageUrl ? "点击放大" : "无图片"}
                        >
                          {product.imageUrl ? (
                            <>
                              <img
                                src={product.imageUrl}
                                alt={product.title}
                                className="w-full h-full object-cover"
                                onError={(e) => {
                                  const target = e.target as HTMLImageElement;
                                  target.style.display = 'none';
                                  const parent = target.parentElement;
                                  if (parent) {
                                    parent.innerHTML = '<div class="w-full h-full flex items-center justify-center bg-gradient-to-br from-blue-50 to-purple-50 text-gray-400 text-xs">无图</div>';
                                  }
                                }}
                              />
                              <div className="absolute inset-0 bg-black/0 group-hover:bg-black/10 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-all">
                                <ZoomIn className="w-5 h-5 text-white drop-shadow-lg" />
                              </div>
                            </>
                          ) : (
                            <div className="w-full h-full flex items-center justify-center bg-gradient-to-br from-blue-50 to-purple-50 text-gray-400 text-xs">
                              无图
                            </div>
                          )}
                        </div>
                      </td>
                      {/* 产品标题 */}
                      <td className="p-2">
                        <div
                          className="group relative cursor-pointer"
                          onClick={() => {
                            navigator.clipboard.writeText(product.title);
                            // 显示拷贝成功提示
                            const toast = document.createElement('div');
                            toast.className = 'fixed bottom-4 right-4 bg-green-600 text-white px-4 py-2 rounded shadow-lg text-sm z-50';
                            toast.textContent = '标题已拷贝到剪贴板';
                            document.body.appendChild(toast);
                            setTimeout(() => toast.remove(), 2000);
                          }}
                          title="点击拷贝完整标题"
                        >
                          <div className="text-sm leading-relaxed break-words whitespace-normal hover:bg-blue-50 p-1 rounded transition-colors">
                            {product.title}
                          </div>
                          <div className="absolute -top-1 -right-1 opacity-0 group-hover:opacity-100 transition-opacity">
                            <span className="text-xs text-blue-600 bg-blue-50 px-1.5 py-0.5 rounded border border-blue-200">📋 拷贝</span>
                          </div>
                        </div>
                      </td>
                      {/* 榜单排名 */}
                      <td className="p-2">
                        <div className="flex flex-wrap gap-1">
                          {/* ✅ 修复：使用 != null 确保排名为0也能显示 */}
                          {product.totalRank != null && <Badge variant="outline" className="text-xs">总榜#{product.totalRank}</Badge>}
                          {product.videoRank != null && <Badge variant="outline" className="text-xs text-green-700 border-green-300">视频#{product.videoRank}</Badge>}
                          {product.influencerRank != null && <Badge variant="outline" className="text-xs text-blue-700 border-blue-300">达人#{product.influencerRank}</Badge>}
                          {product.liveRank != null && <Badge variant="outline" className="text-xs text-purple-700 border-purple-300">直播#{product.liveRank}</Badge>}
                          {product.cardRank != null && <Badge variant="outline" className="text-xs text-orange-700 border-orange-300">商品卡#{product.cardRank}</Badge>}
                          {product.newRank != null && <Badge variant="outline" className="text-xs text-pink-700 border-pink-300">新品#{product.newRank}</Badge>}
                          {/* ✅ 新增榜单 */}
                          {product.gmvRank != null && <Badge variant="outline" className="text-xs text-yellow-700 border-yellow-400 bg-yellow-50">GMV#{product.gmvRank}</Badge>}
                          {product.surgeRank != null && <Badge variant="outline" className="text-xs text-red-700 border-red-400 bg-red-50">飙升#{product.surgeRank}</Badge>}
                          {product.opportunityRank != null && <Badge variant="outline" className="text-xs text-indigo-700 border-indigo-400 bg-indigo-50">机会#{product.opportunityRank}</Badge>}
                          {/* ✅ 新增：关键词榜单标签 */}
                          {product.keywordRank != null && (
                            <Badge variant="outline" className="text-xs text-cyan-700 border-cyan-400 bg-cyan-50">
                              🔍{product.keywordType === 'high_potential' ? '高潜力' : product.keywordType === 'rising' ? '飙升' : '热搜'}#{product.keywordRank}
                            </Badge>
                          )}
                        </div>
                      </td>
                      {/* 评分 */}
                      <td className="p-2">
                        <Badge variant={product.scores.totalScore >= 80 ? 'default' : 'secondary'}>
                          {product.scores.totalScore.toFixed(1)}
                        </Badge>
                      </td>
                      <td className="p-2">{product.scores.socialBuzz.toFixed(1)}</td>
                      <td className="p-2">{product.scores.priceArbitrage.toFixed(1)}</td>
                      <td className="p-2">{product.scores.marketValidation.toFixed(1)}</td>
                      {/* ✅ 新增：销售单价 */}
                      <td className="p-2">
                        {product.price ? (
                          <Badge variant="outline" className="text-xs text-emerald-700 border-emerald-400 bg-emerald-50">
                            ¥{product.price.cny.toFixed(0)}
                          </Badge>
                        ) : (
                          <span className="text-xs text-gray-400">-</span>
                        )}
                      </td>
                      {/* ✅ 新增：总销量 */}
                      <td className="p-2">
                        {product.totalSales != null ? (
                          <Badge variant="outline" className="text-xs text-blue-700 border-blue-400 bg-blue-50">
                            {product.totalSales >= 10000
                              ? `${(product.totalSales / 10000).toFixed(1)}万`
                              : product.totalSales.toLocaleString()}
                          </Badge>
                        ) : (
                          <span className="text-xs text-gray-400">-</span>
                        )}
                      </td>
                      {/* ✅ 新增榜单数据 */}
                      <td className="p-2">
                        {product.gmvValue != null ? (
                          <Badge variant="outline" className="text-yellow-700 border-yellow-400 bg-yellow-50 text-xs">
                            {/* ✅ GMV榜显示排名评分，总榜显示具体数值 */}
                            {product.gmvRank != null && product.totalGMV == null
                              ? `评分:${product.gmvValue.toFixed(0)}`
                              : product.gmvValue >= 10000
                                ? `¥${(product.gmvValue / 10000).toFixed(1)}万`
                                : `¥${product.gmvValue.toLocaleString()}`}
                          </Badge>
                        ) : (
                          <span className="text-xs text-gray-400">-</span>
                        )}
                      </td>
                      <td className="p-2">
                        {product.surgeRate != null ? (
                          <Badge variant="outline" className={`text-xs ${product.surgeRate > 0 ? 'text-red-700 border-red-400 bg-red-50' : 'text-green-700 border-green-400 bg-green-50'}`}>
                            {product.surgeRate > 0 ? '+' : ''}{product.surgeRate.toFixed(0)}%
                          </Badge>
                        ) : product.surgeRank != null ? (
                          <Badge variant="outline" className="text-red-700 border-red-400 bg-red-50 text-xs">
                            第{product.surgeRank}名
                          </Badge>
                        ) : (
                          <span className="text-xs text-gray-400">-</span>
                        )}
                      </td>
                      <td className="p-2">
                        {product.opportunityScore != null ? (
                          <Badge variant={product.opportunityScore >= 80 ? 'default' : 'outline'} className="text-xs text-indigo-700 border-indigo-400">
                            {product.opportunityScore.toFixed(1)}
                          </Badge>
                        ) : product.opportunityRank != null ? (
                          <Badge variant="outline" className="text-indigo-700 border-indigo-400 bg-indigo-50 text-xs">
                            第{product.opportunityRank}名
                          </Badge>
                        ) : (
                          <span className="text-xs text-gray-400">-</span>
                        )}
                      </td>
                      {/* ✅ 新增：关键词搜索量 */}
                      <td className="p-2">
                        {product.keywordSearchVolume ? (
                          <Badge variant="outline" className="text-xs text-cyan-700 border-cyan-400 bg-cyan-50">
                            {product.keywordSearchVolume >= 10000
                              ? `${(product.keywordSearchVolume / 10000).toFixed(1)}万`
                              : product.keywordSearchVolume.toLocaleString()}
                          </Badge>
                        ) : (
                          <span className="text-xs text-gray-400">-</span>
                        )}
                      </td>
                      {/* ✅ 新增：关键词竞争度 */}
                      <td className="p-2">
                        {product.keywordCompetition != null ? (
                          <Badge variant={product.keywordCompetition === 0 ? 'default' : 'outline'} className={`text-xs ${
                            product.keywordCompetition === 0
                              ? 'bg-green-100 text-green-700 border-green-300'
                              : product.keywordCompetition < 10
                                ? 'text-cyan-700 border-cyan-400 bg-cyan-50'
                                : product.keywordCompetition < 50
                                  ? 'text-yellow-700 border-yellow-400 bg-yellow-50'
                                  : 'text-red-700 border-red-400 bg-red-50'
                          }`}>
                            {product.keywordCompetition === 0 ? '🔥 蓝海' : `${product.keywordCompetition}个`}
                          </Badge>
                        ) : (
                          <span className="text-xs text-gray-400">-</span>
                        )}
                      </td>
                      {/* 视频链接数量 */}
                      <td className="p-2">
                        {product.videoLinks && product.videoLinks.length > 0 ? (
                          <Badge variant="outline" className="text-blue-600 border-blue-300">
                            {product.videoLinks.length} 个
                          </Badge>
                        ) : (
                          <span className="text-xs text-gray-400">-</span>
                        )}
                      </td>
                      {/* 商机类型 */}
                      <td className="p-2">
                        {product.opportunityLayer && (
                          <Badge {...getOpportunityBadge(product.opportunityLayer.opportunityType)}>
                            {product.opportunityLayer.opportunityType}
                          </Badge>
                        )}
                      </td>
                      {/* 行动建议 */}
                      <td className="p-2 max-w-md">
                        <div className="flex flex-wrap gap-1">
                          {product.opportunityLayer?.actionItems?.slice(0, 2).map((action, i) => (
                            <span key={`action-${globalIndex}-${i}`} className="text-xs bg-gray-100 px-2 py-0.5 rounded">
                              {action}
                            </span>
                          ))}
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          {/* 分页控件 */}
          {totalPages > 1 && (
            <div className="flex items-center justify-between mt-4 pt-4 border-t">
              <div className="text-sm text-muted-foreground">
                显示第 {(currentPage - 1) * PAGE_SIZE + 1}-{Math.min(currentPage * PAGE_SIZE, sortedProducts.length)} 条，共 {sortedProducts.length} 条
              </div>
              <div className="flex items-center gap-2">
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => setCurrentPage(1)}
                  disabled={currentPage === 1}
                >
                  首页
                </Button>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => setCurrentPage(p => Math.max(1, p - 1))}
                  disabled={currentPage === 1}
                >
                  <ChevronLeft className="w-4 h-4" />
                </Button>
                <span className="text-sm">
                  第 <span className="font-semibold">{currentPage}</span> / {totalPages} 页
                </span>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => setCurrentPage(p => Math.min(totalPages, p + 1))}
                  disabled={currentPage === totalPages}
                >
                  <ChevronRight className="w-4 h-4" />
                </Button>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => setCurrentPage(totalPages)}
                  disabled={currentPage === totalPages}
                >
                  末页
                </Button>
              </div>
              {/* 每页条数选择 */}
              <select
                className="border rounded px-2 py-1 text-sm"
                value={PAGE_SIZE}
                disabled
              >
                <option value={PAGE_SIZE}>{PAGE_SIZE} 条/页</option>
              </select>
            </div>
          )}
        </CardContent>
      </Card>

      {/* 图片放大模态框 */}
      {zoomedImage && (
        <div
          className="fixed inset-0 bg-black/80 flex items-center justify-center z-50 p-4"
          onClick={() => setZoomedImage(null)}
        >
          <div className="relative max-w-4xl max-h-[90vh]">
            <img
              src={zoomedImage}
              alt="放大图片"
              className="max-w-full max-h-[90vh] object-contain rounded-lg shadow-2xl"
              onClick={(e) => e.stopPropagation()}
            />
            <Button
              variant="outline"
              size="icon"
              className="absolute -top-4 -right-4 bg-white hover:bg-gray-100"
              onClick={() => setZoomedImage(null)}
            >
              <X className="w-5 h-5" />
            </Button>
          </div>
        </div>
      )}
    </>
  );
}
