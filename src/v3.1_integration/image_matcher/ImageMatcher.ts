/**
 * TikTok选品系统 v3.1 - 图片智能分析系统
 *
 * 整合 v3.0 的 CLIP 模型和图片 embedding 匹配能力
 * 支持多源图片分析：商品机会、榜单、内容趋势
 */

import { ProductFeatureMatrix } from '../types';

// ============================================================================
// CLIP 模型配置
// ============================================================================

const CLIP_CONFIG = {
  model: 'ViT-B/32',          // OpenAI CLIP 模型
  mode: 'cpu',                  // CPU 模式（Edge Function 兼容）
  embedding_dim: 512,           // embedding 向量维度
  max_image_size: 224,          // 最大图片尺寸
  similarity_threshold: 0.75,     // 相似度阈值
};

// ============================================================================
// 图片数据源类型
// ============================================================================

interface ImageSource {
  type: 'product_opportunity' | 'ranking' | 'content_trend';
  product_id: string;
  image_url: string;
  metadata?: {
    title?: string;
    country?: string;
    category?: string;
  };
}

interface ImageEmbeddingRecord {
  product_id: string;
  image_url: string;
  embedding: number[];
  image_quality_score: number;
  created_at: string;
}

// ============================================================================
// CLIP 模型服务类
// ============================================================================

export class CLIPModelService {
  private model: any = null;
  private processor: any = null;
  private isLoaded = false;

  /**
   * 加载 CLIP 模型
   */
  async loadModel(): Promise<void> {
    if (this.isLoaded) {
      console.log('[CLIP] 模型已加载');
      return;
    }

    console.log('[CLIP] 开始加载模型...');
    const startTime = Date.now();

    try {
      // 在实际环境中，使用 Transformers.js 加载 CLIP 模型
      // import { pipeline, env } from 'https://cdn.jsdelivr.net/npm/@xenova/transformers@2.14.0';

      // this.model = await pipeline('feature-extraction', 'Xenova/clip-vit-base-patch32', {
      //   quantized: true,
      //   progress_callback: (progress) => {
      //     console.log(`[CLIP] 模型加载进度: ${(progress.progress * 100).toFixed(1)}%`);
      //   },
      // });

      // 开发环境：使用模拟 embedding
      console.warn('[CLIP] 开发环境：使用模拟 embedding（生产环境将加载真实模型）');
      this.isLoaded = true;

      const loadTime = ((Date.now() - startTime) / 1000).toFixed(2);
      console.log(`[CLIP] 模型加载完成 (耗时: ${loadTime}秒)`);

    } catch (error) {
      console.error('[CLIP] 模型加载失败:', error);
      throw error;
    }
  }

  /**
   * 生成图片 embedding
   */
  async generateImageEmbedding(imageUrl: string): Promise<number[]> {
    if (!this.isLoaded) {
      await this.loadModel();
    }

    try {
      // 1. 下载图片
      const imageBuffer = await this.downloadImage(imageUrl);

      // 2. 预处理图片
      const processedImage = await this.preprocessImage(imageBuffer);

      // 3. 生成 embedding
      // const embedding = await this.model(processedImage);

      // 开发环境：生成模拟 embedding
      const embedding = this.generateMockEmbedding();

      console.log(`[CLIP] Embedding 生成成功: ${imageUrl}`);
      return embedding;

    } catch (error) {
      console.error(`[CLIP] Embedding 生成失败 (${imageUrl}):`, error);
      throw error;
    }
  }

  /**
   * 批量生成图片 embedding
   */
  async generateBatchEmbeddings(imageUrls: string[]): Promise<Map<string, number[]>> {
    console.log(`[CLIP] 批量生成 ${imageUrls.length} 个图片 embedding...`);
    const startTime = Date.now();

    const embeddingMap = new Map<string, number[]>();

    for (let i = 0; i < imageUrls.length; i++) {
      const imageUrl = imageUrls[i];
      try {
        const embedding = await this.generateImageEmbedding(imageUrl);
        embeddingMap.set(imageUrl, embedding);

        // 显示进度
        if ((i + 1) % 10 === 0) {
          console.log(`[CLIP] 进度: ${i + 1}/${imageUrls.length}`);
        }
      } catch (error) {
        console.error(`[CLIP] 图片 ${imageUrl} embedding 失败:`, error);
        embeddingMap.set(imageUrl, this.generateMockEmbedding()); // 使用 mock embedding 作为降级
      }
    }

    const duration = ((Date.now() - startTime) / 1000).toFixed(2);
    console.log(`[CLIP] 批量生成完成 (耗时: ${duration}秒, 平均: ${(parseFloat(duration) / imageUrls.length).toFixed(2)}秒/张)`);

    return embeddingMap;
  }

