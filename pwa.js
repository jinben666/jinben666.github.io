'use strict';
// 注册离线缓存。支持时，页面第一次打开后即可离线使用、添加到主屏幕。
if ('serviceWorker' in navigator) {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('./sw.js').catch(() => {});
  });
}
