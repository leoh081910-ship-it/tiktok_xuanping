/**
 * TikTok选品系统 v3.1 - 利润计算引擎
 *
 * 整合 v6.4 的精确利润计算模型
 * 支持动态汇率、多站点成本配置、精确的净利润和利润率计算
 */

import { CountryCode, ProfitAnalysis, CountryConfig } from '../types';

// ============================================================================
// 汇率配置（动态更新）
// ============================================================================

interface ExchangeRates {
  [key: string]: number;  // 货币代码 → 人民币汇率
}

const DEFAULT_EXCHANGE_RATES: ExchangeRates = {
  'MYR': 1.55,   // 马来西亚林吉特
  'SGD': 5.35,   // 新加坡元
  'THB': 0.20,   // 泰铢
  'VND': 0.0003, // 越南盾
  'USD': 7.25,    // 美元（参考）
};

// ============================================================================
// 成本配置
// ============================================================================

interface CostStructure {
  platform_commission: number;  // 平台佣金率（如 12.42%）
  transaction_fee: number;       // 交易费率（如 3.78%）
  vat_rate: number;              // 增值税率（如 10%）
  shipping_cost_cny: number;     // 运费（人民币）
  other_cost_cny: number;        // 其他成本（人民币）
}

const DEFAULT_COST_CONFIGS: Record<CountryCode, CostStructure> = {
  'SG': {
    platform_commission: 0.071,
    transaction_fee: 0.0327,
    vat_rate: 0.095,
    shipping_cost_cny: 8.1,
    other_cost_cny: 2.5,
  },
  'MY': {
    platform_commission: 0.1242,
    transaction_fee: 0.0378,
    vat_rate: 0.10,
    shipping_cost_cny: 17.5,
    other_cost_cny: 4,
  },
  'TH': {
    platform_commission: 0.0749,
    transaction_fee: 0.0321,
    vat_rate: 0.1556,
    shipping_cost_cny: 17.36,
    other_cost_cny: 2.5,
  },
  'VN': {
    platform_commission: 0.1178,
    transaction_fee: 0.05,
    vat_rate: 0.13,
    shipping_cost_cny: 8.1,
    other_cost_cny: 2,
  },
};

// ============================================================================
// 商品价格输入
// ============================================================================

export interface ProductPriceInput {
  gmv_local: number;        // 本币 GMV（销售价格）
  currency: string;           // 货币代码
  country: CountryCode;        // 国家代码
  procurement_cost_rate?: number;  // 采购成本率（默认 30%）
}

// ============================================================================
// 利润计算引擎
// ============================================================================

export class ProfitCalculator {
  private exchangeRates: ExchangeRates;
  private costConfigs: Record<CountryCode, CostStructure>;

  constructor(
    exchangeRates?: Partial<ExchangeRates>,
    costConfigs?: Partial<Record<CountryCode, CostStructure>>
  ) {
    // 允许自定义汇率和成本配置
    this.exchangeRates = { ...DEFAULT_EXCHANGE_RATES, ...exchangeRates };
    this.costConfigs = { ...DEFAULT_COST_CONFIGS, ...costConfigs } as any;

    console.log('[ProfitCalc] 利润计算引擎初始化');
    console.log('[ProfitCalc] 汇率配置:', this.exchangeRates);
    console.log('[ProfitCalc] 成本配置:', this.costConfigs);
  }