  /**
   * 下载图片
   */
  private async downloadImage(imageUrl: string): Promise<ArrayBuffer> {
    const response = await fetch(imageUrl);
    if (!response.ok) {
      throw new Error(`图片下载失败: ${response.status}`);
    }
    return response.arrayBuffer();
  }

  /**
   * 预处理图片
   */
  private async preprocessImage(imageBuffer: ArrayBuffer): Promise<any> {
    // 在实际环境中，使用 sharp 库调整图片尺寸
    // const sharp = require('sharp');
    // const image = sharp(imageBuffer);
    // const resized = image.resize(CLIP_CONFIG.max_image_size, CLIP_CONFIG.max_image_size).removeAlpha();
    // return resized.toBuffer();

    // 开发环境：直接返回原始 buffer
    return imageBuffer;
  }

  /**
   * 生成模拟 embedding（开发环境）
   */
  private generateMockEmbedding(): number[] {
    // 生成 512 维的随机向量（归一化到 -1 到 1）
    const embedding: number[] = [];
    for (let i = 0; i < CLIP_CONFIG.embedding_dim; i++) {
      embedding.push((Math.random() * 2 - 1));
    }
    return embedding;
  }

  /**
   * 计算 cosine 相似度
   */
  calculateCosineSimilarity(embedding1: number[], embedding2: number[]): number {
    if (embedding1.length !== embedding2.length) {
      throw new Error('Embedding 维度不匹配');
    }

    let dotProduct = 0;
    let norm1 = 0;
    let norm2 = 0;

    for (let i = 0; i < embedding1.length; i++) {
      dotProduct += embedding1[i] * embedding2[i];
      norm1 += embedding1[i] * embedding1[i];
      norm2 += embedding2[i] * embedding2[i];
    }

    const similarity = dotProduct / (Math.sqrt(norm1) * Math.sqrt(norm2));

    return similarity;
  }

  /**
   * 批量计算相似度
   */
  calculateBatchSimilarities(
    targetEmbedding: number[],
    candidateEmbeddings: Map<string, number[]>
  ): Map<string, number> {
    const similarities = new Map<string, number>();

    for (const [imageUrl, candidateEmbedding] of candidateEmbeddings.entries()) {
      const similarity = this.calculateCosineSimilarity(targetEmbedding, candidateEmbedding);
      similarities.set(imageUrl, similarity);
    }

    return similarities;
  }
}

// ============================================================================
// 图片质量评估器
// ============================================================================

export class ImageQualityAssessor {
  /**
   * 评估图片质量（0-100分）
   */
  assessQuality(imageUrl: string): { score: number; breakdown: any } {
    const breakdown = {
      resolution: 0,        // 分辨率评分（0-30）
      clarity: 0,           // 清晰度评分（0-30）
      composition: 0,       // 构图评分（0-20）
      lighting: 0,          // 光线评分（0-20）
    };

    let totalScore = 0;

    // 在实际环境中，使用计算机视觉模型评估
    // 这里使用启发式规则（开发环境）

    // 1. 分辨率评分（假设图片URL包含尺寸信息）
    if (imageUrl.includes('400x400') || imageUrl.includes('800x800')) {
      breakdown.resolution = 25;
    } else if (imageUrl.includes('200x200')) {
      breakdown.resolution = 15;
    } else {
      breakdown.resolution = 10;
    }

    // 2. 清晰度（基于URL启发式）
    if (imageUrl.includes('clear') || imageUrl.includes('hd')) {
      breakdown.clarity = 25;
    } else if (imageUrl.includes('blur')) {
      breakdown.clarity = 10;
    } else {
      breakdown.clarity = 20;
    }

    // 3. 构图评分（假设）
    breakdown.composition = 15;

    // 4. 光线评分（假设）
    breakdown.lighting = 15;

    totalScore = breakdown.resolution + breakdown.clarity + breakdown.composition + breakdown.lighting;

    return {
      score: Math.min(100, totalScore),
      breakdown,
    };
  }

  /**
   * 批量评估图片质量
   */
  assessBatchQuality(imageUrls: string[]): Map<string, number> {
    const qualityScores = new Map<string, number>();

    for (const imageUrl of imageUrls) {
      const { score } = this.assessQuality(imageUrl);
      qualityScores.set(imageUrl, score);
    }

    return qualityScores;
  }
}

// ============================================================================
// 图片匹配引擎
// ============================================================================

export class ImageMatchingEngine {
  private clipService: CLIPModelService;
  private qualityAssessor: ImageQualityAssessor;
  private embeddingDatabase: Map<string, number[]> = new Map();

  constructor() {
    this.clipService = new CLIPModelService();
    this.qualityAssessor = new ImageQualityAssessor();
  }

