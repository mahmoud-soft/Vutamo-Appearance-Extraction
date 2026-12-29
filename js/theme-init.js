(function () {
  try {
    var isLight = window.matchMedia && window.matchMedia('(prefers-color-scheme: light)').matches;
    var icon = document.getElementById('dynamic-favicon');
    if (icon && isLight) {
      icon.href = 'assets/chrome/logo_new_tab_black.png';
    }

    // Pre-paint interface visibility, dimmer, blur, language & Quran size (prevents FOUC - v3.1.0)
    var rawSettings = localStorage.getItem('vutamo_appearance_settings');
    if (rawSettings) {
      var s = JSON.parse(rawSettings);
      if (s && typeof s === 'object') {
        var root = document.documentElement;
        if (s.showTopBar === false) root.classList.add('hide-topbar');
        if (s.showClock === false) root.classList.add('hide-clock');
        if (s.showDate === false) root.classList.add('hide-date');
        if (s.showWeather === false) root.classList.add('hide-weather');
        if (s.showSearch === false) root.classList.add('hide-search');
        if (s.showShortcuts === false) root.classList.add('hide-shortcuts');
        if (s.showQuranVerse === false) root.classList.add('hide-quran');
        if (s.showPrayerTimes === false) root.classList.add('hide-prayer');
        if (s.showGreeting === false) root.classList.add('hide-greeting');

        if (s.bgBlurEnabled && typeof s.bgBlurAmount === 'number') {
          root.style.setProperty('--bg-blur', s.bgBlurAmount + 'px');
        }
        if (typeof s.bgDimAmount === 'number' && s.bgDimAmount > 0) {
          root.style.setProperty('--bg-dim', String(Math.min(70, Math.max(0, s.bgDimAmount)) / 100));
        }
        if (s.quranFontSize === 'sm' || s.quranFontSize === 'lg') {
          root.classList.add('quran-size-' + s.quranFontSize);
        }
        if (s.clockStyle === 'analog') {
          root.classList.add('clock-analog');
        }
        var lang = s.language || 'en';
        root.lang = lang;
        root.dir = lang === 'ar' ? 'rtl' : 'ltr';
      }
    }

    // Pre-paint adaptive accent color extracted from active background (v3.2.0)
    var rawAccent = localStorage.getItem('vutamo_bg_accent');
    if (rawAccent) {
      var a = JSON.parse(rawAccent);
      if (a && Array.isArray(a.primary) && a.primary.length === 3) {
        document.documentElement.style.setProperty('--vutamo-accent-rgb', a.primary.join(', '));
      }
      if (a && Array.isArray(a.secondary) && a.secondary.length === 3) {
        document.documentElement.style.setProperty('--vutamo-accent-secondary-rgb', a.secondary.join(', '));
      }
    }
  } catch (e) { }
})();
