/**
 * Excel解析工具类（增强版）
 * 使用SheetJS (xlsx)库解析Excel文件
 * 支持多种格式、编码和VND价格防御性清洗
 */

import * as XLSX from 'xlsx';

/**
 * 原始商品数据行（Excel中的单行数据）
 */
export interface RawProductRow {
  // 基础信息
  Product_ID?: string;
  Title?: string;
  Category?: string;

  // 价格信息
  Price?: string;
  Currency?: string;

  // 销量信息
  Sales_Volume?: string;
  GMV?: string;

  // 排名信息（支持多种可能的列名）
  Rank?: string;
  flex?: string; // ✅ 新增：TikTok数据中的排名列

  // 评分信息（支持多种可能的列名）
  Rating?: string;
  Review_Count?: string;
  reviews?: string; // ✅ 新增：TikTok数据中的评分评价列

  // 增长率信息
  Growth_Rate?: string;

  // 视频资产
  Image_URL?: string;
  Video_Link_1?: string;
  Video_Link_2?: string;
  Video_Link_3?: string;
  // ... 支持无限视频链接

  // 任何其他字段
  [key: string]: any;

  // ✅ 新增：源文件名（用于VND价格清洗）
  _sourceFileName?: string;
}

/**
 * Sheet数据
 */
export interface SheetData {
  name: string;
  headers: string[];
  rows: RawProductRow[];
  totalRows: number;
  totalColumns: number;
}

/**
 * Excel文件数据
 */
export interface ExcelFileData {
  fileName: string;
  fileSize: number;
  sheets: SheetData[];
  totalSheets: number;
}

/**
 * Excel解析器类
 */
export class ExcelParser {
  /**
   * 检测是否为越南市场数据
   * 规则：文件名包含VN/VM/越南/TikTok → 判断为VND市场
   */
  private static isVietnamMarket(fileName: string): boolean {
    const lower = fileName.toLowerCase();
    return lower.includes('vn') ||
           lower.includes('vm') ||
           lower.includes('越南') ||
           lower.includes('tiktok');
  }

  /**
   * 解析VND价格（防御性）
   * 规则：移除$符号、千分位符号（.,），全部数字转为字符串
   */
  private static parseVNDPrice(priceStr: string): {
    min: number; max: number; currency: string
  } {
    // ✅ 改进：移除所有非数字字符（只保留数字）
    const numOnlyStr = priceStr.replace(/[^0-9]/g, '');

    // 解析数字
    const num = parseFloat(numOnlyStr);

    if (isNaN(num)) {
      return { min: 0, max: 0, currency: 'VND' };
    }

    return {
      min: num,
      max: num,
      currency: 'VND',
    };
  }

  /**
   * ✅ 新增：解析TikTok价格格式
   * 格式："价格范围: 60.000₫ ~ 60.000₫" 或 "价格范围: 60.000₫"
   */
  static parseTikTokPrice(priceStr: string): {
    min: number; max: number; currency: string
  } {
    if (!priceStr) {
      return { min: 0, max: 0, currency: 'VND' };
    }

    // 移除 "价格范围:" 前缀
    const cleanStr = priceStr.replace(/^价格范围:\s*/, '').trim();

    // 提取货币符号（₫ 或 VND）
    const hasVND = cleanStr.includes('₫') || cleanStr.includes('VND');
    const currency = hasVND ? 'VND' : 'VND';

    // 移除货币符号和空格
    const numStr = cleanStr.replace(/[₫VND\s]/g, '');

    // 解析范围（如 "60.000~60.000" 或 "60.000 - 60.000"）
    const rangeMatch = numStr.match(/(\d+[.,]?\d*)\s*[~\-到]\s*(\d+[.,]?\d*)/);
    if (rangeMatch) {
      const min = this.parseVietnameseNumber(rangeMatch[1]);
      const max = this.parseVietnameseNumber(rangeMatch[2]);
      return { min, max, currency };
    }

    // 单个价格
    const singleMatch = numStr.match(/(\d+[.,]?\d*)/);
    if (singleMatch) {
      const value = this.parseVietnameseNumber(singleMatch[1]);
      return { min: value, max: value, currency };
    }

    return { min: 0, max: 0, currency };
  }

  /**
   * ✅ 新增：解析越南数字格式（如 60.000 = 60000）
   */
  private static parseVietnameseNumber(numStr: string): number {
    if (!numStr) return 0;

    // 越南格式：使用 . 作为千分位分隔符
    // 例如：60.000 = 60000, 1.234.567 = 1234567
    const cleanStr = numStr.replace(/\./g, '').replace(/,/g, '.');
    return parseFloat(cleanStr) || 0;
  }

