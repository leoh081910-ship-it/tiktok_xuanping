import { serve } from "https://deno.land/std@0.168.0/http/server.ts"

// CORS headers
const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'POST, GET, OPTIONS',
};

// 五国配置
const COUNTRY_CONFIG = {
  SG: {
    name: '新加坡',
    flag: '🇸🇬',
    language: 'English',
    tags: ['[READY STOCK]', '[READY TO SHIP]', '[FAST SHIPPING]'],
    currency: 'SGD'
  },
  MY: {
    name: '马来西亚',
    flag: '🇲🇾',
    language: 'Malay',
    tags: ['[READY STOCK]', '[STOK ADA]', '[READY STOCK]'],
    currency: 'MYR'
  },
  ID: {
    name: '印度尼西亚',
    flag: '🇮🇩',
    language: 'Indonesian',
    tags: ['[READY]', '[SIAP KIRIM]', '[READY STOCK]'],
    currency: 'IDR'
  },
  TH: {
    name: '泰国',
    flag: '🇹🇭',
    language: 'Thai',
    tags: ['[พร้อมส่ง]', '[พร้อมส่งไว]', '[ส่งไว]'],
    currency: 'THB'
  },
  VN: {
    name: '越南',
    flag: '🇻🇳',
    language: 'Vietnamese',
    tags: ['[GIÁ SỐC]', '[READY]', '[GIAO HÀNG NHANH]'],
    currency: 'VND'
  }
}

// Emoji 库（动态轮换）
const EMOJIS = ['💎', '✨', '🌟', '⭐', '💫', '🔥', '❤️', '💖', '💕', '💗']

// 基础关键词翻译（简化版）
const KEYWORD_TRANSLATIONS = {
  // 通用词汇
  '时尚': ['Fashion', 'Fashion', 'Fashion', 'แฟชั่น', 'Phong cách'],
  '新款': ['New', 'Terbaru', 'Terbaru', 'รุ่นใหม่', 'Mới'],
  '女款': ['Women', 'Wanita', 'Wanita', 'ผู้หญิง', 'Nữ'],
  '男款': ['Men', 'Lelaki', 'Pria', 'ผู้ชาย', 'Nam'],
  '韩版': ['Korean Style', 'Gaya Korea', 'Gaya Korea', 'สไตล์เกาหลี', 'Hàn Quốc'],
  '日版': ['Japanese Style', 'Gaya Jepun', 'Gaya Jepang', 'สไตล์ญี่ปุ่น', 'Nhật Bản'],
  '透气': ['Breathable', 'Bernafas', 'Bernapas', 'ระบายอากาศ', 'Thoáng khí'],
  '舒适': ['Comfortable', 'Selesa', 'Nyaman', 'สบาย', 'Thoải mái'],
  '优质': ['Premium', 'Premium', 'Premium', 'พรีเมียม', 'Cao cấp'],
  '2024新款': ['2024 New', '2024 Terbaru', '2024 Terbaru', '2024 รุ่นใหม่', 'Mới 2024'],
  '2024新款': ['2024 New', '2024 Terbaru', '2024 Terbaru', '2024 รุ่นใหม่', 'Mới 2024'],

  // 首饰类
  '耳环': ['Earrings', 'Anting-Anting', 'Anting', 'ต่างหู', 'Bông Tai'],
  '项链': ['Necklace', 'Kalung', 'Kalung', 'สร้อยคอ', 'Dây chuyền'],
  '手链': ['Bracelet', 'Gelang', 'Gelang', 'สร้อยข้อมือ', 'Vòng tay'],
  '戒指': ['Ring', 'Cincin', 'Cincin', 'แหวน', 'Nhẫn'],
  '夸张': ['Statement', 'Fesyen', 'Model', 'โดดเด่น', 'Phong cách'],
  '流苏': ['Tassel', 'Jumbai', 'Rumbai', 'หยด', 'Rơi'],
  '长款': ['Long', 'Panjang', 'Panjang', 'ยาว', 'Dài'],
  '短款': ['Short', 'Pendek', 'Pendek', 'สั้น', 'Ngắn'],

  // 服装类
  'T恤': ['T-Shirt', 'Baju T-Shirt', 'Kaos', 'เสื้อยืด', 'Áo Thun'],
  '衬衫': ['Shirt', 'Kemeja', 'Kemeja', 'เสื้อเชิ้ต', 'Áo sơ mi'],
  '裤子': ['Pants', 'Seluar', 'Celana', 'กางเกง', 'Quần'],
  '裙子': ['Skirt', 'Skirt', 'Rok', 'กระโปรง', 'Váy'],
  '连衣裙': ['Dress', 'Dress', 'Gaun', 'เดรส', 'Váy liền'],
  '外套': ['Jacket', 'Jaket', 'Jaket', 'แจ็คเก็ต', 'Áo khoác'],

  // 家居类
  '收纳': ['Storage', 'Penyimpanan', 'Penyimpanan', 'ที่เก็บของ', 'Lưu trữ'],
  '装饰': ['Decor', 'Hiasan', 'Hiasan', 'ตกแต่ง', 'Trang trí'],
  '厨房': ['Kitchen', 'Dapur', 'Dapur', 'ครัว', 'Bếp'],
  '卧室': ['Bedroom', 'Bilik Tidur', 'Kamar Tidur', 'ห้องนอน', 'Phòng ngủ'],
  '客厅': ['Living Room', 'Ruang Tamu', 'Ruang Tamu', 'ห้องนั่งเล่น', 'Phòng khách'],
}

