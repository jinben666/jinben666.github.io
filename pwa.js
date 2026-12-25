'use strict';
// 让手机/浏览器的“返回”先走应用内的返回逻辑，而不是直接离开页面。
(function () {
  const armed = () => history.state && history.state.jikaoBack === 1;
  if (!armed()) {
    try {
      history.pushState({ jikaoBack: 1 }, '', location.href);
    } catch (err) {}
  }
  window.addEventListener('popstate', () => {
    if (typeof window.androidBack !== 'function') return;
    let handled = false;
    try {
      handled = window.androidBack();
    } catch (err) {
      return;
    }
    if (handled) {
      try {
        history.pushState({ jikaoBack: 1 }, '', location.href);
      } catch (err) {}
    }
  });
})();

// 注册离线缓存。支持时，页面第一次打开后即可离线使用、添加到主屏幕。
if ('serviceWorker' in navigator) {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('./sw.js').catch(() => {});
  });
}