  /**
   * ✅ 新增：解析TikTok评分格式
   * 格式："商品评分: 4.8/5(535 条评价)"
   * 返回：{ rating: 4.8, reviewCount: 535 }
   */
  static parseTikTokRating(ratingStr: string): {
    rating: number; reviewCount: number
  } {
    if (!ratingStr) {
      return { rating: 0, reviewCount: 0 };
    }

    // 移除 "商品评分:" 前缀
    const cleanStr = ratingStr.replace(/^商品评分:\s*/, '').trim();

    // 提取评分（如 4.8/5）
    const ratingMatch = cleanStr.match(/(\d+(?:\.\d+)?)\/5/);
    const rating = ratingMatch ? parseFloat(ratingMatch[1]) : 0;

    // 提取评价数（如 (535 条评价)）
    const countMatch = cleanStr.match(/\((\d+)\s*条评价\)/);
    const reviewCount = countMatch ? parseInt(countMatch[1]) : 0;

    return { rating, reviewCount };
  }

  /**
   * ✅ 新增：解析TikTok GMV格式
   * 格式："$32万 ~ $55万" 或 "$32万"
   */
  static parseTikTokGMV(gmvStr: string): number {
    if (!gmvStr) {
      return 0;
    }

    // 移除 $ 符号和空格
    const cleanStr = gmvStr.replace(/\$/g, '').trim();

    // 解析范围（取平均值）
    const rangeMatch = cleanStr.match(/([\d.]+)\s*万\s*[~\-到]\s*([\d.]+)\s*万/);
    if (rangeMatch) {
      const min = parseFloat(rangeMatch[1]) * 10000;
      const max = parseFloat(rangeMatch[2]) * 10000;
      return (min + max) / 2; // 返回平均值
    }

    // 单个值
    const singleMatch = cleanStr.match(/([\d.]+)\s*万/);
    if (singleMatch) {
      return parseFloat(singleMatch[1]) * 10000;
    }

    // 尝试普通数字解析
    return this.parseNumber(cleanStr);
  }