  /**
   * 计算完整的利润分析
   */
  calculateProfit(input: ProductPriceInput): ProfitAnalysis {
    const { gmv_local, currency, country, procurement_cost_rate = 0.30 } = input;

    console.log(`[ProfitCalc] 计算利润 (${country}): GMV=${gmv_local} ${currency}`);

    // 1. 获取配置
    const exchangeRate = this.exchangeRates[currency] || 1.0;
    const costConfig = this.costConfigs[country];

    // 2. 转换 GMV 到人民币
    const gmv_cny = gmv_local * exchangeRate;

    // 3. 计算平台费用（本币）
    const platform_commission_local = gmv_local * costConfig.platform_commission;
    const transaction_fee_local = gmv_local * costConfig.transaction_fee;
    const vat_local = gmv_local * costConfig.vat_rate;
    const total_fees_local = platform_commission_local + transaction_fee_local + vat_local;

    // 4. 计算采购成本（本币）
    const procurement_cost_local = gmv_local * procurement_cost_rate;

    // 5. 转换所有费用到人民币
    const platform_commission_cny = platform_commission_local * exchangeRate;
    const transaction_fee_cny = transaction_fee_local * exchangeRate;
    const vat_cny = vat_local * exchangeRate;
    const procurement_cost_cny = procurement_cost_local * exchangeRate;
    const total_fees_cny = total_fees_local * exchangeRate;

    // 6. 固定成本（已经是人民币）
    const shipping_cost_cny = costConfig.shipping_cost_cny;
    const other_cost_cny = costConfig.other_cost_cny;
    const total_fixed_costs_cny = shipping_cost_cny + other_cost_cny;

    // 7. 计算净利润
    const net_profit_cny = gmv_cny - total_fees_cny - procurement_cost_cny - total_fixed_costs_cny;

    // 8. 计算利润率
    const profit_margin = gmv_cny > 0 ? (net_profit_cny / gmv_cny) * 100 : 0;

    // 9. 成本分解（占 GMV 百分比）
    const cost_breakdown = {
      platform_commission: (platform_commission_cny / gmv_cny) * 100,
      transaction_fee: (transaction_fee_cny / gmv_cny) * 100,
      vat: (vat_cny / gmv_cny) * 100,
      procurement_cost: (procurement_cost_cny / gmv_cny) * 100,
      shipping_cost: (shipping_cost_cny / gmv_cny) * 100,
      other_cost: (other_cost_cny / gmv_cny) * 100,
    };

    const result: ProfitAnalysis = {
      // 收入
      gmv_local,
      gmv_cny: parseFloat(gmv_cny.toFixed(2)),

      // 可变成本（本币）
      platform_commission_local: parseFloat(platform_commission_local.toFixed(2)),
      transaction_fee_local: parseFloat(transaction_fee_local.toFixed(2)),
      vat_local: parseFloat(vat_local.toFixed(2)),
      procurement_cost_local: parseFloat(procurement_cost_local.toFixed(2)),
      total_fees_local: parseFloat(total_fees_local.toFixed(2)),

      // 可变成本（人民币）
      platform_commission_cny: parseFloat(platform_commission_cny.toFixed(2)),
      transaction_fee_cny: parseFloat(transaction_fee_cny.toFixed(2)),
      vat_cny: parseFloat(vat_cny.toFixed(2)),
      procurement_cost_cny: parseFloat(procurement_cost_cny.toFixed(2)),
      total_fees_cny: parseFloat(total_fees_cny.toFixed(2)),

      // 固定成本
      shipping_cost_cny,
      other_cost_cny,

      // 利润
      net_profit_cny: parseFloat(net_profit_cny.toFixed(2)),
      profit_margin: parseFloat(profit_margin.toFixed(2)),

      // 成本分解
      cost_breakdown,
    };

    console.log(`[ProfitCalc] 净利润: ¥${result.net_profit_cny}, 利润率: ${result.profit_margin.toFixed(2)}%`);

    return result;
  }

  /**
   * 批量计算利润
   */
  calculateBatchProfits(inputs: ProductPriceInput[]): Map<string, ProfitAnalysis> {
    console.log(`[ProfitCalc] 批量计算 ${inputs.length} 个商品利润...`);
    const startTime = Date.now();

    const profitMap = new Map<string, ProfitAnalysis>();

    for (const input of inputs) {
      const analysis = this.calculateProfit(input);
      profitMap.set(`${input.country}_${input.gmv_local}_${Date.now()}_${Math.random()}`, analysis);
    }

    const duration = ((Date.now() - startTime) / 1000).toFixed(2);
    console.log(`[ProfitCalc] 批量计算完成 (耗时: ${duration}秒)`);

    return profitMap;
  }

