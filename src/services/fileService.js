const fs = require('fs').promises;
const path = require('path');
const { v4: uuidv4 } = require('uuid');

const TEMP_DIR = path.join(__dirname, '../../temp');

/**
 * 创建会话目录结构
 * @param {string} uuid - 会话 UUID
 * @returns {object} 目录路径对象
 */
async function createSessionDirs(uuid) {
  const sessionDir = path.join(TEMP_DIR, uuid);
  const inputDir = path.join(sessionDir, 'input');
  const extractedDir = path.join(sessionDir, 'extracted');
  const previewDir = path.join(sessionDir, 'preview');
  const outputDir = path.join(sessionDir, 'output');

  // 创建所有必需的目录
  await fs.mkdir(inputDir, { recursive: true });
  await fs.mkdir(extractedDir, { recursive: true });
  await fs.mkdir(previewDir, { recursive: true });
  await fs.mkdir(outputDir, { recursive: true });

  return {
    sessionDir,
    inputDir,
    extractedDir,
    previewDir,
    outputDir
  };
}

/**
 * 生成新的 UUID
 * @returns {string} UUID v4
 */
function generateUUID() {
  return uuidv4();
}

/**
 * 检查路径是否在安全目录内
 * @param {string} targetPath - 要检查的路径
 * @param {string} safeDir - 安全目录
 * @returns {boolean} 是否安全
 */
function isPathSafe(targetPath, safeDir) {
  const resolvedTarget = path.resolve(targetPath);
  const resolvedSafe = path.resolve(safeDir);
  return resolvedTarget.startsWith(resolvedSafe);
}

/**
 * 递归删除目录
 * @param {string} dirPath - 目录路径
 */
async function removeDir(dirPath) {
  try {
    await fs.rm(dirPath, { recursive: true, force: true });
  } catch (error) {
    console.error(`删除目录失败: ${dirPath}`, error);
  }
}

module.exports = {
  TEMP_DIR,
  createSessionDirs,
  generateUUID,
  isPathSafe,
  removeDir
};
