export type ThemeType = 'dark' | 'light';
let themeFrame = 0;

// 检测系统主题
export const getSystemTheme = (): ThemeType => {
  if (typeof window !== 'undefined' && window.matchMedia) {
    return window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
  }
  return 'light';
};

// 应用主题
export const applyTheme = (theme: ThemeType) => {
  const root = document.documentElement;
  if (import.meta.env.VITE_PRIVATE_MUSIC) {
    root.classList.add('tingyu-site');
    cancelAnimationFrame(themeFrame);
    root.classList.add('tingyu-theme-changing');
    root.style.colorScheme = theme;
  }
  // 使用 Tailwind 的暗色主题类
  if (theme === 'dark') {
    document.documentElement.classList.add('dark');
  } else {
    document.documentElement.classList.remove('dark');
  }

  // 保存主题到本地存储
  localStorage.setItem('theme', theme);
  if (import.meta.env.VITE_PRIVATE_MUSIC) {
    // Vue and teleported Naive UI layers commit in the same rendering cycle.
    // Keep transitions disabled through the first painted frame.
    themeFrame = requestAnimationFrame(() => {
      themeFrame = requestAnimationFrame(() => root.classList.remove('tingyu-theme-changing'));
    });
  }
};

// 获取当前主题
export const getCurrentTheme = (): ThemeType => {
  return (localStorage.getItem('theme') as ThemeType) || 'light';
};

// 监听系统主题变化
export const watchSystemTheme = (callback: (theme: ThemeType) => void) => {
  if (typeof window !== 'undefined' && window.matchMedia) {
    const mediaQuery = window.matchMedia('(prefers-color-scheme: dark)');
    const handler = (e: MediaQueryListEvent) => {
      callback(e.matches ? 'dark' : 'light');
    };

    mediaQuery.addEventListener('change', handler);

    // 返回清理函数
    return () => {
      mediaQuery.removeEventListener('change', handler);
    };
  }
  return () => {};
};