  /**
   * 更新汇率（动态更新支持）
   */
  updateExchangeRates(newRates: Partial<ExchangeRates>): void {
    console.log('[ProfitCalc] 更新汇率配置:', newRates);
    this.exchangeRates = { ...this.exchangeRates, ...newRates };
  }

  /**
   * 更新成本配置
   */
  updateCostConfigs(newConfigs: Partial<Record<CountryCode, CostStructure>>): void {
    console.log('[ProfitCalc] 更新成本配置:', newConfigs);
    this.costConfigs = { ...this.costConfigs, ...newConfigs } as any;
  }

  /**
   * 获取当前汇率
   */
  getCurrentRates(): ExchangeRates {
    return { ...this.exchangeRates };
  }

  /**
   * 获取当前成本配置
   */
  getCurrentCostConfigs(): Record<CountryCode, CostStructure> {
    return { ...this.costConfigs };
  }

  /**
   * 验证利润计算的合理性
   */
  validateProfitAnalysis(analysis: ProfitAnalysis): {
    isValid: boolean;
    warnings: string[];
  } {
    const warnings: string[] = = [];

    // 警告1: 利润率过低（< 5%）
    if (analysis.profit_margin < 5) {
      warnings.push('⚠️ 利润率低于5%，可能存在定价风险');
    }

    // 警告2: 净利润为负
    if (analysis.net_profit_cny < 0) {
      warnings.push('⚠️ 净利润为负，售价无法覆盖成本');
    }

    // 警告3: 固定成本占比过高（> 30%）
    const fixedCostRatio = ((analysis.shipping_cost_cny + analysis.other_cost_cny) / analysis.gmv_cny) * 100;
    if (fixedCostRatio > 30) {
      warnings.push(`⚠️ 固定成本占比过高: ${fixedCostRatio.toFixed(1)}%（建议< 30%）`);
    }

    // 警告4: 采购成本占比过高（> 50%）
    if (analysis.cost_breakdown.procurement_cost > 50) {
      warnings.push('⚠️ 采购成本占比过高，建议优化供应链');
    }

    return {
      isValid: warnings.length === 0,
      warnings,
    };
  }

  /**
   * 生成利润分析摘要
   */
  generateProfitSummary(profits: Map<string, ProfitAnalysis>): {
    total_gmv: number;
    total_net_profit: number;
    avg_profit_margin: number;
    high_margin_products: number;
    negative_profit_products: number;
  } {
    let total_gmv = 0;
    let total_net_profit = 0;
    let high_margin_products = 0;
    let negative_profit_products = 0;

    for (const analysis of profits.values()) {
      total_gmv += analysis.gmv_cny;
      total_net_profit += analysis.net_profit_cny;

      if (analysis.profit_margin >= 20) {
        high_margin_products++;
      }

      if (analysis.net_profit_cny < 0) {
        negative_profit_products++;
      }
    }

    const avg_profit_margin = profits.size > 0 ? total_net_profit / total_gmv * 100 : 0;

    return {
      total_gmv: parseFloat(total_gmv.toFixed(2)),
      total_net_profit: parseFloat(total_net_profit.toFixed(2)),
      avg_profit_margin: parseFloat(avg_profit_margin.toFixed(2)),
      high_margin_products,
      negative_profit_products,
    };
  }
}

// ============================================================================
// 价差套利评分器
// ============================================================================

export class ArbitrageScorer {
  private profitCalculator: ProfitCalculator;

  constructor(profitCalculator?: ProfitCalculator) {
    this.profitCalculator = profitCalculator || new ProfitCalculator();
  }

