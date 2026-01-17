const express = require('express');
const multer = require('multer');
const path = require('path');
const { createSessionDirs, generateUUID } = require('../services/fileService');

const router = express.Router();

// 配置 multer
const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    const uuid = req.body.uuid || generateUUID();
    const tempDir = path.join(__dirname, '../../temp');
    const inputDir = path.join(tempDir, uuid, 'input');

    require('fs').mkdirSync(inputDir, { recursive: true });

    cb(null, inputDir);
  },
  filename: (req, file, cb) => {
    cb(null, 'upload.zip');
  }
});

const upload = multer({
  storage: storage,
  limits: {
    fileSize: 50 * 1024 * 1024 // 50MB
  },
  fileFilter: (req, file, cb) => {
    // 验证文件扩展名
    const ext = path.extname(file.originalname).toLowerCase();
    if (ext !== '.zip') {
      return cb(new Error('只支持 ZIP 格式的文件'));
    }
    cb(null, true);
  }
});

/**
 * POST /api/upload
 * 上传 ZIP 文件
 */
router.post('/upload', upload.single('file'), async (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({
        success: false,
        error: '请上传文件'
      });
    }

    // 生成或使用现有的 UUID
    let uuid = req.body.uuid;
    if (!uuid) {
      uuid = generateUUID();
      // 重新组织文件
      const { createSessionDirs } = require('../services/fileService');
      await createSessionDirs(uuid);

      const fs = require('fs').promises;
      const oldPath = req.file.path;
      const newPath = path.join(__dirname, '../../temp', uuid, 'input', 'upload.zip');
      await fs.rename(oldPath, newPath);
      req.file.path = newPath;
    }

    res.json({
      success: true,
      data: {
        uuid: uuid,
        filename: req.file.originalname,
        size: req.file.size
      }
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      error: error.message
    });
  }
});

module.exports = router;
