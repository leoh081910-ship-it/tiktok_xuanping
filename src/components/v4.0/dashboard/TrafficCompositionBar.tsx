/**
 * 流量构成条组件
 * 可视化展示产品在各渠道（视频/直播/达人/商品卡/新品）的流量占比
 */

import { AggregatedProduct } from '@/lib/v4.0/MultiRankAggregator';

interface TrafficCompositionBarProps {
  product: AggregatedProduct;
}

export function TrafficCompositionBar({ product }: TrafficCompositionBarProps) {
  const { channelPerformance } = product;

  // 计算总表现分（用于归一化）
  const totalScore =
    (channelPerformance.videoScore || 0) +
    (channelPerformance.liveScore || 0) +
    (channelPerformance.influencerScore || 0) +
    (channelPerformance.cardScore || 0) +
    (channelPerformance.newScore || 0);

  if (totalScore === 0) {
    return <div className="text-sm text-muted-foreground">暂无流量数据</div>;
  }

  // 计算各渠道占比
  const videoPercent = Math.round((channelPerformance.videoScore / totalScore) * 100);
  const livePercent = Math.round((channelPerformance.liveScore / totalScore) * 100);
  const influencerPercent = Math.round((channelPerformance.influencerScore / totalScore) * 100);
  const cardPercent = Math.round((channelPerformance.cardScore / totalScore) * 100);
  const newPercent = Math.round((channelPerformance.newScore / totalScore) * 100);

  // 定义渠道配置
  const channels = [
    { name: '视频', percent: videoPercent, emoji: '🎬', color: 'bg-blue-500' },
    { name: '直播', percent: livePercent, emoji: '📺', color: 'bg-purple-500' },
    { name: '达人', percent: influencerPercent, emoji: '👥', color: 'bg-green-500' },
    { name: '商品卡', percent: cardPercent, emoji: '🛒', color: 'bg-orange-500' },
    { name: '新品', percent: newPercent, emoji: '⭐', color: 'bg-yellow-500' },
  ].filter(c => c.percent > 0); // 仅显示占比>0的渠道

  return (
    <div className="space-y-3">
      {/* 标题 */}
      <div className="text-sm font-medium text-muted-foreground">
        流量构成分析
      </div>

      {/* 流量构成条 */}
      <div className="flex h-10 w-full rounded-full overflow-hidden shadow-sm">
        {channels.map((channel, index) => (
          <div
            key={channel.name}
            className={`
              ${channel.color} flex items-center justify-center
              text-xs font-semibold text-white
              transition-all hover:opacity-80 cursor-help
            `}
            style={{ width: `${channel.percent}%` }}
            title={`${channel.name}: ${channel.percent}%`}
          >
            {channel.percent >= 10 && (
              <span className="flex items-center gap-1">
                {channel.emoji}
                {channel.percent}%
              </span>
            )}
          </div>
        ))}
      </div>

      {/* 图例 */}
      <div className="flex flex-wrap gap-3 text-xs">
        {channels.map(channel => (
          <div key={channel.name} className="flex items-center gap-1.5">
            <span className={channel.color + " w-3 h-3 rounded-full shadow-sm"} />
            <span className="text-muted-foreground font-medium">
              {channel.emoji} {channel.name} ({channel.percent}%)
            </span>
          </div>
        ))}
      </div>
    </div>
  );
}
