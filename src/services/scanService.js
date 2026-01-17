const { glob } = require('glob');
const path = require('path');
const fs = require('fs').promises;
const crypto = require('crypto');

// 支持的图片格式及其 magic number
const IMAGE_TYPES = {
  'png': { signature: [0x89, 0x50, 0x4E, 0x47, 0x0D, 0x0A, 0x1A, 0x0A], mimeType: 'image/png' },
  'jpg': { signature: [0xFF, 0xD8, 0xFF], mimeType: 'image/jpeg' },
  'jpeg': { signature: [0xFF, 0xD8, 0xFF], mimeType: 'image/jpeg' },
  'gif': { signature: [0x47, 0x49, 0x46, 0x38], mimeType: 'image/gif' }
};

// 危险文件扩展名黑名单
const DANGEROUS_EXTENSIONS = [
  '.exe', '.sh', '.bat', '.cmd', '.ps1', '.vbs', '.js', '.jar',
  '.com', '.scr', '.pif', '.vb', '.wsf', '.jse'
];

/**
 * 读取文件头部验证文件类型
 * @param {string} filePath - 文件路径
 * @returns {string|null} 文件类型（png/jpg/gif）或 null
 */
async function detectImageType(filePath) {
  try {
    const buffer = await fs.readFile(filePath, { encoding: null });
    const header = buffer.slice(0, 8);

    for (const [type, info] of Object.entries(IMAGE_TYPES)) {
      const matches = info.signature.every((byte, index) => header[index] === byte);
      if (matches) {
        return type;
      }
    }

    return null;
  } catch (error) {
    console.error(`读取文件失败: ${filePath}`, error);
    return null;
  }
}

/**
 * 生成文件内容的短 hash（用于唯一标识）
 * @param {string} filePath - 文件路径
 * @returns {Promise<string>} 6位 hash 字符串
 */
async function generateFileHash(filePath) {
  try {
    const content = await fs.readFile(filePath);
    return crypto.createHash('md5').update(content).digest('hex').slice(0, 6);
  } catch {
    // 读取失败时使用随机 hash
    return crypto.randomBytes(3).toString('hex');
  }
}

/**
 * 清理文件名生成 CSS 类名
 * @param {string} filename - 原始文件名
 * @param {string} hashSuffix - 文件内容的短 hash（可选）
 * @returns {string} CSS 类名
 */
function cleanFilename(filename, hashSuffix) {
  // 移除扩展名
  let name = path.basename(filename, path.extname(filename));

  // 替换空格为连字符
  name = name.replace(/\s+/g, '-');

  // 移除中文字符和所有非 ASCII 字符
  name = name.replace(/[^\x00-\x7F]/g, '');

  // 移除剩余特殊字符（只保留字母、数字、连字符）
  name = name.replace(/[^a-zA-Z0-9-]/g, '');

  // 合并多个连续连字符
  name = name.replace(/-+/g, '-');

  // 移除首尾连字符
  name = name.replace(/^-+|-+$/g, '');

  // 如果为空或只有连字符，使用 hash 生成唯一名称
  if (!name || name.length < 3) {
    // 使用文件内容的 hash 确保唯一性
    const suffix = hashSuffix || crypto.randomBytes(3).toString('hex');
    name = 'icon-' + suffix;
  } else {
    // 有可读名称时，仍然加上短 hash 防止重名冲突
    const suffix = hashSuffix || '';
    if (suffix) {
      name = name + '-' + suffix;
    }
  }

  return name;
}

/**
 * 递归扫描目录中的图片文件
 * @param {string} dirPath - 目录路径
 * @returns {object} 扫描结果 { images: [{path, filename, cssName, type}] }
 */
async function scanImages(dirPath) {
  try {
    console.log(`[扫描] 开始扫描目录: ${dirPath}`);

    // 先检查目录是否存在
    const fs = require('fs').promises;
    try {
      const stats = await fs.stat(dirPath);
      console.log(`[扫描] 目录存在, isDirectory: ${stats.isDirectory()}`);
    } catch (error) {
      console.error(`[扫描] 目录不存在或无法访问:`, error);
      throw new Error(`无法访问目录: ${dirPath}`);
    }

    // 使用 glob 扫描所有可能的图片文件
    // 使用正斜杠，跨平台兼容
    const pattern = dirPath.replace(/\\/g, '/') + '/**/*.{png,jpg,jpeg,gif,PNG,JPG,JPEG,GIF}';
    console.log(`[扫描] Glob 模式: ${pattern}`);

    const files = await glob(pattern, { nodir: true });
    console.log(`[扫描] Glob 找到 ${files.length} 个文件`);

    if (files.length === 0) {
      // 列出目录中的所有文件用于调试
      const allFiles = await fs.readdir(dirPath, { recursive: true });
      console.log(`[扫描] 目录中所有文件:`, allFiles.slice(0, 20)); // 只显示前20个
      throw new Error('未找到支持的图片文件（PNG/JPG/JPEG/GIF）');
    }

    const images = [];
    const skipped = [];

    for (const filePath of files) {
      const filename = path.basename(filePath);
      const ext = path.extname(filename).toLowerCase();

      console.log(`[扫描] 处理文件: ${filename}, 扩展名: ${ext}`);

      // 检查是否为危险文件
      if (DANGEROUS_EXTENSIONS.includes(ext)) {
        console.warn(`[扫描] 跳过危险文件: ${filename}`);
        skipped.push({ filename, reason: '危险文件类型' });
        continue;
      }

      // 验证文件类型（使用 magic number）
      const imageType = await detectImageType(filePath);

      if (!imageType) {
        console.warn(`[扫描] 文件类型验证失败: ${filename}`);
        skipped.push({ filename, reason: '不是有效的图片文件' });
        continue;
      }

      // 生成文件内容的短 hash
      const fileHash = await generateFileHash(filePath);

      // 生成 CSS 类名（使用 hash 确保唯一性）
      const cssName = cleanFilename(filename, fileHash);

      console.log(`[扫描] ✓ 有效图片: ${filename} -> ${cssName}`);

      images.push({
        path: filePath,
        filename: filename,
        cssName: cssName,
        type: imageType
      });
    }

    if (images.length === 0) {
      console.error(`[扫描] 所有文件都被跳过:`, skipped);
      throw new Error('未找到支持的图片文件（PNG/JPG/JPEG/GIF），所有文件都被跳过');
    }

    console.log(`[扫描] 完成: 找到 ${images.length} 个有效图片`);
    if (skipped.length > 0) {
      console.log(`[扫描] 跳过 ${skipped.length} 个文件:`, skipped);
    }

    return { images, skipped };
  } catch (error) {
    console.error(`[扫描] 错误:`, error);
    throw error;
  }
}

module.exports = {
  scanImages,
  cleanFilename,
  detectImageType,
  generateFileHash
};
