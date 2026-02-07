import { TitleOptimizer } from '@/components/title-optimizer/TitleOptimizer'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { AlertCircle, Info } from 'lucide-react'
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert'

export default function TitleOptimizerDemoPage() {
  // 示例商品标题
  const exampleTitles = [
    '韩版时尚夸张耳环 女款 长款流苏耳饰 2024新款',
    '夏季透气棉质T恤 吸汗耐穿 舒适亲肤',
    '日版时尚项链 简约百搭 情侣款',
    '优质厨房收纳盒 环保材料 大容量',
  ]

  return (
    <div className="container mx-auto py-8 px-4">
      <div className="max-w-4xl mx-auto space-y-8">
        {/* 页面标题 */}
        <div className="text-center space-y-2">
          <h1 className="text-3xl font-bold bg-gradient-to-r from-purple-600 to-blue-600 bg-clip-text text-transparent">
            🎯 标题优化器演示
          </h1>
          <p className="text-gray-600">
            一键生成东南亚五国 SEO 优化标题
          </p>
        </div>

        {/* 功能说明 */}
        <Alert>
          <Info className="h-4 w-4" />
          <AlertTitle>完整版功能</AlertTitle>
          <AlertDescription>
            当前使用完整版标题优化器，需要部署 Edge Function。
            如果无法使用，请参考部署指南：<code>DEPLOY_TITLE_OPTIMIZER.md</code>
          </AlertDescription>
        </Alert>

        <Card>
          <CardHeader>
            <CardTitle>✨ 核心功能</CardTitle>
            <CardDescription>
              智能优化您的商品标题，提升东南亚市场搜索权重
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="space-y-2">
                <h3 className="font-semibold flex items-center gap-2">
                  <span className="text-green-600">✓</span>
                  95-112 字符黄金长度
                </h3>
                <p className="text-sm text-gray-600">
                  搜索权重最高的标题长度区间
                </p>
              </div>

              <div className="space-y-2">
                <h3 className="font-semibold flex items-center gap-2">
                  <span className="text-green-600">✓</span>
                  100% 地道本地化
                </h3>
                <p className="text-sm text-gray-600">
                  物理剔除所有中文，使用当地语言
                </p>
              </div>

              <div className="space-y-2">
                <h3 className="font-semibold flex items-center gap-2">
                  <span className="text-green-600">✓</span>
                  Emoji 动态轮换
                </h3>
                <p className="text-sm text-gray-600">
                  避免平台判定为"重复铺货"
                </p>
              </div>

              <div className="space-y-2">
                <h3 className="font-semibold flex items-center gap-2">
                  <span className="text-green-600">✓</span>
                  五国语言支持
                </h3>
                <p className="text-sm text-gray-600">
                  🇸🇬新加坡 🇲🇾马来西亚 🇮🇩印尼 🇹🇭泰国 🇻🇳越南
                </p>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* 示例标题选择 */}
        <Card>
          <CardHeader>
            <CardTitle>📝 选择示例标题</CardTitle>
            <CardDescription>
              点击下方任一标题，查看优化效果
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="space-y-2">
              {exampleTitles.map((title, index) => (
                <button
                  key={index}
                  onClick={() => {
                    // 滚动到优化器组件
                    document.getElementById('optimizer')?.scrollIntoView({ behavior: 'smooth' })
                  }}
                  className="w-full text-left p-3 rounded-lg border border-gray-200 hover:border-purple-400 hover:bg-purple-50 transition-all"
                >
                  <div className="flex items-center justify-between">
                    <span className="text-sm">{title}</span>
                    <span className="text-xs text-gray-500">点击测试 →</span>
                  </div>
                </button>
              ))}
            </div>
          </CardContent>
        </Card>

        {/* 标题优化器组件 */}
        <div id="optimizer">
          <TitleOptimizer
            productTitle={exampleTitles[0]}
            onTitleCopied={(country, title) => {
              console.log(`已复制 ${country} 标题:`, title)
            }}
          />
        </div>

        {/* 使用说明 */}
        <Card>
          <CardHeader>
            <CardTitle>💡 使用说明</CardTitle>
          </CardHeader>
          <CardContent className="space-y-2 text-sm text-gray-600">
            <p>1. 输入或选择要优化的中文商品标题</p>
            <p>2. 点击"开始优化"按钮</p>
            <p>3. 查看五国优化结果和质量评分</p>
            <p>4. 点击"复制标题"按钮，复制到剪贴板</p>
            <p>5. 粘贴到 TikTok/Shopee 等平台使用</p>
          </CardContent>
        </Card>
      </div>
    </div>
  )
}
