const cron = require('node-cron');
const fs = require('fs').promises;
const path = require('path');
const { TEMP_DIR } = require('./fileService');

const SESSION_TIMEOUT = 60 * 60 * 1000; // 1 小时

/**
 * 清理过期的会话目录
 */
async function cleanup() {
  try {
    console.log('开始清理过期的临时文件...');

    const entries = await fs.readdir(TEMP_DIR, { withFileTypes: true });
    let cleanedCount = 0;

    for (const entry of entries) {
      if (!entry.isDirectory()) {
        continue;
      }

      const sessionPath = path.join(TEMP_DIR, entry.name);

      try {
        const stats = await fs.stat(sessionPath);
        const age = Date.now() - stats.mtimeMs;

        // 删除超过 1 小时的目录
        if (age > SESSION_TIMEOUT) {
          await fs.rm(sessionPath, { recursive: true, force: true });
          cleanedCount++;
          console.log(`已清理过期会话: ${entry.name}`);
        }
      } catch (error) {
        console.error(`检查目录失败: ${entry.name}`, error);
      }
    }

    console.log(`清理完成: 删除了 ${cleanedCount} 个过期会话`);
  } catch (error) {
    console.error('清理临时文件失败:', error);
  }
}

/**
 * 启动定时清理任务
 */
function startSchedule() {
  // 每小时执行一次清理
  cron.schedule('0 * * * *', () => {
    cleanup();
  });

  console.log('定时清理任务已启动（每小时执行一次）');
}

module.exports = {
  cleanup,
  startSchedule
};