// 辅助词库
const FILLER_WORDS = {
  SG: ['Stylish', 'Trendy', 'Elegant', 'Modern', 'Classic', 'Beautiful', 'Charming', 'Lovely'],
  MY: ['Stylish', 'Trendy', 'Elegan', 'Moden', 'Klasik', 'Cantik', 'Menawan', 'Comel'],
  ID: ['Stylish', 'Trendi', 'Elegan', 'Modern', 'Klasik', 'Cantik', 'Menawan', 'Imut'],
  TH: ['สวย', 'ทันสมัย', 'หรูหรา', 'โมเดิร์น', 'คลาสสิก', 'สวยงาม', 'น่ารัก'],
  VN: ['Stylish', 'Trendy', 'Sang trọng', 'Hiện đại', 'Cổ điển', 'Đẹp', 'Đáng yêu', 'Thu hút']
}

// 质量描述词
const QUALITY_WORDS = {
  SG: ['Premium Quality', 'High Quality', 'Durable', 'Long-lasting', 'Trusted Brand'],
  MY: ['Kualiti Premium', 'Kualiti Tinggi', 'Tahan Lama', 'Boleh Dipercayai', 'Brand Terkenal'],
  ID: ['Kualitas Premium', 'Kualitas Tinggi', 'Tahan Lama', 'Bisa Dipercaya', 'Merek Terpercaya'],
  TH: ['คุณภาพพรีเมียม', 'คุณภาพสูง', 'ทนทาน', 'เชื่อถือได้', 'แบรนด์ที่เชื่อถือได้'],
  VN: ['Chất lượng cao', 'Bền bỉ', 'Thương hiệu tin cậy', 'Chất lượng premium', 'Đáng tin cậy']
}

serve(async (req) => {
  // 处理 CORS
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders })
  }

  try {
    const { title, targetCountries, price }: {
      title: string
      targetCountries?: string[]
      price?: number
    } = await req.json()

    // 验证输入
    if (!title || title.trim().length === 0) {
      return new Response(
        JSON.stringify({ error: "标题不能为空" }),
        { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      )
    }

    // 默认优化全部五国
    const countries = targetCountries || ['SG', 'MY', 'ID', 'TH', 'VN']

    // 生成优化标题
    const optimizedTitles = countries.map((countryCode, index) => {
      const config = COUNTRY_CONFIG[countryCode as keyof typeof COUNTRY_CONFIG]
      const countryIndex = ['SG', 'MY', 'ID', 'TH', 'VN'].indexOf(countryCode as any)

      // 1. 翻译标题
      const translated = translateTitle(title, countryCode)

      // 2. 添加 Emoji 和标签
      const emoji = EMOJIS[(index * 2) % EMOJIS.length]
      const tag = config.tags[index % config.tags.length]

      // 3. 添加填充词（确保长度在95-112字符）
      let optimized = addFillerWords(translated, countryCode, 95)

      // 4. 组合最终标题
      let finalTitle = `${emoji} ${tag} ${optimized}`

      // 5. 长度控制
      finalTitle = adjustLength(finalTitle, 95, 112)

      // 6. 质量评分
      const score = calculateQualityScore(finalTitle, countryCode)

      return {
        country: countryCode,
        countryName: config.name,
        flag: config.flag,
        title: finalTitle,
        length: finalTitle.length,
        score: score.total,
        breakdown: score.breakdown
      }
    })

    const response = {
      originalTitle: title,
      optimizedTitles,
      timestamp: new Date().toISOString()
    }

    return new Response(
      JSON.stringify(response),
      {
        headers: { ...corsHeaders, "Content-Type": "application/json" }
      }
    )

  } catch (error) {
    console.error('标题优化失败:', error)
    return new Response(
      JSON.stringify({ error: error.message || '优化失败，请稍后重试' }),
      { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    )
  }
})

