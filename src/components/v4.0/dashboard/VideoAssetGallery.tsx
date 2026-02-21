/**
 * 视频资产库组件
 * 展示商品的所有视频链接（无限个）
 * 核心价值：横向展开，永不浪费
 */

import { useState } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import {
  Video,
  ExternalLink,
  ChevronLeft,
  ChevronRight,
  Play,
  Eye,
  Copy,
  Check,
  Download,
} from 'lucide-react';

/**
 * 视频资产数据
 */
export interface VideoAssets {
  productId: string;
  productName: string;
  productImage: string;

  // 视频链接列表（无限个）
  videoLinks: string[];

  // 统计
  totalUniqueLinks: number;
}

interface VideoAssetGalleryProps {
  data: VideoAssets[];
  limit?: number;
}

/**
 * 格式化URL（缩短显示）
 */
function formatUrl(url: string, maxLength = 60): string {
  if (url.length <= maxLength) {
    return url;
  }
  return `${url.substring(0, maxLength)}...`;
}

/**
 * 检测视频平台
 */
function detectPlatform(url: string): { name: string; color: string; icon?: any } {
  const lower = url.toLowerCase();

  if (lower.includes('tiktok.com')) {
    return { name: 'TikTok', color: 'bg-black text-white' };
  }
  if (lower.includes('youtube.com') || lower.includes('youtu.be')) {
    return { name: 'YouTube', color: 'bg-red-600 text-white' };
  }
  if (lower.includes('instagram.com')) {
    return { name: 'Instagram', color: 'bg-gradient-to-r from-purple-500 to-pink-500 text-white' };
  }
  if (lower.includes('facebook.com') || lower.includes('fb.watch')) {
    return { name: 'Facebook', color: 'bg-blue-600 text-white' };
  }

  return { name: 'Other', color: 'bg-gray-600 text-white' };
}

