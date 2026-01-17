const AdmZip = require('adm-zip');
const path = require('path');
const fs = require('fs').promises;
const { isPathSafe } = require('./fileService');

// Windows 非法文件名字符
const ILLEGAL_CHARS = /[<>:"/\\|?*\x00-\x1f]/g;

// 安全限制
const LIMITS = {
  MAX_TOTAL_SIZE: 500 * 1024 * 1024, // 500MB
  MAX_FILE_COUNT: 500,
  MAX_SINGLE_FILE_SIZE: 10 * 1024 * 1024, // 10MB
  MAX_DEPTH: 5
};

/**
 * 检查文件名是否包含非法字符
 * @param {string} filename - 文件名
 * @returns {boolean} 是否合法
 */
function isFilenameValid(filename) {
  // 检查是否包含 Windows 非法字符
  if (ILLEGAL_CHARS.test(filename)) {
    return false;
  }

  // 检查是否为保留名称（CON, PRN, AUX, NUL, COM1-9, LPT1-9）
  const basename = path.basename(filename, path.extname(filename)).toUpperCase();
  const reservedNames = ['CON', 'PRN', 'AUX', 'NUL', 'COM1', 'COM2', 'COM3', 'COM4', 'COM5', 'COM6', 'COM7', 'COM8', 'COM9', 'LPT1', 'LPT2', 'LPT3', 'LPT4', 'LPT5', 'LPT6', 'LPT7', 'LPT8', 'LPT9'];
  if (reservedNames.includes(basename)) {
    return false;
  }

  return true;
}

/**
 * 解压 ZIP 文件到目标目录
 * @param {string} zipPath - ZIP 文件路径
 * @param {string} targetDir - 目标目录
 * @returns {object} 解压结果 { success, fileCount, totalSize, errors }
 */
async function extractZip(zipPath, targetDir) {
  try {
    const zip = new AdmZip(zipPath);
    const zipEntries = zip.getEntries();

    // 验证文件数量
    if (zipEntries.length > LIMITS.MAX_FILE_COUNT) {
      throw new Error(`文件数量超过限制（${LIMITS.MAX_FILE_COUNT} 个）`);
    }

    let totalSize = 0;
    let actualFileCount = 0;
    const errors = [];

    // 遍历并解压每个文件
    for (const entry of zipEntries) {
      const entryName = entry.entryName;

      // 跳过目录（以 / 结尾）
      if (entryName.endsWith('/')) {
        continue;
      }

      // 检查文件名是否合法（Windows 非法字符）
      if (!isFilenameValid(entryName)) {
        errors.push(`跳过非法文件名: ${entryName}`);
        continue;
      }

      // 验证路径安全性（防止路径遍历攻击）
      const fullPath = path.join(targetDir, entryName);
      if (!isPathSafe(fullPath, targetDir)) {
        errors.push(`跳过不安全的路径: ${entryName}`);
        continue;
      }

      // 检查目录嵌套深度
      const depth = entryName.split('/').filter(p => p).length;
      if (depth > LIMITS.MAX_DEPTH) {
        errors.push(`跳过超过深度限制的文件: ${entryName}`);
        continue;
      }

      // 检查单个文件大小
      const header = entry.header;
      const fileSize = header.size;

      if (fileSize > LIMITS.MAX_SINGLE_FILE_SIZE) {
        errors.push(`跳过过大文件: ${entryName} (${(fileSize / 1024 / 1024).toFixed(2)}MB)`);
        continue;
      }

      // 检查累计大小
      if (totalSize + fileSize > LIMITS.MAX_TOTAL_SIZE) {
        throw new Error(`解压后总大小超过限制（${LIMITS.MAX_TOTAL_SIZE / 1024 / 1024}MB）`);
      }

      // 解压文件
      zip.extractEntryTo(entry, targetDir, true, false);
      totalSize += fileSize;
      actualFileCount++;
    }

    // 记录警告
    if (errors.length > 0) {
      console.warn('解压过程中的警告:', errors);
    }

    return {
      success: true,
      fileCount: actualFileCount,
      totalSize,
      errors
    };
  } catch (error) {
    throw new Error(`ZIP 解压失败: ${error.message}`);
  }
}

module.exports = {
  extractZip,
  LIMITS,
  isFilenameValid
};