  /**
   * 计算价差套利得分（0-100分）
   * 基于利润率、价差绝对值、价格合理性、物流成本占比
   */
  calculateArbitrageScore(input: ProductPriceInput): {
    score: number;
    breakdown: {
      profit_margin_score: number;      // 0-40分
      price_gap_score: number;          // 0-30分
      price_reasonable_score: number;    // 0-20分
      logistics_cost_ratio_score: number; // 0-10分
    };
  } {
    // 1. 计算利润分析
    const profitAnalysis = this.profitCalculator.calculateProfit(input);

    // 2. 利润率评分（0-40分）
    let profit_margin_score = 0;
    if (profitAnalysis.profit_margin >= 30) {
      profit_margin_score = 40;
    } else if (profitAnalysis.profit_margin >= 20) {
      profit_margin_score = 35;
    } else if (profitAnalysis.profit_margin >= 15) {
      profit_margin_score = 25;
    } else if (profitAnalysis.profit_margin >= 10) {
      profit_margin_score = 15;
    } else if (profitAnalysis.profit_margin >= 5) {
      profit_margin_score = 8;
    } else {
      profit_margin_score = 0;
    }

    // 3. 价差绝对值评分（0-30分）
    // 简化版：基于利润率评估价差
    // 高利润率 = 大价差机会
    let price_gap_score = 0;
    if (profitAnalysis.profit_margin >= 25) {
      price_gap_score = 30;
    } else if (profitAnalysis.profit_margin >= 20) {
      price_gap_score = 25;
    } else if (profitAnalysis.profit_margin >= 15) {
      price_gap_score = 20;
    } else if (profitAnalysis.profit_margin >= 10) {
      price_gap_score = 15;
    } else {
      price_gap_score = 5;
    }

    // 4. 价格合理性评分（0-20分）
    // 基于成本结构评估
    let price_reasonable_score = 0;
    const totalFeeRatio = (
      profitAnalysis.cost_breakdown.platform_commission +
      profitAnalysis.cost_breakdown.transaction_fee +
      profitAnalysis.cost_breakdown.vat
    );

    if (totalFeeRatio <= 20) {
      price_reasonable_score = 20;  // 费用合理，定价空间大
    } else if (totalFeeRatio <= 25) {
      price_reasonable_score = 15;
    } else if (totalFeeRatio <= 30) {
      price_reasonable_score = 10;
    } else {
      price_reasonable_score = 5;   // 费用过高，定价空间小
    }

    // 5. 物流成本占比评分（0-10分）
    const fixedCostRatio = (
      profitAnalysis.cost_breakdown.shipping_cost +
      profitAnalysis.cost_breakdown.other_cost
    );

    let logistics_cost_ratio_score = 0;
    if (fixedCostRatio <= 10) {
      logistics_cost_ratio_score = 10;
    } else if (fixedCostRatio <= 20) {
      logistics_cost_ratio_score = 7;
    } else if (fixedCostRatio <= 30) {
      logistics_cost_ratio_score = 4;
    } else {
      logistics_cost_ratio_score = 0;  // 物流成本过高
    }

    // 6. 计算总分
    const total_score =
      profit_margin_score +
      price_gap_score +
      price_reasonable_score +
      logistics_cost_ratio_score;

    return {
      score: Math.min(100, total_score),
      breakdown: {
        profit_margin_score,
        price_gap_score,
        price_reasonable_score,
        logistics_cost_ratio_score,
      },
    };
  }

  /**
   * 批量计算价差套利得分
   */
  calculateBatchArbitrageScores(inputs: ProductPriceInput[]): Map<string, any> {
    const scoreMap = new Map<string, any>();

    for (const input of inputs) {
      const result = this.calculateArbitrageScore(input);
      scoreMap.set(`${input.country}_${input.gmv_local}`, result);
    }

    return scoreMap;
  }
}

// ============================================================================
// 导出
// ============================================================================

export {
  DEFAULT_EXCHANGE_RATES,
  DEFAULT_COST_CONFIGS,
  ProfitCalculator,
  ArbitrageScorer,
};
