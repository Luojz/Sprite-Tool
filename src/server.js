const express = require('express');
const path = require('path');
const uploadRouter = require('./routes/upload');
const processRouter = require('./routes/process');
const cleanupService = require('./services/cleanupService');

const app = express();
const PORT = process.env.PORT || 3000;

// 中间件
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// 静态文件服务 - 提供前端页面
app.use(express.static(path.join(__dirname, '../public')));

// 静态文件服务 - 提供生成的雪碧图（/output/{uuid}/spritesheet.png）
app.get('/output/:uuid/:filename', (req, res) => {
  const { uuid, filename } = req.params;
  const filePath = path.join(__dirname, '../temp', uuid, filename);

  res.sendFile(filePath, (err) => {
    if (err) {
      res.status(404).json({ error: '文件不存在或已过期' });
    }
  });
});

// 静态文件服务 - 提供小图标预览（/preview/{uuid}/{filename}）
app.get('/preview/:uuid/:filename', (req, res) => {
  const { uuid, filename } = req.params;
  const filePath = path.join(__dirname, '../temp', uuid, filename);

  res.sendFile(filePath, (err) => {
    if (err) {
      res.status(404).json({ error: '文件不存在或已过期' });
    }
  });
});

// API 路由
app.use('/api', uploadRouter);
app.use('/api', processRouter);

// 全局错误处理
app.use((err, req, res, next) => {
  console.error('Error:', err);
  res.status(err.status || 500).json({
    success: false,
    error: err.message || '服务器内部错误'
  });
});

// 启动服务器
app.listen(PORT, () => {
  console.log(`雪碧图生成工具运行在 http://localhost:${PORT}`);

  // 服务器启动时执行一次清理
  cleanupService.cleanup();

  // 启动定时清理任务（每小时）
  cleanupService.startSchedule();
});

module.exports = app;
