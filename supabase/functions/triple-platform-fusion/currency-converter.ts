/**
 * 货币转换工具函数
 * 将各国货币转换成美元
 */

// 汇率表（相对美元）
const EXCHANGE_RATES = {
  'USD': 1.0,
  'VND': 0.00004,   // 1 越南盾 = 0.00004 美元
  'THB': 0.028,     // 1 泰铢 = 0.028 美元
  'MYR': 0.22,      // 1 林吉特 = 0.22 美元
  'SGD': 0.74,      // 1 新加坡元 = 0.74 美元
  'IDR': 0.000064,  // 1 印尼盾 = 0.000064 美元
  'PHP': 0.018,     // 1 菲律宾比索 = 0.018 美元
};

/**
 * 将价格转换成美元
 * @param priceValue 价格数值
 * @param currency 货币代码
 * @returns 美元价格
 */
export function convertToUSD(priceValue: number, currency: string): number {
  const rate = EXCHANGE_RATES[currency] || 1.0;
  const usdPrice = priceValue * rate;
  return Math.round(usdPrice * 100) / 100; // 保留两位小数
}

/**
 * 获取货币符号
 */
export function getCurrencySymbol(currency: string): string {
  const symbols: Record<string, string> = {
    'USD': '$',
    'VND': '₫',
    'THB': '฿',
    'MYR': 'RM',
    'SGD': 'S$',
    'IDR': 'Rp',
    'PHP': '₱',
  };
  return symbols[currency] || '$';
}

/**
 * 货币信息
 */
export function getCurrencyInfo(currency: string): { symbol: string; rate: number; name: string } {
  const names: Record<string, string> = {
    'USD': '美元',
    'VND': '越南盾',
    'THB': '泰铢',
    'MYR': '马来西亚林吉特',
    'SGD': '新加坡元',
    'IDR': '印尼盾',
    'PHP': '菲律宾比索',
  };

  return {
    symbol: getCurrencySymbol(currency),
    rate: EXCHANGE_RATES[currency] || 1.0,
    name: names[currency] || currency,
  };
}
