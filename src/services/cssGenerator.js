/**
 * 生成单个图标的 CSS 代码
 * @param {object} sprite - 图标对象 {name, x, y, width, height, filename}
 * @param {string} imageUrl - 图片 URL 或 Base64
 * @returns {string} CSS 代码
 */
function generateSpriteCSS(sprite, imageUrl) {
  // 生成短 ID 作为类名（8 位字母数字）
  const shortId = Math.random().toString(36).substring(2, 10);

  return `.${shortId} { /* 原文件名: ${sprite.filename} */
  background-image: url('${imageUrl}');
  background-position: -${sprite.x}px -${sprite.y}px;
  width: ${sprite.width}px;
  height: ${sprite.height}px;
}`;
}

/**
 * 生成所有图标的 CSS 代码
 * @param {array} sprites - 图标数组
 * @param {string} imageUrl - 图片 URL（雪碧图 URL）
 * @returns {string} 完整的 CSS 代码
 */
function generateAllCSS(sprites, imageUrl) {
  return sprites.map(sprite => generateSpriteCSS(sprite, imageUrl)).join('\n\n');
}

/**
 * 生成 Base64 模式的 CSS 代码
 * @param {array} sprites - 图标数组
 * @param {string} base64 - Base64 字符串
 * @returns {string} CSS 代码
 */
function generateBase64CSS(sprites, base64) {
  return sprites.map(sprite => {
    const css = generateSpriteCSS(sprite, base64);
    return css;
  }).join('\n\n');
}

module.exports = {
  generateSpriteCSS,
  generateAllCSS,
  generateBase64CSS
};