  /**
   * 解析Excel文件
   */
  static async parseFile(file: File): Promise<ExcelFileData> {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();

      reader.onload = (e) => {
        try {
          const data = e.target?.result as ArrayBuffer;
          if (!data) {
            throw new Error('文件读取结果为空');
          }

          const workbook = this.readWorkbook(data);
          const sheetsData = this.parseWorkbook(workbook, file.name);

          resolve({
            fileName: file.name,
            fileSize: file.size,
            sheets: sheetsData,
            totalSheets: sheetsData.length,
          });
        } catch (error) {
          reject(new Error(`Excel解析失败: ${error instanceof Error ? error.message : '未知错误'}`));
        }
      };

      reader.onerror = () => {
        reject(new Error('文件读取失败'));
      };

      // 使用ArrayBuffer读取以支持中文
      reader.readAsArrayBuffer(file);
    });
  }

  /**
   * 读取Workbook（使用SheetJS）
   */
  private static readWorkbook(data: ArrayBuffer): XLSX.WorkBook {
    return XLSX.read(data, { type: 'array' });
  }

  /**
   * 解析Workbook所有Sheet（✅ 传递文件名）
   */
  private static parseWorkbook(workbook: XLSX.WorkBook, fileName: string): SheetData[] {
    const sheets: SheetData[] = [];

    for (const sheetName of workbook.SheetNames) {
      const worksheet = workbook.Sheets[sheetName];
      const sheetData = this.parseWorksheet(worksheet, sheetName, fileName);  // ✅ 传递文件名
      sheets.push(sheetData);
    }

    return sheets;
  }

  /**
   * 解析单个Worksheet（✅ 传递文件名）
   */
  private static parseWorksheet(
    worksheet: XLSX.WorkSheet,
    sheetName: string,
    fileName: string  // ✅ 新增参数
  ): SheetData {
    // 将Sheet转换为JSON（数组格式，第一行为表头）
    const jsonData: any[][] = XLSX.utils.sheet_to_json(worksheet, { header: 1 });

    if (jsonData.length === 0) {
      return {
        name: sheetName,
        headers: [],
        rows: [],
        totalRows: 0,
        totalColumns: 0,
      };
    }

    // 第一行是表头
    const headers = jsonData[0] as string[];

    // 剩余行是数据
    const rows: RawProductRow[] = [];
    for (let i = 1; i < jsonData.length; i++) {
      const row = jsonData[i] as any[];
      const rawProduct: RawProductRow = {};

      // 将每列数据映射到字段
      for (let j = 0; j < headers.length && j < row.length; j++) {
        const key = headers[j];
        const value = row[j];
        rawProduct[key] = value;

        // ✅ 新增：保存源文件名到每一行（用于后续VND价格判断）
        if (key === 'Title' || key === 'Price' || key === 'Sales_Volume') {
          rawProduct._sourceFileName = fileName;
        }
      }

      rows.push(rawProduct);
    }

    return {
      name: sheetName,
      headers,
      rows,
      totalRows: rows.length,
      totalColumns: headers.length,
    };
  }

  /**
   * 解析价格范围（✅ 支持VND防御性清洗）
   */
  static parsePriceRange(priceStr: string, fileName?: string): {
    min: number; max: number; currency: string
  } {
    if (!priceStr) {
      return { min: 0, max: 0, currency: 'VND' };
    }

    // ✅ VND特殊处理：如果是越南市场数据
    if (fileName && this.isVietnamMarket(fileName)) {
      return this.parseVNDPrice(priceStr);
    }

    // 提取货币符号
    const currencyMatch = priceStr.match(/^[¥$₫₽ṿ]|([A-Z]{3})/);
    const currency = currencyMatch ? (currencyMatch[1] || 'VND') : 'VND';

    // 移除货币符号和空格
    const cleanStr = priceStr.replace(/[¥$₫₽ṿ]|[A-Z]{3}|[A-Z]{3}/g, '').trim();

    // 解析数字范围
    const rangeMatch = cleanStr.match(/(\d+(?:[.,]\d+)?)\s*[-~到]\s*(\d+(?:[.,]\d+)?)/);
    if (rangeMatch) {
      const min = this.parseNumber(rangeMatch[1]);
      const max = this.parseNumber(rangeMatch[2]);
      return { min: min || 0, max: max || 0, currency };
    }

    // 单个价格
    const singleMatch = cleanStr.match(/^(\d+(?:[.,]\d+)?)$/);
    if (singleMatch) {
      const value = this.parseNumber(singleMatch[1]);
      return { min: value || 0, max: value || 0, currency };
    }

    return { min: 0, max: 0, currency };
  }

  /**
   * 解析数字（支持万、k等单位）
   */
  static parseNumber(numStr: string): number {
    if (!numStr) return 0;

    const cleanStr = numStr.trim().toLowerCase();

    // 处理万
    if (cleanStr.endsWith('万')) {
      const num = parseFloat(cleanStr.replace('万', ''));
      return num * 10000;
    }

    // 处理k/K
    if (cleanStr.endsWith('k') || cleanStr.endsWith('K')) {
      const num = parseFloat(cleanStr.replace(/[kK]/, ''));
      return num * 1000;
    }

    // 处理m/M (million)
    if (cleanStr.endsWith('m') || cleanStr.endsWith('M')) {
      const num = parseFloat(cleanStr.replace(/[mM]/, ''));
      return num * 1000000;
    }

    // 处理逗号
    const withComma = cleanStr.replace(/,/g, '');
    return parseFloat(withComma) || 0;
  }

  /**
   * 提取视频链接
   * 支持无限个 Video_Link_1, Video_Link_2, ...
   */
  static extractVideoLinks(row: RawProductRow): string[] {
    const links: string[] = [];

    let index = 1;
    while (true) {
      const key = `Video_Link_${index}` as keyof RawProductRow;
      const link = row[key];

      if (typeof link === 'string' && link.trim()) {
        links.push(link.trim());
        index++;
      } else {
        break;
      }
    }

    return links;
  }

  /**
   * 检测货币类型
   */
  static detectCurrency(row: RawProductRow): string {
    const { Price, Currency } = row;

    // 如果有Currency字段直接返回
    if (Currency) {
      return Currency.toUpperCase();
    }

    // 从Price字段推断
    if (Price) {
      if (Price.includes('S$')) return 'SGD';
      if (Price.includes('RM') || Price.includes('rm')) return 'MYR';
      if (Price.includes('฿')) return 'THB';
      if (Price.includes('₫')) return 'VND';
    }

    // 默认返回VND（越南盾）
    return 'VND';
  }

  /**
   * 汇率转换（VND → CNY）
   */
  static readonly EXCHANGE_RATES = {
    SGD: 5.35,
    MYR: 1.54,
    THB: 0.20,
    VND: 0.00029,
  };

  static convertToCNY(amount: number, fromCurrency: string): number {
    const rate = this.EXCHANGE_RATES[fromCurrency as keyof typeof ExcelParser.EXCHANGE_RATES] || 1;
    return amount * rate;
  }
}
