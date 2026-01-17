const Spritesmith = require('spritesmith');
const path = require('path');
const fs = require('fs').promises;
const crypto = require('crypto');
const { IMAGE_TYPES, generateFileHash } = require('./scanService');

/**
 * 生成雪碧图
 * @param {array} images - 图片数组 [{path, filename, cssName, type}]
 * @param {string} outputDir - 输出目录
 * @param {string} uuid - 会话 UUID
 * @returns {object} 生成结果 {spritesheet, coordinates, properties, base64}
 */
async function generateSprite(images, outputDir, uuid) {
  return new Promise((resolve, reject) => {
    // 提取图片路径
    const src = images.map(img => img.path);

    // 调用 spritesmith 生成雪碧图
    Spritesmith.run({
      src: src,
      engine: 'pixelsmith',
      algorithm: 'binary-tree',
      padding: 120,  // 图标间距 120px
      exportOpts: {
        format: 'png'
      }
    }, (err, result) => {
      if (err) {
        return reject(new Error(`雪碧图生成失败: ${err.message}`));
      }

      // 保存雪碧图到文件
      const spritesheetPath = path.join(outputDir, 'spritesheet.png');
      const buffer = result.image;

      // 转换为 Buffer（如果需要）
      const imageBuffer = Buffer.isBuffer(buffer) ? buffer : Buffer.from(buffer);

      // 保存文件
      fs.writeFile(spritesheetPath, imageBuffer)
        .then(() => {
          // 生成 Base64
          const base64 = `data:image/png;base64,${imageBuffer.toString('base64')}`;

          // 整理坐标信息
          const sprites = images.map(img => {
            const coord = result.coordinates[img.path];
            return {
              name: img.cssName,
              filename: img.filename,
              path: img.path,
              x: coord.x,
              y: coord.y,
              width: coord.width,
              height: coord.height
            };
          });

          resolve({
            spritesheetPath,
            spritesheetUrl: `/output/${uuid}/spritesheet.png`,
            coordinates: result.coordinates,
            properties: result.properties,
            sprites,
            base64
          });
        })
        .catch(error => {
          reject(new Error(`保存雪碧图失败: ${error.message}`));
        });
    });
  });
}

/**
 * 生成 URL 安全的文件名（只保留 ASCII 字符）
 * @param {string} filename - 原始文件名
 * @param {string} hashSuffix - 文件内容的短 hash
 * @returns {string} URL 安全的文件名
 */
function toSafeFilename(filename, hashSuffix) {
  const ext = path.extname(filename);
  const base = path.basename(filename, ext);

  // 转换为 ASCII 安全名称：移除非 ASCII 字符
  let safe = base
    .replace(/\s+/g, '-')           // 空格 -> -
    .replace(/[^\x00-\x7F]/g, '')    // 移除非 ASCII 字符（包括中文）
    .replace(/[^a-zA-Z0-9-]/g, '')   // 移除剩余特殊字符
    .replace(/-+/g, '-')            // 合并连字符
    .trim();

  // 使用 hash 确保唯一性
  if (!safe || safe.length < 3) {
    // 文件名为空或太短时，使用 hash 作为名称
    safe = 'icon-' + (hashSuffix || crypto.randomBytes(3).toString('hex'));
  } else {
    // 有可读名称时，加上短 hash 防止重名冲突
    if (hashSuffix) {
      safe = safe + '-' + hashSuffix;
    }
  }

  return safe + ext;
}

/**
 * 复制图片到预览目录
 * @param {array} images - 图片数组
 * @param {string} previewDir - 预览目录
 * @param {string} outputUuid - 会话 UUID
 */
async function copyPreviewImages(images, previewDir, outputUuid) {
  // 用于追踪已使用的文件名，防止冲突
  const usedNames = new Set();

  const result = [];

  for (const img of images) {
    // 生成文件内容的短 hash
    const fileHash = await generateFileHash(img.path);

    // 生成 URL 安全的文件名（使用 hash 确保唯一性）
    let safeName = toSafeFilename(img.filename, fileHash);

    // 如果有重名，追加额外序号
    let counter = 1;
    let originalName = safeName;
    while (usedNames.has(safeName)) {
      const ext = path.extname(originalName);
      const base = path.basename(originalName, ext);
      safeName = `${base}-${counter}${ext}`;
      counter++;
    }

    usedNames.add(safeName);

    const destPath = path.join(previewDir, safeName);
    await fs.copyFile(img.path, destPath);
    console.log(`[${outputUuid}] 复制预览图: ${img.filename} -> ${safeName}`);

    result.push({
      ...img,
      previewUrl: `/preview/${outputUuid}/${safeName}`
    });
  }

  return result;
}

module.exports = {
  generateSprite,
  copyPreviewImages
};
