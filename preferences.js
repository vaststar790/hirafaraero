// Runs before the stylesheet to prevent a flash of the wrong theme.
// 主题策略见 theme-policy.js（2026-11-20 起暂时锁定深色）；该文件缺失时按「仅深色」处理，
// 避免浅色/系统模式意外回归。?theme=light|system|dark 是保留的回退通道，始终有效。
(() => {
  const ALL = ['system', 'light', 'dark'];
  const policy = window.HIRAFAR_THEME_POLICY || {};
  const modes = Array.isArray(policy.modes) ? policy.modes.filter((mode) => ALL.includes(mode)) : [];
  const allowed = modes.length ? modes : ['dark'];
  const fallback = ALL.includes(policy.default) && allowed.includes(policy.default)
    ? policy.default
    : allowed[allowed.length - 1];
  // 锁定 = 界面只给一种模式（没有系统/浅色可切）。
  const locked = !(allowed.includes('system') || (allowed.includes('light') && allowed.includes('dark')));

  const query = new URLSearchParams(location.search);
  const read = (key) => { try { return localStorage.getItem(key); } catch { return null; } };
  const lang = query.get('lang') || read('hirafar-language') || 'zh';
  const requested = query.get('theme');
  const saved = read('hirafar-theme');
  const theme = ALL.includes(requested)
    ? requested
    : locked
      ? fallback
      : (ALL.includes(saved) && allowed.includes(saved) ? saved : fallback);

  const state = window.HIRAFAR = {
    language: lang === 'en' ? 'en' : 'zh',
    theme,
    themeLocked: locked,
    allowedThemes: allowed,
    systemDark: window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)'),
    reducedMotion: window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)'),
  };
  state.resolvedTheme = () => state.theme === 'system'
    ? (state.systemDark && state.systemDark.matches ? 'dark' : 'light')
    : state.theme;
  document.documentElement.dataset.theme = state.resolvedTheme();
  if (locked) document.documentElement.dataset.themeLocked = 'true';
  document.documentElement.lang = state.language === 'en' ? 'en' : 'zh-CN';
})();