export default function VideoAssetGallery({ data, limit = 10 }: VideoAssetGalleryProps) {
  const [copiedUrl, setCopiedUrl] = useState<string | null>(null);

  /**
   * 复制链接
   */
  const handleCopy = async (url: string) => {
    try {
      await navigator.clipboard.writeText(url);
      setCopiedUrl(url);
      setTimeout(() => setCopiedUrl(null), 2000);
    } catch (error) {
      console.error('复制失败:', error);
    }
  };

  /**
   * 打开链接
   */
  const handleOpen = (url: string) => {
    window.open(url, '_blank');
  };

  /**
   * 下载视频（提示用户手动下载）
   */
  const handleDownload = (url: string) => {
    alert(`请手动下载视频：\n${url}\n\n提示：可使用第三方工具下载`);
  };

  const displayData = data.slice(0, limit);

  return (
    <div className="space-y-6">
      {/* 说明卡片 */}
      <Card className="bg-gradient-to-r from-pink-50 to-purple-50 border-2">
        <CardHeader>
          <CardTitle className="text-lg">🎬 视频资产库</CardTitle>
          <CardDescription>无限视频链接横向展开，永不浪费</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-sm">
            <div>
              <p className="font-semibold mb-1 flex items-center gap-2">
                <Video className="h-4 w-4 text-pink-600" />
                永不浪费
              </p>
              <p className="text-muted-foreground">
                每个视频链接都是资产，横向展开查看所有链接
              </p>
            </div>
            <div>
              <p className="font-semibold mb-1 flex items-center gap-2">
                <Eye className="h-4 w-4 text-purple-600" />
                快速预览
              </p>
              <p className="text-muted-foreground">
                一键打开视频，快速评估内容质量
              </p>
            </div>
            <div>
              <p className="font-semibold mb-1 flex items-center gap-2">
                <Copy className="h-4 w-4 text-blue-600" />
                复制使用
              </p>
              <p className="text-muted-foreground">
                一键复制链接，用于剪辑或二创
              </p>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* 视频资产列表 */}
      <div className="space-y-6">
        {displayData.map((item) => (
          <Card key={item.productId} className="overflow-hidden">
            <CardHeader className="bg-gradient-to-r from-gray-50 to-gray-100">
              <div className="flex items-start gap-4">
                {/* 商品图片 */}
                <div className="w-16 h-16 rounded-lg overflow-hidden bg-white flex-shrink-0">
                  {item.productImage ? (
                    <img
                      src={item.productImage}
                      alt={item.productName}
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    <div className="w-full h-full flex items-center justify-center text-gray-400">
                      暂无图片
                    </div>
                  )}
                </div>

                {/* 商品信息 */}
                <div className="flex-1 min-w-0">
                  <CardTitle className="text-base mb-1 line-clamp-2">
                    {item.productName}
                  </CardTitle>
                  <CardDescription className="flex items-center gap-2">
                    <Video className="h-4 w-4" />
                    <span>共 {item.totalUniqueLinks} 个视频链接</span>
                  </CardDescription>
                </div>

                {/* 统计徽章 */}
                <Badge variant="secondary" className="flex-shrink-0">
                  {item.totalUniqueLinks} 个资产
                </Badge>
              </div>
            </CardHeader>

            <CardContent className="p-6">
              {/* 视频链接列表 */}
              <div className="space-y-3">
                {item.videoLinks.map((link, index) => {
                  const platform = detectPlatform(link);
                  const isCopied = copiedUrl === link;

                  return (
                    <div
                      key={`${item.productId}-link-${index}`}
                      className="group flex items-center gap-3 p-3 rounded-lg border hover:bg-gray-50 transition-colors"
                    >
                      {/* 序号 */}
                      <div className="w-8 h-8 rounded-full bg-gray-200 flex items-center justify-center flex-shrink-0 text-sm font-semibold text-gray-600">
                        {index + 1}
                      </div>

                      {/* 平台标签 */}
                      <Badge className={platform.color} variant="secondary">
                        {platform.name}
                      </Badge>

                      {/* URL */}
                      <div className="flex-1 min-w-0 font-mono text-xs text-muted-foreground">
                        {formatUrl(link)}
                      </div>

                      {/* 操作按钮 */}
                      <div className="flex items-center gap-2 opacity-0 group-hover:opacity-100 transition-opacity">
                        {/* 打开 */}
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => handleOpen(link)}
                          className="h-8 w-8 p-0"
                        >
                          <ExternalLink className="h-4 w-4" />
                        </Button>

                        {/* 复制 */}
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => handleCopy(link)}
                          className="h-8 w-8 p-0"
                        >
                          {isCopied ? (
                            <Check className="h-4 w-4 text-green-600" />
                          ) : (
                            <Copy className="h-4 w-4" />
                          )}
                        </Button>

                        {/* 下载（提示） */}
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => handleDownload(link)}
                          className="h-8 w-8 p-0"
                        >
                          <Download className="h-4 w-4" />
                        </Button>
                      </div>
                    </div>
                  );
                })}

                {/* 无视频链接提示 */}
                {item.videoLinks.length === 0 && (
                  <div className="text-center py-8 text-muted-foreground">
                    <Video className="h-12 w-12 mx-auto mb-3 opacity-50" />
                    <p>暂无视频链接</p>
                  </div>
                )}
              </div>
            </CardContent>
          </Card>
        ))}
      </div>

      {/* 使用提示 */}
      <Card className="bg-blue-50 border-blue-200">
        <CardHeader>
          <CardTitle className="text-base">💡 使用场景</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-sm">
            <div>
              <p className="font-semibold mb-2">视频剪辑参考</p>
              <ul className="space-y-1 text-muted-foreground list-disc list-inside">
                <li>查看爆款视频的拍摄手法</li>
                <li>分析视频节奏和剪辑风格</li>
                <li>学习背景音乐和音效使用</li>
              </ul>
            </div>
            <div>
              <p className="font-semibold mb-2">二创内容素材</p>
              <ul className="space-y-1 text-muted-foreground list-disc list-inside">
                <li>复制链接用于二次剪辑</li>
                <li>提取视频片段混剪</li>
                <li>参考文案和字幕风格</li>
              </ul>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
