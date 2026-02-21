/**
 * Web Worker for Excel Parsing
 * 将大文件解析移到 Worker 线程，避免阻塞主线程
 *
 * 重要：xlsx 库的 read 和 sheet_to_json 是同步阻塞的
 * 无法做到真正的行级进度，只能提供粗粒度阶段进度
 */

import { read, utils } from 'xlsx';

/**
 * 接口定义（从主线程传递）
 */
interface WorkerMessage {
  type: 'parse';
  fileData: ArrayBuffer;
  fileName: string;
}

interface WorkerProgress {
  type: 'progress';
  percent: number;
  status: string;
}

interface WorkerResult {
  type: 'success' | 'error';
  result?: any;
  error?: string;
}

/**
 * Worker主逻辑
 */
self.onmessage = async (e: MessageEvent) => {
  const message = e.data as WorkerMessage;

  if (message.type === 'parse') {
    try {
      const { fileData, fileName } = message;

      // 阶段1: 读取 Workbook（最耗时，约 50%）
      const workbook = read(fileData, { type: 'array' });
      self.postMessage({
        type: 'progress',
        percent: 50,
        status: '读取完成，正在转换数据...'
      } as WorkerProgress);

      // 准备所有 Sheet 的数据
      const sheetsData: any[] = [];

      // 阶段2: 转换所有 Sheet（约 30%，累计 80%）
      for (const sheetName of workbook.SheetNames) {
        const worksheet = workbook.Sheets[sheetName];

        // 转换为 JSON（数组格式）
        const rawData = utils.sheet_to_json(worksheet, { header: 1 });

        if (rawData.length === 0) {
          sheetsData.push({
            name: sheetName,
            headers: [],
            rows: [],
            totalRows: 0,
            totalColumns: 0,
          });
          continue;
        }

        // 第一行是表头
        const headers = rawData[0] as string[];

        // 剩余行是数据
        const rows: any[] = [];
        for (let i = 1; i < rawData.length; i++) {
          const row = rawData[i] as any[];
          const parsedRow: any = {
            _sourceFileName: fileName,
          };

          // 动态映射列
          for (let j = 0; j < headers.length && j < row.length; j++) {
            parsedRow[headers[j]] = row[j];
          }

          rows.push(parsedRow);
        }

        sheetsData.push({
          name: sheetName,
          headers,
          rows,
          totalRows: rows.length,
          totalColumns: headers.length,
        });
      }

      self.postMessage({
        type: 'progress',
        percent: 80,
        status: '转换完成，正在返回数据...'
      } as WorkerProgress);

      // 阶段3: 返回最终结果（剩余 20%）
      self.postMessage({
        type: 'success',
        result: {
          fileName,
          fileSize: fileData.byteLength,
          sheets: sheetsData,
          totalSheets: workbook.SheetNames.length,
        }
      } as WorkerResult);

    } catch (error) {
      self.postMessage({
        type: 'error',
        error: error instanceof Error ? error.message : String(error)
      } as WorkerResult);
    }
  }
};

export {};
