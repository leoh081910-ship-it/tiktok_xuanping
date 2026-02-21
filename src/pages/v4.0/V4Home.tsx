/**
 * V4.0 首页
 * TikTok选品系统 v4.0 可视化工具
 */

import { useNavigate } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Upload, BarChart3, Zap, Database, TrendingUp, Eye, Sparkles, Brain } from 'lucide-react';

export default function V4Home() {
  const navigate = useNavigate();

  const features = [
    {
      icon: <Upload className="h-8 w-8" />,
      title: '批量上传',
      description: '支持拖拽上传多个Excel文件，自动解析',
    },
    {
      icon: <Zap className="h-8 w-8" />,
      title: '智能处理',
      description: '4阶段ETL引擎：提取、清洗、评分、加载',
    },
    {
      icon: <BarChart3 className="h-8 w-8" />,
      title: '三维流量融合',
      description: '视频榜 + 商品卡榜 + 销售总榜 → 上帝视角',
    },
    {
      icon: <TrendingUp className="h-8 w-8" />,
      title: '商机分层',
      description: '4类商机 × 明确行动建议 = 智能决策',
    },
    {
      icon: <Database className="h-8 w-8" />,
      title: '视频资产库',
      description: '无限视频链接横向展开，永不浪费',
    },
    {
      icon: <Eye className="h-8 w-8" />,
      title: '可视化看板',
      description: '红蓝海罗盘、商机卡片、数据导出',
    },
    {
      icon: <Brain className="h-8 w-8" />,
      title: '智能伙伴',
      description: '理解用户、讲述故事、激发行动、建立信任',
      highlight: true,
    },
    {
      icon: <Sparkles className="h-8 w-8" />,
      title: '个性化推荐',
      description: '基于用户画像的动态评分权重调整',
      highlight: true,
    },
  ];

  const comparisons = [
    {
      feature: '流量维度',
      v31: '单一销售总榜',
      v40: '三维流量融合（视频+商品卡+直播）',
    },
    {
      feature: '直播数据',
      v31: '❌ 无法获取',
      v40: '✅ 残差分析反推直播销量',
    },
    {
      feature: '商机识别',
      v31: '被动推荐',
      v40: '4类商机分层（黑马/蓝海/红海/直播驱动）',
    },
    {
      feature: '数据处理',
      v31: '手动Excel操作',
      v40: '自动ETL引擎（单位对齐、价格中值、视频链接）',
    },
    {
      feature: '视频资产',
      v31: '链接散落',
      v40: '视频资产库（无限链接横向展开）',
    },
    {
      feature: '交互方式',
      v31: '运行脚本→查看终端',
      v40: '网页上传→看板分析→导出结果',
    },
  ];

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
              <p className="text-sm text-muted-foreground">
                可视化工具 - 从数据处理脚本到标准化SaaS
              </p>
            </div>
            <div className="flex gap-2">
              <Button
                variant="outline"
                onClick={() => navigate('/v3.1/recommendations')}
              >
                返回 v3.1
              </Button>
              <Button onClick={() => navigate('/v4.0/upload')}>
                开始使用
              </Button>
            </div>
          </div>
        </div>
      </header>

      <main className="container mx-auto px-4 py-12">
        {/* Hero Section */}
        <div className="text-center mb-16">
          <h2 className="text-4xl font-bold mb-4">
            从<span className="text-red-500">"选品工具"</span>到<span className="text-green-500">"全域商机挖掘系统"</span>
          </h2>
          <p className="text-xl text-muted-foreground mb-8 max-w-3xl mx-auto">
            v3.1.5告诉你"这个商品卖得好"
            <br />
            v4.0告诉你"这个商品100万销量 = 60万视频 + 30万直播 + 10万货架 → 直播占比90%，LIVE DRIVEN商机 → BD达人合作，不要自己播"
          </p>
          <div className="flex justify-center gap-4 flex-wrap">
            <Button size="lg" onClick={() => navigate('/v4.0/upload')}>
              <Upload className="mr-2 h-5 w-5" />
              立即开始
            </Button>
            <Button size="lg" variant="outline" onClick={() => navigate('/v4.0/dashboard')}>
              查看演示
            </Button>
            <Button
              size="lg"
              variant="default"
              className="bg-gradient-to-r from-purple-600 to-blue-600 hover:from-purple-700 hover:to-blue-700"
              onClick={() => navigate('/v4.0/smart')}
            >
              <Sparkles className="mr-2 h-5 w-5" />
              智能伙伴版
            </Button>
          </div>
        </div>

        {/* Features Grid */}
        <div className="mb-16">
          <h3 className="text-2xl font-bold text-center mb-8">核心功能</h3>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {features.map((feature, index) => (
              <Card key={index} className="hover:shadow-lg transition-shadow">
                <CardHeader>
                  <div className="text-blue-600 mb-2">{feature.icon}</div>
                  <CardTitle>{feature.title}</CardTitle>
                </CardHeader>
                <CardContent>
                  <CardDescription>{feature.description}</CardDescription>
                </CardContent>
              </Card>
            ))}
          </div>
        </div>

        {/* Comparison Table */}
        <div className="mb-16">
          <h3 className="text-2xl font-bold text-center mb-8">v3.1.5 vs v4.0</h3>
          <div className="max-w-4xl mx-auto">
            <Card>
              <CardHeader>
                <CardTitle>版本对比</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-4">
                  {comparisons.map((item) => (
                    <div key={item.feature} className="grid grid-cols-3 gap-4 pb-4 border-b last:border-0">
                      <div className="font-semibold">{item.feature}</div>
                      <div className="text-red-600">{item.v31}</div>
                      <div className="text-green-600">{item.v40}</div>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>
          </div>
        </div>

        {/* Workflow */}
        <div>
          <h3 className="text-2xl font-bold text-center mb-8">工作流程</h3>
          <div className="max-w-4xl mx-auto">
            <div className="flex items-center justify-between">
              {[
                { step: '1', title: '数据上传', desc: '批量上传Excel文件' },
                { step: '2', title: '数据处理', desc: 'ETL引擎自动处理' },
                { step: '3', title: '分析看板', desc: '可视化洞察商机' },
                { step: '4', title: '数据导出', desc: 'CSV/Excel导出' },
              ].map((item, index) => (
                <div key={item.step} className="flex-1 text-center">
                  <div className="w-16 h-16 rounded-full bg-gradient-to-br from-blue-600 to-purple-600 text-white flex items-center justify-center mx-auto mb-4 text-xl font-bold">
                    {item.step}
                  </div>
                  <h4 className="font-semibold mb-2">{item.title}</h4>
                  <p className="text-sm text-muted-foreground">{item.desc}</p>
                  {index < 3 && (
                    <div className="hidden md:block absolute top-8 left-[calc(50%+2rem)] w-[calc(100%-4rem)] h-0.5 bg-gradient-to-r from-blue-600 to-purple-600" />
                  )}
                </div>
              ))}
            </div>
          </div>
        </div>
      </main>

      {/* Footer */}
      <footer className="border-t bg-white/80 backdrop-blur-sm mt-16">
        <div className="container mx-auto px-4 py-6">
          <div className="text-center text-sm text-muted-foreground">
            <p>TikTok选品系统 v4.0 - 可视化工具</p>
            <p className="mt-2">
              GitHub: <a href="https://github.com/leoh081910-ship-it/tiktok_xuanping" target="_blank" rel="noopener noreferrer" className="text-blue-600 hover:underline">leoh081910-ship-it</a>
            </p>
          </div>
        </div>
      </footer>
    </div>
  );
}
