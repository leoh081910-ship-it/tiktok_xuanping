import { useState } from 'react'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { Progress } from '@/components/ui/progress'
import { Copy, CheckCircle2, Sparkles, AlertCircle } from 'lucide-react'
import { optimizeTitle, type OptimizedTitle } from '@/lib/api/title-optimizer'
import { useToast } from '@/hooks/use-toast'

interface TitleOptimizerProps {
  productTitle: string
  onTitleCopied?: (country: string, title: string) => void
}

export function TitleOptimizer({ productTitle, onTitleCopied }: TitleOptimizerProps) {
  const [loading, setLoading] = useState(false)
  const [results, setResults] = useState<OptimizedTitle[] | null>(null)
  const [copied, setCopied] = useState<string | null>(null)
  const { toast } = useToast()

  const handleOptimize = async () => {
    if (!productTitle || productTitle.trim().length === 0) {
      toast({
        title: '错误',
        description: '商品标题不能为空',
        variant: 'destructive',
      })
      return
    }

    setLoading(true)
    try {
      const data = await optimizeTitle(productTitle)
      setResults(data.optimizedTitles)

      toast({
        title: '优化完成',
        description: `已生成 ${data.optimizedTitles.length} 个国家/地区的优化标题`,
      })
    } catch (error) {
      console.error('优化失败:', error)
      toast({
        title: '优化失败',
        description: error instanceof Error ? error.message : '请稍后重试',
        variant: 'destructive',
      })
    } finally {
      setLoading(false)
    }
  }

  const handleCopy = (title: string, country: string) => {
    navigator.clipboard.writeText(title)
    setCopied(country)

    toast({
      title: '已复制',
      description: '标题已复制到剪贴板',
    })

    onTitleCopied?.(country, title)

    setTimeout(() => setCopied(null), 2000)
  }

  const getScoreColor = (score: number) => {
    if (score >= 90) return 'text-green-600'
    if (score >= 80) return 'text-blue-600'
    if (score >= 70) return 'text-yellow-600'
    return 'text-red-600'
  }

  const getScoreLabel = (score: number) => {
    if (score >= 90) return '优秀'
    if (score >= 80) return '良好'
    if (score >= 70) return '一般'
    return '需改进'
  }

  return (
    <Card className="w-full">
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Sparkles className="w-5 h-5 text-purple-500" />
          标题优化器
        </CardTitle>
      </CardHeader>
      <CardContent>
        {!results ? (
          <div className="space-y-4">
            <div className="p-4 bg-gray-50 rounded-lg">
              <p className="text-sm text-gray-700 break-all">
                <span className="font-medium">原标题:</span> {productTitle}
              </p>
            </div>
            <Button
              onClick={handleOptimize}
              disabled={loading}
              className="w-full"
              size="lg"
            >
              {loading ? (
                <>
                  <Sparkles className="w-4 h-4 mr-2 animate-spin" />
                  优化中...
                </>
              ) : (
                <>
                  <Sparkles className="w-4 h-4 mr-2" />
                  开始优化
                </>
              )}
            </Button>
            <p className="text-xs text-gray-500 text-center">
              一键生成东南亚五国 SEO 优化标题
            </p>
          </div>
        ) : (
          <Tabs defaultValue="SG" className="w-full">
            <TabsList className="grid w-full grid-cols-5 h-auto">
              {results.map(({ country, flag }) => (
                <TabsTrigger key={country} value={country} className="flex flex-col gap-1">
                  <span className="text-lg">{flag}</span>
                  <span className="text-xs">{country}</span>
                </TabsTrigger>
              ))}
            </TabsList>

            {results.map(({ country, countryName, flag, title, length, score, breakdown }) => (
              <TabsContent key={country} value={country} className="space-y-4">
                {/* 国家名称 */}
                <div className="flex items-center gap-2">
                  <span className="text-2xl">{flag}</span>
                  <div>
                    <h3 className="font-semibold">{countryName}</h3>
                    <p className="text-xs text-gray-500">{country}</p>
                  </div>
                </div>

                {/* 优化后标题 */}
                <div className="p-4 bg-gradient-to-r from-purple-50 to-blue-50 rounded-lg border-2 border-purple-100">
                  <p className="text-sm font-medium break-all leading-relaxed">
                    {title}
                  </p>
                </div>

                {/* 质量评分 */}
                <div className="space-y-3">
                  <div className="flex justify-between items-center">
                    <span className="text-sm font-medium">质量评分</span>
                    <div className="flex items-center gap-2">
                      <span className={`text-sm font-bold ${getScoreColor(score)}`}>
                        {score}/100
                      </span>
                      <span className={`text-xs px-2 py-1 rounded ${
                        score >= 90 ? 'bg-green-100 text-green-700' :
                        score >= 80 ? 'bg-blue-100 text-blue-700' :
                        score >= 70 ? 'bg-yellow-100 text-yellow-700' :
                        'bg-red-100 text-red-700'
                      }`}>
                        {getScoreLabel(score)}
                      </span>
                    </div>
                  </div>
                  <Progress value={score} className="h-2" />
                </div>

                {/* 详细指标 */}
                <div className="grid grid-cols-2 gap-3 text-sm">
                  <div className="flex justify-between items-center p-2 bg-gray-50 rounded">
                    <span className="text-gray-600">字符长度:</span>
                    <div className="flex items-center gap-2">
                      <span className={`font-medium ${
                        length >= 95 && length <= 112 ? 'text-green-600' : 'text-orange-600'
                      }`}>
                        {length}
                      </span>
                      {length >= 95 && length <= 112 ? (
                        <CheckCircle2 className="w-4 h-4 text-green-600" />
                      ) : (
                        <AlertCircle className="w-4 h-4 text-orange-600" />
                      )}
                    </div>
                  </div>

                  <div className="flex justify-between items-center p-2 bg-gray-50 rounded">
                    <span className="text-gray-600">语种纯净:</span>
                    <span className={`font-medium ${breakdown.noChineseScore === 100 ? 'text-green-600' : 'text-red-600'}`}>
                      {breakdown.noChineseScore}%
                    </span>
                  </div>

                  <div className="flex justify-between items-center p-2 bg-gray-50 rounded">
                    <span className="text-gray-600">Emoji:</span>
                    <span className={`font-medium ${breakdown.emojiScore === 100 ? 'text-green-600' : 'text-red-600'}`}>
                      {breakdown.emojiScore}%
                    </span>
                  </div>

                  <div className="flex justify-between items-center p-2 bg-gray-50 rounded">
                    <span className="text-gray-600">标签:</span>
                    <span className={`font-medium ${breakdown.tagScore === 100 ? 'text-green-600' : 'text-red-600'}`}>
                      {breakdown.tagScore}%
                    </span>
                  </div>
                </div>

                {/* 操作按钮 */}
                <div className="flex gap-2">
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => handleCopy(title, country)}
                    className="flex-1"
                  >
                    {copied === country ? (
                      <>
                        <CheckCircle2 className="w-4 h-4 mr-2" />
                        已复制
                      </>
                    ) : (
                      <>
                        <Copy className="w-4 h-4 mr-2" />
                        复制标题
                      </>
                    )}
                  </Button>
                </div>

                {/* 提示信息 */}
                {length < 95 || length > 112 ? (
                  <div className="p-3 bg-yellow-50 border border-yellow-200 rounded-lg flex gap-2">
                    <AlertCircle className="w-4 h-4 text-yellow-600 flex-shrink-0 mt-0.5" />
                    <p className="text-xs text-yellow-800">
                      建议标题长度在 95-112 字符之间，当前为 {length} 字符。
                      {length < 95 ? '过短可能影响搜索权重。' : '过长可能被截断。'}
                    </p>
                  </div>
                ) : null}
              </TabsContent>
            ))}
          </Tabs>
        )}
      </CardContent>
    </Card>
  )
}
