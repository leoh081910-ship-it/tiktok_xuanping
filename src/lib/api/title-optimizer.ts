/**
 * 标题优化 API
 *
 * 调用 Supabase Edge Function: title-optimizer
 */

export interface OptimizedTitle {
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

export interface OptimizeResponse {
  originalTitle: string
  optimizedTitles: OptimizedTitle[]
  timestamp: string
}

/**
 * 优化单个商品标题
 */
export async function optimizeTitle(
  title: string,
  options?: {
    targetCountries?: string[]
    price?: number
  }
): Promise<OptimizeResponse> {
  const supabaseUrl = import.meta.env.VITE_SUPABASE_URL
  const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY

  if (!supabaseUrl || !supabaseAnonKey) {
    throw new Error('缺少 Supabase 配置')
  }

  const response = await fetch(
    `${supabaseUrl}/functions/v1/title-optimizer`,
    {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${supabaseAnonKey}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        title,
        targetCountries: options?.targetCountries,
        price: options?.price,
      }),
    }
  )

  if (!response.ok) {
    const error = await response.json().catch(() => ({ error: '优化失败' }))
    throw new Error(error.error || '优化失败，请稍后重试')
  }

  return response.json()
}
