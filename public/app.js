// 全局状态
let currentUUID = null;
let currentData = null;

// DOM 元素
const dropZone = document.getElementById('dropZone');
const fileInput = document.getElementById('fileInput');
const uploadSection = document.getElementById('uploadSection');
const progressSection = document.getElementById('progressSection');
const progressText = document.getElementById('progressText');
const errorSection = document.getElementById('errorSection');
const errorText = document.getElementById('errorText');
const resultSection = document.getElementById('resultSection');
const iconsGrid = document.getElementById('iconsGrid');
const spritesheetImage = document.getElementById('spritesheetImage');
const spritesheetSize = document.getElementById('spritesheetSize');
const toast = document.getElementById('toast');

// 初始化
document.addEventListener('DOMContentLoaded', () => {
  initDropZone();
  initFileInput();
  initKeyboardShortcuts();
});

// 初始化拖拽区域
function initDropZone() {
  // 拖拽事件
  dropZone.addEventListener('dragover', (e) => {
    e.preventDefault();
    dropZone.classList.add('drag-over');
  });

  dropZone.addEventListener('dragleave', (e) => {
    e.preventDefault();
    dropZone.classList.remove('drag-over');
  });

  dropZone.addEventListener('drop', (e) => {
    e.preventDefault();
    dropZone.classList.remove('drag-over');

    const files = e.dataTransfer.files;
    if (files.length > 0) {
      handleFileSelect(files[0]);
    }
  });
}

// 初始化文件输入
function initFileInput() {
  fileInput.addEventListener('change', (e) => {
    if (e.target.files.length > 0) {
      handleFileSelect(e.target.files[0]);
    }
  });
}

// 初始化键盘快捷键
function initKeyboardShortcuts() {
  document.addEventListener('paste', (e) => {
    const items = e.clipboardData.items;
    for (let i = 0; i < items.length; i++) {
      if (items[i].type === 'application/x-zip-compressed' ||
          items[i].type === 'application/zip') {
        const file = items[i].getAsFile();
        handleFileSelect(file);
        break;
      }
    }
  });
}

// 处理文件选择
function handleFileSelect(file) {
  // 客户端验证
  const ext = file.name.split('.').pop().toLowerCase();
  if (ext !== 'zip') {
    showError('请上传 ZIP 格式的文件');
    return;
  }

  if (file.size > 50 * 1024 * 1024) {
    showError('文件大小超过 50MB 限制');
    return;
  }

  uploadFile(file);
}

// 上传文件
async function uploadFile(file) {
  showProgress('正在上传文件...');

  const formData = new FormData();
  formData.append('file', file);

  try {
    const response = await fetch('/api/upload', {
      method: 'POST',
      body: formData
    });

    const result = await response.json();

    if (!result.success) {
      throw new Error(result.error);
    }

    currentUUID = result.data.uuid;
    await processZip();
  } catch (error) {
    showError(error.message || '上传失败，请重试');
  }
}

// 处理 ZIP 文件
async function processZip() {
  showProgress('解压文件中...');

  try {
    const response = await fetch(`/api/process/${currentUUID}`, {
      method: 'POST'
    });

    const result = await response.json();

    if (!result.success) {
      throw new Error(result.error);
    }

    currentData = result.data;
    showResult();
  } catch (error) {
    showError(error.message || '处理失败，请重试');
  }
}

// 显示进度
function showProgress(text) {
  uploadSection.style.display = 'none';
  errorSection.style.display = 'none';
  resultSection.style.display = 'none';
  progressSection.style.display = 'block';
  progressText.textContent = text;
}

// 显示错误
function showError(message) {
  uploadSection.style.display = 'none';
  progressSection.style.display = 'none';
  resultSection.style.display = 'none';
  errorSection.style.display = 'block';
  errorText.textContent = message;
}

