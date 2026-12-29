(function () {
  try {
    var isLight = window.matchMedia && window.matchMedia('(prefers-color-scheme: light)').matches;
    var icon = document.getElementById('dynamic-favicon');
    if (icon && isLight) {
      icon.href = 'assets/chrome/logo_new_tab_black.png';
    }

    // Pre-paint interface visibility classes (prevents FOUC on hidden elements - v3.0.0)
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
        if (s.showGreeting === false) root.classList.add('hide-greeting');
      }
    }
  } catch (e) { }
})();
