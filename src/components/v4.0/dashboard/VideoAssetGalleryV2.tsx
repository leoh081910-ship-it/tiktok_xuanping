/**
 * 视频资产库组件（v4.0增强版）
 * 支持横向滚动、"新"标记、渐变遮罩
 */

import React, { useMemo } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { ExternalLink } from 'lucide-react';

interface VideoAsset {
  link: string;
  index: number;
  platform: 'TikTok' | 'YouTube' | 'Instagram' | 'Facebook' | 'Other';
  isNew?: boolean;  // ✅ 新增：新标记
}

interface VideoAssetGalleryProps {
  product: {
    title: string;
    imageUrl?: string | null;
    videoLinks?: string[] | null;  // ✅ 新增：视频链接数组
    rawData?: Record<string, any> | null;  // 原始数据（包含Video_Link_N字段）
  };
}

/**
 * 检测视频平台
 * ✅ 更新：支持TikTok CDN的视频封面图片
 */
function detectPlatform(link: string): VideoAsset['platform'] {
  const lower = link.toLowerCase();

  // TikTok视频页面或CDN图片
  if (lower.includes('tiktok.com') || lower.includes('vm.tiktok.com') || 
      lower.includes('tiktokcdn.com') || lower.includes('byteimg.com')) {
    return 'TikTok';
  }
  if (lower.includes('douyin.com')) {
    return 'TikTok';  // 抖音也归类为TikTok
  }
  if (lower.includes('youtube.com') || lower.includes('youtu.be')) {
    return 'YouTube';
  }
  if (lower.includes('instagram.com')) {
    return 'Instagram';
  }
  if (lower.includes('facebook.com') || lower.includes('fb.watch')) {
    return 'Facebook';
  }

  return 'Other';
}

/**
 * 平台配置
 */
const PLATFORM_CONFIG = {
  'TikTok': { emoji: '🎵', color: 'text-black', bg: 'bg-gray-100' },
  'YouTube': { emoji: '▶️', color: 'text-red-600', bg: 'bg-red-50' },
  'Instagram': { emoji: '📸', color: 'text-pink-600', bg: 'bg-pink-50' },
  'Facebook': { emoji: '📘', color: 'text-blue-600', bg: 'bg-blue-50' },
  'Other': { emoji: '🔗', color: 'text-gray-600', bg: 'bg-gray-50' },
};