// 显示结果
function showResult() {
  uploadSection.style.display = 'none';
  progressSection.style.display = 'none';
  errorSection.style.display = 'none';
  resultSection.style.display = 'block';

  // 显示雪碧图
  spritesheetImage.src = currentData.spritesheetUrl;
  spritesheetSize.textContent = `尺寸: ${currentData.properties.width} × ${currentData.properties.height} 像素`;

  // 渲染图标网格
  renderIconsGrid();
}

// 渲染图标网格
function renderIconsGrid() {
  iconsGrid.innerHTML = '';

  currentData.sprites.forEach(sprite => {
    const card = document.createElement('div');
    card.className = 'icon-card';

    card.innerHTML = `
      <div class="icon-preview">
        <img src="${sprite.previewUrl}" alt="${escapeHtml(sprite.filename)}" />
      </div>
      <div class="icon-name">${escapeHtml(sprite.filename)}</div>
      <div class="icon-info">
        <p>位置: x=${sprite.x}, y=${sprite.y}</p>
        <p>尺寸: ${sprite.width} × ${sprite.height}</p>
      </div>
      <div class="css-preview">${escapeHtml(sprite.css)}</div>
      <button class="btn-primary copy-btn" data-name="${escapeHtml(sprite.name)}">
        📋 复制 CSS
      </button>
    `;

    iconsGrid.appendChild(card);
  });

  // 使用事件委托处理按钮点击
  iconsGrid.addEventListener('click', (e) => {
    if (e.target.classList.contains('copy-btn')) {
      const name = e.target.getAttribute('data-name');
      copyCSS(name);
    }
  });
}

// 下载雪碧图
function downloadSpritesheet() {
  const link = document.createElement('a');
  link.href = currentData.spritesheetUrl;
  link.download = `spritesheet-${currentUUID}.png`;
  link.click();
  showToast('已开始下载');
}

// 复制 Base64
function copyBase64() {
  copyToClipboard(currentData.base64);
  showToast('Base64 已复制到剪贴板');
}

// 复制单个 CSS
function copyCSS(name) {
  const sprite = currentData.sprites.find(s => s.name === name);
  if (sprite) {
    copyToClipboard(sprite.css);
    showToast(`.${name} 的 CSS 已复制`);
  }
}

// 复制所有 CSS
function copyAllCSS() {
  const allCSS = currentData.sprites.map(s => s.css).join('\n\n');
  copyToClipboard(allCSS);
  showToast('所有 CSS 已复制到剪贴板');
}

// 复制到剪贴板
function copyToClipboard(text) {
  if (navigator.clipboard && navigator.clipboard.writeText) {
    navigator.clipboard.writeText(text).catch(err => {
      fallbackCopyToClipboard(text);
    });
  } else {
    fallbackCopyToClipboard(text);
  }
}

// 备用复制方法
function fallbackCopyToClipboard(text) {
  const textArea = document.createElement('textarea');
  textArea.value = text;
  textArea.style.position = 'fixed';
  textArea.style.left = '-999999px';
  document.body.appendChild(textArea);
  textArea.focus();
  textArea.select();

  try {
    document.execCommand('copy');
  } catch (err) {
    console.error('复制失败:', err);
  }

  document.body.removeChild(textArea);
}

// 显示提示
function showToast(message) {
  toast.textContent = message;
  toast.style.display = 'block';

  setTimeout(() => {
    toast.style.display = 'none';
  }, 3000);
}

// 重置上传
function resetUpload() {
  currentUUID = null;
  currentData = null;
  fileInput.value = '';
  uploadSection.style.display = 'block';
  errorSection.style.display = 'none';
  progressSection.style.display = 'none';
  resultSection.style.display = 'none';
}

// HTML 转义
function escapeHtml(text) {
  const div = document.createElement('div');
  div.textContent = text;
  return div.innerHTML;
}

// 转义单引号用于 HTML 属性
function escapeSingleQuote(text) {
  return text.replace(/'/g, "\\'");
}