// 翻译标题（简化版，基于规则）
function translateTitle(chineseTitle: string, countryCode: string): string {
  const countryIndex = ['SG', 'MY', 'ID', 'TH', 'VN'].indexOf(countryCode)
  let translated = chineseTitle

  // 逐词替换
  for (const [chinese, translations] of Object.entries(KEYWORD_TRANSLATIONS)) {
    const translation = translations[countryIndex] || translations[0]
    translated = translated.replace(new RegExp(chinese, 'g'), translation)
  }

  // 移除剩余的中文字符（物理剔除）
  translated = translated.replace(/[\u4e00-\u9fa5]/g, ' ').trim()

  // 清理多余空格
  translated = translated.replace(/\s+/g, ' ').trim()

  return translated
}

// 添加填充词
function addFillerWords(title: string, countryCode: string, targetLength: number): string {
  const countryIndex = ['SG', 'MY', 'ID', 'TH', 'VN'].indexOf(countryCode)
  const fillers = FILLER_WORDS[countryCode as keyof typeof FILLER_WORDS] || FILLER_WORDS.SG
  const qualities = QUALITY_WORDS[countryCode as keyof typeof QUALITY_WORDS] || QUALITY_WORDS.SG

  let result = title

  // 如果太短，添加填充词
  if (result.length < targetLength) {
    const neededLength = targetLength - result.length

    // 添加质量描述词
    for (const quality of qualities) {
      if (result.length + quality.length + 1 <= targetLength + 20) {
        result += ` ${quality}`
        break
      }
    }

    // 添加形容词
    if (result.length < targetLength) {
      for (const filler of fillers) {
        if (result.length + filler.length + 1 <= targetLength + 20) {
          result += ` ${filler}`
          break
        }
      }
    }
  }

  return result
}

// 调整长度（95-112字符）
function adjustLength(title: string, min: number, max: number): string {
  // 如果超过最大长度，截断
  if (title.length > max) {
    return title.substring(0, max - 3) + '...'
  }

  // 如果低于最小长度，添加填充
  if (title.length < min) {
    const countryIndex = ['SG', 'MY', 'ID', 'TH', 'VN'].findIndex(c => title.includes(COUNTRY_CONFIG[c as keyof typeof COUNTRY_CONFIG].flag))
    const countryCode = countryIndex >= 0 ? ['SG', 'MY', 'ID', 'TH', 'VN'][countryIndex] : 'SG'
    const fillers = FILLER_WORDS[countryCode as keyof typeof FILLER_WORDS] || FILLER_WORDS.SG

    let result = title
    for (const filler of fillers) {
      if (result.length + filler.length + 1 <= max) {
        result += ` ${filler}`
      }
      if (result.length >= min) break
    }

    return result
  }

  return title
}

// 计算质量评分
function calculateQualityScore(title: string, countryCode: string): {
  total: number
  breakdown: {
    lengthScore: number
    noChineseScore: number
    emojiScore: number
    tagScore: number
  }
} {
  let lengthScore = 0
  let noChineseScore = 0
  let emojiScore = 0
  let tagScore = 0

  // 1. 长度评分（95-112字符为满分）
  if (title.length >= 95 && title.length <= 112) {
    lengthScore = 100
  } else if (title.length >= 90 && title.length < 95) {
    lengthScore = 80
  } else if (title.length > 112 && title.length <= 120) {
    lengthScore = 70
  } else {
    lengthScore = 50
  }

  // 2. 语种纯净度（无中文）
  const hasChinese = /[\u4e00-\u9fa5]/.test(title)
  noChineseScore = hasChinese ? 0 : 100

  // 3. Emoji 吸睛度
  const hasEmoji = EMOJIS.some(emoji => title.includes(emoji))
  emojiScore = hasEmoji ? 100 : 0

  // 4. 标签覆盖率
  const config = COUNTRY_CONFIG[countryCode as keyof typeof COUNTRY_CONFIG]
  const hasTag = config.tags.some(tag => title.includes(tag))
  tagScore = hasTag ? 100 : 0

  // 总分（加权平均）
  const total = Math.round(
    lengthScore * 0.4 +
    noChineseScore * 0.3 +
    emojiScore * 0.15 +
    tagScore * 0.15
  )

  return {
    total,
    breakdown: {
      lengthScore,
      noChineseScore,
      emojiScore,
      tagScore
    }
  }
}