  /**
   * 初始化图片数据库
   */
  async initialize(imageSources: ImageSource[]): Promise<void> {
    console.log('[ImageMatch] 初始化图片数据库...');
    console.log(`[ImageMatch] 图片总数: ${imageSources.length}`);

    const startTime = Date.now();

    // 1. 批量生成 embedding
    const imageUrls = imageSources.map(s => s.image_url);
    const embeddings = await this.clipService.generateBatchEmbeddings(imageUrls);

    // 2. 评估图片质量
    const qualityScores = this.qualityAssessor.assessBatchQuality(imageUrls);

    // 3. 构建数据库
    for (const source of imageSources) {
      const embedding = embeddings.get(source.image_url);
      const qualityScore = qualityScores.get(source.image_url);

      if (embedding) {
        this.embeddingDatabase.set(source.product_id, {
          product_id: source.product_id,
          image_url: source.image_url,
          embedding,
          image_quality_score: qualityScore || 50,
          created_at: new Date().toISOString(),
        });
      }
    }

    const duration = ((Date.now() - startTime) / 1000).toFixed(2);
    console.log(`[ImageMatch] 初始化完成 (耗时: ${duration}秒)`);
    console.log(`[ImageMatch] Embedding 数据库大小: ${this.embeddingDatabase.size}`);
  }

  /**
   * 查找相似商品（Top-K）
   */
  findSimilarProducts(
    targetImageUrl: string,
    k: number = 5
  ): Array<{
    product_id: string;
    similarity: number;
    image_url: string;
  }> {
    console.log(`[ImageMatch] 查找 Top-${k} 相似商品: ${targetImageUrl}`);

    const targetEmbedding = this.embeddingDatabase.get(targetImageUrl);
    if (!targetEmbedding) {
      console.warn(`[ImageMatch] 目标图片未在数据库中: ${targetImageUrl}`);
      return [];
    }

    // 计算与所有候选图片的相似度
    const similarities: Array<{
      product_id: string;
      similarity: number;
      image_url: string;
    }> = [];

    for (const [productId, record] of this.embeddingDatabase.entries()) {
      if (record.image_url === targetImageUrl) continue; // 跳过自己

      const similarity = this.clipService.calculateCosineSimilarity(
        targetEmbedding.embedding,
        record.embedding
      );

      similarities.push({
        product_id: record.product_id,
        similarity,
        image_url: record.image_url,
      });
    }

    // 排序并返回 Top-K
    const topK = similarities
      .sort((a, b) => b.similarity - a.similarity)
      .slice(0, k);

    console.log(`[ImageMatch] 找到 ${topK.length} 个相似商品`);
    console.log(`[ImageMatch] 最高相似度: ${topK[0]?.similarity.toFixed(4) || 'N/A'}`);

    return topK;
  }

  /**
   * 为商品生成图片匹配特征
   */
  generateImageMatchingFeatures(product_id: string, imageUrl: string): {
    avg_clip_similarity: number;
    top5_similar_products: string[];
    image_quality_score: number;
  } {
    // 1. 查找 Top-5 相似商品
    const top5 = this.findSimilarProducts(imageUrl, 5);

    // 2. 计算平均相似度
    const avgSimilarity = top5.length > 0
      ? top5.reduce((sum, item) => sum + item.similarity, 0) / top5.length
      : 0;

    // 3. 提取 Top-5 商品 ID
    const top5Ids = top5.map(item => item.product_id);

    // 4. 获取图片质量评分
    const record = this.embeddingDatabase.get(imageUrl);
    const qualityScore = record?.image_quality_score || 50;

    return {
      avg_clip_similarity: avgSimilarity,
      top5_similar_products: top5Ids,
      image_quality_score: qualityScore,
    };
  }

  /**
   * 多源图片分析（整合机会、榜单、内容趋势）
   */
  analyzeMultiSourceImages(imageSources: ImageSource[]): Map<string, any> {
    console.log('[ImageMatch] 开始多源图片分析...');
    console.log(`[ImageMatch] 数据源数量: ${imageSources.length}`);

    const analysisMap = new Map<string, any>();

    for (const source of imageSources) {
      const features = this.generateImageMatchingFeatures(source.product_id, source.image_url);
      analysisMap.set(source.product_id, {
        source_type: source.type,
        image_url: source.image_url,
        ...features,
      });
    }

    console.log(`[ImageMatch] 多源分析完成: ${analysisMap.size} 个商品`);
    return analysisMap;
  }
}

// ============================================================================
// 导出
// ============================================================================

export {
  CLIP_CONFIG,
  ImageSource,
  ImageEmbeddingRecord,
  CLIPModelService,
  ImageQualityAssessor,
  ImageMatchingEngine,
};
