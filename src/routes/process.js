const express = require('express');
const path = require('path');
const { createSessionDirs } = require('../services/fileService');
const { extractZip } = require('../services/zipService');
const { scanImages } = require('../services/scanService');
const { generateSprite, copyPreviewImages } = require('../services/spriteGenerator');
const { generateAllCSS, generateSpriteCSS } = require('../services/cssGenerator');

const router = express.Router();

// 设置 30 秒超时
router.use((req, res, next) => {
  res.setTimeout(30000, () => {
    console.error('请求超时');
    if (!res.headersSent) {
      res.status(408).json({
        success: false,
        error: '处理超时，请减少图片数量或文件大小后重试'
      });
    }
  });
  next();
});

/**
 * POST /api/process/:uuid
 * 处理 ZIP 文件并生成雪碧图
 */
router.post('/process/:uuid', async (req, res) => {
  const { uuid } = req.params;

  try {
    console.log(`[${uuid}] 开始处理...`);

    // 1. 创建会话目录
    console.log(`[${uuid}] 创建会话目录...`);
    const dirs = await createSessionDirs(uuid);

    // 检查上传的文件是否存在
    const fs = require('fs').promises;
    const zipPath = path.join(dirs.inputDir, 'upload.zip');

    try {
      await fs.access(zipPath);
    } catch (error) {
      throw new Error('未找到上传的文件，请先上传');
    }

    // 2. 解压 ZIP 文件
    console.log(`[${uuid}] 解压 ZIP 文件...`);
    const extractResult = await extractZip(zipPath, dirs.extractedDir);
    console.log(`[${uuid}] 解压完成: ${extractResult.fileCount} 个文件, ${(extractResult.totalSize / 1024).toFixed(2)} KB`);

    // 3. 扫描图片文件
    console.log(`[${uuid}] 扫描图片文件...`);
    const { images } = await scanImages(dirs.extractedDir);
    console.log(`[${uuid}] 找到 ${images.length} 个图片文件`);

    // 4. 生成雪碧图（直接保存到 temp/{uuid}/ 目录）
    console.log(`[${uuid}] 生成雪碧图...`);
    const spriteResult = await generateSprite(images, dirs.sessionDir, uuid);
    console.log(`[${uuid}] 雪碧图生成成功: ${spriteResult.properties.width}x${spriteResult.properties.height}`);

    // 5. 复制图片到预览目录（直接保存到 temp/{uuid}/ 目录）
    console.log(`[${uuid}] 复制预览图片...`);
    const imagesWithPreview = await copyPreviewImages(images, dirs.sessionDir, uuid);

    // 6. 生成 CSS 代码
    console.log(`[${uuid}] 生成 CSS 代码...`);
    const sprites = imagesWithPreview.map(img => ({
      name: img.cssName,
      filename: img.filename,
      previewUrl: img.previewUrl,
      x: spriteResult.sprites.find(s => s.name === img.cssName)?.x || 0,
      y: spriteResult.sprites.find(s => s.name === img.cssName)?.y || 0,
      width: spriteResult.sprites.find(s => s.name === img.cssName)?.width || 0,
      height: spriteResult.sprites.find(s => s.name === img.cssName)?.height || 0,
      css: generateSpriteCSS(
        spriteResult.sprites.find(s => s.name === img.cssName) || img,
        spriteResult.spritesheetUrl
      )
    }));

    // 为每个 sprite 添加 previewUrl
    spriteResult.sprites.forEach(sprite => {
      const img = imagesWithPreview.find(i => i.cssName === sprite.name);
      if (img) {
        sprite.previewUrl = img.previewUrl;
      }
    });

    console.log(`[${uuid}] 处理完成！`);

    // 返回完整结果
    res.json({
      success: true,
      data: {
        uuid: uuid,
        spritesheetUrl: spriteResult.spritesheetUrl,
        base64: spriteResult.base64,
        sprites: sprites,
        properties: spriteResult.properties
      }
    });

  } catch (error) {
    console.error(`[${uuid}] 处理失败:`, error);
    res.status(400).json({
      success: false,
      error: error.message
    });
  }
});

module.exports = router;
