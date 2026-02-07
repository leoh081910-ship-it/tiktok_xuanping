import { useState } from 'react'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { Progress } from '@/components/ui/progress'
import { Copy, CheckCircle2, Sparkles, AlertCircle } from 'lucide-react'
import { useToast } from '@/hooks/use-toast'

interface OptimizedTitle {
  country: string
  countryName: string
  flag: string
  title: string
  length: number
  score: number
  breakdown: {
    lengthScore: number
    noChineseScore: number
    emojiScore: number
    tagScore: number
  }
}

interface TitleOptimizerProps {
  productTitle: string
  onTitleCopied?: (country: string, title: string) => void
}

// 五国配置
const COUNTRY_CONFIG = {
  SG: { name: '新加坡', flag: '🇸🇬', tags: ['[READY STOCK]', '[READY TO SHIP]', '[FAST SHIPPING]'] },
  MY: { name: '马来西亚', flag: '🇲🇾', tags: ['[READY STOCK]', '[STOK ADA]', '[READY STOCK]'] },
  ID: { name: '印度尼西亚', flag: '🇮🇩', tags: ['[READY]', '[SIAP KIRIM]', '[READY STOCK]'] },
  TH: { name: '泰国', flag: '🇹🇭', tags: ['[พร้อมส่ง]', '[พร้อมส่งไว]', '[ส่งไว]'] },
  VN: { name: '越南', flag: '🇻🇳', tags: ['[GIÁ SỐC]', '[READY]', '[GIAO HÀNG NHANH]'] },
}

// Emoji 库
const EMOJIS = ['💎', '✨', '🌟', '⭐', '💫', '🔥', '❤️', '💖', '💕', '💗']

// 关键词翻译（简化版）
const KEYWORD_TRANSLATIONS: Record<string, string[]> = {
  '时尚': ['Fashion', 'Fashion', 'Fashion', 'แฟชั่น', 'Phong cách'],
  '新款': ['New', 'Terbaru', 'Terbaru', 'รุ่นใหม่', 'Mới'],
  '女款': ['Women', 'Wanita', 'Wanita', 'ผู้หญิง', 'Nữ'],
  '男款': ['Men', 'Lelaki', 'Pria', 'ผู้ชาย', 'Nam'],
  '韩版': ['Korean Style', 'Gaya Korea', 'Gaya Korea', 'สไตล์เกาหลี', 'Hàn Quốc'],
  '透气': ['Breathable', 'Bernafas', 'Bernapas', 'ระบายอากาศ', 'Thoáng khí'],
  '舒适': ['Comfortable', 'Selesa', 'Nyaman', 'สบาย', 'Thoải mái'],
  '2024新款': ['2024 New', '2024 Terbaru', '2024 Terbaru', '2024 รุ่นใหม่', 'Mới 2024'],
  '耳环': ['Earrings', 'Anting-Anting', 'Anting', 'ต่างหู', 'Bông Tai'],
  '项链': ['Necklace', 'Kalung', 'Kalung', 'สร้อยคอ', 'Dây chuyền'],
  'T恤': ['T-Shirt', 'Baju T-Shirt', 'Kaos', 'เสื้อยืด', 'Áo Thun'],
}

// 填充词库
const FILLER_WORDS = {
  SG: ['Stylish', 'Trendy', 'Elegant', 'Modern', 'Premium Quality'],
  MY: ['Stylish', 'Trendy', 'Elegan', 'Moden', 'Kualiti Premium'],
  ID: ['Stylish', 'Trendi', 'Elegan', 'Modern', 'Kualitas Premium'],
  TH: ['สวย', 'ทันสมัย', 'หรูหรา', 'โมเดิร์น', 'คุณภาพดี'],
  VN: ['Stylish', 'Trendy', 'Sang trọng', 'Hiện đại', 'Chất lượng cao'],
}

/**
 * 纯前端标题优化（无需后端API）
 */
export function TitleOptimizerLite({ productTitle, onTitleCopied }: TitleOptimizerProps) {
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

    // 模拟 API 调用延迟
    await new Promise(resolve => setTimeout(resolve, 1000))

    try {
      // 纯前端优化逻辑
      const countries = ['SG', 'MY', 'ID', 'TH', 'VN'] as const
      const optimizedTitles = countries.map((country, index) => {
        const config = COUNTRY_CONFIG[country]
        const emoji = EMOJIS[index % EMOJIS.length]
        const tag = config.tags[index % config.tags.length]

        // 翻译标题
        let translated = productTitle
        for (const [chinese, translations] of Object.entries(KEYWORD_TRANSLATIONS)) {
          const countryIndex = ['SG', 'MY', 'ID', 'TH', 'VN'].indexOf(country)
          const translation = translations[countryIndex] || translations[0]
          translated = translated.replace(new RegExp(chinese, 'g'), translation)
        }

        // 移除中文字符
        translated = translated.replace(/[\u4e00-\u9fa5]/g, ' ').trim()
        translated = translated.replace(/\s+/g, ' ').trim()

        // 添加填充词
        const fillers = FILLER_WORDS[country]
        const filler = fillers[index % fillers.length]
        let optimized = `${translated} ${filler}`.trim()

        // 组合最终标题
        let finalTitle = `${emoji} ${tag} ${optimized}`

        // 调整长度（95-112字符）
        if (finalTitle.length > 112) {
          finalTitle = finalTitle.substring(0, 109) + '...'
        } else if (finalTitle.length < 95) {
          const extraFillers = fillers.slice(0, 3)
          for (const extra of extraFillers) {
            if (finalTitle.length + extra.length + 1 <= 112) {
              finalTitle += ` ${extra}`
            }
            if (finalTitle.length >= 95) break
          }
        }

        // 计算质量评分
        const hasChinese = /[\u4e00-\u9fa5]/.test(finalTitle)
        const lengthScore = finalTitle.length >= 95 && finalTitle.length <= 112 ? 100 : 70
        const noChineseScore = hasChinese ? 50 : 100
        const emojiScore = EMOJIS.some(e => finalTitle.includes(e)) ? 100 : 0
        const tagScore = config.tags.some(t => finalTitle.includes(t)) ? 100 : 0
        const score = Math.round(
          lengthScore * 0.4 + noChineseScore * 0.3 + emojiScore * 0.15 + tagScore * 0.15
        )

        return {
          country,
          countryName: config.name,
          flag: config.flag,
          title: finalTitle,
          length: finalTitle.length,
          score,
          breakdown: {
            lengthScore,
            noChineseScore,
            emojiScore,
            tagScore,
          },
        }
      })

      setResults(optimizedTitles)

      toast({
        title: '优化完成',
        description: `已生成 ${optimizedTitles.length} 个国家/地区的优化标题`,
      })
    } catch (error) {
      console.error('优化失败:', error)
      toast({
        title: '优化失败',
        description: '请稍后重试',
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
          标题优化器 <span className="text-xs font-normal text-gray-500">(纯前端版)</span>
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
              无需后端API，纯前端实现，立即可用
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
              </TabsContent>
            ))}
          </Tabs>
        )}
      </CardContent>
    </Card>
  )
}
