/**
 * 营销素材生成器
 * Phase 5: 行动引导系统 - 执行层
 *
 * 基于商品特征生成TikTok视频脚本建议
 */

import React, { useState } from 'react';
import { motion } from 'framer-motion';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Textarea } from '@/components/ui/textarea';
import { Copy, Check, Sparkles, Video, Hash, Type, Lightbulb } from 'lucide-react';
import type { ScoredProduct } from '@/lib/v4.0/ScoringEngine';

interface MarketingAssetGeneratorProps {
  product: ScoredProduct;
  className?: string;
}

export function MarketingAssetGenerator({
  product,
  className = '',
}: MarketingAssetGeneratorProps) {
  const [copied, setCopied] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState('script');

  // 生成视频脚本
  const generateScript = () => {
    const scripts = [
      {
        hook: `🔥 姐妹们！发现一款超火的${product.category || '好物'}！`,
        problem: '是不是一直在找性价比高的产品？',
        solution: `这款${product.title?.substring(0, 20) || '产品'}真的绝了！`,
        proof: `销量已经${product.salesVolume?.toLocaleString() || '10万+'}，评分${product.rating || '4.8'}！`,
        cta: '点击左下角链接，限时优惠！',
      },
      {
        hook: '💡 省钱小妙招来了！',
        problem: '买贵了的姐妹举个手🙋‍♀️',
        solution: `这款${product.title?.substring(0, 20) || '产品'}性价比超高！`,
        proof: `看看这销量，${product.salesVolume?.toLocaleString() || '10万+'}人都买了！`,
        cta: '评论区告诉我你想看什么测评！',
      },
    ];

    return scripts[0];
  };

  // 生成标题建议
  const generateTitles = () => {
    return [
      `🔥 发现宝藏！这款${product.category || '好物'}太绝了`,
      `💰 省钱必看！${product.title?.substring(0, 15) || '这款产品'}测评`,
      `✨ ${product.salesVolume?.toLocaleString() || '10万+'}人都在买！真的好用吗？`,
      `🛍️ 挖到宝了！${product.category || '好物'}推荐`,
      `💡 后悔没早买！${product.title?.substring(0, 15) || '这款产品'}`,
    ];
  };

  // 生成标签建议
  const generateHashtags = () => {
    const baseHashtags = ['#TikTokMadeMeBuyIt', '#好物推荐', '#测评'];
    const categoryTags = product.category
      ? [`#${product.category}`, `#${product.category}推荐`]
      : [];
    const trendTags = ['#种草', '#必买', '#性价比'];

    return [...baseHashtags, ...categoryTags, ...trendTags];
  };

  // 生成文案建议
  const generateCaptions = () => {
    return [
      `姐妹们！这款${product.title?.substring(0, 20) || '产品'}真的太香了！\n\n✨ 销量${product.salesVolume?.toLocaleString() || '10万+'}，好评率超高\n💰 性价比无敌\n🚚 发货快\n\n点击链接get同款！👇`,
      `挖到宝了！${product.category || '这款产品'}真的好用！\n\n🔥 热度持续上升\n⭐ 评分${product.rating || '4.8'}\n💡 适合新手\n\n左下角链接，限时优惠！`,
    ];
  };

  const script = generateScript();
  const titles = generateTitles();
  const hashtags = generateHashtags();
  const captions = generateCaptions();

  const handleCopy = (text: string, id: string) => {
    navigator.clipboard.writeText(text);
    setCopied(id);
    setTimeout(() => setCopied(null), 2000);
  };

  return (
    <Card className={className}>
      <CardHeader className="pb-3">
        <CardTitle className="text-lg flex items-center">
          <Sparkles className="w-5 h-5 mr-2 text-primary" />
          营销素材生成
        </CardTitle>
      </CardHeader>
      <CardContent>
        <Tabs value={activeTab} onValueChange={setActiveTab}>
          <TabsList className="grid w-full grid-cols-4">
            <TabsTrigger value="script">
              <Video className="w-4 h-4 mr-1" />
              脚本
            </TabsTrigger>
            <TabsTrigger value="titles">
              <Type className="w-4 h-4 mr-1" />
              标题
            </TabsTrigger>
            <TabsTrigger value="hashtags">
              <Hash className="w-4 h-4 mr-1" />
              标签
            </TabsTrigger>
            <TabsTrigger value="captions">
              <Lightbulb className="w-4 h-4 mr-1" />
              文案
            </TabsTrigger>
          </TabsList>

          {/* 脚本 */}
          <TabsContent value="script" className="mt-4 space-y-3">
            <div className="bg-muted rounded-lg p-4 space-y-3">
              {Object.entries(script).map(([key, value]) => (
                <div key={key}>
                  <Badge variant="secondary" className="mb-1">
                    {key === 'hook'
                      ? '开头钩子'
                      : key === 'problem'
                      ? '问题'
                      : key === 'solution'
                      ? '解决方案'
                      : key === 'proof'
                      ? '证明'
                      : '行动号召'}
                  </Badge>
                  <p className="text-sm">{value}</p>
                </div>
              ))}
            </div>
            <Button
              variant="outline"
              size="sm"
              className="w-full"
              onClick={() =>
                handleCopy(Object.values(script).join('\n\n'), 'script')
              }
            >
              {copied === 'script' ? (
                <>
                  <Check className="w-4 h-4 mr-2" />
                  已复制
                </>
              ) : (
                <>
                  <Copy className="w-4 h-4 mr-2" />
                  复制完整脚本
                </>
              )}
            </Button>
          </TabsContent>

          {/* 标题 */}
          <TabsContent value="titles" className="mt-4 space-y-2">
            {titles.map((title, i) => (
              <div
                key={i}
                className="flex items-center justify-between p-3 bg-muted rounded-lg"
              >
                <span className="text-sm">{title}</span>
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => handleCopy(title, `title-${i}`)}
                >
                  {copied === `title-${i}` ? (
                    <Check className="w-4 h-4" />
                  ) : (
                    <Copy className="w-4 h-4" />
                  )}
                </Button>
              </div>
            ))}
          </TabsContent>

          {/* 标签 */}
          <TabsContent value="hashtags" className="mt-4">
            <div className="flex flex-wrap gap-2">
              {hashtags.map((tag, i) => (
                <Badge
                  key={i}
                  variant="secondary"
                  className="cursor-pointer hover:bg-primary hover:text-primary-foreground transition-colors"
                  onClick={() => handleCopy(tag, `tag-${i}`)}
                >
                  {tag}
                  {copied === `tag-${i}` && (
                    <Check className="w-3 h-3 ml-1" />
                  )}
                </Badge>
              ))}
            </div>
            <Button
              variant="outline"
              size="sm"
              className="w-full mt-4"
              onClick={() => handleCopy(hashtags.join(' '), 'all-tags')}
            >
              {copied === 'all-tags' ? (
                <>
                  <Check className="w-4 h-4 mr-2" />
                  已复制全部
                </>
              ) : (
                <>
                  <Copy className="w-4 h-4 mr-2" />
                  复制全部标签
                </>
              )}
            </Button>
          </TabsContent>

          {/* 文案 */}
          <TabsContent value="captions" className="mt-4 space-y-3">
            {captions.map((caption, i) => (
              <div key={i} className="bg-muted rounded-lg p-3">
                <Textarea
                  value={caption}
                  readOnly
                  className="min-h-[100px] resize-none bg-transparent border-0 focus-visible:ring-0"
                />
                <Button
                  variant="ghost"
                  size="sm"
                  className="w-full mt-2"
                  onClick={() => handleCopy(caption, `caption-${i}`)}
                >
                  {copied === `caption-${i}` ? (
                    <>
                      <Check className="w-4 h-4 mr-2" />
                      已复制
                    </>
                  ) : (
                    <>
                      <Copy className="w-4 h-4 mr-2" />
                      复制文案
                    </>
                  )}
                </Button>
              </div>
            ))}
          </TabsContent>
        </Tabs>
      </CardContent>
    </Card>
  );
}

export default MarketingAssetGenerator;
