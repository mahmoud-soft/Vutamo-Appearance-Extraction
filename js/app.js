document.addEventListener('DOMContentLoaded', () => {
  // -------------------------------------------------------------
  // Dynamic Adaptive Favicon (White by default / dark mode, Black on light mode)
  // -------------------------------------------------------------
  function setupThemeFavicon() {
    const favicon = document.getElementById('dynamic-favicon');
    if (!favicon || !window.matchMedia) return;
    const lightQuery = window.matchMedia('(prefers-color-scheme: light)');
    const updateIcon = (e) => {
      favicon.href = e.matches ? 'assets/chrome/logo_new_tab_black.png' : 'assets/chrome/logo_new_tab_white.png';
    };
    updateIcon(lightQuery);
    if (lightQuery.addEventListener) {
      lightQuery.addEventListener('change', updateIcon);
    } else if (lightQuery.addListener) {
      lightQuery.addListener(updateIcon);
    }
  }
  setupThemeFavicon();

  // -------------------------------------------------------------
  // Vutamo Appearance Settings (v3.2.0)
  // -------------------------------------------------------------
  const STORAGE_KEY_VUTAMO_SETTINGS = 'vutamo_appearance_settings';
  const DB_NAME = 'vutamo_db';
  const DB_VERSION = 1;
  const STORE_BG = 'backgrounds';

  const vutamoSettings = {
    language: 'en',              // 'en' | 'ar' | 'es' | 'fr' | 'de' | 'zh' | 'ja'
    clockStyle: 'digital',       // 'digital' | 'analog'
    clockFormat: '12h',          // '12h' | '24h'
    showSeconds: false,          // true | false (digital clock)
    analogShowSeconds: true,     // true | false (analog seconds hand)
    clockDialStyle: 'numbers',   // 'numbers' | 'ticks' | 'cardinal' | 'none'
    dateCalendar: 'gregorian',   // 'gregorian' | 'hijri' | 'both'
    bgBlurEnabled: false,        // true | false
    bgBlurAmount: 8,             // 2 to 24 (px)
    bgDimAmount: 0,              // 0 to 70 (%)
    quranMode: 'tab',            // 'tab' | 'daily'
    quranFontSize: 'md',         // 'sm' | 'md' | 'lg'
    searchEngine: 'google',      // 'google' | 'youtube' | 'chatgpt' | 'perplexity' | 'bing' | 'duckduckgo'
    weatherUnit: 'C',            // 'C' | 'F'
    weatherLocationMode: 'auto', // 'auto' | 'manual'
    weatherManualCity: '',       // string
    prayerMethod: 4,             // Aladhan method ID (4 = Umm Al-Qura Makkah)
    prayerIqamaPreset: 'standard', // 'standard' | '10' | '15' | '20' | '25'
    prayerAdhanSound: true,      // true | false
    prayerPreIqamaEnabled: true, // true | false
    prayerPreIqamaMinutes: 5,    // 5 | 10 | 15
    prayerIqamaSound: true,      // true | false
    prayerIqamaVoice: true,      // true | false
    showTopBar: true,            // true | false
    showClock: true,             // true | false
    showDate: true,              // true | false
    showWeather: true,           // true | false
    showSearch: true,            // true | false
    showShortcuts: true,         // true | false
    showQuranVerse: true,        // true | false
    showPrayerTimes: true,       // true | false
    showGreeting: true,          // true | false
    bgType: 'default',           // 'default' | 'image' | 'custom_video'
    bgName: 'Default Live Motion'
  };

  try {
    const savedVutamoSettings = localStorage.getItem(STORAGE_KEY_VUTAMO_SETTINGS);
    if (savedVutamoSettings) {
      Object.assign(vutamoSettings, JSON.parse(savedVutamoSettings));
    }
  } catch (e) {
    console.error('Failed to load vutamo settings:', e);
  }

  function getDict() {
    const all = window.VUTAMO_I18N || {};
    return all[vutamoSettings.language] || all.en || {};
  }

  function t(key, vars) {
    const dict = getDict();
    const fallback = (window.VUTAMO_I18N && window.VUTAMO_I18N.en) || {};
    let str = dict[key] !== undefined ? dict[key] : (fallback[key] !== undefined ? fallback[key] : key);
    if (vars && typeof vars === 'object') {
      Object.keys(vars).forEach(k => {
        str = str.replace(new RegExp(`\\{${k}\\}`, 'g'), String(vars[k]));
      });
    }
    return str;
  }

  function saveVutamoSettings() {
    try {
      localStorage.setItem(STORAGE_KEY_VUTAMO_SETTINGS, JSON.stringify(vutamoSettings));
    } catch (e) {
      console.error('Failed to save vutamo settings:', e);
    }
  }

  // IndexedDB Storage Helpers for High-Resolution Wallpaper & Custom Video Blobs
  function openVutamoDB() {
    return new Promise((resolve, reject) => {
      try {
        const req = indexedDB.open(DB_NAME, DB_VERSION);
        req.onupgradeneeded = (e) => {
          const db = e.target.result;
          if (!db.objectStoreNames.contains(STORE_BG)) {
            db.createObjectStore(STORE_BG);
          }
        };
        req.onsuccess = () => resolve(req.result);
        req.onerror = () => reject(req.error);
      } catch (err) {
        reject(err);
      }
    });
  }

  async function saveBgToDB(key, data) {
    const db = await openVutamoDB();
    return new Promise((resolve, reject) => {
      const tx = db.transaction(STORE_BG, 'readwrite');
      const store = tx.objectStore(STORE_BG);
      store.put(data, key);
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
      tx.onabort = () => reject(tx.error || new Error('Failed to save background to database.'));
    });
  }

  async function getBgFromDB(key) {
    const db = await openVutamoDB();
    return new Promise((resolve, reject) => {
      const tx = db.transaction(STORE_BG, 'readonly');
      const store = tx.objectStore(STORE_BG);
      const req = store.get(key);
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => reject(req.error);
      tx.onabort = () => reject(tx.error || new Error('Failed to read background from database.'));
    });
  }

  async function clearBgFromDB(key) {
    try {
      const db = await openVutamoDB();
      return new Promise((resolve, reject) => {
        const tx = db.transaction(STORE_BG, 'readwrite');
        const store = tx.objectStore(STORE_BG);
        store.delete(key);
        tx.oncomplete = () => resolve();
        tx.onerror = () => reject(tx.error);
      });
    } catch (err) {
      console.warn('IndexedDB clear error:', err);
    }
  }

  // Floating Toast Notification Helper
  let toastTimer = null;
  function showToast(message, type = 'success', duration = 2800) {
    const toast = document.getElementById('vutamo-toast');
    const msgEl = document.getElementById('vutamo-toast-msg');
    const iconEl = document.getElementById('vutamo-toast-icon');
    if (!toast || !msgEl) return;

    msgEl.textContent = message;
    if (iconEl) {
      if (type === 'error') {
        iconEl.className = 'fa-solid fa-circle-exclamation error';
      } else if (type === 'prayer') {
        iconEl.className = 'fa-solid fa-mosque';
      } else {
        iconEl.className = 'fa-solid fa-circle-check';
      }
    }
    toast.classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => {
      toast.classList.remove('show');
    }, duration);
  }

  // Active custom video object URL tracker (revoked when replaced or reset)
  let activeCustomVideoUrl = null;
  const STORAGE_KEY_BG_ACCENT = 'vutamo_bg_accent';
  const DEFAULT_BG_ACCENT = {
    primary: [147, 206, 224],
    secondary: [186, 228, 238]
  };
  let videoAccentTimers = [];

  function clearVideoAccentTimers() {
    videoAccentTimers.forEach(id => clearTimeout(id));
    videoAccentTimers = [];
  }

  function rgbToHsl(r, g, b) {
    const rn = r / 255;
    const gn = g / 255;
    const bn = b / 255;
    const max = Math.max(rn, gn, bn);
    const min = Math.min(rn, gn, bn);
    const l = (max + min) / 2;
    let h = 0;
    let s = 0;
    if (max !== min) {
      const d = max - min;
      s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
      if (max === rn) h = ((gn - bn) / d + (gn < bn ? 6 : 0)) / 6;
      else if (max === gn) h = ((bn - rn) / d + 2) / 6;
      else h = ((rn - gn) / d + 4) / 6;
    }
    return [h * 360, s, l];
  }

  function hslToRgb(h, s, l) {
    const hn = (((h % 360) + 360) % 360) / 360;
    if (s === 0) {
      const v = Math.round(l * 255);
      return [v, v, v];
    }
    const q = l < 0.5 ? l * (1 + s) : l + s - l * s;
    const p = 2 * l - q;
    const hue2rgb = (t) => {
      let tn = t;
      if (tn < 0) tn += 1;
      if (tn > 1) tn -= 1;
      if (tn < 1 / 6) return p + (q - p) * 6 * tn;
      if (tn < 1 / 2) return q;
      if (tn < 2 / 3) return p + (q - p) * (2 / 3 - tn) * 6;
      return p;
    };
    return [
      Math.round(hue2rgb(hn + 1 / 3) * 255),
      Math.round(hue2rgb(hn) * 255),
      Math.round(hue2rgb(hn - 1 / 3) * 255)
    ];
  }

  function extractAccentFromImageData(data) {
    if (!data || data.length < 4) return null;
    const BUCKETS = 24;
    const weights = new Array(BUCKETS).fill(0);
    const sinSum = new Array(BUCKETS).fill(0);
    const cosSum = new Array(BUCKETS).fill(0);
    const satSum = new Array(BUCKETS).fill(0);
    let visiblePixels = 0;
    let totalPixels = 0;

    for (let i = 0; i < data.length; i += 4) {
      if (data[i + 3] < 128) continue;
      totalPixels++;
      const [h, s, l] = rgbToHsl(data[i], data[i + 1], data[i + 2]);
      if (l < 0.08) continue;
      visiblePixels++;
      if (l > 0.94) continue;

      const bucket = Math.floor((h / 360) * BUCKETS) % BUCKETS;
      const w = (0.22 + s * 1.65) * (1 - Math.abs(l - 0.54) * 0.85);
      const rad = (h * Math.PI) / 180;
      weights[bucket] += w;
      sinSum[bucket] += Math.sin(rad) * w;
      cosSum[bucket] += Math.cos(rad) * w;
      satSum[bucket] += s * w;
    }

    // Ignore all-black intro frames so video fade-ins don't overwrite the palette
    if (totalPixels === 0 || visiblePixels / totalPixels < 0.12) {
      return null;
    }

    let bestBucket = 0;
    let bestScore = -1;
    for (let b = 0; b < BUCKETS; b++) {
      const prev = (b + BUCKETS - 1) % BUCKETS;
      const next = (b + 1) % BUCKETS;
      const score = weights[b] + 0.45 * (weights[prev] + weights[next]);
      if (score > bestScore) {
        bestScore = score;
        bestBucket = b;
      }
    }

    if (bestScore <= 0) {
      return { primary: [207, 215, 222], secondary: [226, 232, 240] };
    }

    const prev = (bestBucket + BUCKETS - 1) % BUCKETS;
    const next = (bestBucket + 1) % BUCKETS;
    const groupW = weights[bestBucket] + weights[prev] + weights[next];
    const avgSin = (sinSum[bestBucket] + sinSum[prev] + sinSum[next]) / (groupW || 1);
    const avgCos = (cosSum[bestBucket] + cosSum[prev] + cosSum[next]) / (groupW || 1);
    const avgSat = (satSum[bestBucket] + satSum[prev] + satSum[next]) / (groupW || 1);

    // Grayscale / monochrome wallpaper -> clean luminous pearl-silver accent
    if (avgSat < 0.1) {
      return { primary: [207, 215, 222], secondary: [226, 232, 240] };
    }

    const hue = ((Math.atan2(avgSin, avgCos) * 180) / Math.PI + 360) % 360;
    const primarySat = Math.min(0.68, Math.max(0.36, avgSat * 1.15));
    const secondarySat = Math.min(0.60, Math.max(0.30, primarySat * 0.88));
    const primary = hslToRgb(hue, primarySat, 0.76);
    const secondary = hslToRgb((hue + 24) % 360, secondarySat, 0.83);
    return { primary, secondary };
  }

  function applyAdaptiveAccent(primary, secondary, bgKey = '', persist = true) {
    if (!Array.isArray(primary) || primary.length !== 3) return;
    const sec = (Array.isArray(secondary) && secondary.length === 3) ? secondary : primary;
    const root = document.documentElement;
    root.style.setProperty('--vutamo-accent-rgb', primary.join(', '));
    root.style.setProperty('--vutamo-accent-secondary-rgb', sec.join(', '));
    if (persist) {
      try {
        localStorage.setItem(STORAGE_KEY_BG_ACCENT, JSON.stringify({
          primary,
          secondary: sec,
          bgKey
        }));
      } catch (_) { }
    }
  }

  function applyCachedBgAccentIfMatching(bgKey) {
    try {
      const raw = localStorage.getItem(STORAGE_KEY_BG_ACCENT);
      if (!raw) return false;
      const parsed = JSON.parse(raw);
      if (parsed && parsed.bgKey === bgKey && Array.isArray(parsed.primary) && parsed.primary.length === 3) {
        applyAdaptiveAccent(parsed.primary, parsed.secondary, bgKey, false);
        return true;
      }
    } catch (_) { }
    return false;
  }

  function extractAndApplyAccentFromMedia(mediaEl, bgKey) {
    try {
      if (!mediaEl) return false;
      const w = mediaEl.videoWidth || mediaEl.naturalWidth || mediaEl.width || 0;
      const h = mediaEl.videoHeight || mediaEl.naturalHeight || mediaEl.height || 0;
      if (w === 0 || h === 0) return false;

      const canvas = document.createElement('canvas');
      canvas.width = 32;
      canvas.height = 18;
      const ctx = canvas.getContext && canvas.getContext('2d', { willReadFrequently: true });
      if (!ctx || typeof ctx.drawImage !== 'function' || typeof ctx.getImageData !== 'function') return false;

      ctx.drawImage(mediaEl, 0, 0, 32, 18);
      const imageData = ctx.getImageData(0, 0, 32, 18);
      const accent = extractAccentFromImageData(imageData && imageData.data);
      if (!accent) return false;

      applyAdaptiveAccent(accent.primary, accent.secondary, bgKey, true);
      return true;
    } catch (_) {
      return false;
    }
  }

  function syncAccentFromImageSrc(src, bgKey) {
    if (!src) return;
    if (applyCachedBgAccentIfMatching(bgKey)) return;
    try {
      const probe = new Image();
      probe.onload = () => {
        extractAndApplyAccentFromMedia(probe, bgKey);
      };
      probe.src = src;
    } catch (_) { }
  }

  function scheduleVideoAccentExtraction(videoEl, bgKey) {
    clearVideoAccentTimers();
    if (!videoEl) return;
    const tryExtract = () => {
      if (videoEl.readyState >= 2) {
        return extractAndApplyAccentFromMedia(videoEl, bgKey);
      }
      return false;
    };

    if (tryExtract()) return;

    const onFrameReady = () => {
      if (tryExtract()) {
        clearVideoAccentTimers();
      }
    };
    videoEl.addEventListener('loadeddata', onFrameReady, { once: true });
    videoEl.addEventListener('canplay', onFrameReady, { once: true });

    // Backup delayed samples in case a custom video starts with a black fade-in frame
    videoAccentTimers.push(setTimeout(() => { tryExtract(); }, 500));
    videoAccentTimers.push(setTimeout(() => { tryExtract(); }, 1500));
  }

  function releaseCustomVideoUrl() {
    if (activeCustomVideoUrl) {
      URL.revokeObjectURL(activeCustomVideoUrl);
      activeCustomVideoUrl = null;
    }
  }

  function clearVideoElement(video) {
    if (!video) return;
    video.onerror = null;
    video.pause();
    video.classList.add('hidden');
    video.classList.remove('is-custom-video');
    video.removeAttribute('src');
    video.load();
    releaseCustomVideoUrl();
  }

  async function applyBackground() {
    const video = document.getElementById('bg-video');
    const img = document.getElementById('bg-image');
    const statusText = document.getElementById('bg-status-text');

    if (!video || !img) return;

    const bgType = vutamoSettings.bgType || 'default';

    if (bgType === 'default') {
      img.classList.remove('active');
      img.style.backgroundImage = '';

      video.onerror = null;
      video.classList.remove('hidden', 'is-custom-video');
      video.style.display = 'block';
      const defaultSrc = 'assets/videos/Background_1.mp4';
      if (video.getAttribute('src') !== defaultSrc) {
        video.src = defaultSrc;
      }
      releaseCustomVideoUrl();
      video.muted = true;
      video.loop = true;
      video.playsInline = true;
      video.play().catch(() => {});

      if (!applyCachedBgAccentIfMatching('default')) {
        applyAdaptiveAccent(DEFAULT_BG_ACCENT.primary, DEFAULT_BG_ACCENT.secondary, 'default', false);
      }
      scheduleVideoAccentExtraction(video, 'default');

      if (statusText) statusText.textContent = 'Default Live Motion';
    } else if (bgType === 'image') {
      clearVideoElement(video);
      clearVideoAccentTimers();
      let applied = false;
      const imgBgKey = `image:${vutamoSettings.bgName || 'custom'}`;

      const cached = localStorage.getItem('vutamo_bg_cached_image');
      if (cached) {
        img.style.backgroundImage = `url("${cached}")`;
        img.classList.add('active');
        applied = true;
        syncAccentFromImageSrc(cached, imgBgKey);
      }
      // Also verify/load high-resolution version from IndexedDB
      try {
        const stored = await getBgFromDB('custom_bg');
        if (stored && stored.type === 'image' && stored.data) {
          img.style.backgroundImage = `url("${stored.data}")`;
          img.classList.add('active');
          applied = true;
          syncAccentFromImageSrc(stored.data, imgBgKey);
        }
      } catch (e) {
        console.warn('Could not load custom image from IndexedDB:', e);
      }

      if (!applied) {
        await resetBackground(false);
        return;
      }
      if (statusText) statusText.textContent = vutamoSettings.bgName || 'Custom Image';
    } else if (bgType === 'custom_video') {
      img.classList.remove('active');
      img.style.backgroundImage = '';
      const vidBgKey = `video:${vutamoSettings.bgName || 'custom'}`;
      applyCachedBgAccentIfMatching(vidBgKey);
      try {
        const stored = await getBgFromDB('custom_bg');
        if (stored && stored.blob) {
          const previousUrl = activeCustomVideoUrl;
          activeCustomVideoUrl = URL.createObjectURL(stored.blob);

          video.onerror = async () => {
            if (vutamoSettings.bgType !== 'custom_video') return;
            video.onerror = null;
            console.warn('Saved custom video failed to play; restoring default background.');
            await resetBackground(false);
            showToast('Saved video could not be played. Restored default background.', 'error');
          };

          video.classList.remove('hidden');
          video.classList.add('is-custom-video');
          video.style.display = 'block';
          video.muted = true;
          video.loop = true;
          video.playsInline = true;
          video.src = activeCustomVideoUrl;
          if (previousUrl && previousUrl !== activeCustomVideoUrl) {
            URL.revokeObjectURL(previousUrl);
          }
          video.play().catch(() => {});
          scheduleVideoAccentExtraction(video, vidBgKey);
        } else {
          await resetBackground(false);
          return;
        }
      } catch (e) {
        console.warn('Could not load custom video from IndexedDB:', e);
        await resetBackground(false);
        return;
      }
      if (statusText) statusText.textContent = vutamoSettings.bgName || 'Custom Video';
    } else {
      await resetBackground(false);
    }
  }

  async function resetBackground(notify = true) {
    releaseCustomVideoUrl();
    clearVideoAccentTimers();
    const video = document.getElementById('bg-video');
    if (video) {
      video.onerror = null;
    }

    try {
      localStorage.removeItem('vutamo_bg_type');
      localStorage.removeItem('vutamo_bg_cached_image');
      localStorage.removeItem(STORAGE_KEY_BG_ACCENT);
      await clearBgFromDB('custom_bg');
    } catch (e) {
      console.warn('Error clearing background storage:', e);
    }

    applyAdaptiveAccent(DEFAULT_BG_ACCENT.primary, DEFAULT_BG_ACCENT.secondary, 'default', false);
    vutamoSettings.bgType = 'default';
    vutamoSettings.bgName = 'Default Live Motion';
    saveVutamoSettings();

    await applyBackground();
    syncSettingsUI();

    if (notify) {
      showToast(t('toastBgRestored'));
    }
  }

  function applyBgBlur() {
    const blur = vutamoSettings.bgBlurEnabled ? `${vutamoSettings.bgBlurAmount}px` : '0px';
    document.documentElement.style.setProperty('--bg-blur', blur);
  }

  function applyBgDim() {
    const dim = Math.min(70, Math.max(0, Number(vutamoSettings.bgDimAmount) || 0));
    document.documentElement.style.setProperty('--bg-dim', String(dim / 100));
  }

  function applyQuranFontSize() {
    const root = document.documentElement;
    root.classList.remove('quran-size-sm', 'quran-size-lg');
    if (vutamoSettings.quranFontSize === 'sm') root.classList.add('quran-size-sm');
    if (vutamoSettings.quranFontSize === 'lg') root.classList.add('quran-size-lg');
  }

  const VISIBILITY_ELEMENTS = [
    { key: 'showTopBar', hideClass: 'hide-topbar', toggleId: 'toggle-top-bar' },
    { key: 'showClock', hideClass: 'hide-clock', toggleId: 'toggle-clock' },
    { key: 'showDate', hideClass: 'hide-date', toggleId: 'toggle-date' },
    { key: 'showWeather', hideClass: 'hide-weather', toggleId: 'toggle-weather' },
    { key: 'showSearch', hideClass: 'hide-search', toggleId: 'toggle-search-bar' },
    { key: 'showShortcuts', hideClass: 'hide-shortcuts', toggleId: 'toggle-shortcuts-section' },
    { key: 'showQuranVerse', hideClass: 'hide-quran', toggleId: 'toggle-quran-verse' },
    { key: 'showPrayerTimes', hideClass: 'hide-prayer', toggleId: 'toggle-prayer-times' },
    { key: 'showGreeting', hideClass: 'hide-greeting', toggleId: 'toggle-greeting' }
  ];

  function applyInterfaceVisibility(cleanupOpenUI = false) {
    const root = document.documentElement;
    VISIBILITY_ELEMENTS.forEach(({ key, hideClass }) => {
      root.classList.toggle(hideClass, vutamoSettings[key] === false);
    });

    const sec = document.getElementById('shortcuts-section');
    if (sec) {
      sec.classList.toggle('hidden', vutamoSettings.showShortcuts === false);
    }

    if (cleanupOpenUI && vutamoSettings.showTopBar === false) {
      const mApps = document.getElementById('google-apps-menu');
      const bApps = document.getElementById('btn-google-apps');
      const cAcc = document.getElementById('google-account-card');
      const bAcc = document.getElementById('btn-google-account');
      if (mApps) mApps.classList.remove('open');
      if (bApps) bApps.classList.remove('active');
      if (cAcc) cAcc.classList.remove('open');
      if (bAcc) bAcc.classList.remove('active');
      if (isEditMode) {
        setEditMode(false);
      }
    }

    if (cleanupOpenUI && vutamoSettings.showSearch === false) {
      clearSuggestions();
      const eMenu = document.getElementById('engine-menu');
      const eBtn = document.getElementById('btn-engine-switcher');
      if (eMenu) eMenu.classList.remove('open');
      if (eBtn) eBtn.classList.remove('active');
    }

    if (cleanupOpenUI && vutamoSettings.showPrayerTimes === false) {
      const pPanel = document.getElementById('prayer-panel');
      const pBtn = document.getElementById('btn-prayer-dock');
      if (pPanel) pPanel.classList.remove('open');
      if (pBtn) pBtn.classList.remove('active');
    }
  }

  applyBackground();
  applyBgBlur();
  applyBgDim();
  applyQuranFontSize();
  applyInterfaceVisibility(false);

  // -------------------------------------------------------------
  // Clock (12-Hour or 24-Hour) & Gregorian / Hijri Date (v3.1.0)
  // -------------------------------------------------------------
  const clockDigits = document.getElementById('clock-digits');
  const clockSeconds = document.getElementById('clock-seconds');
  const clockPeriod = document.getElementById('clock-period');
  const clockTime = document.getElementById('clock-time');
  const clockDate = document.getElementById('clock-date');
  const clockDateHijri = document.getElementById('clock-date-hijri');
  const analogClockEl = document.getElementById('analog-clock');
  const analogDialNumbers = document.getElementById('analog-dial-numbers');
  const analogDialTicks = document.getElementById('analog-dial-ticks');
  const analogDialCardinal = document.getElementById('analog-dial-cardinal');
  const analogHandHour = document.getElementById('analog-hand-hour');
  const analogHandMinute = document.getElementById('analog-hand-minute');
  const analogHandSecond = document.getElementById('analog-hand-second');
  let analogRafId = null;

  function buildAnalogDialMarkings() {
    const SVG_NS = 'http://www.w3.org/2000/svg';
    const cx = 110;
    const cy = 110;

    if (analogDialNumbers && analogDialNumbers.childNodes && analogDialNumbers.childNodes.length === 0) {
      for (let n = 1; n <= 12; n++) {
        const angle = (n * 30 * Math.PI) / 180;
        const r = 79;
        const x = cx + r * Math.sin(angle);
        const y = cy - r * Math.cos(angle);
        const text = document.createElementNS ? document.createElementNS(SVG_NS, 'text') : document.createElement('text');
        text.setAttribute('x', x.toFixed(2));
        text.setAttribute('y', y.toFixed(2));
        text.setAttribute('class', n % 3 === 0 ? 'analog-dial-number is-cardinal' : 'analog-dial-number');
        text.textContent = String(n);
        analogDialNumbers.appendChild(text);
      }
    }

    if (analogDialTicks && analogDialTicks.childNodes && analogDialTicks.childNodes.length === 0) {
      for (let i = 0; i < 60; i++) {
        const angle = (i * 6 * Math.PI) / 180;
        const isHour = i % 5 === 0;
        const isCardinal = i % 15 === 0;
        const rOuter = 96;
        const rInner = isCardinal ? 81 : (isHour ? 84 : 91);
        const x1 = cx + rInner * Math.sin(angle);
        const y1 = cy - rInner * Math.cos(angle);
        const x2 = cx + rOuter * Math.sin(angle);
        const y2 = cy - rOuter * Math.cos(angle);
        const line = document.createElementNS ? document.createElementNS(SVG_NS, 'line') : document.createElement('line');
        line.setAttribute('x1', x1.toFixed(2));
        line.setAttribute('y1', y1.toFixed(2));
        line.setAttribute('x2', x2.toFixed(2));
        line.setAttribute('y2', y2.toFixed(2));
        line.setAttribute('class', isHour ? (isCardinal ? 'analog-tick-hour is-cardinal' : 'analog-tick-hour') : 'analog-tick-minute');
        analogDialTicks.appendChild(line);
      }
    }

    if (analogDialCardinal && analogDialCardinal.childNodes && analogDialCardinal.childNodes.length === 0) {
      [0, 90, 180, 270].forEach(deg => {
        const angle = (deg * Math.PI) / 180;
        const rInner = 80;
        const rOuter = 96;
        const x1 = cx + rInner * Math.sin(angle);
        const y1 = cy - rInner * Math.cos(angle);
        const x2 = cx + rOuter * Math.sin(angle);
        const y2 = cy - rOuter * Math.cos(angle);
        const line = document.createElementNS ? document.createElementNS(SVG_NS, 'line') : document.createElement('line');
        line.setAttribute('x1', x1.toFixed(2));
        line.setAttribute('y1', y1.toFixed(2));
        line.setAttribute('x2', x2.toFixed(2));
        line.setAttribute('y2', y2.toFixed(2));
        line.setAttribute('class', 'analog-tick-cardinal');
        analogDialCardinal.appendChild(line);
      });
    }
  }

  function updateAnalogHands(now = new Date()) {
    const ms = now.getMilliseconds();
    const sec = now.getSeconds() + ms / 1000;
    const min = now.getMinutes() + sec / 60;
    const hr = (now.getHours() % 12) + min / 60;

    if (analogHandHour) {
      analogHandHour.setAttribute('transform', `rotate(${(hr * 30).toFixed(2)} 110 110)`);
    }
    if (analogHandMinute) {
      analogHandMinute.setAttribute('transform', `rotate(${(min * 6).toFixed(2)} 110 110)`);
    }
    if (analogHandSecond && vutamoSettings.analogShowSeconds !== false) {
      analogHandSecond.setAttribute('transform', `rotate(${(sec * 6).toFixed(2)} 110 110)`);
    }
  }

  function stopAnalogAnimation() {
    if (analogRafId !== null && typeof cancelAnimationFrame === 'function') {
      cancelAnimationFrame(analogRafId);
    }
    analogRafId = null;
  }

  function startAnalogAnimationIfNeeded() {
    stopAnalogAnimation();
    const isAnalog = vutamoSettings.clockStyle === 'analog';
    const wantsSweep = isAnalog && vutamoSettings.analogShowSeconds !== false && vutamoSettings.showClock !== false;
    if (!wantsSweep || typeof requestAnimationFrame !== 'function' || document.hidden) return;

    function tick() {
      updateAnalogHands(new Date());
      analogRafId = requestAnimationFrame(tick);
    }
    analogRafId = requestAnimationFrame(tick);
  }

  function applyClockStyleUI() {
    const isAnalog = vutamoSettings.clockStyle === 'analog';
    document.documentElement.classList.toggle('clock-analog', isAnalog);
    if (analogClockEl) {
      analogClockEl.classList.remove('dial-numbers', 'dial-ticks', 'dial-cardinal', 'dial-none');
      const dial = ['numbers', 'ticks', 'cardinal', 'none'].includes(vutamoSettings.clockDialStyle)
        ? vutamoSettings.clockDialStyle
        : 'numbers';
      analogClockEl.classList.add(`dial-${dial}`);
      analogClockEl.classList.toggle('no-seconds', vutamoSettings.analogShowSeconds === false);
    }
    if (isAnalog) {
      updateAnalogHands(new Date());
    }
    startAnalogAnimationIfNeeded();
  }

  buildAnalogDialMarkings();
  applyClockStyleUI();

  if (typeof document.addEventListener === 'function') {
    document.addEventListener('visibilitychange', () => {
      if (document.hidden) {
        stopAnalogAnimation();
      } else {
        updateClock();
        startAnalogAnimationIfNeeded();
      }
    });
  }

  function formatGregorianDate(now, locale) {
    try {
      if (locale === 'en-US') {
        const weekday = now.toLocaleDateString('en-US', { weekday: 'long' });
        return `${weekday}, ${now.getDate()}/${now.getMonth() + 1}/${now.getFullYear()}`;
      }
      return new Intl.DateTimeFormat(locale, {
        weekday: 'long',
        year: 'numeric',
        month: 'long',
        day: 'numeric'
      }).format(now);
    } catch (_) {
      return `${now.getDate()}/${now.getMonth() + 1}/${now.getFullYear()}`;
    }
  }

  function formatHijriDate(now, locale) {
    const base = locale || 'en-US';
    const calendars = [`${base}-u-ca-islamic-umalqura`, `${base}-u-ca-islamic`, 'ar-SA-u-ca-islamic-umalqura'];
    for (const cal of calendars) {
      try {
        return new Intl.DateTimeFormat(cal, {
          weekday: 'long',
          day: 'numeric',
          month: 'long',
          year: 'numeric'
        }).format(now);
      } catch (_) { }
    }
    return '';
  }

  function updateClock() {
    const now = new Date();
    const locale = getDict().locale || 'en-US';

    if (clockDigits && clockPeriod) {
      const seconds = String(now.getSeconds()).padStart(2, '0');

      if (vutamoSettings.showSeconds) {
        if (clockTime) clockTime.classList.add('has-seconds');
        if (clockSeconds) {
          clockSeconds.textContent = `:${seconds}`;
          clockSeconds.style.display = 'inline-block';
        }
      } else {
        if (clockTime) clockTime.classList.remove('has-seconds');
        if (clockSeconds) {
          clockSeconds.style.display = 'none';
        }
      }

      if (vutamoSettings.clockFormat === '24h') {
        const hours = String(now.getHours()).padStart(2, '0');
        const minutes = String(now.getMinutes()).padStart(2, '0');
        clockDigits.textContent = `${hours}:${minutes}`;
        clockPeriod.style.display = 'none';
      } else {
        let hours = now.getHours();
        const period = hours >= 12 ? 'PM' : 'AM';
        hours = hours % 12;
        hours = hours ? hours : 12;

        const minutes = String(now.getMinutes()).padStart(2, '0');

        clockDigits.textContent = `${hours}:${minutes}`;
        clockPeriod.textContent = period;
        clockPeriod.style.display = '';
      }
    }

    if (vutamoSettings.clockStyle === 'analog') {
      updateAnalogHands(now);
    }

    const calMode = vutamoSettings.dateCalendar || 'gregorian';
    if (clockDate) {
      if (calMode === 'hijri') {
        clockDate.textContent = formatHijriDate(now, locale);
        clockDate.classList.remove('hidden');
      } else {
        clockDate.textContent = formatGregorianDate(now, locale);
        clockDate.classList.remove('hidden');
      }
    }
    if (clockDateHijri) {
      if (calMode === 'both') {
        clockDateHijri.textContent = formatHijriDate(now, locale);
        clockDateHijri.classList.remove('hidden');
      } else {
        clockDateHijri.textContent = '';
        clockDateHijri.classList.add('hidden');
      }
    }
  }

  updateClock();
  setInterval(updateClock, 1000);

  // Google Apps Menu
  const appsBtn = document.getElementById('btn-google-apps');
  const appsMenu = document.getElementById('google-apps-menu');
  const appsScrollable = document.querySelector('.apps-scrollable');
  const editFavoritesBtn = document.getElementById('btn-edit-favorites');
  const favoritesGrid = document.getElementById('favorites-grid');
  const allAppsGrid = document.getElementById('all-apps-grid');

  if (appsScrollable) {
    appsScrollable.addEventListener('scroll', () => {
      appsScrollable.classList.toggle('scrolled-top', appsScrollable.scrollTop > 4);
    });
  }

  // Google Account Card
  const accountBtn = document.getElementById('btn-google-account');
  const accountCard = document.getElementById('google-account-card');
  const closeAccountBtn = document.getElementById('btn-close-account');

  // -------------------------------------------------------------
  // Restore custom apps order from localStorage
  // -------------------------------------------------------------
  const STORAGE_KEY_FAVORITES = 'vutamo_favorites_order';
  const STORAGE_KEY_ALL_APPS = 'vutamo_all_apps_order';

  function restoreAppsOrder() {
    try {
      const savedFavorites = JSON.parse(localStorage.getItem(STORAGE_KEY_FAVORITES) || 'null');
      const savedAllApps = JSON.parse(localStorage.getItem(STORAGE_KEY_ALL_APPS) || 'null');

      if (!Array.isArray(savedFavorites) && !Array.isArray(savedAllApps)) {
        return;
      }

      const appMap = new Map();
      document.querySelectorAll('.app-item').forEach(item => {
        if (item.dataset.appId) {
          appMap.set(item.dataset.appId, item);
        }
      });

      if (Array.isArray(savedFavorites) && favoritesGrid) {
        savedFavorites.forEach(id => {
          const el = appMap.get(id);
          if (el) {
            favoritesGrid.appendChild(el);
            appMap.delete(id);
          }
        });
      }

      if (Array.isArray(savedAllApps) && allAppsGrid) {
        savedAllApps.forEach(id => {
          const el = appMap.get(id);
          if (el) {
            allAppsGrid.appendChild(el);
            appMap.delete(id);
          }
        });
      }

      // Append any new or remaining apps that weren't in saved order (e.g. Fonts, Flow)
      if (allAppsGrid) {
        appMap.forEach(el => {
          allAppsGrid.appendChild(el);
        });
      }
    } catch (e) {
      console.error('Failed to restore apps order:', e);
    }
  }

  function saveAppsOrder() {
    if (!favoritesGrid || !allAppsGrid) return;
    const favIds = Array.from(favoritesGrid.querySelectorAll('.app-item'))
      .map(el => el.dataset.appId)
      .filter(Boolean);
    const otherIds = Array.from(allAppsGrid.querySelectorAll('.app-item'))
      .map(el => el.dataset.appId)
      .filter(Boolean);

    try {
      localStorage.setItem(STORAGE_KEY_FAVORITES, JSON.stringify(favIds));
      localStorage.setItem(STORAGE_KEY_ALL_APPS, JSON.stringify(otherIds));
    } catch (e) {
      console.error('Failed to save apps order:', e);
    }
  }

  restoreAppsOrder();

  // -------------------------------------------------------------
  // Edit Mode & Drag-and-drop
  // -------------------------------------------------------------
  let isEditMode = false;
  let draggedItem = null;

  function setEditMode(active) {
    isEditMode = active;
    if (appsMenu) appsMenu.classList.toggle('edit-mode', isEditMode);
    if (editFavoritesBtn) {
      editFavoritesBtn.classList.toggle('active', isEditMode);
      if (isEditMode) {
        editFavoritesBtn.innerHTML = '<i class="fa-solid fa-check"></i>';
        editFavoritesBtn.title = 'Done';
        editFavoritesBtn.setAttribute('aria-label', 'Done editing');
      } else {
        editFavoritesBtn.innerHTML = '<i class="fa-solid fa-pen"></i>';
        editFavoritesBtn.title = 'Edit favorites';
        editFavoritesBtn.setAttribute('aria-label', 'Edit favorites');
        saveAppsOrder();
      }
    }

    document.querySelectorAll('.app-item').forEach(item => {
      item.setAttribute('draggable', isEditMode ? 'true' : 'false');
    });
  }

  if (editFavoritesBtn) {
    editFavoritesBtn.addEventListener('click', (e) => {
      e.stopPropagation();
      setEditMode(!isEditMode);
    });
  }

  function initDragAndDrop() {
    const allAppItems = document.querySelectorAll('.app-item');
    const grids = [favoritesGrid, allAppsGrid].filter(Boolean);

    // Touch drag-and-drop state (mobile phones & tablets)
    let touchDragItem = null;
    let touchGhost = null;
    let touchStartX = 0;
    let touchStartY = 0;
    let touchDragging = false;

    function cleanupTouchDrag() {
      if (touchGhost && touchGhost.parentNode) {
        touchGhost.parentNode.removeChild(touchGhost);
      }
      touchGhost = null;
      if (touchDragItem) {
        touchDragItem.classList.remove('dragging');
      }
      grids.forEach(g => g.classList.remove('drag-target'));
      if (touchDragging) {
        saveAppsOrder();
      }
      touchDragItem = null;
      touchDragging = false;
    }

    allAppItems.forEach(item => {
      item.addEventListener('dragstart', (e) => {
        if (!isEditMode) {
          e.preventDefault();
          return;
        }
        draggedItem = item;
        e.dataTransfer.effectAllowed = 'move';
        e.dataTransfer.setData('text/plain', item.dataset.appId || '');
        setTimeout(() => {
          if (draggedItem === item) {
            item.classList.add('dragging');
          }
        }, 0);
      });

      item.addEventListener('dragend', () => {
        if (draggedItem) {
          draggedItem.classList.remove('dragging');
          draggedItem = null;
        }
        grids.forEach(g => g.classList.remove('drag-target'));
        saveAppsOrder();
      });

      // Touch drag-and-drop support in Edit Mode
      item.addEventListener('touchstart', (e) => {
        if (!isEditMode || e.touches.length !== 1) return;
        const touch = e.touches[0];
        touchDragItem = item;
        touchStartX = touch.clientX;
        touchStartY = touch.clientY;
        touchDragging = false;
      }, { passive: true });

      item.addEventListener('touchmove', (e) => {
        if (!isEditMode || !touchDragItem || touchDragItem !== item || e.touches.length !== 1) return;
        const touch = e.touches[0];
        const dx = touch.clientX - touchStartX;
        const dy = touch.clientY - touchStartY;

        if (!touchDragging && Math.hypot(dx, dy) > 6) {
          touchDragging = true;
          touchDragItem.classList.add('dragging');
          const rect = touchDragItem.getBoundingClientRect();
          touchGhost = touchDragItem.cloneNode(true);
          touchGhost.classList.remove('dragging');
          touchGhost.classList.add('touch-drag-ghost');
          touchGhost.style.width = `${rect.width}px`;
          touchGhost.style.height = `${rect.height}px`;
          document.body.appendChild(touchGhost);
        }

        if (!touchDragging) return;
        e.preventDefault();

        if (touchGhost) {
          touchGhost.style.left = `${touch.clientX}px`;
          touchGhost.style.top = `${touch.clientY}px`;
        }

        // Auto-scroll apps container near top/bottom edges
        if (appsScrollable) {
          const scrollRect = appsScrollable.getBoundingClientRect();
          if (touch.clientY < scrollRect.top + 48) {
            appsScrollable.scrollTop -= 8;
          } else if (touch.clientY > scrollRect.bottom - 48) {
            appsScrollable.scrollTop += 8;
          }
        }

        const hitEl = document.elementFromPoint(touch.clientX, touch.clientY);
        const targetGrid = hitEl ? hitEl.closest('.apps-grid') : null;
        grids.forEach(g => g.classList.toggle('drag-target', g === targetGrid));

        if (!targetGrid) return;
        const targetItem = hitEl.closest('.app-item');
        if (targetItem && targetItem !== touchDragItem && targetItem.parentNode === targetGrid) {
          const rect = targetItem.getBoundingClientRect();
          const isAfter = (touch.clientY > rect.top + rect.height / 2) || (touch.clientX > rect.left + rect.width / 2);
          if (isAfter) {
            targetItem.after(touchDragItem);
          } else {
            targetItem.before(touchDragItem);
          }
        } else if (!targetItem) {
          targetGrid.appendChild(touchDragItem);
        }
      }, { passive: false });

      item.addEventListener('touchend', cleanupTouchDrag);
      item.addEventListener('touchcancel', cleanupTouchDrag);

      // Prevent navigating to the URL when in edit mode
      item.addEventListener('click', (e) => {
        if (isEditMode) {
          e.preventDefault();
          e.stopPropagation();
        }
      });
    });

    grids.forEach(grid => {
      grid.addEventListener('dragover', (e) => {
        if (!isEditMode || !draggedItem) return;
        e.preventDefault();
        e.dataTransfer.dropEffect = 'move';
        grid.classList.add('drag-target');

        const targetItem = e.target.closest('.app-item');
        if (targetItem && targetItem !== draggedItem && targetItem.parentNode === grid) {
          const rect = targetItem.getBoundingClientRect();
          const isAfter = (e.clientY > rect.top + rect.height / 2) || (e.clientX > rect.left + rect.width / 2);
          if (isAfter) {
            targetItem.after(draggedItem);
          } else {
            targetItem.before(draggedItem);
          }
        } else if (!targetItem && (e.target === grid || e.target.closest('.apps-grid') === grid)) {
          grid.appendChild(draggedItem);
        }
      });

      grid.addEventListener('dragleave', (e) => {
        if (!grid.contains(e.relatedTarget)) {
          grid.classList.remove('drag-target');
        }
      });

      grid.addEventListener('drop', (e) => {
        if (!isEditMode || !draggedItem) return;
        e.preventDefault();
        grid.classList.remove('drag-target');
        saveAppsOrder();
      });
    });
  }

  initDragAndDrop();

  // -------------------------------------------------------------
  // Google Apps Menu toggle & Account Card toggle
  // -------------------------------------------------------------
  if (appsBtn && appsMenu) {
    appsBtn.addEventListener('click', (e) => {
      e.stopPropagation();
      if (accountCard) accountCard.classList.remove('open');
      if (accountBtn) accountBtn.classList.remove('active');
      closePrayerPanel();
      const isOpen = appsMenu.classList.toggle('open');
      appsBtn.classList.toggle('active', isOpen);
      if (!isOpen && isEditMode) {
        setEditMode(false);
      }
    });
  }

  if (accountBtn && accountCard) {
    accountBtn.addEventListener('click', (e) => {
      e.stopPropagation();
      if (appsMenu) {
        appsMenu.classList.remove('open');
        if (isEditMode) setEditMode(false);
      }
      if (appsBtn) appsBtn.classList.remove('active');
      closePrayerPanel();
      const isOpen = accountCard.classList.toggle('open');
      accountBtn.classList.toggle('active', isOpen);
    });
  }

  if (closeAccountBtn && accountCard) {
    closeAccountBtn.addEventListener('click', (e) => {
      e.stopPropagation();
      accountCard.classList.remove('open');
      if (accountBtn) accountBtn.classList.remove('active');
      if (accountEditBox) accountEditBox.classList.add('hidden');
    });
  }

  // =========================================================================
  // User Profile: Custom Avatar Upload & Editable Email / Name (v1.1.0)
  // =========================================================================
  const STORAGE_KEY_AVATAR = 'vutamo_user_avatar';
  const STORAGE_KEY_NAME = 'vutamo_user_name';
  const STORAGE_KEY_EMAIL = 'vutamo_user_email';

  const avatarWrapper = document.getElementById('account-avatar-wrapper');
  const inputAvatarFile = document.getElementById('input-avatar-file');
  const googleAvatarCircle = document.getElementById('google-avatar-circle');
  const cardAvatarCircle = document.getElementById('account-card-avatar-circle');
  const accountNameEl = document.getElementById('account-name');
  const accountEmailEl = document.getElementById('account-email');
  const btnEditProfile = document.getElementById('btn-edit-profile');
  const accountEditBox = document.getElementById('account-edit-box');
  const inputProfileName = document.getElementById('input-profile-name');
  const inputProfileEmail = document.getElementById('input-profile-email');
  const btnCancelEditProfile = document.getElementById('btn-cancel-edit-profile');

  function renderUserAvatar(dataUrl, userName) {
    const initial = (userName || 'User').trim().charAt(0).toUpperCase() || 'U';
    if (dataUrl) {
      if (googleAvatarCircle) {
        googleAvatarCircle.textContent = '';
        googleAvatarCircle.style.backgroundImage = `url("${dataUrl}")`;
      }
      if (cardAvatarCircle) {
        cardAvatarCircle.textContent = '';
        cardAvatarCircle.style.backgroundImage = `url("${dataUrl}")`;
      }
    } else {
      if (googleAvatarCircle) {
        googleAvatarCircle.style.backgroundImage = 'none';
        googleAvatarCircle.textContent = initial;
      }
      if (cardAvatarCircle) {
        cardAvatarCircle.style.backgroundImage = 'none';
        cardAvatarCircle.textContent = initial;
      }
    }
  }

  function loadUserProfile() {
    const savedName = localStorage.getItem(STORAGE_KEY_NAME) || 'User';
    const savedEmail = localStorage.getItem(STORAGE_KEY_EMAIL) || 'user@user.com';
    const savedAvatar = localStorage.getItem(STORAGE_KEY_AVATAR) || '';

    if (accountNameEl) accountNameEl.textContent = savedName;
    if (accountEmailEl) accountEmailEl.textContent = savedEmail;
    renderUserAvatar(savedAvatar, savedName);
  }

  loadUserProfile();

  // Avatar Click -> Trigger File Input
  if (avatarWrapper && inputAvatarFile) {
    avatarWrapper.addEventListener('click', (e) => {
      e.stopPropagation();
      inputAvatarFile.click();
    });

    inputAvatarFile.addEventListener('change', (e) => {
      const file = e.target.files && e.target.files[0];
      if (!file) return;

      const reader = new FileReader();
      reader.onload = (event) => {
        const rawData = event.target.result;
        const img = new Image();
        img.onload = () => {
          const canvas = document.createElement('canvas');
          const maxDim = 256;
          let w = img.width;
          let h = img.height;

          if (w > h) {
            if (w > maxDim) {
              h = Math.round((h * maxDim) / w);
              w = maxDim;
            }
          } else {
            if (h > maxDim) {
              w = Math.round((w * maxDim) / h);
              h = maxDim;
            }
          }

          canvas.width = w;
          canvas.height = h;
          const ctx = canvas.getContext('2d');
          ctx.drawImage(img, 0, 0, w, h);
          const compressed = canvas.toDataURL('image/jpeg', 0.88);

          try {
            localStorage.setItem(STORAGE_KEY_AVATAR, compressed);
            const currentName = localStorage.getItem(STORAGE_KEY_NAME) || 'User';
            renderUserAvatar(compressed, currentName);
          } catch (err) {
            console.warn('Could not save avatar:', err);
          }
        };
        img.src = rawData;
      };
      reader.readAsDataURL(file);
      inputAvatarFile.value = '';
    });
  }

  // Toggle Profile Edit Form
  if (btnEditProfile && accountEditBox) {
    btnEditProfile.addEventListener('click', (e) => {
      e.stopPropagation();
      const isHidden = accountEditBox.classList.contains('hidden');
      if (isHidden) {
        if (inputProfileName) inputProfileName.value = (accountNameEl ? accountNameEl.textContent : '').trim();
        if (inputProfileEmail) inputProfileEmail.value = (accountEmailEl ? accountEmailEl.textContent : '').trim();
        accountEditBox.classList.remove('hidden');
        if (inputProfileName) inputProfileName.focus();
      } else {
        accountEditBox.classList.add('hidden');
      }
    });
  }

  if (btnCancelEditProfile && accountEditBox) {
    btnCancelEditProfile.addEventListener('click', (e) => {
      e.stopPropagation();
      accountEditBox.classList.add('hidden');
    });
  }

  if (accountEditBox) {
    accountEditBox.addEventListener('submit', (e) => {
      e.preventDefault();
      const newName = (inputProfileName ? inputProfileName.value : '').trim() || 'User';
      const newEmail = (inputProfileEmail ? inputProfileEmail.value : '').trim() || 'user@user.com';

      localStorage.setItem(STORAGE_KEY_NAME, newName);
      localStorage.setItem(STORAGE_KEY_EMAIL, newEmail);

      if (accountNameEl) accountNameEl.textContent = newName;
      if (accountEmailEl) accountEmailEl.textContent = newEmail;

      const currentAvatar = localStorage.getItem(STORAGE_KEY_AVATAR) || '';
      renderUserAvatar(currentAvatar, newName);

      accountEditBox.classList.add('hidden');
    });
  }

  // Click outside to close open menus
  document.addEventListener('click', (e) => {
    if (appsMenu && !appsMenu.contains(e.target) && e.target !== appsBtn && !appsBtn.contains(e.target)) {
      appsMenu.classList.remove('open');
      if (appsBtn) appsBtn.classList.remove('active');
      if (isEditMode) setEditMode(false);
    }
    if (accountCard && !accountCard.contains(e.target) && e.target !== accountBtn && !accountBtn.contains(e.target)) {
      accountCard.classList.remove('open');
      if (accountBtn) accountBtn.classList.remove('active');
    }
    const eMenu = document.getElementById('engine-menu');
    const eBtn = document.getElementById('btn-engine-switcher');
    if (eMenu && !eMenu.contains(e.target) && e.target !== eBtn && !eBtn?.contains(e.target)) {
      eMenu.classList.remove('open');
      if (eBtn) eBtn.classList.remove('active');
    }
    const sDrawer = document.getElementById('settings-drawer');
    const sBtn = document.getElementById('btn-settings');
    if (sDrawer && !sDrawer.contains(e.target) && e.target !== sBtn && !sBtn?.contains(e.target)) {
      if (typeof closeSettingsDrawer === 'function') closeSettingsDrawer();
    }
    const pDock = document.getElementById('prayer-dock');
    if (pDock && !pDock.contains(e.target)) {
      closePrayerPanel();
    }
  });

  // ESC key closes any open dropdown or modal
  window.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') {
      if (appsMenu) {
        appsMenu.classList.remove('open');
        if (isEditMode) setEditMode(false);
      }
      if (appsBtn) appsBtn.classList.remove('active');
      if (accountCard) accountCard.classList.remove('open');
      if (accountBtn) accountBtn.classList.remove('active');
      const eMenu = document.getElementById('engine-menu');
      const eBtn = document.getElementById('btn-engine-switcher');
      if (eMenu) eMenu.classList.remove('open');
      if (eBtn) eBtn.classList.remove('active');
      const modal = document.getElementById('shortcut-modal-overlay');
      if (modal) modal.classList.remove('open');
      closePrayerPanel();
      if (typeof closeSettingsDrawer === 'function') closeSettingsDrawer();
    }
  });

  // -------------------------------------------------------------
  // Search Bar & Quick Search Engine Switcher (v3.1.0)
  // -------------------------------------------------------------
  const SEARCH_ENGINES = {
    google: { name: 'Google', icon: 'fa-brands fa-google', url: q => `https://www.google.com/search?q=${encodeURIComponent(q)}` },
    youtube: { name: 'YouTube', icon: 'fa-brands fa-youtube', url: q => `https://www.youtube.com/results?search_query=${encodeURIComponent(q)}` },
    chatgpt: { name: 'ChatGPT', icon: 'fa-solid fa-wand-magic-sparkles', url: q => `https://chatgpt.com/?q=${encodeURIComponent(q)}` },
    perplexity: { name: 'Perplexity', icon: 'fa-solid fa-compass', url: q => `https://www.perplexity.ai/search?q=${encodeURIComponent(q)}` },
    bing: { name: 'Bing', icon: 'fa-brands fa-microsoft', url: q => `https://www.bing.com/search?q=${encodeURIComponent(q)}` },
    duckduckgo: { name: 'DuckDuckGo', icon: 'fa-solid fa-shield-halved', url: q => `https://duckduckgo.com/?q=${encodeURIComponent(q)}` }
  };

  const searchForm = document.getElementById('search-form');
  const searchBar = document.getElementById('search-bar');
  const searchInput = document.getElementById('search-input');
  const lensBtn = document.getElementById('btn-lens-search');
  const suggestionsBox = document.getElementById('search-suggestions');
  const btnEngineSwitcher = document.getElementById('btn-engine-switcher');
  const engineActiveIcon = document.getElementById('engine-active-icon');
  const engineMenu = document.getElementById('engine-menu');
  const engineOptions = document.querySelectorAll('#engine-menu .engine-option');

  function getActiveEngine() {
    return SEARCH_ENGINES[vutamoSettings.searchEngine] || SEARCH_ENGINES.google;
  }

  function applySearchEngineUI() {
    const engineKey = SEARCH_ENGINES[vutamoSettings.searchEngine] ? vutamoSettings.searchEngine : 'google';
    const eng = SEARCH_ENGINES[engineKey];
    if (engineActiveIcon) {
      engineActiveIcon.innerHTML = `<i class="${eng.icon}"></i>`;
    }
    engineOptions.forEach(opt => {
      opt.classList.toggle('active', opt.dataset.engine === engineKey);
    });
    if (searchInput) {
      searchInput.placeholder = t('searchPlaceholder', { engine: eng.name });
    }
  }

  if (btnEngineSwitcher && engineMenu) {
    btnEngineSwitcher.addEventListener('click', (e) => {
      e.preventDefault();
      e.stopPropagation();
      clearSuggestions();
      const isOpen = engineMenu.classList.toggle('open');
      btnEngineSwitcher.classList.toggle('active', isOpen);
    });
  }

  engineOptions.forEach(opt => {
    opt.addEventListener('click', (e) => {
      e.preventDefault();
      e.stopPropagation();
      const key = opt.dataset.engine;
      if (key && SEARCH_ENGINES[key]) {
        vutamoSettings.searchEngine = key;
        saveVutamoSettings();
        applySearchEngineUI();
      }
      if (engineMenu) engineMenu.classList.remove('open');
      if (btnEngineSwitcher) btnEngineSwitcher.classList.remove('active');
      if (searchInput) searchInput.focus();
    });
  });

  applySearchEngineUI();

  if (searchBar && searchInput) {
    searchBar.addEventListener('click', (e) => {
      if (e.target.closest('button') || e.target.closest('.search-suggestions') || e.target.closest('.engine-menu')) return;
      searchInput.focus();
    });
  }

  // Handle Form Submit (Search Engine or Direct URL)
  if (searchForm && searchInput) {
    searchForm.addEventListener('submit', (e) => {
      e.preventDefault();
      const query = searchInput.value.trim();
      if (!query) return;

      clearSuggestions();

      // Check if user entered a direct URL
      const isUrl = /^(https?:\/\/)?([a-zA-Z0-9-]+\.)+[a-zA-Z]{2,}(\/.*)?$/.test(query);
      if (isUrl && !query.includes(' ')) {
        const dest = query.startsWith('http://') || query.startsWith('https://') ? query : `https://${query}`;
        window.location.href = dest;
        return;
      }

      window.location.href = getActiveEngine().url(query);
    });
  }

  // -------------------------------------------------------------
  // Google Live Search Suggestions (Autocomplete)
  // -------------------------------------------------------------
  let activeSuggestionIndex = -1;
  let currentSuggestions = [];
  let debounceTimer = null;

  async function fetchSuggestions(query) {
    if (!query) {
      clearSuggestions();
      return;
    }

    try {
      const url = `https://suggestqueries.google.com/complete/search?client=chrome&q=${encodeURIComponent(query)}`;
      const response = await fetch(url);
      if (!response.ok) return;
      const data = await response.json();
      if (Array.isArray(data) && Array.isArray(data[1])) {
        renderSuggestions(data[1].slice(0, 8), query);
      } else {
        clearSuggestions();
      }
    } catch (err) {
      console.warn('Suggestions fetch warning:', err);
    }
  }

  function renderSuggestions(suggestions, query) {
    currentSuggestions = suggestions;
    activeSuggestionIndex = -1;

    if (!suggestions.length || !suggestionsBox) {
      clearSuggestions();
      return;
    }

    suggestionsBox.innerHTML = '';
    suggestions.forEach((item, index) => {
      const div = document.createElement('div');
      div.className = 'suggestion-item';
      div.setAttribute('data-index', index);
      if (/[\u0600-\u06FF]/.test(item)) {
        div.classList.add('is-arabic');
      }

      const icon = document.createElement('span');
      icon.className = 'suggestion-icon';
      icon.innerHTML = `<svg viewBox="0 0 24 24" width="16" height="16" fill="currentColor">
        <path d="M15.5 14h-.79l-.28-.27A6.471 6.471 0 0 0 16 9.5 6.5 6.5 0 1 0 9.5 16c1.61 0 3.09-.59 4.23-1.57l.27.28v.79l5 4.99L20.49 19l-4.99-5zm-6 0C7.01 14 5 11.99 5 9.5S7.01 5 9.5 5 14 7.01 14 9.5 14z"/>
      </svg>`;

      const text = document.createElement('span');
      text.className = 'suggestion-text';
      text.textContent = item;

      div.appendChild(icon);
      div.appendChild(text);

      div.addEventListener('click', (e) => {
        e.stopPropagation();
        searchInput.value = item;
        searchForm.dispatchEvent(new Event('submit'));
      });

      suggestionsBox.appendChild(div);
    });

    suggestionsBox.classList.add('show');
  }

  function clearSuggestions() {
    currentSuggestions = [];
    activeSuggestionIndex = -1;
    if (suggestionsBox) {
      suggestionsBox.innerHTML = '';
      suggestionsBox.classList.remove('show');
    }
  }

  function updateSelectedSuggestion() {
    if (!suggestionsBox) return;
    const items = suggestionsBox.querySelectorAll('.suggestion-item');
    items.forEach((item, i) => {
      item.classList.toggle('selected', i === activeSuggestionIndex);
    });

    if (activeSuggestionIndex >= 0 && activeSuggestionIndex < currentSuggestions.length) {
      searchInput.value = currentSuggestions[activeSuggestionIndex];
      if (/[\u0600-\u06FF]/.test(searchInput.value)) {
        searchInput.classList.add('is-arabic');
        searchInput.setAttribute('dir', 'rtl');
      } else {
        searchInput.classList.remove('is-arabic');
        searchInput.setAttribute('dir', 'ltr');
      }
    }
  }

  if (searchInput) {
    searchInput.addEventListener('input', () => {
      clearTimeout(debounceTimer);
      const raw = searchInput.value;
      if (/[\u0600-\u06FF]/.test(raw)) {
        searchInput.classList.add('is-arabic');
        searchInput.setAttribute('dir', 'rtl');
      } else {
        searchInput.classList.remove('is-arabic');
        searchInput.setAttribute('dir', 'ltr');
      }

      const q = raw.trim();
      if (!q) {
        clearSuggestions();
        return;
      }
      debounceTimer = setTimeout(() => {
        fetchSuggestions(q);
      }, 160);
    });

    searchInput.addEventListener('keydown', (e) => {
      if (!suggestionsBox || !suggestionsBox.classList.contains('show')) return;

      if (e.key === 'ArrowDown') {
        e.preventDefault();
        activeSuggestionIndex = (activeSuggestionIndex + 1) % currentSuggestions.length;
        updateSelectedSuggestion();
      } else if (e.key === 'ArrowUp') {
        e.preventDefault();
        activeSuggestionIndex = (activeSuggestionIndex - 1 + currentSuggestions.length) % currentSuggestions.length;
        updateSelectedSuggestion();
      } else if (e.key === 'Escape') {
        clearSuggestions();
      }
    });
  }

  // Close suggestions when clicking outside
  document.addEventListener('click', (e) => {
    if (searchForm && !searchForm.contains(e.target)) {
      clearSuggestions();
    }
  });

  // -------------------------------------------------------------
  // Google Lens (Camera)
  // -------------------------------------------------------------
  if (lensBtn) {
    lensBtn.addEventListener('click', (e) => {
      e.preventDefault();
      e.stopPropagation();
      window.location.href = 'https://lens.google.com';
    });
  }

  // -------------------------------------------------------------
  // Shortcuts & Add Website Modal
  // -------------------------------------------------------------
  // -------------------------------------------------------------
  // Shortcuts Grid & Modal Management (Matching User Design)
  // -------------------------------------------------------------
  const STORAGE_KEY_SHORTCUTS = 'vutamo_user_shortcuts_v2';
  const defaultShortcuts = [
    { title: 'YouTube', url: 'https://www.youtube.com' },
    { title: 'Google', url: 'https://www.google.com' },
    { title: 'Pinterest', url: 'https://www.pinterest.com' },
    { title: 'Steam', url: 'https://store.steampowered.com' }
  ];

  let userShortcuts = [];
  try {
    const saved = localStorage.getItem(STORAGE_KEY_SHORTCUTS);
    if (saved) {
      userShortcuts = JSON.parse(saved);
    } else {
      userShortcuts = defaultShortcuts;
      localStorage.setItem(STORAGE_KEY_SHORTCUTS, JSON.stringify(defaultShortcuts));
    }
  } catch (e) {
    userShortcuts = defaultShortcuts;
  }

  let editingShortcutIndex = null;
  const shortcutsGrid = document.getElementById('shortcuts-grid');
  const shortcutModalOverlay = document.getElementById('shortcut-modal-overlay');
  const modalTitle = document.getElementById('modal-title');
  const shortcutNameInput = document.getElementById('shortcut-name-input');
  const shortcutUrlInput = document.getElementById('shortcut-url-input');
  const btnCancelShortcut = document.getElementById('btn-cancel-shortcut');
  const btnSaveShortcut = document.getElementById('btn-save-shortcut');

  function saveShortcuts() {
    try {
      localStorage.setItem(STORAGE_KEY_SHORTCUTS, JSON.stringify(userShortcuts));
    } catch (e) {
      console.error('Failed to save shortcuts:', e);
    }
  }

  function getShortcutLogo(url) {
    try {
      const parsed = new URL(url);
      const host = parsed.hostname.toLowerCase();
      if (host.includes('youtube.com')) {
        return 'assets/logos/youtube.png';
      }
      if (host === 'google.com' || host === 'www.google.com') {
        return 'assets/logos/search.png';
      }
      return `https://www.google.com/s2/favicons?sz=128&domain_url=${encodeURIComponent(url)}`;
    } catch (_) {
      return `https://www.google.com/s2/favicons?sz=128&domain_url=${encodeURIComponent(url)}`;
    }
  }

  let draggedShortcutIdx = null;

  function reorderShortcuts(fromIdx, toIdx) {
    if (fromIdx === null || toIdx === null || fromIdx === toIdx) return;
    if (fromIdx < 0 || toIdx < 0 || fromIdx >= userShortcuts.length || toIdx >= userShortcuts.length) return;
    const [moved] = userShortcuts.splice(fromIdx, 1);
    userShortcuts.splice(toIdx, 0, moved);
    saveShortcuts();
    renderShortcuts();
  }

  function renderShortcuts() {
    if (!shortcutsGrid) return;
    shortcutsGrid.innerHTML = '';

    userShortcuts.forEach((item, index) => {
      const card = document.createElement('div');
      card.className = 'shortcut-card';
      card.title = item.title;
      card.dataset.shortcutIndex = String(index);
      card.setAttribute('draggable', 'true');

      // 3-dots Menu Button
      const moreBtn = document.createElement('button');
      moreBtn.type = 'button';
      moreBtn.className = 'shortcut-more-btn';
      moreBtn.title = t('options');
      moreBtn.setAttribute('aria-label', t('options'));
      moreBtn.innerHTML = '<i class="fa-solid fa-ellipsis-vertical"></i>';

      // Dropdown menu (Edit & Delete)
      const dropdown = document.createElement('div');
      dropdown.className = 'shortcut-dropdown';
      dropdown.innerHTML = `
        <button type="button" class="shortcut-dropdown-btn shortcut-edit-btn">
          <i class="fa-regular fa-pen-to-square"></i>
          <span>${t('edit')}</span>
        </button>
        <button type="button" class="shortcut-dropdown-btn shortcut-delete-btn">
          <i class="fa-regular fa-trash-can"></i>
          <span>${t('delete')}</span>
        </button>
      `;

      const editActionBtn = dropdown.querySelector('.shortcut-edit-btn');
      editActionBtn.addEventListener('click', (e) => {
        e.preventDefault();
        e.stopPropagation();
        dropdown.classList.remove('open');
        openShortcutModal(index);
      });

      const deleteActionBtn = dropdown.querySelector('.shortcut-delete-btn');
      deleteActionBtn.addEventListener('click', (e) => {
        e.preventDefault();
        e.stopPropagation();
        userShortcuts.splice(index, 1);
        saveShortcuts();
        renderShortcuts();
      });

      moreBtn.addEventListener('click', (e) => {
        e.preventDefault();
        e.stopPropagation();
        document.querySelectorAll('.shortcut-dropdown.open').forEach(d => {
          if (d !== dropdown) d.classList.remove('open');
        });
        dropdown.classList.toggle('align-left', card.getBoundingClientRect().left < 115);
        dropdown.classList.toggle('open');
      });

      // Desktop Drag & Drop Reordering (v3.1.0)
      card.addEventListener('dragstart', (e) => {
        if (e.target.closest('.shortcut-more-btn') || e.target.closest('.shortcut-dropdown')) {
          e.preventDefault();
          return;
        }
        draggedShortcutIdx = index;
        e.dataTransfer.effectAllowed = 'move';
        e.dataTransfer.setData('text/plain', String(index));
        setTimeout(() => card.classList.add('dragging'), 0);
      });

      card.addEventListener('dragover', (e) => {
        if (draggedShortcutIdx === null || draggedShortcutIdx === index) return;
        e.preventDefault();
        e.dataTransfer.dropEffect = 'move';
        card.classList.add('drag-over');
      });

      card.addEventListener('dragleave', () => {
        card.classList.remove('drag-over');
      });

      card.addEventListener('drop', (e) => {
        if (draggedShortcutIdx === null) return;
        e.preventDefault();
        card.classList.remove('drag-over');
        const from = draggedShortcutIdx;
        draggedShortcutIdx = null;
        reorderShortcuts(from, index);
      });

      card.addEventListener('dragend', () => {
        draggedShortcutIdx = null;
        card.classList.remove('dragging');
        shortcutsGrid.querySelectorAll('.shortcut-card.drag-over').forEach(c => c.classList.remove('drag-over'));
      });

      // Mobile Touch Long-Press Drag Reordering (v3.1.0)
      let touchHoldTimer = null;
      let touchDragActive = false;
      let touchGhostEl = null;
      let touchTargetIdx = index;
      let startX = 0;
      let startY = 0;

      function cancelShortcutTouchDrag(commit) {
        if (touchHoldTimer) {
          clearTimeout(touchHoldTimer);
          touchHoldTimer = null;
        }
        if (touchGhostEl && touchGhostEl.parentNode) {
          touchGhostEl.parentNode.removeChild(touchGhostEl);
        }
        touchGhostEl = null;
        card.classList.remove('dragging');
        shortcutsGrid.querySelectorAll('.shortcut-card.drag-over').forEach(c => c.classList.remove('drag-over'));
        const wasActive = touchDragActive;
        const target = touchTargetIdx;
        touchDragActive = false;
        if (wasActive && commit && target !== index) {
          reorderShortcuts(index, target);
        }
      }

      card.addEventListener('touchstart', (e) => {
        if (e.touches.length !== 1 || e.target.closest('.shortcut-more-btn') || e.target.closest('.shortcut-dropdown')) return;
        const touch = e.touches[0];
        startX = touch.clientX;
        startY = touch.clientY;
        touchTargetIdx = index;
        touchHoldTimer = setTimeout(() => {
          touchDragActive = true;
          card.classList.add('dragging');
          const rect = card.getBoundingClientRect();
          touchGhostEl = card.cloneNode(true);
          touchGhostEl.classList.remove('dragging');
          touchGhostEl.classList.add('shortcut-touch-ghost');
          touchGhostEl.style.width = `${rect.width}px`;
          touchGhostEl.style.height = `${rect.height}px`;
          touchGhostEl.style.left = `${startX}px`;
          touchGhostEl.style.top = `${startY}px`;
          document.body.appendChild(touchGhostEl);
        }, 300);
      }, { passive: true });

      card.addEventListener('touchmove', (e) => {
        if (e.touches.length !== 1) return;
        const touch = e.touches[0];
        if (!touchDragActive) {
          if (touchHoldTimer && Math.hypot(touch.clientX - startX, touch.clientY - startY) > 8) {
            clearTimeout(touchHoldTimer);
            touchHoldTimer = null;
          }
          return;
        }
        e.preventDefault();
        if (touchGhostEl) {
          touchGhostEl.style.left = `${touch.clientX}px`;
          touchGhostEl.style.top = `${touch.clientY}px`;
        }
        const hit = document.elementFromPoint(touch.clientX, touch.clientY);
        const overCard = hit ? hit.closest('.shortcut-card') : null;
        shortcutsGrid.querySelectorAll('.shortcut-card.drag-over').forEach(c => c.classList.remove('drag-over'));
        if (overCard && overCard !== card && overCard.dataset.shortcutIndex !== undefined) {
          overCard.classList.add('drag-over');
          touchTargetIdx = parseInt(overCard.dataset.shortcutIndex, 10);
        }
      }, { passive: false });

      card.addEventListener('touchend', () => cancelShortcutTouchDrag(true));
      card.addEventListener('touchcancel', () => cancelShortcutTouchDrag(false));

      // Link (Card Content)
      const link = document.createElement('a');
      link.className = 'shortcut-card-link';
      link.href = item.url;
      link.target = '_self';
      link.setAttribute('draggable', 'false');

      // Logo
      const img = document.createElement('img');
      img.className = 'shortcut-logo-img';
      img.src = getShortcutLogo(item.url);
      img.alt = item.title;
      img.setAttribute('draggable', 'false');
      img.onerror = () => {
        img.style.display = 'none';
        const fallback = document.createElement('div');
        fallback.className = 'shortcut-card-fallback';
        fallback.textContent = (item.title || 'S').charAt(0).toUpperCase();
        link.insertBefore(fallback, link.firstChild);
      };

      // Title
      const title = document.createElement('span');
      title.className = 'shortcut-card-title';
      title.textContent = item.title;

      link.appendChild(img);
      link.appendChild(title);

      card.appendChild(moreBtn);
      card.appendChild(dropdown);
      card.appendChild(link);

      card.addEventListener('click', (e) => {
        if (touchDragActive) {
          e.preventDefault();
          return;
        }
        if (!e.target.closest('.shortcut-more-btn') && !e.target.closest('.shortcut-dropdown')) {
          window.location.href = item.url;
        }
      });

      shortcutsGrid.appendChild(card);
    });

    // Add website card (Exact square, no blur) - conditional based on settings
    if (vutamoSettings.showAddShortcut !== false) {
      const addCard = document.createElement('div');
      addCard.className = 'add-shortcut-card';
      addCard.title = t('addShortcut');
      addCard.setAttribute('role', 'button');
      addCard.setAttribute('tabindex', '0');
      addCard.innerHTML = `<span class="plus-icon"><i class="fa-solid fa-plus"></i></span>`;

      addCard.addEventListener('click', (e) => {
        e.stopPropagation();
        openShortcutModal(null);
      });

      addCard.addEventListener('keydown', (e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          openShortcutModal(null);
        }
      });

      shortcutsGrid.appendChild(addCard);
    }
  }

  // Close dropdown on outside click
  document.addEventListener('click', (e) => {
    if (!e.target.closest('.shortcut-card')) {
      document.querySelectorAll('.shortcut-dropdown.open').forEach(d => {
        d.classList.remove('open');
      });
    }
  });
  function checkArabicModalInput(inputEl) {
    if (!inputEl) return;
    if (/[\u0600-\u06FF]/.test(inputEl.value)) {
      inputEl.classList.add('is-arabic');
      inputEl.setAttribute('dir', 'rtl');
    } else {
      inputEl.classList.remove('is-arabic');
      inputEl.setAttribute('dir', 'ltr');
    }
  }

  function openShortcutModal(index = null) {
    if (!shortcutModalOverlay) return;
    editingShortcutIndex = index;
    if (index !== null && userShortcuts[index]) {
      if (modalTitle) modalTitle.textContent = t('editShortcut');
      if (shortcutNameInput) {
        shortcutNameInput.value = userShortcuts[index].title;
        checkArabicModalInput(shortcutNameInput);
      }
      if (shortcutUrlInput) shortcutUrlInput.value = userShortcuts[index].url;
    } else {
      if (modalTitle) modalTitle.textContent = t('addShortcut');
      if (shortcutNameInput) {
        shortcutNameInput.value = '';
        checkArabicModalInput(shortcutNameInput);
      }
      if (shortcutUrlInput) shortcutUrlInput.value = '';
    }

    shortcutModalOverlay.classList.add('open');
    setTimeout(() => {
      if (shortcutNameInput) shortcutNameInput.focus();
    }, 50);
  }

  function closeShortcutModal() {
    editingShortcutIndex = null;
    if (shortcutModalOverlay) {
      shortcutModalOverlay.classList.remove('open');
    }
  }

  function handleSaveShortcut() {
    const name = shortcutNameInput ? shortcutNameInput.value.trim() : '';
    let url = shortcutUrlInput ? shortcutUrlInput.value.trim() : '';

    if (!url) {
      if (shortcutUrlInput) shortcutUrlInput.focus();
      return;
    }

    if (!url.startsWith('http://') && !url.startsWith('https://')) {
      url = 'https://' + url;
    }

    let title = name;
    if (!title) {
      try {
        title = new URL(url).hostname.replace('www.', '');
      } catch (_) {
        title = url;
      }
    }

    if (editingShortcutIndex !== null && editingShortcutIndex >= 0 && editingShortcutIndex < userShortcuts.length) {
      userShortcuts[editingShortcutIndex] = { title, url };
    } else {
      userShortcuts.push({ title, url });
    }

    saveShortcuts();
    renderShortcuts();
    closeShortcutModal();
  }

  if (btnCancelShortcut) {
    btnCancelShortcut.addEventListener('click', (e) => {
      e.stopPropagation();
      closeShortcutModal();
    });
  }

  if (btnSaveShortcut) {
    btnSaveShortcut.addEventListener('click', (e) => {
      e.stopPropagation();
      handleSaveShortcut();
    });
  }

  if (shortcutModalOverlay) {
    shortcutModalOverlay.addEventListener('click', (e) => {
      if (e.target === shortcutModalOverlay) {
        closeShortcutModal();
      }
    });
  }

  if (shortcutNameInput) {
    shortcutNameInput.addEventListener('input', () => {
      checkArabicModalInput(shortcutNameInput);
    });
  }

  [shortcutNameInput, shortcutUrlInput].forEach(inp => {
    if (inp) {
      inp.addEventListener('keydown', (e) => {
        if (e.key === 'Enter') {
          e.preventDefault();
          handleSaveShortcut();
        } else if (e.key === 'Escape') {
          closeShortcutModal();
        }
      });
    }
  });

  renderShortcuts();

  // -------------------------------------------------------------
  // Rotating Verified Quranic Verses (Below Shortcuts - v3.0.0)
  // -------------------------------------------------------------
  const QURAN_VERSES = [
    { text: 'فَإِنَّ مَعَ الْعُسْرِ يُسْرًا', surah: 'سورة الشرح • ٥' },
    { text: 'إِنَّ مَعَ الْعُسْرِ يُسْرًا', surah: 'سورة الشرح • ٦' },
    { text: 'وَلَسَوْفَ يُعْطِيكَ رَبُّكَ فَتَرْضَىٰ', surah: 'سورة الضحى • ٥' },
    { text: 'وَلَلْآخِرَةُ خَيْرٌ لَكَ مِنَ الْأُولَىٰ', surah: 'سورة الضحى • ٤' },
    { text: 'مَا وَدَّعَكَ رَبُّكَ وَمَا قَلَىٰ', surah: 'سورة الضحى • ٣' },
    { text: 'هَلْ جَزَاءُ الْإِحْسَانِ إِلَّا الْإِحْسَانُ', surah: 'سورة الرحمن • ٦٠' },
    { text: 'فَاذْكُرُونِي أَذْكُرْكُمْ وَاشْكُرُوا لِي وَلَا تَكْفُرُونِ', surah: 'سورة البقرة • ١٥٢' },
    { text: 'وَأَنْ لَيْسَ لِلْإِنْسَانِ إِلَّا مَا سَعَىٰ', surah: 'سورة النجم • ٣٩' },
    { text: 'وَأَنَّ سَعْيَهُ سَوْفَ يُرَىٰ', surah: 'سورة النجم • ٤٠' },
    { text: 'وَتَوَكَّلْ عَلَى اللَّهِ ۚ وَكَفَىٰ بِاللَّهِ وَكِيلًا', surah: 'سورة الأحزاب • ٣' },
    { text: 'إِنَّا فَتَحْنَا لَكَ فَتْحًا مُبِينًا', surah: 'سورة الفتح • ١' },
    { text: 'وَفِي السَّمَاءِ رِزْقُكُمْ وَمَا تُوعَدُونَ', surah: 'سورة الذاريات • ٢٢' },
    { text: 'وَاذْكُرِ اسْمَ رَبِّكَ وَتَبَتَّلْ إِلَيْهِ تَبْتِيلًا', surah: 'سورة المزمل • ٨' },
    { text: 'وَلِرَبِّكَ فَاصْبِرْ', surah: 'سورة المدثر • ٧' },
    { text: 'فَإِذَا فَرَغْتَ فَانْصَبْ', surah: 'سورة الشرح • ٧' },
    { text: 'وَإِلَىٰ رَبِّكَ فَارْغَبْ', surah: 'سورة الشرح • ٨' },
    { text: 'قَالَ كَلَّا ۖ إِنَّ مَعِيَ رَبِّي سَيَهْدِينِ', surah: 'سورة الشعراء • ٦٢' },
    { text: 'إِنَّ اللَّهَ مَعَ الَّذِينَ اتَّقَوْا وَالَّذِينَ هُمْ مُحْسِنُونَ', surah: 'سورة النحل • ١٢٨' },
    { text: 'وَقُلْ رَبِّ اغْفِرْ وَارْحَمْ وَأَنْتَ خَيْرُ الرَّاحِمِينَ', surah: 'سورة المؤمنون • ١١٨' },
    { text: 'أَلَا إِنَّ أَوْلِيَاءَ اللَّهِ لَا خَوْفٌ عَلَيْهِمْ وَلَا هُمْ يَحْزَنُونَ', surah: 'سورة يونس • ٦٢' },
    { text: 'فَسَبِّحْ بِحَمْدِ رَبِّكَ وَاسْتَغْفِرْهُ ۚ إِنَّهُ كَانَ تَوَّابًا', surah: 'سورة النصر • ٣' },
    { text: 'اللَّهُ لَطِيفٌ بِعِبَادِهِ يَرْزُقُ مَنْ يَشَاءُ ۖ وَهُوَ الْقَوِيُّ الْعَزِيزُ', surah: 'سورة الشورى • ١٩' }
  ];

  const STORAGE_KEY_LAST_QURAN = 'vutamo_last_quran_idx';
  const quranVerseSection = document.getElementById('quran-verse-section');
  const quranVerseText = document.getElementById('quran-verse-text');
  const quranVerseSurah = document.getElementById('quran-verse-surah');
  let currentQuranIdx = -1;

  function getDailyQuranIndex() {
    const now = new Date();
    const daySeed = now.getFullYear() * 10000 + (now.getMonth() + 1) * 100 + now.getDate();
    return daySeed % QURAN_VERSES.length;
  }

  function pickNextQuranIndex(excludeIdx) {
    if (QURAN_VERSES.length <= 1) return 0;
    let idx = Math.floor(Math.random() * QURAN_VERSES.length);
    if (idx === excludeIdx) {
      idx = (idx + 1 + Math.floor(Math.random() * (QURAN_VERSES.length - 1))) % QURAN_VERSES.length;
    }
    return idx;
  }

  function renderQuranVerse(idx) {
    const verse = QURAN_VERSES[idx];
    if (!verse) return;
    currentQuranIdx = idx;
    if (quranVerseText) {
      quranVerseText.textContent = `\uFD3F ${verse.text} \uFD3E`;
    }
    if (quranVerseSurah) {
      quranVerseSurah.textContent = verse.surah;
    }
    try {
      localStorage.setItem(STORAGE_KEY_LAST_QURAN, String(idx));
    } catch (_) { }
  }

  function refreshQuranVerseForMode() {
    if (vutamoSettings.quranMode === 'daily') {
      renderQuranVerse(getDailyQuranIndex());
      return;
    }
    let lastIdx = -1;
    try {
      const saved = parseInt(localStorage.getItem(STORAGE_KEY_LAST_QURAN), 10);
      if (!Number.isNaN(saved)) lastIdx = saved;
    } catch (_) { }
    renderQuranVerse(pickNextQuranIndex(lastIdx));
  }

  function initQuranVerse() {
    if (!quranVerseText) return;
    refreshQuranVerseForMode();

    quranVerseText.addEventListener('click', () => {
      if (!quranVerseSection) {
        renderQuranVerse(pickNextQuranIndex(currentQuranIdx));
        return;
      }
      quranVerseSection.classList.add('fading');
      setTimeout(() => {
        renderQuranVerse(pickNextQuranIndex(currentQuranIdx));
        quranVerseSection.classList.remove('fading');
      }, 200);
    });
  }

  initQuranVerse();

  // -------------------------------------------------------------
  // Weather Display with °C/°F Unit & Auto/Manual City (v3.1.0)
  // -------------------------------------------------------------
  const weatherIconEl = document.getElementById('weather-icon');
  const weatherTempEl = document.getElementById('weather-temp');
  const weatherCityEl = document.getElementById('weather-city');
  const STORAGE_KEY_WEATHER = 'vutamo_weather_data';
  let latestWeatherData = null;

  const SUN_SVG = `<svg class="weather-sun-svg" viewBox="0 0 24 24" width="19" height="19" fill="none" stroke="#FFC107" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="4.5" fill="#FFC107"></circle><line x1="12" y1="1.5" x2="12" y2="4"></line><line x1="12" y1="20" x2="12" y2="22.5"></line><line x1="4.5" y1="4.5" x2="6.3" y2="6.3"></line><line x1="17.7" y1="17.7" x2="19.5" y2="19.5"></line><line x1="1.5" y1="12" x2="4" y2="12"></line><line x1="20" y1="12" x2="22.5" y2="12"></line><line x1="4.5" y1="19.5" x2="6.3" y2="17.7"></line><line x1="17.7" y1="6.3" x2="19.5" y2="4.5"></line></svg>`;

  const MOON_SVG = `<svg class="weather-moon-svg" viewBox="0 0 24 24" width="17" height="17" fill="#E2E8F0" stroke="#E2E8F0" stroke-width="1.2"><path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z"></path></svg>`;

  function getWeatherIconHtml(code, isDay) {
    if (code === 0 || code === 1) {
      return isDay ? SUN_SVG : MOON_SVG;
    }
    if (code >= 2 && code <= 3) {
      return isDay
        ? '<i class="fa-solid fa-cloud-sun weather-icon-partly"></i>'
        : '<i class="fa-solid fa-cloud weather-icon-cloud"></i>';
    }
    if (code === 45 || code === 48) {
      return '<i class="fa-solid fa-smog weather-icon-fog"></i>';
    }
    if ((code >= 51 && code <= 57) || (code >= 80 && code <= 82)) {
      return '<i class="fa-solid fa-cloud-rain weather-icon-rain"></i>';
    }
    if (code >= 61 && code <= 67) {
      return '<i class="fa-solid fa-cloud-showers-heavy weather-icon-rain"></i>';
    }
    if ((code >= 71 && code <= 77) || code === 85 || code === 86) {
      return '<i class="fa-regular fa-snowflake weather-icon-snow"></i>';
    }
    if (code >= 95) {
      return '<i class="fa-solid fa-cloud-bolt weather-icon-storm"></i>';
    }
    return isDay ? SUN_SVG : MOON_SVG;
  }

  function formatTemperature(tempC) {
    if (typeof tempC !== 'number' || Number.isNaN(tempC)) {
      return vutamoSettings.weatherUnit === 'F' ? '--°F' : '--°C';
    }
    if (vutamoSettings.weatherUnit === 'F') {
      return `${Math.round((tempC * 9) / 5 + 32)}°F`;
    }
    return `${Math.round(tempC)}°C`;
  }

  function renderWeatherUI(weather) {
    if (!weather) return;
    latestWeatherData = weather;
    if (weatherTempEl) weatherTempEl.textContent = formatTemperature(weather.temp);
    if (weatherCityEl) weatherCityEl.textContent = weather.city || '';
    if (weatherIconEl) weatherIconEl.innerHTML = getWeatherIconHtml(weather.code, weather.isDay);
  }

  async function fetchWeatherByCoords(lat, lon, city, mode, query) {
    syncPrayerWithLocation(lat, lon, city, mode || 'auto', query || '');
    const weatherRes = await fetch(`https://api.open-meteo.com/v1/forecast?latitude=${lat}&longitude=${lon}&current_weather=true`);
    if (!weatherRes.ok) return null;
    const weatherData = await weatherRes.json();
    if (!weatherData.current_weather) return null;

    const current = weatherData.current_weather;
    const weatherObj = {
      city,
      lat,
      lon,
      temp: current.temperature,
      code: current.weathercode,
      isDay: current.is_day === 1,
      mode: mode || 'auto',
      query: query || '',
      timestamp: Date.now()
    };
    localStorage.setItem(STORAGE_KEY_WEATHER, JSON.stringify(weatherObj));
    renderWeatherUI(weatherObj);
    return weatherObj;
  }

  async function fetchWeatherForCity(cityQuery, notify = false) {
    const trimmed = (cityQuery || '').trim();
    if (!trimmed) return false;
    try {
      const lang = vutamoSettings.language || 'en';
      const geoUrl = `https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(trimmed)}&count=1&language=${encodeURIComponent(lang)}&format=json`;
      const geoRes = await fetch(geoUrl);
      if (!geoRes.ok) {
        if (notify) showToast(t('weatherCityNotFound'), 'error');
        return false;
      }
      const geoData = await geoRes.json();
      const first = geoData && Array.isArray(geoData.results) ? geoData.results[0] : null;
      if (!first) {
        if (notify) showToast(t('weatherCityNotFound'), 'error');
        return false;
      }
      const displayCity = first.name || trimmed;
      const result = await fetchWeatherByCoords(first.latitude, first.longitude, displayCity, 'manual', trimmed);
      if (result && notify) {
        showToast(t('weatherCityUpdated', { city: displayCity }));
      }
      return !!result;
    } catch (err) {
      console.warn('Manual city weather fetch error:', err);
      if (notify) showToast(t('weatherCityNotFound'), 'error');
      return false;
    }
  }

  async function fetchWeather() {
    if (vutamoSettings.weatherLocationMode === 'manual' && vutamoSettings.weatherManualCity) {
      await fetchWeatherForCity(vutamoSettings.weatherManualCity, false);
      return;
    }
    try {
      const geoRes = await fetch('https://ipwho.is/');
      if (!geoRes.ok) return;
      const geoData = await geoRes.json();
      if (!geoData.success) return;

      const city = geoData.city || geoData.region || 'Muscat';
      await fetchWeatherByCoords(geoData.latitude, geoData.longitude, city, 'auto', '');
    } catch (err) {
      console.warn('Weather fetch error:', err);
    }
  }

  function initWeather() {
    try {
      const cached = localStorage.getItem(STORAGE_KEY_WEATHER);
      if (cached) {
        const parsed = JSON.parse(cached);
        const modeMatches = (parsed.mode || 'auto') === (vutamoSettings.weatherLocationMode || 'auto') &&
          (vutamoSettings.weatherLocationMode !== 'manual' || parsed.query === vutamoSettings.weatherManualCity);
        if (modeMatches) {
          renderWeatherUI(parsed);
          const hasCoords = typeof parsed.lat === 'number' && typeof parsed.lon === 'number';
          if (hasCoords) {
            syncPrayerWithLocation(parsed.lat, parsed.lon, parsed.city || '', parsed.mode || 'auto', parsed.query || '');
          }
          if (!hasCoords || Date.now() - parsed.timestamp > 30 * 60 * 1000) {
            fetchWeather();
          }
          return;
        }
      }
      fetchWeather();
    } catch (_) {
      fetchWeather();
    }
  }

  // -------------------------------------------------------------
  // Prayer Times & Iqama System (Aladhan API Synced to City - v3.2.0)
  // -------------------------------------------------------------
  const STORAGE_KEY_PRAYER = 'vutamo_prayer_data';
  const STORAGE_KEY_PRAYER_ALERTS = 'vutamo_prayer_alerts_fired';
  const PRAYER_KEYS = ['Fajr', 'Dhuhr', 'Asr', 'Maghrib', 'Isha'];
  const PRAYER_I18N_KEYS = {
    Fajr: 'prayerFajr',
    Dhuhr: 'prayerDhuhr',
    Asr: 'prayerAsr',
    Maghrib: 'prayerMaghrib',
    Isha: 'prayerIsha'
  };
  const PRAYER_ARABIC_NAMES = {
    Fajr: 'الفجر',
    Dhuhr: 'الظهر',
    Asr: 'العصر',
    Maghrib: 'المغرب',
    Isha: 'العشاء'
  };
  const PRAYER_ICONS = {
    Fajr: 'fa-regular fa-sun',
    Dhuhr: 'fa-solid fa-sun',
    Asr: 'fa-solid fa-cloud-sun',
    Maghrib: 'fa-regular fa-moon',
    Isha: 'fa-solid fa-moon'
  };
  const STANDARD_IQAMA_OFFSETS = {
    Fajr: 20,
    Dhuhr: 15,
    Asr: 15,
    Maghrib: 10,
    Isha: 15
  };

  const prayerPanelEl = document.getElementById('prayer-panel');
  const btnPrayerDock = document.getElementById('btn-prayer-dock');
  const btnClosePrayer = document.getElementById('btn-close-prayer');
  const prayerPanelCityEl = document.getElementById('prayer-panel-city');
  const prayerCountdownLabelEl = document.getElementById('prayer-countdown-label');
  const prayerCountdownNameEl = document.getElementById('prayer-countdown-name');
  const prayerCountdownTimerEl = document.getElementById('prayer-countdown-timer');
  const prayerListEl = document.getElementById('prayer-list');
  const prayerTabNameEl = document.getElementById('prayer-tab-name');
  const prayerTabCountdownEl = document.getElementById('prayer-tab-countdown');

  let latestPrayerData = null;
  let lastPrayerCoords = null;
  let prayerFetchSeq = 0;
  let prayerAudioCtx = null;
  let prayerRenderedHighlightKey = null;

  function closePrayerPanel() {
    if (prayerPanelEl) prayerPanelEl.classList.remove('open');
    if (btnPrayerDock) btnPrayerDock.classList.remove('active');
  }

  function togglePrayerPanel() {
    if (!prayerPanelEl || !btnPrayerDock) return;
    const willOpen = !prayerPanelEl.classList.contains('open');
    if (willOpen) {
      if (appsMenu) {
        appsMenu.classList.remove('open');
        if (isEditMode) setEditMode(false);
      }
      if (appsBtn) appsBtn.classList.remove('active');
      if (accountCard) accountCard.classList.remove('open');
      if (accountBtn) accountBtn.classList.remove('active');
      const eMenu = document.getElementById('engine-menu');
      const eBtn = document.getElementById('btn-engine-switcher');
      if (eMenu) eMenu.classList.remove('open');
      if (eBtn) eBtn.classList.remove('active');
      if (typeof closeSettingsDrawer === 'function') closeSettingsDrawer();
      renderPrayerList();
      updatePrayerCountdownAndAlerts(new Date(), false);
    }
    prayerPanelEl.classList.toggle('open', willOpen);
    btnPrayerDock.classList.toggle('active', willOpen);
  }

  if (btnPrayerDock) {
    btnPrayerDock.addEventListener('click', (e) => {
      e.stopPropagation();
      togglePrayerPanel();
    });
  }

  if (btnClosePrayer) {
    btnClosePrayer.addEventListener('click', (e) => {
      e.stopPropagation();
      closePrayerPanel();
    });
  }

  if (prayerPanelEl) {
    prayerPanelEl.addEventListener('click', (e) => {
      e.stopPropagation();
    });
  }

  function getTodayDateKey(date = new Date()) {
    const y = date.getFullYear();
    const m = String(date.getMonth() + 1).padStart(2, '0');
    const d = String(date.getDate()).padStart(2, '0');
    return `${y}-${m}-${d}`;
  }

  function cleanAladhanTime(raw) {
    const cleaned = String(raw || '').replace(/\s*\(.*\)/, '').trim();
    const match = cleaned.match(/^(\d{1,2}):(\d{2})/);
    if (!match) return null;
    const h = parseInt(match[1], 10);
    const m = parseInt(match[2], 10);
    if (h < 0 || h > 23 || m < 0 || m > 59) return null;
    return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
  }

  function getIqamaOffsetMinutes(prayerKey) {
    const preset = String(vutamoSettings.prayerIqamaPreset || 'standard');
    if (preset === 'standard') {
      return STANDARD_IQAMA_OFFSETS[prayerKey] || 15;
    }
    const parsed = parseInt(preset, 10);
    if (Number.isFinite(parsed) && parsed >= 5 && parsed <= 60) {
      return parsed;
    }
    return STANDARD_IQAMA_OFFSETS[prayerKey] || 15;
  }

  function getPreIqamaMinutes() {
    const mins = parseInt(vutamoSettings.prayerPreIqamaMinutes, 10);
    return (mins === 5 || mins === 10 || mins === 15) ? mins : 5;
  }

  function formatPrayerTime(date) {
    if (!date || Number.isNaN(date.getTime())) return '--:--';
    const h24 = date.getHours();
    const mins = String(date.getMinutes()).padStart(2, '0');
    if (vutamoSettings.clockFormat === '24h') {
      return `${String(h24).padStart(2, '0')}:${mins}`;
    }
    const period = h24 >= 12 ? 'PM' : 'AM';
    const h12 = h24 % 12 || 12;
    return `${h12}:${mins} ${period}`;
  }

  function buildPrayerSchedule(timings, now = new Date()) {
    if (!timings) return null;
    const y = now.getFullYear();
    const m = now.getMonth();
    const d = now.getDate();
    const preMins = getPreIqamaMinutes();
    const list = [];

    for (const key of PRAYER_KEYS) {
      const cleaned = cleanAladhanTime(timings[key]);
      if (!cleaned) return null;
      const [hh, mm] = cleaned.split(':').map(n => parseInt(n, 10));
      const adhanDate = new Date(y, m, d, hh, mm, 0, 0);
      const iqamaOffset = getIqamaOffsetMinutes(key);
      const iqamaDate = new Date(adhanDate.getTime() + iqamaOffset * 60000);
      const preIqamaDate = iqamaOffset > preMins
        ? new Date(iqamaDate.getTime() - preMins * 60000)
        : null;
      list.push({
        key,
        adhanDate,
        iqamaDate,
        iqamaOffset,
        preIqamaDate,
        preMins
      });
    }
    return list;
  }

  function getActivePrayerStatus(schedule, now = new Date()) {
    if (!schedule || !schedule.length) return null;
    const nowMs = now.getTime();

    for (const item of schedule) {
      if (nowMs >= item.adhanDate.getTime() && nowMs < item.iqamaDate.getTime()) {
        return {
          phase: 'iqama',
          key: item.key,
          targetDate: item.iqamaDate
        };
      }
    }

    for (const item of schedule) {
      if (item.adhanDate.getTime() > nowMs) {
        return {
          phase: 'adhan',
          key: item.key,
          targetDate: item.adhanDate
        };
      }
    }

    const tomorrowFajr = new Date(schedule[0].adhanDate.getTime() + 24 * 60 * 60 * 1000);
    return {
      phase: 'adhan',
      key: 'Fajr',
      targetDate: tomorrowFajr
    };
  }

  function formatCountdownParts(diffMs) {
    const totalSec = Math.max(0, Math.floor(diffMs / 1000));
    const hrs = Math.floor(totalSec / 3600);
    const mins = Math.floor((totalSec % 3600) / 60);
    const secs = totalSec % 60;
    const hh = String(hrs).padStart(2, '0');
    const mm = String(mins).padStart(2, '0');
    const ss = String(secs).padStart(2, '0');
    return {
      full: `${hh}:${mm}:${ss}`,
      compact: hrs > 0 ? `${hh}:${mm}:${ss}` : `${mm}:${ss}`
    };
  }

  // Soft Web Audio Chimes & Calm Spoken Arabic Reminder ("قوم فز صلّي")
  function getPrayerAudioContext() {
    try {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (!AudioCtx) return null;
      if (!prayerAudioCtx) {
        prayerAudioCtx = new AudioCtx();
      }
      if (prayerAudioCtx.state === 'suspended' && typeof prayerAudioCtx.resume === 'function') {
        prayerAudioCtx.resume().catch(() => {});
      }
      return prayerAudioCtx;
    } catch (_) {
      return null;
    }
  }

  function scheduleCalmTone(ctx, freq, startOffset, duration, peakGain = 0.12, type = 'sine') {
    const now = ctx.currentTime + startOffset;
    const osc = ctx.createOscillator();
    const oscHarmonic = ctx.createOscillator();
    const gain = ctx.createGain();
    const filter = ctx.createBiquadFilter();

    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(1600, now);

    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);

    oscHarmonic.type = 'triangle';
    oscHarmonic.frequency.setValueAtTime(freq * 2, now);

    const harmGain = ctx.createGain();
    harmGain.gain.setValueAtTime(0.18, now);

    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(peakGain, now + 0.06);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);

    osc.connect(filter);
    oscHarmonic.connect(harmGain);
    harmGain.connect(filter);
    filter.connect(gain);
    gain.connect(ctx.destination);

    osc.start(now);
    oscHarmonic.start(now);
    osc.stop(now + duration + 0.05);
    oscHarmonic.stop(now + duration + 0.05);
  }

  function playAdhanChime() {
    const ctx = getPrayerAudioContext();
    if (!ctx) return;
    // Serene Hijaz-inspired spiritual melody (D4, Eb4, F#4, G4, A4, F#4, D4)
    const notes = [
      { f: 293.66, t: 0.0, d: 0.95, g: 0.13 },
      { f: 311.13, t: 0.55, d: 0.85, g: 0.12 },
      { f: 369.99, t: 1.05, d: 1.0, g: 0.14 },
      { f: 392.00, t: 1.65, d: 0.95, g: 0.13 },
      { f: 440.00, t: 2.20, d: 1.15, g: 0.14 },
      { f: 369.99, t: 2.95, d: 0.95, g: 0.11 },
      { f: 293.66, t: 3.55, d: 1.45, g: 0.12 }
    ];
    notes.forEach(n => scheduleCalmTone(ctx, n.f, n.t, n.d, n.g, 'sine'));
  }

  function playPreIqamaChime() {
    const ctx = getPrayerAudioContext();
    if (!ctx) return;
    // Gentle two-step calm bell reminder (G4 -> B4 -> D5)
    scheduleCalmTone(ctx, 392.00, 0.0, 1.0, 0.11, 'sine');
    scheduleCalmTone(ctx, 493.88, 0.42, 1.1, 0.11, 'sine');
    scheduleCalmTone(ctx, 587.33, 0.88, 1.4, 0.10, 'sine');
  }

  function playIqamaChime() {
    const ctx = getPrayerAudioContext();
    if (!ctx) return;
    // Warm, comforting peaceful chord swell (C4 -> G4 -> D5 -> E5)
    scheduleCalmTone(ctx, 261.63, 0.0, 1.8, 0.10, 'sine');
    scheduleCalmTone(ctx, 392.00, 0.28, 1.8, 0.10, 'sine');
    scheduleCalmTone(ctx, 587.33, 0.56, 1.8, 0.09, 'sine');
    scheduleCalmTone(ctx, 659.25, 0.84, 2.1, 0.09, 'sine');
  }

  function speakCalmIqamaVoice(prayerKey) {
    try {
      if (typeof window === 'undefined' || !window.speechSynthesis || typeof window.SpeechSynthesisUtterance === 'undefined') {
        return false;
      }
      const prayerAr = PRAYER_ARABIC_NAMES[prayerKey] || 'الصلاة';
      const phrase = t('prayerVoiceIqamaText', { prayerAr });
      window.speechSynthesis.cancel();

      const utter = new window.SpeechSynthesisUtterance(phrase);
      utter.lang = 'ar-SA';
      utter.rate = 0.84;
      utter.pitch = 0.95;
      utter.volume = 0.88;

      const voices = typeof window.speechSynthesis.getVoices === 'function'
        ? window.speechSynthesis.getVoices()
        : [];
      if (Array.isArray(voices) && voices.length) {
        const arabicVoice = voices.find(v => v && /^ar(-|_|$)/i.test(v.lang || ''));
        if (arabicVoice) {
          utter.voice = arabicVoice;
        }
      }

      window.speechSynthesis.speak(utter);
      return true;
    } catch (_) {
      return false;
    }
  }

  function triggerIqamaAlert(prayerKey, isPreview = false) {
    const soundOn = vutamoSettings.prayerIqamaSound !== false;
    const voiceOn = vutamoSettings.prayerIqamaVoice !== false;
    const playChime = isPreview ? (soundOn || !voiceOn) : soundOn;
    const playVoice = isPreview ? (voiceOn || !soundOn) : voiceOn;

    if (playChime) {
      playIqamaChime();
    }
    if (playVoice) {
      if (playChime) {
        setTimeout(() => speakCalmIqamaVoice(prayerKey), 650);
      } else {
        speakCalmIqamaVoice(prayerKey);
      }
    }
    const prayerLabel = t(PRAYER_I18N_KEYS[prayerKey] || 'prayerFajr');
    showToast(t('prayerToastIqama', { prayer: prayerLabel }), 'prayer', 5500);
  }

  function loadFiredPrayerAlerts(todayKey) {
    try {
      const raw = localStorage.getItem(STORAGE_KEY_PRAYER_ALERTS);
      if (!raw) return {};
      const parsed = JSON.parse(raw);
      if (!parsed || typeof parsed !== 'object') return {};
      const pruned = {};
      Object.keys(parsed).forEach(k => {
        if (k.startsWith(`${todayKey}:`)) {
          pruned[k] = parsed[k];
        }
      });
      return pruned;
    } catch (_) {
      return {};
    }
  }

  function markPrayerAlertFired(alertKey, todayKey) {
    try {
      const map = loadFiredPrayerAlerts(todayKey);
      map[alertKey] = Date.now();
      localStorage.setItem(STORAGE_KEY_PRAYER_ALERTS, JSON.stringify(map));
    } catch (_) { }
  }

  function checkAndFirePrayerAlerts(schedule, now = new Date()) {
    if (!schedule || !schedule.length) return;
    const todayKey = getTodayDateKey(now);
    const nowMs = now.getTime();
    const fired = loadFiredPrayerAlerts(todayKey);
    const ALERT_WINDOW_MS = 30000;

    for (const item of schedule) {
      const prayerLabel = t(PRAYER_I18N_KEYS[item.key] || 'prayerFajr');

      // 1. Adhan time alert
      if (vutamoSettings.prayerAdhanSound !== false) {
        const diff = nowMs - item.adhanDate.getTime();
        const alertId = `${todayKey}:${item.key}:adhan`;
        if (diff >= 0 && diff < ALERT_WINDOW_MS && !fired[alertId]) {
          markPrayerAlertFired(alertId, todayKey);
          playAdhanChime();
          showToast(t('prayerToastAdhan', { prayer: prayerLabel }), 'prayer', 5500);
        }
      }

      // 2. Pre-Iqama reminder (5 / 10 / 15 minutes before Iqama)
      if (vutamoSettings.prayerPreIqamaEnabled !== false && item.preIqamaDate) {
        const diff = nowMs - item.preIqamaDate.getTime();
        const alertId = `${todayKey}:${item.key}:pre_iqama_${item.preMins}`;
        if (diff >= 0 && diff < ALERT_WINDOW_MS && !fired[alertId]) {
          markPrayerAlertFired(alertId, todayKey);
          playPreIqamaChime();
          showToast(t('prayerToastPreIqama', { mins: item.preMins, prayer: prayerLabel }), 'prayer', 5500);
        }
      }

      // 3. Iqama time alert (calm chime + calm Arabic voice "قوم فز صلّي")
      if (vutamoSettings.prayerIqamaSound !== false || vutamoSettings.prayerIqamaVoice !== false) {
        const diff = nowMs - item.iqamaDate.getTime();
        const alertId = `${todayKey}:${item.key}:iqama`;
        if (diff >= 0 && diff < ALERT_WINDOW_MS && !fired[alertId]) {
          markPrayerAlertFired(alertId, todayKey);
          triggerIqamaAlert(item.key, false);
        }
      }
    }
  }

  function renderPrayerList(highlightKey = null) {
    if (!prayerListEl) return;
    if (!latestPrayerData || !latestPrayerData.timings) {
      prayerListEl.innerHTML = '';
      if (prayerPanelCityEl) {
        prayerPanelCityEl.textContent = (latestWeatherData && latestWeatherData.city) || t('weatherLoading');
      }
      return;
    }

    const now = new Date();
    const schedule = buildPrayerSchedule(latestPrayerData.timings, now);
    if (!schedule) return;

    const status = highlightKey ? { key: highlightKey } : getActivePrayerStatus(schedule, now);
    const activeKey = status ? status.key : null;
    prayerRenderedHighlightKey = activeKey;

    if (prayerPanelCityEl) {
      prayerPanelCityEl.textContent = latestPrayerData.city || (latestWeatherData && latestWeatherData.city) || '';
    }

    prayerListEl.innerHTML = '';
    const adhanColLabel = t('prayerAdhanCol');
    const iqamaColLabel = t('prayerIqamaCol');

    schedule.forEach(item => {
      const row = document.createElement('div');
      row.className = item.key === activeKey ? 'prayer-row is-next' : 'prayer-row';
      row.dataset.prayer = item.key;

      const nameEl = document.createElement('div');
      nameEl.className = 'prayer-row-name';
      const iconClass = PRAYER_ICONS[item.key] || 'fa-solid fa-mosque';
      nameEl.innerHTML = `<i class="${iconClass}"></i><span>${t(PRAYER_I18N_KEYS[item.key])}</span>`;

      const metricsEl = document.createElement('div');
      metricsEl.className = 'prayer-row-metrics';

      const adhanRow = document.createElement('div');
      adhanRow.className = 'prayer-row-metric';
      const adhanLbl = document.createElement('span');
      adhanLbl.className = 'prayer-metric-label';
      adhanLbl.textContent = adhanColLabel;
      const adhanEl = document.createElement('span');
      adhanEl.className = 'prayer-row-time';
      adhanEl.setAttribute('dir', 'ltr');
      adhanEl.textContent = formatPrayerTime(item.adhanDate);
      adhanRow.appendChild(adhanLbl);
      adhanRow.appendChild(adhanEl);

      const iqamaRow = document.createElement('div');
      iqamaRow.className = 'prayer-row-metric';
      const iqamaLbl = document.createElement('span');
      iqamaLbl.className = 'prayer-metric-label prayer-metric-iqama-label';
      iqamaLbl.textContent = iqamaColLabel;
      const iqamaEl = document.createElement('span');
      iqamaEl.className = 'prayer-row-time prayer-row-iqama';
      iqamaEl.setAttribute('dir', 'ltr');
      iqamaEl.textContent = formatPrayerTime(item.iqamaDate);
      iqamaRow.appendChild(iqamaLbl);
      iqamaRow.appendChild(iqamaEl);

      metricsEl.appendChild(adhanRow);
      metricsEl.appendChild(iqamaRow);

      row.appendChild(nameEl);
      row.appendChild(metricsEl);
      prayerListEl.appendChild(row);
    });
  }

  function updatePrayerCountdownAndAlerts(now = new Date(), allowAlerts = true) {
    if (!latestPrayerData || !latestPrayerData.timings) {
      if (prayerTabNameEl) prayerTabNameEl.textContent = t('prayerLoading');
      if (prayerTabCountdownEl) prayerTabCountdownEl.textContent = '--:--';
      if (prayerCountdownNameEl) prayerCountdownNameEl.textContent = '--';
      if (prayerCountdownTimerEl) prayerCountdownTimerEl.textContent = '--:--:--';
      return;
    }

    // Midnight rollover: automatically re-fetch today's timings for active coordinates
    const todayKey = getTodayDateKey(now);
    if (latestPrayerData.dateKey && latestPrayerData.dateKey !== todayKey && lastPrayerCoords) {
      fetchPrayerTimesForCoords(
        lastPrayerCoords.lat,
        lastPrayerCoords.lon,
        lastPrayerCoords.city,
        lastPrayerCoords.mode,
        lastPrayerCoords.query,
        true
      );
      return;
    }

    const schedule = buildPrayerSchedule(latestPrayerData.timings, now);
    if (!schedule) return;

    const status = getActivePrayerStatus(schedule, now);
    if (!status) return;

    const prayerLabel = t(PRAYER_I18N_KEYS[status.key] || 'prayerFajr');
    const parts = formatCountdownParts(status.targetDate.getTime() - now.getTime());

    if (prayerCountdownLabelEl) {
      prayerCountdownLabelEl.textContent = status.phase === 'iqama' ? t('prayerNextIqama') : t('prayerNextAdhan');
    }
    if (prayerCountdownNameEl) {
      prayerCountdownNameEl.textContent = prayerLabel;
    }
    if (prayerCountdownTimerEl) {
      prayerCountdownTimerEl.textContent = parts.full;
    }
    if (prayerTabNameEl) {
      prayerTabNameEl.textContent = status.phase === 'iqama'
        ? `${t('prayerIqamaCol')} ${prayerLabel}`
        : prayerLabel;
    }
    if (prayerTabCountdownEl) {
      prayerTabCountdownEl.textContent = parts.compact;
    }

    if (prayerRenderedHighlightKey !== status.key) {
      renderPrayerList(status.key);
    }

    if (allowAlerts) {
      checkAndFirePrayerAlerts(schedule, now);
    }
  }

  function renderPrayerUI() {
    renderPrayerList();
    updatePrayerCountdownAndAlerts(new Date(), false);
  }

  async function fetchPrayerTimesForCoords(lat, lon, city, mode, query, force = false) {
    if (typeof lat !== 'number' || typeof lon !== 'number' || Number.isNaN(lat) || Number.isNaN(lon)) {
      return null;
    }
    const today = new Date();
    const dateKey = getTodayDateKey(today);
    const method = parseInt(vutamoSettings.prayerMethod, 10) || 4;
    const normMode = mode || (vutamoSettings.weatherLocationMode || 'auto');
    const normQuery = query || (normMode === 'manual' ? (vutamoSettings.weatherManualCity || '') : '');

    lastPrayerCoords = { lat, lon, city: city || '', mode: normMode, query: normQuery };

    if (!force && latestPrayerData &&
        latestPrayerData.dateKey === dateKey &&
        latestPrayerData.method === method &&
        Math.abs((latestPrayerData.lat || 0) - lat) < 0.02 &&
        Math.abs((latestPrayerData.lon || 0) - lon) < 0.02) {
      if (city && latestPrayerData.city !== city) {
        latestPrayerData.city = city;
        try { localStorage.setItem(STORAGE_KEY_PRAYER, JSON.stringify(latestPrayerData)); } catch (_) { }
      }
      renderPrayerUI();
      return latestPrayerData;
    }

    const reqId = ++prayerFetchSeq;
    try {
      const dd = String(today.getDate()).padStart(2, '0');
      const mm = String(today.getMonth() + 1).padStart(2, '0');
      const yyyy = today.getFullYear();
      const url = `https://api.aladhan.com/v1/timings/${dd}-${mm}-${yyyy}?latitude=${encodeURIComponent(lat)}&longitude=${encodeURIComponent(lon)}&method=${method}`;
      const res = await fetch(url);
      if (!res.ok || reqId !== prayerFetchSeq) return null;
      const json = await res.json();
      if (reqId !== prayerFetchSeq) return null;

      const rawTimings = json && json.data && json.data.timings;
      if (!rawTimings) return null;

      const timings = {};
      for (const key of PRAYER_KEYS) {
        const cleaned = cleanAladhanTime(rawTimings[key]);
        if (!cleaned) return null;
        timings[key] = cleaned;
      }

      const prayerObj = {
        dateKey,
        city: city || '',
        lat,
        lon,
        method,
        mode: normMode,
        query: normQuery,
        timings,
        fetchedAt: Date.now()
      };
      latestPrayerData = prayerObj;
      try {
        localStorage.setItem(STORAGE_KEY_PRAYER, JSON.stringify(prayerObj));
      } catch (_) { }
      renderPrayerUI();
      return prayerObj;
    } catch (err) {
      console.warn('Prayer times fetch error:', err);
      return null;
    }
  }

  function syncPrayerWithLocation(lat, lon, city, mode, query) {
    fetchPrayerTimesForCoords(lat, lon, city, mode, query, false);
  }

  function initPrayerTimes() {
    const todayKey = getTodayDateKey();
    const method = parseInt(vutamoSettings.prayerMethod, 10) || 4;
    const locMode = vutamoSettings.weatherLocationMode || 'auto';
    const manualQuery = vutamoSettings.weatherManualCity || '';

    try {
      const cached = localStorage.getItem(STORAGE_KEY_PRAYER);
      if (cached) {
        const parsed = JSON.parse(cached);
        const matchesToday = parsed && parsed.dateKey === todayKey && parsed.timings;
        const matchesMethod = parsed && parsed.method === method;
        const matchesLoc = parsed && (parsed.mode || 'auto') === locMode &&
          (locMode !== 'manual' || parsed.query === manualQuery);
        if (matchesToday && matchesMethod && matchesLoc) {
          latestPrayerData = parsed;
          if (typeof parsed.lat === 'number' && typeof parsed.lon === 'number') {
            lastPrayerCoords = {
              lat: parsed.lat,
              lon: parsed.lon,
              city: parsed.city || '',
              mode: parsed.mode || 'auto',
              query: parsed.query || ''
            };
          }
          renderPrayerUI();
          return;
        }
      }
    } catch (_) { }

    if (lastPrayerCoords) {
      fetchPrayerTimesForCoords(
        lastPrayerCoords.lat,
        lastPrayerCoords.lon,
        lastPrayerCoords.city,
        lastPrayerCoords.mode,
        lastPrayerCoords.query,
        true
      );
    } else if (latestWeatherData && typeof latestWeatherData.lat === 'number' && typeof latestWeatherData.lon === 'number') {
      fetchPrayerTimesForCoords(
        latestWeatherData.lat,
        latestWeatherData.lon,
        latestWeatherData.city || '',
        latestWeatherData.mode || locMode,
        latestWeatherData.query || manualQuery,
        true
      );
    } else {
      renderPrayerUI();
    }
  }

  initPrayerTimes();
  initWeather();
  setInterval(() => updatePrayerCountdownAndAlerts(new Date(), true), 1000);

  // -------------------------------------------------------------
  // Bottom-Left Keyboard Typewriter Greeting (Localized - v3.1.0)
  // -------------------------------------------------------------
  const greetingTextEl = document.getElementById('greeting-text');
  const typewriterCursorEl = document.querySelector('.typewriter-cursor');

  function getTimeGreeting() {
    const hour = new Date().getHours();
    if (hour >= 5 && hour < 12) {
      return t('greetingMorning');
    } else if (hour >= 12 && hour < 17) {
      return t('greetingAfternoon');
    } else if (hour >= 17 && hour < 22) {
      return t('greetingEvening');
    } else {
      return t('greetingNight');
    }
  }

  let currentGreetingStr = '';
  let isTypingGreeting = false;
  let greetingTimerId = null;

  function typeWriterGreeting(targetText, speed = 85) {
    if (!greetingTextEl) return;
    if (greetingTimerId) {
      clearTimeout(greetingTimerId);
      greetingTimerId = null;
    }
    isTypingGreeting = true;
    greetingTextEl.textContent = '';
    if (typewriterCursorEl) typewriterCursorEl.classList.remove('hidden');
    let i = 0;

    function typeChar() {
      if (i < targetText.length) {
        greetingTextEl.textContent += targetText.charAt(i);
        i++;
        const delay = speed + (Math.random() * 40 - 20);
        greetingTimerId = setTimeout(typeChar, delay);
      } else {
        currentGreetingStr = targetText;
        isTypingGreeting = false;
        greetingTimerId = setTimeout(() => {
          if (typewriterCursorEl) typewriterCursorEl.classList.add('hidden');
        }, 800);
      }
    }

    greetingTimerId = setTimeout(typeChar, 220);
  }

  function initGreeting() {
    const targetGreeting = getTimeGreeting();
    typeWriterGreeting(targetGreeting);

    setInterval(() => {
      const newGreeting = getTimeGreeting();
      if (newGreeting !== currentGreetingStr && !isTypingGreeting) {
        typeWriterGreeting(newGreeting);
      }
    }, 60000);
  }

  initGreeting();

  // -------------------------------------------------------------
  // Settings Drawer Controller & Event Listeners (v3.1.0)
  // -------------------------------------------------------------
  const btnSettings = document.getElementById('btn-settings');
  const settingsDrawer = document.getElementById('settings-drawer');
  const settingsDrawerOverlay = document.getElementById('settings-drawer-overlay');
  const btnCloseSettings = document.getElementById('btn-close-settings');

  const languageBtns = document.querySelectorAll('#language-control .lang-btn');
  const clockStyleBtns = document.querySelectorAll('#clock-style-control .segment-btn');
  const digitalClockOptions = document.getElementById('digital-clock-options');
  const analogClockOptions = document.getElementById('analog-clock-options');
  const toggleAnalogSeconds = document.getElementById('toggle-analog-seconds');
  const clockDialBtns = document.querySelectorAll('#clock-dial-control .segment-btn');
  const clockFormatBtns = document.querySelectorAll('#clock-format-control .segment-btn');
  const dateCalendarBtns = document.querySelectorAll('#date-calendar-control .segment-btn');
  const quranModeBtns = document.querySelectorAll('#quran-mode-control .segment-btn');
  const quranSizeBtns = document.querySelectorAll('#quran-size-control .segment-btn');
  const weatherUnitBtns = document.querySelectorAll('#weather-unit-control .segment-btn');
  const weatherLocationBtns = document.querySelectorAll('#weather-location-control .segment-btn');
  const weatherCityGroup = document.getElementById('weather-city-group');
  const inputWeatherCity = document.getElementById('input-weather-city');
  const btnApplyCity = document.getElementById('btn-apply-city');
  const selectPrayerMethod = document.getElementById('select-prayer-method');
  const prayerIqamaPresetBtns = document.querySelectorAll('#prayer-iqama-preset-control .segment-btn');
  const togglePrayerAdhanSound = document.getElementById('toggle-prayer-adhan-sound');
  const togglePrayerPreIqama = document.getElementById('toggle-prayer-pre-iqama');
  const preIqamaMinsGroup = document.getElementById('pre-iqama-mins-group');
  const prayerPreIqamaMinsBtns = document.querySelectorAll('#prayer-pre-iqama-mins-control .segment-btn');
  const togglePrayerIqamaSound = document.getElementById('toggle-prayer-iqama-sound');
  const togglePrayerIqamaVoice = document.getElementById('toggle-prayer-iqama-voice');
  const btnTestAdhan = document.getElementById('btn-test-adhan');
  const btnTestPreIqama = document.getElementById('btn-test-pre-iqama');
  const btnTestIqama = document.getElementById('btn-test-iqama');
  const toggleClockSeconds = document.getElementById('toggle-clock-seconds');
  const toggleBgBlur = document.getElementById('toggle-bg-blur');
  const blurSliderGroup = document.getElementById('blur-slider-group');
  const inputBlurAmount = document.getElementById('input-blur-amount');
  const blurValBadge = document.getElementById('blur-val-badge');
  const inputDimAmount = document.getElementById('input-dim-amount');
  const dimValBadge = document.getElementById('dim-val-badge');
  const btnShowAllElements = document.getElementById('btn-show-all-elements');
  const btnExportSettings = document.getElementById('btn-export-settings');
  const btnImportSettings = document.getElementById('btn-import-settings');
  const inputImportSettings = document.getElementById('input-import-settings');

  // Background Settings Elements
  const btnResetBg = document.getElementById('btn-reset-bg');
  const bgStatusText = document.getElementById('bg-status-text');
  const bgTypeBadge = document.getElementById('bg-type-badge');
  const btnUploadImage = document.getElementById('btn-upload-image');
  const btnUploadVideo = document.getElementById('btn-upload-video');
  const inputBgImage = document.getElementById('input-bg-image');
  const inputBgVideo = document.getElementById('input-bg-video');

  function openSettingsDrawer() {
    if (settingsDrawer) settingsDrawer.classList.add('open');
    if (settingsDrawerOverlay) settingsDrawerOverlay.classList.add('open');
    if (btnSettings) btnSettings.classList.add('active');

    if (appsMenu) appsMenu.classList.remove('open');
    if (appsBtn) appsBtn.classList.remove('active');
    if (accountCard) accountCard.classList.remove('open');
    if (accountBtn) accountBtn.classList.remove('active');
    closePrayerPanel();
  }

  function closeSettingsDrawer() {
    if (settingsDrawer) settingsDrawer.classList.remove('open');
    if (settingsDrawerOverlay) settingsDrawerOverlay.classList.remove('open');
    if (btnSettings) btnSettings.classList.remove('active');
  }

  if (btnSettings) {
    btnSettings.addEventListener('click', (e) => {
      e.stopPropagation();
      if (settingsDrawer && settingsDrawer.classList.contains('open')) {
        closeSettingsDrawer();
      } else {
        openSettingsDrawer();
      }
    });
  }

  if (btnCloseSettings) {
    btnCloseSettings.addEventListener('click', (e) => {
      e.stopPropagation();
      closeSettingsDrawer();
    });
  }

  if (settingsDrawerOverlay) {
    settingsDrawerOverlay.addEventListener('click', () => {
      closeSettingsDrawer();
    });
  }

  if (settingsDrawer) {
    settingsDrawer.addEventListener('click', (e) => {
      e.stopPropagation();
    });
  }

  // Apply active UI language across all static & dynamic labels (Quran stays Arabic!)
  function applyLanguage() {
    const dict = getDict();
    const lang = (window.VUTAMO_I18N && window.VUTAMO_I18N[vutamoSettings.language]) ? vutamoSettings.language : 'en';
    document.documentElement.lang = lang;
    document.documentElement.dir = dict.dir || 'ltr';
    document.title = t('pageTitle');

    document.querySelectorAll('[data-i18n]').forEach(el => {
      const key = el.getAttribute('data-i18n');
      if (key) el.textContent = t(key);
    });
    document.querySelectorAll('[data-i18n-title]').forEach(el => {
      const key = el.getAttribute('data-i18n-title');
      if (key) el.title = t(key);
    });
    document.querySelectorAll('[data-i18n-aria]').forEach(el => {
      const key = el.getAttribute('data-i18n-aria');
      if (key) el.setAttribute('aria-label', t(key));
    });
    document.querySelectorAll('[data-i18n-placeholder]').forEach(el => {
      const key = el.getAttribute('data-i18n-placeholder');
      if (key) el.setAttribute('placeholder', t(key));
    });

    applySearchEngineUI();
    updateClock();
    renderShortcuts();
    renderPrayerUI();
    if (!latestWeatherData && weatherCityEl) {
      weatherCityEl.textContent = t('weatherLoading');
    }
    const nextGreeting = getTimeGreeting();
    if (nextGreeting !== currentGreetingStr) {
      typeWriterGreeting(nextGreeting);
    }
  }

  // Update Settings UI elements to match current state
  function syncSettingsUI() {
    const bgType = vutamoSettings.bgType || 'default';

    // Language active pill
    languageBtns.forEach(btn => {
      btn.classList.toggle('active', btn.dataset.lang === (vutamoSettings.language || 'en'));
    });

    // Background status text, badge & active button highlight
    if (bgStatusText) {
      const fallbackName = bgType === 'default'
        ? t('defaultLiveMotion')
        : (bgType === 'image' ? t('customImage') : t('customVideo'));
      bgStatusText.textContent = (bgType === 'default' || !vutamoSettings.bgName) ? fallbackName : vutamoSettings.bgName;
    }
    if (bgTypeBadge) {
      bgTypeBadge.classList.remove('is-image', 'is-video');
      if (bgType === 'image') {
        bgTypeBadge.textContent = t('badgeImage');
        bgTypeBadge.classList.add('is-image');
      } else if (bgType === 'custom_video') {
        bgTypeBadge.textContent = t('badgeVideo');
        bgTypeBadge.classList.add('is-video');
      } else {
        bgTypeBadge.textContent = t('badgeDefault');
      }
    }
    if (btnUploadImage) {
      btnUploadImage.classList.toggle('active', bgType === 'image');
    }
    if (btnUploadVideo) {
      btnUploadVideo.classList.toggle('active', bgType === 'custom_video');
    }

    // Clock style, format, seconds, analog dial & date calendar
    const clockStyle = vutamoSettings.clockStyle === 'analog' ? 'analog' : 'digital';
    clockStyleBtns.forEach(btn => {
      btn.classList.toggle('active', btn.dataset.style === clockStyle);
    });
    if (digitalClockOptions) {
      digitalClockOptions.classList.toggle('hidden', clockStyle === 'analog');
    }
    if (analogClockOptions) {
      analogClockOptions.classList.toggle('hidden', clockStyle !== 'analog');
    }
    clockFormatBtns.forEach(btn => {
      btn.classList.toggle('active', btn.dataset.format === vutamoSettings.clockFormat);
    });
    if (toggleClockSeconds) {
      toggleClockSeconds.checked = !!vutamoSettings.showSeconds;
    }
    if (toggleAnalogSeconds) {
      toggleAnalogSeconds.checked = vutamoSettings.analogShowSeconds !== false;
    }
    const dialStyle = vutamoSettings.clockDialStyle || 'numbers';
    clockDialBtns.forEach(btn => {
      btn.classList.toggle('active', btn.dataset.dial === dialStyle);
    });
    dateCalendarBtns.forEach(btn => {
      btn.classList.toggle('active', btn.dataset.calendar === (vutamoSettings.dateCalendar || 'gregorian'));
    });

    // Blur & Dimmer
    if (toggleBgBlur) {
      toggleBgBlur.checked = !!vutamoSettings.bgBlurEnabled;
    }
    if (blurSliderGroup) {
      blurSliderGroup.classList.toggle('hidden', !vutamoSettings.bgBlurEnabled);
    }
    if (inputBlurAmount) {
      inputBlurAmount.value = vutamoSettings.bgBlurAmount || 8;
    }
    if (blurValBadge) {
      blurValBadge.textContent = `${vutamoSettings.bgBlurAmount || 8}px`;
    }
    const dimVal = Math.min(70, Math.max(0, Number(vutamoSettings.bgDimAmount) || 0));
    if (inputDimAmount) {
      inputDimAmount.value = dimVal;
    }
    if (dimValBadge) {
      dimValBadge.textContent = `${dimVal}%`;
    }

    // Quran verse customization
    quranModeBtns.forEach(btn => {
      btn.classList.toggle('active', btn.dataset.qmode === (vutamoSettings.quranMode || 'tab'));
    });
    quranSizeBtns.forEach(btn => {
      btn.classList.toggle('active', btn.dataset.qsize === (vutamoSettings.quranFontSize || 'md'));
    });

    // Weather unit & location
    weatherUnitBtns.forEach(btn => {
      btn.classList.toggle('active', btn.dataset.unit === (vutamoSettings.weatherUnit || 'C'));
    });
    const locMode = vutamoSettings.weatherLocationMode || 'auto';
    weatherLocationBtns.forEach(btn => {
      btn.classList.toggle('active', btn.dataset.loc === locMode);
    });
    if (weatherCityGroup) {
      weatherCityGroup.classList.toggle('hidden', locMode !== 'manual');
    }
    if (inputWeatherCity && vutamoSettings.weatherManualCity && document.activeElement !== inputWeatherCity) {
      inputWeatherCity.value = vutamoSettings.weatherManualCity;
    }

    // Prayer & Iqama settings
    if (selectPrayerMethod) {
      selectPrayerMethod.value = String(parseInt(vutamoSettings.prayerMethod, 10) || 4);
    }
    const iqamaPreset = String(vutamoSettings.prayerIqamaPreset || 'standard');
    prayerIqamaPresetBtns.forEach(btn => {
      btn.classList.toggle('active', btn.dataset.iqama === iqamaPreset);
    });
    if (togglePrayerAdhanSound) {
      togglePrayerAdhanSound.checked = vutamoSettings.prayerAdhanSound !== false;
    }
    const preEnabled = vutamoSettings.prayerPreIqamaEnabled !== false;
    if (togglePrayerPreIqama) {
      togglePrayerPreIqama.checked = preEnabled;
    }
    if (preIqamaMinsGroup) {
      preIqamaMinsGroup.classList.toggle('hidden', !preEnabled);
    }
    const preMinsStr = String(getPreIqamaMinutes());
    prayerPreIqamaMinsBtns.forEach(btn => {
      btn.classList.toggle('active', btn.dataset.mins === preMinsStr);
    });
    if (togglePrayerIqamaSound) {
      togglePrayerIqamaSound.checked = vutamoSettings.prayerIqamaSound !== false;
    }
    if (togglePrayerIqamaVoice) {
      togglePrayerIqamaVoice.checked = vutamoSettings.prayerIqamaVoice !== false;
    }

    // Interface visibility toggles
    let anyHidden = false;
    VISIBILITY_ELEMENTS.forEach(({ key, toggleId }) => {
      const visible = vutamoSettings[key] !== false;
      if (!visible) anyHidden = true;
      const toggleEl = document.getElementById(toggleId);
      if (toggleEl) {
        toggleEl.checked = visible;
      }
    });
    if (btnShowAllElements) {
      btnShowAllElements.disabled = !anyHidden;
    }
  }

  // -------------------------------------------------------------
  // Background Customizer (Separate Image & Video Upload) & Reset (v2.1.0)
  // -------------------------------------------------------------
  const IMAGE_EXT_RE = /\.(png|jpe?g|webp|gif|avif|bmp|svg)$/i;
  const VIDEO_EXT_RE = /\.(mp4|webm|mov|m4v|ogv|ogg|mkv|avi)$/i;

  function isImageFile(file) {
    return (file.type && file.type.startsWith('image/')) || IMAGE_EXT_RE.test(file.name || '');
  }

  function isVideoFile(file) {
    return (file.type && file.type.startsWith('video/')) || VIDEO_EXT_RE.test(file.name || '');
  }

  function resolveVideoMimeType(file) {
    if (file.type && file.type.startsWith('video/')) return file.type;
    const name = (file.name || '').toLowerCase();
    if (name.endsWith('.webm')) return 'video/webm';
    if (name.endsWith('.mov')) return 'video/quicktime';
    if (name.endsWith('.ogv') || name.endsWith('.ogg')) return 'video/ogg';
    if (name.endsWith('.mkv')) return 'video/x-matroska';
    return 'video/mp4';
  }

  function setBgButtonsBusy(busy) {
    [btnUploadImage, btnUploadVideo, btnResetBg].forEach(btn => {
      if (btn) btn.disabled = busy;
    });
  }

  function readFileAsDataURL(file) {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => resolve(reader.result);
      reader.onerror = () => reject(new Error('Could not read the selected image file.'));
      reader.readAsDataURL(file);
    });
  }

  function loadImageElement(src) {
    return new Promise((resolve, reject) => {
      const img = new Image();
      img.onload = () => resolve(img);
      img.onerror = () => reject(new Error('Invalid or unsupported image file.'));
      img.src = src;
    });
  }

  function validatePlayableVideo(blob) {
    return new Promise((resolve, reject) => {
      const testUrl = URL.createObjectURL(blob);
      const testVideo = document.createElement('video');
      testVideo.muted = true;
      testVideo.playsInline = true;
      testVideo.preload = 'auto';

      let settled = false;
      const cleanup = () => {
        testVideo.onloadeddata = null;
        testVideo.onerror = null;
        testVideo.removeAttribute('src');
        testVideo.load();
        URL.revokeObjectURL(testUrl);
      };

      const timeoutId = setTimeout(() => {
        if (settled) return;
        settled = true;
        cleanup();
        reject(new Error('Could not decode video. Try MP4 (H.264) or WebM.'));
      }, 10000);

      testVideo.onloadeddata = () => {
        if (settled) return;
        if (testVideo.videoWidth > 0 && testVideo.videoHeight > 0) {
          settled = true;
          clearTimeout(timeoutId);
          cleanup();
          resolve();
        } else {
          settled = true;
          clearTimeout(timeoutId);
          cleanup();
          reject(new Error('No playable video track found. Try MP4 (H.264) or WebM.'));
        }
      };

      testVideo.onerror = () => {
        if (settled) return;
        settled = true;
        clearTimeout(timeoutId);
        cleanup();
        reject(new Error('Video format or codec is not supported by Chrome. Try MP4 (H.264) or WebM.'));
      };

      testVideo.src = testUrl;
    });
  }

  async function handleImageUpload(file) {
    if (!isImageFile(file)) {
      const msg = isVideoFile(file)
        ? 'Selected file is a video. Use "Add Video" for videos.'
        : 'Unsupported image file. Please select PNG, JPG, WebP, or GIF.';
      showToast(msg, 'error');
      return;
    }

    setBgButtonsBusy(true);
    showToast('Applying image...', 'success');

    try {
      const rawData = await readFileAsDataURL(file);
      const img = await loadImageElement(rawData);
      extractAndApplyAccentFromMedia(img, `image:${file.name}`);

      let outputData = rawData;
      const isAnimatedOrSvg = file.type === 'image/gif' || file.type === 'image/svg+xml' || /\.(gif|svg)$/i.test(file.name || '');

      if (!isAnimatedOrSvg) {
        const canvas = document.createElement('canvas');
        const maxDim = 2560; // 2K/4K display clarity
        let w = img.naturalWidth || img.width;
        let h = img.naturalHeight || img.height;

        if (w > maxDim || h > maxDim) {
          if (w > h) {
            h = Math.round((h * maxDim) / w);
            w = maxDim;
          } else {
            w = Math.round((w * maxDim) / h);
            h = maxDim;
          }
        }

        canvas.width = w;
        canvas.height = h;
        const ctx = canvas.getContext('2d');
        ctx.drawImage(img, 0, 0, w, h);
        outputData = canvas.toDataURL('image/webp', 0.9);
      }

      await saveBgToDB('custom_bg', {
        type: 'image',
        name: file.name,
        data: outputData,
        updatedAt: Date.now()
      });

      try {
        localStorage.setItem('vutamo_bg_type', 'image');
        localStorage.setItem('vutamo_bg_cached_image', outputData);
      } catch (storageErr) {
        localStorage.removeItem('vutamo_bg_cached_image');
        console.warn('localStorage image cache skipped:', storageErr);
      }

      vutamoSettings.bgType = 'image';
      vutamoSettings.bgName = file.name;
      saveVutamoSettings();

      await applyBackground();
      syncSettingsUI();
      showToast(`Custom image "${file.name}" applied`);
    } catch (err) {
      console.warn('Could not save image background:', err);
      const message = err && err.name === 'QuotaExceededError'
        ? 'Storage quota exceeded. Please choose a smaller image.'
        : (err && err.message) || 'Could not apply custom image';
      showToast(message, 'error');
    } finally {
      setBgButtonsBusy(false);
    }
  }

  async function handleVideoUpload(file) {
    if (!isVideoFile(file)) {
      const msg = isImageFile(file)
        ? 'Selected file is an image. Use "Add Image" for images.'
        : 'Unsupported video file. Please select MP4, WebM, MOV, or M4V.';
      showToast(msg, 'error');
      return;
    }

    setBgButtonsBusy(true);
    showToast('Checking & applying video...', 'success');

    try {
      const mimeType = resolveVideoMimeType(file);
      const videoBlob = file.size <= 250 * 1024 * 1024
        ? new Blob([await file.arrayBuffer()], { type: mimeType })
        : file.slice(0, file.size, mimeType);

      await validatePlayableVideo(videoBlob);

      await saveBgToDB('custom_bg', {
        type: 'video',
        name: file.name,
        mimeType,
        size: videoBlob.size,
        blob: videoBlob,
        updatedAt: Date.now()
      });

      try {
        localStorage.removeItem('vutamo_bg_cached_image');
        localStorage.removeItem(STORAGE_KEY_BG_ACCENT);
        localStorage.setItem('vutamo_bg_type', 'custom_video');
      } catch (storageErr) {
        console.warn('localStorage warning:', storageErr);
      }

      vutamoSettings.bgType = 'custom_video';
      vutamoSettings.bgName = file.name;
      saveVutamoSettings();

      await applyBackground();
      syncSettingsUI();
      showToast(`Custom video "${file.name}" applied`);
    } catch (err) {
      console.error('Failed to apply custom video:', err);
      const message = err && err.name === 'QuotaExceededError'
        ? 'Storage quota exceeded. Please choose a smaller video file.'
        : (err && err.message) || 'Failed to apply video file';
      showToast(message, 'error');
    } finally {
      setBgButtonsBusy(false);
    }
  }

  // Reset Background Button
  if (btnResetBg) {
    btnResetBg.addEventListener('click', async (e) => {
      e.stopPropagation();
      await resetBackground(true);
    });
  }

  // Separate Image Upload Button & Input
  if (btnUploadImage && inputBgImage) {
    btnUploadImage.addEventListener('click', (e) => {
      e.stopPropagation();
      inputBgImage.click();
    });

    inputBgImage.addEventListener('change', async (e) => {
      const file = e.target.files && e.target.files[0];
      inputBgImage.value = '';
      if (!file) return;
      await handleImageUpload(file);
    });
  }

  // Separate Video Upload Button & Input
  if (btnUploadVideo && inputBgVideo) {
    btnUploadVideo.addEventListener('click', (e) => {
      e.stopPropagation();
      inputBgVideo.click();
    });

    inputBgVideo.addEventListener('change', async (e) => {
      const file = e.target.files && e.target.files[0];
      inputBgVideo.value = '';
      if (!file) return;
      await handleVideoUpload(file);
    });
  }

  // Clock style change (Digital vs Analog 3-Hands)
  clockStyleBtns.forEach(btn => {
    btn.addEventListener('click', () => {
      const style = btn.dataset.style;
      if (style && vutamoSettings.clockStyle !== style) {
        vutamoSettings.clockStyle = style;
        saveVutamoSettings();
        applyClockStyleUI();
        syncSettingsUI();
        updateClock();
      }
    });
  });

  // Analog seconds hand toggle
  if (toggleAnalogSeconds) {
    toggleAnalogSeconds.addEventListener('change', () => {
      vutamoSettings.analogShowSeconds = toggleAnalogSeconds.checked;
      saveVutamoSettings();
      applyClockStyleUI();
      syncSettingsUI();
    });
  }

  // Analog dial markings (numbers / ticks / cardinal 3·6·9·12 / none)
  clockDialBtns.forEach(btn => {
    btn.addEventListener('click', () => {
      const dial = btn.dataset.dial;
      if (dial && vutamoSettings.clockDialStyle !== dial) {
        vutamoSettings.clockDialStyle = dial;
        saveVutamoSettings();
        applyClockStyleUI();
        syncSettingsUI();
      }
    });
  });

  // Clock format change (12h vs 24h)
  clockFormatBtns.forEach(btn => {
    btn.addEventListener('click', () => {
      const format = btn.dataset.format;
      if (format && vutamoSettings.clockFormat !== format) {
        vutamoSettings.clockFormat = format;
        saveVutamoSettings();
        syncSettingsUI();
        updateClock();
        renderPrayerUI();
      }
    });
  });

  // Clock seconds toggle
  if (toggleClockSeconds) {
    toggleClockSeconds.addEventListener('change', () => {
      vutamoSettings.showSeconds = toggleClockSeconds.checked;
      saveVutamoSettings();
      updateClock();
    });
  }

  // Background blur toggle
  if (toggleBgBlur) {
    toggleBgBlur.addEventListener('change', () => {
      vutamoSettings.bgBlurEnabled = toggleBgBlur.checked;
      saveVutamoSettings();
      applyBgBlur();
      if (blurSliderGroup) {
        blurSliderGroup.classList.toggle('hidden', !vutamoSettings.bgBlurEnabled);
      }
    });
  }

  // Background blur amount slider
  if (inputBlurAmount) {
    inputBlurAmount.addEventListener('input', () => {
      const val = parseInt(inputBlurAmount.value, 10) || 8;
      vutamoSettings.bgBlurAmount = val;
      if (blurValBadge) blurValBadge.textContent = `${val}px`;
      if (vutamoSettings.bgBlurEnabled) {
        applyBgBlur();
      }
    });

    inputBlurAmount.addEventListener('change', () => {
      saveVutamoSettings();
    });
  }

  // Language selection (7 languages - v3.1.0)
  languageBtns.forEach(btn => {
    btn.addEventListener('click', () => {
      const lang = btn.dataset.lang;
      if (lang && vutamoSettings.language !== lang) {
        vutamoSettings.language = lang;
        saveVutamoSettings();
        applyLanguage();
        syncSettingsUI();
      }
    });
  });

  // Background Dimmer slider (v3.1.0)
  if (inputDimAmount) {
    inputDimAmount.addEventListener('input', () => {
      const val = Math.min(70, Math.max(0, parseInt(inputDimAmount.value, 10) || 0));
      vutamoSettings.bgDimAmount = val;
      if (dimValBadge) dimValBadge.textContent = `${val}%`;
      applyBgDim();
    });

    inputDimAmount.addEventListener('change', () => {
      saveVutamoSettings();
    });
  }

  // Date Calendar mode (Gregorian / Hijri / Both - v3.1.0)
  dateCalendarBtns.forEach(btn => {
    btn.addEventListener('click', () => {
      const cal = btn.dataset.calendar;
      if (cal && vutamoSettings.dateCalendar !== cal) {
        vutamoSettings.dateCalendar = cal;
        saveVutamoSettings();
        syncSettingsUI();
        updateClock();
      }
    });
  });

  // Quranic Verse Mode & Font Size (v3.1.0)
  quranModeBtns.forEach(btn => {
    btn.addEventListener('click', () => {
      const mode = btn.dataset.qmode;
      if (mode && vutamoSettings.quranMode !== mode) {
        vutamoSettings.quranMode = mode;
        saveVutamoSettings();
        syncSettingsUI();
        refreshQuranVerseForMode();
      }
    });
  });

  quranSizeBtns.forEach(btn => {
    btn.addEventListener('click', () => {
      const sz = btn.dataset.qsize;
      if (sz && vutamoSettings.quranFontSize !== sz) {
        vutamoSettings.quranFontSize = sz;
        saveVutamoSettings();
        applyQuranFontSize();
        syncSettingsUI();
      }
    });
  });

  // Weather Unit (°C / °F) & Location Mode (Auto / Manual - v3.1.0)
  weatherUnitBtns.forEach(btn => {
    btn.addEventListener('click', () => {
      const unit = btn.dataset.unit;
      if (unit && vutamoSettings.weatherUnit !== unit) {
        vutamoSettings.weatherUnit = unit;
        saveVutamoSettings();
        syncSettingsUI();
        if (latestWeatherData) {
          renderWeatherUI(latestWeatherData);
        } else if (weatherTempEl) {
          weatherTempEl.textContent = formatTemperature(NaN);
        }
      }
    });
  });

  weatherLocationBtns.forEach(btn => {
    btn.addEventListener('click', () => {
      const loc = btn.dataset.loc;
      if (!loc || vutamoSettings.weatherLocationMode === loc) return;
      vutamoSettings.weatherLocationMode = loc;
      saveVutamoSettings();
      syncSettingsUI();
      if (loc === 'auto') {
        localStorage.removeItem(STORAGE_KEY_WEATHER);
        localStorage.removeItem(STORAGE_KEY_PRAYER);
        fetchWeather();
      } else if (inputWeatherCity) {
        inputWeatherCity.focus();
      }
    });
  });

  async function applyManualCityWeather() {
    if (!inputWeatherCity) return;
    const city = inputWeatherCity.value.trim();
    if (!city) {
      inputWeatherCity.focus();
      return;
    }
    vutamoSettings.weatherLocationMode = 'manual';
    vutamoSettings.weatherManualCity = city;
    saveVutamoSettings();
    syncSettingsUI();
    await fetchWeatherForCity(city, true);
  }

  if (btnApplyCity) {
    btnApplyCity.addEventListener('click', (e) => {
      e.stopPropagation();
      applyManualCityWeather();
    });
  }

  if (inputWeatherCity) {
    inputWeatherCity.addEventListener('keydown', (e) => {
      if (e.key === 'Enter') {
        e.preventDefault();
        applyManualCityWeather();
      }
    });
  }

  // Prayer & Iqama Settings Event Listeners (v3.2.0)
  if (selectPrayerMethod) {
    selectPrayerMethod.addEventListener('change', () => {
      const method = parseInt(selectPrayerMethod.value, 10) || 4;
      vutamoSettings.prayerMethod = method;
      saveVutamoSettings();
      syncSettingsUI();
      if (lastPrayerCoords) {
        fetchPrayerTimesForCoords(
          lastPrayerCoords.lat,
          lastPrayerCoords.lon,
          lastPrayerCoords.city,
          lastPrayerCoords.mode,
          lastPrayerCoords.query,
          true
        );
      } else {
        fetchWeather();
      }
    });
  }

  prayerIqamaPresetBtns.forEach(btn => {
    btn.addEventListener('click', () => {
      const preset = btn.dataset.iqama;
      if (preset && String(vutamoSettings.prayerIqamaPreset) !== preset) {
        vutamoSettings.prayerIqamaPreset = preset;
        saveVutamoSettings();
        syncSettingsUI();
        renderPrayerUI();
      }
    });
  });

  if (togglePrayerAdhanSound) {
    togglePrayerAdhanSound.addEventListener('change', () => {
      vutamoSettings.prayerAdhanSound = togglePrayerAdhanSound.checked;
      saveVutamoSettings();
      syncSettingsUI();
    });
  }

  if (togglePrayerPreIqama) {
    togglePrayerPreIqama.addEventListener('change', () => {
      vutamoSettings.prayerPreIqamaEnabled = togglePrayerPreIqama.checked;
      saveVutamoSettings();
      syncSettingsUI();
    });
  }

  prayerPreIqamaMinsBtns.forEach(btn => {
    btn.addEventListener('click', () => {
      const mins = parseInt(btn.dataset.mins, 10);
      if ((mins === 5 || mins === 10 || mins === 15) && vutamoSettings.prayerPreIqamaMinutes !== mins) {
        vutamoSettings.prayerPreIqamaMinutes = mins;
        saveVutamoSettings();
        syncSettingsUI();
      }
    });
  });

  if (togglePrayerIqamaSound) {
    togglePrayerIqamaSound.addEventListener('change', () => {
      vutamoSettings.prayerIqamaSound = togglePrayerIqamaSound.checked;
      saveVutamoSettings();
      syncSettingsUI();
    });
  }

  if (togglePrayerIqamaVoice) {
    togglePrayerIqamaVoice.addEventListener('change', () => {
      vutamoSettings.prayerIqamaVoice = togglePrayerIqamaVoice.checked;
      saveVutamoSettings();
      syncSettingsUI();
    });
  }

  function getPreviewPrayerKey() {
    if (latestPrayerData && latestPrayerData.timings) {
      const sched = buildPrayerSchedule(latestPrayerData.timings, new Date());
      const st = getActivePrayerStatus(sched, new Date());
      if (st && st.key) return st.key;
    }
    return 'Dhuhr';
  }

  if (btnTestAdhan) {
    btnTestAdhan.addEventListener('click', (e) => {
      e.stopPropagation();
      const key = getPreviewPrayerKey();
      playAdhanChime();
      showToast(t('prayerToastAdhan', { prayer: t(PRAYER_I18N_KEYS[key]) }), 'prayer', 4500);
    });
  }

  if (btnTestPreIqama) {
    btnTestPreIqama.addEventListener('click', (e) => {
      e.stopPropagation();
      const key = getPreviewPrayerKey();
      playPreIqamaChime();
      showToast(t('prayerToastPreIqama', { mins: getPreIqamaMinutes(), prayer: t(PRAYER_I18N_KEYS[key]) }), 'prayer', 4500);
    });
  }

  if (btnTestIqama) {
    btnTestIqama.addEventListener('click', (e) => {
      e.stopPropagation();
      const key = getPreviewPrayerKey();
      triggerIqamaAlert(key, true);
    });
  }

  // Backup Export / Import JSON (v3.2.0)
  function exportBackupJSON() {
    try {
      const payload = {
        app: 'vutamo-appearance',
        version: '3.2.0',
        exportedAt: new Date().toISOString(),
        settings: vutamoSettings,
        shortcuts: userShortcuts,
        favoritesOrder: JSON.parse(localStorage.getItem(STORAGE_KEY_FAVORITES) || 'null'),
        allAppsOrder: JSON.parse(localStorage.getItem(STORAGE_KEY_ALL_APPS) || 'null'),
        profile: {
          name: localStorage.getItem(STORAGE_KEY_NAME) || 'User',
          email: localStorage.getItem(STORAGE_KEY_EMAIL) || 'user@user.com',
          avatar: localStorage.getItem(STORAGE_KEY_AVATAR) || ''
        }
      };
      const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      const d = new Date();
      const stamp = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
      a.href = url;
      a.download = `vutamo-backup-${stamp}.json`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      setTimeout(() => URL.revokeObjectURL(url), 1000);
      showToast(t('backupExported'));
    } catch (err) {
      console.error('Export backup error:', err);
      showToast(t('backupInvalid'), 'error');
    }
  }

  function importBackupJSON(file) {
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const data = JSON.parse(reader.result);
        if (!data || typeof data !== 'object' || (!data.settings && !data.shortcuts)) {
          showToast(t('backupInvalid'), 'error');
          return;
        }
        if (data.settings && typeof data.settings === 'object') {
          Object.keys(vutamoSettings).forEach(k => {
            if (k in data.settings && k !== 'bgType' && k !== 'bgName') {
              vutamoSettings[k] = data.settings[k];
            }
          });
          saveVutamoSettings();
        }
        if (Array.isArray(data.shortcuts)) {
          userShortcuts = data.shortcuts.filter(s => s && typeof s.title === 'string' && typeof s.url === 'string');
          saveShortcuts();
        }
        if (Array.isArray(data.favoritesOrder)) {
          localStorage.setItem(STORAGE_KEY_FAVORITES, JSON.stringify(data.favoritesOrder));
        }
        if (Array.isArray(data.allAppsOrder)) {
          localStorage.setItem(STORAGE_KEY_ALL_APPS, JSON.stringify(data.allAppsOrder));
        }
        if (data.profile && typeof data.profile === 'object') {
          if (typeof data.profile.name === 'string') localStorage.setItem(STORAGE_KEY_NAME, data.profile.name);
          if (typeof data.profile.email === 'string') localStorage.setItem(STORAGE_KEY_EMAIL, data.profile.email);
          if (typeof data.profile.avatar === 'string') localStorage.setItem(STORAGE_KEY_AVATAR, data.profile.avatar);
        }

        applyBgBlur();
        applyBgDim();
        applyQuranFontSize();
        applyClockStyleUI();
        applyInterfaceVisibility(true);
        restoreAppsOrder();
        loadUserProfile();
        refreshQuranVerseForMode();
        applyLanguage();
        syncSettingsUI();
        initPrayerTimes();
        initWeather();
        showToast(t('backupImported'));
      } catch (err) {
        console.error('Import backup error:', err);
        showToast(t('backupInvalid'), 'error');
      }
    };
    reader.readAsText(file);
  }

  if (btnExportSettings) {
    btnExportSettings.addEventListener('click', (e) => {
      e.stopPropagation();
      exportBackupJSON();
    });
  }

  if (btnImportSettings && inputImportSettings) {
    btnImportSettings.addEventListener('click', (e) => {
      e.stopPropagation();
      inputImportSettings.click();
    });

    inputImportSettings.addEventListener('change', (e) => {
      const file = e.target.files && e.target.files[0];
      inputImportSettings.value = '';
      if (!file) return;
      importBackupJSON(file);
    });
  }

  // Interface visibility toggles (9 elements - v3.1.0)
  VISIBILITY_ELEMENTS.forEach(({ key, toggleId }) => {
    const toggleEl = document.getElementById(toggleId);
    if (!toggleEl) return;
    toggleEl.addEventListener('change', () => {
      vutamoSettings[key] = toggleEl.checked;
      saveVutamoSettings();
      applyInterfaceVisibility(true);
      if (key === 'showClock') startAnalogAnimationIfNeeded();
      syncSettingsUI();
    });
  });

  if (btnShowAllElements) {
    btnShowAllElements.addEventListener('click', (e) => {
      e.stopPropagation();
      VISIBILITY_ELEMENTS.forEach(({ key }) => {
        vutamoSettings[key] = true;
      });
      saveVutamoSettings();
      applyInterfaceVisibility(true);
      startAnalogAnimationIfNeeded();
      syncSettingsUI();
      showToast(t('toastAllRestored'));
    });
  }

  applyLanguage();
  syncSettingsUI();
});