export default function VideoAssetGallery({ product }: VideoAssetGalleryProps) {
  // 提取所有视频链接（支持两种格式）
  const videos: VideoAsset[] = useMemo(() => {
    const { videoLinks, rawData } = product;
    const links: VideoAsset[] = [];

    // 优先使用 videoLinks 数组（新格式）
    if (videoLinks && videoLinks.length > 0) {
      videoLinks.forEach((link, index) => {
        links.push({
          link: link.trim(),
          index: index + 1,
          platform: detectPlatform(link),
        });
      });
    }
    // 兼容旧格式：从 rawData 提取 Video_Link_N 字段
    else if (rawData) {
      // ✅ 提取Asset_Status字段判断是否有新素材
      const assetStatus = rawData.Asset_Status as string;
      const isReplaced = assetStatus?.toLowerCase().includes('replaced');

      let index = 1;
      while (true) {
        const key = `Video_Link_${index}` as keyof typeof rawData;
        const link = rawData[key];

        if (typeof link === 'string' && link.trim()) {
          links.push({
            link: link.trim(),
            index,
            platform: detectPlatform(link),
            isNew: isReplaced && index <= 3,  // ✅ 前3个标记为新
          });
          index++;
        } else {
          break;
        }
      }
    }

    return links;
  }, [product]);

  if (videos.length === 0) {
    return (
      <Card>
        <CardContent className="p-12 text-center text-muted-foreground">
          <div className="text-4xl mb-3">🎬</div>
          <p>暂无视频链接</p>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card>
      <CardHeader>
        <div className="flex items-center justify-between">
          <CardTitle className="text-lg">视频资产库</CardTitle>
          <span className="text-sm text-muted-foreground">
            共 {videos.length} 个视频
          </span>
        </div>
      </CardHeader>

      <CardContent className="space-y-4">
        {/* ✅ 横向滚动容器 */}
        <div className="relative">
          {/* 左渐变遮罩 */}
          {videos.length > 3 && (
            <div className="absolute left-0 top-0 bottom-0 w-16 bg-gradient-to-r from-white to-transparent z-10 pointer-events-none" />
          )}

          {/* 滚动容器 */}
          <div className="flex gap-4 overflow-x-auto pb-4 scrollbar-thin">
            {videos.map((video) => (
              <VideoAssetCard key={video.index} video={video} />
            ))}
          </div>

          {/* 右渐变遮罩 */}
          {videos.length > 3 && (
            <div className="absolute right-0 top-0 bottom-0 w-16 bg-gradient-to-l from-white to-transparent z-10 pointer-events-none" />
          )}
        </div>

        {/* 图例 */}
        <div className="flex flex-wrap gap-3 text-xs text-muted-foreground">
          <div className="flex items-center gap-1.5">
            <div className="w-3 h-3 rounded-full bg-red-500" />
            <span>🆕 新素材（本周更新）</span>
          </div>
          <div className="flex items-center gap-1.5">
            <div className="w-3 h-3 rounded-full bg-gray-300" />
            <span>历史素材</span>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}

/**
 * 检查是否是图片URL（用于显示视频封面）
 */
function isImageUrl(url: string): boolean {
  const lower = url.toLowerCase();
  // 检查是否是TikTok CDN或其他图片服务
  return lower.includes('tiktokcdn.com') || 
         lower.includes('byteimg.com') || 
         lower.includes('ibyteimg.com') ||
         lower.includes('.jpg') || 
         lower.includes('.jpeg') || 
         lower.includes('.png') ||
         lower.includes('.webp');
}

/**
 * 视频资产卡片
 * ✅ 更新：支持显示视频封面图片
 */
function VideoAssetCard({ video }: { video: VideoAsset }) {
  const config = PLATFORM_CONFIG[video.platform];
  const [imageError, setImageError] = React.useState(false);
  const showImage = isImageUrl(video.link) && !imageError;

  return (
    <a
      href={video.link}
      target="_blank"
      rel="noopener noreferrer"
      className={`
        flex-shrink-0 w-80 h-48 rounded-lg border-2 overflow-hidden relative
        bg-white hover:shadow-lg hover:scale-105 transition-all
        ${video.isNew ? 'border-red-500 ring-2 ring-red-200' : 'border-gray-200'}
      `}
    >
      {/* 视频封面图片 */}
      {showImage ? (
        <img
          src={video.link}
          alt={`Video ${video.index}`}
          className="w-full h-full object-cover"
          onError={() => setImageError(true)}
        />
      ) : (
        /* 缩略图占位 */
        <div className={`w-full h-full flex items-center justify-center ${config.bg}`}>
          <div className="text-center">
            <div className="text-4xl mb-2">{config.emoji}</div>
            <div className={`text-xs font-medium ${config.color}`}>
              {video.platform}
            </div>
          </div>
        </div>
      )}

      {/* 平台标识 */}
      <div className="absolute top-3 right-3 z-10">
        <span className="text-2xl drop-shadow-lg" title={video.platform}>
          {config.emoji}
        </span>
      </div>

      {/* ✅ 新标记 */}
      {video.isNew && (
        <div className="absolute top-3 left-3 bg-red-500 text-white text-xs px-2 py-1 rounded-full font-semibold z-10 shadow-sm">
          新
        </div>
      )}

      {/* 视频序号 */}
      <div className="absolute bottom-3 left-3 bg-black/70 text-white text-xs px-2 py-1 rounded-full z-10">
        #{video.index}
      </div>

      {/* Hover提示 */}
      <div className="absolute inset-0 bg-black/60 opacity-0 hover:opacity-100 transition-opacity rounded flex items-center justify-center">
        <div className="text-white text-center">
          <ExternalLink className="h-8 w-8 mx-auto mb-2" />
          <div className="text-sm font-medium">点击打开</div>
        </div>
      </div>
    </a>
  );
}
