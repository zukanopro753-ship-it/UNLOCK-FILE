document.addEventListener('DOMContentLoaded', () => {
  // Elements
  const keyInput = document.getElementById('key-input');
  const btnValidate = document.getElementById('btn-validate');
  const logBox = document.getElementById('log');
  const loginSection = document.getElementById('login-section');
  const statusSection = document.getElementById('status-section');
  const functionsSection = document.getElementById('functions-section');
  const keyStatusSpan = document.getElementById('key-status');
  const countdownSpan = document.getElementById('countdown');
  const deviceInfoSpan = document.getElementById('device-info');
  const btnLogout = document.getElementById('btn-logout');
  const openGameBtn = document.getElementById('btn-open-game');
  const funcCheckboxes = document.querySelectorAll('input[type="checkbox"][data-func]');

  let countdownInterval = null;

  // Blacklist keys (keys logged out)
  let blacklistKeys = JSON.parse(localStorage.getItem('blacklistKeys') || '[]');

  // Log function
  function log(message) {
    const now = new Date();
    const time = now.toLocaleTimeString();
    logBox.textContent = `[${time}] ${message}\n` + logBox.textContent;
  }

  // Show toast
  function showToast(msg, duration = 2500) {
    let toast = document.querySelector('.toast');
    if (!toast) {
      toast = document.createElement('div');
      toast.className = 'toast';
      document.body.appendChild(toast);
    }
    toast.textContent = msg;
    toast.classList.add('show');
    clearTimeout(toast._timeout);
    toast._timeout = setTimeout(() => {
      toast.classList.remove('show');
    }, duration);
  }

  // Check key format
  // Format: Phong-<number><unit>
  // unit: phút, h, d, m, y (minute, hour, day, month, year)
  // Examples: Phong-2phút, Phong-1h, Phong-3d, Phong-1m, Phong-1y
  function validateKeyFormat(key) {
    if (!key) return false;
    key = key.toLowerCase();
    if (!key.startsWith('phong-')) return false;
    const timePart = key.slice(6).trim();
    const regex = /^(\d+)(phút|h|d|m|y)$/;
    return regex.test(timePart);
  }

  // Get duration ms from key
  function getDurationFromKey(key) {
    key = key.toLowerCase();
    const timePart = key.slice(6).trim();
    const match = timePart.match(/^(\d+)(phút|h|d|m|y)$/);
    if (!match) return 0;
    const num = parseInt(match[1]);
    const unit = match[2];
    switch (unit) {
      case 'phút': return num * 60 * 1000;
      case 'h': return num * 60 * 60 * 1000;
      case 'd': return num * 24 * 60 * 60 * 1000;
      case 'm': return num * 30 * 24 * 60 * 60 * 1000;
      case 'y': return num * 365 * 24 * 60 * 60 * 1000;
      default: return 0;
    }
  }

  // Save key info
  function saveKey(key, expireAt) {
    localStorage.setItem('app_key', key);
    localStorage.setItem('app_expire', expireAt.toString());
  }

  // Clear key info
  function clearKey() {
    localStorage.removeItem('app_key');
    localStorage.removeItem('app_expire');
  }

  // Check if key valid
  function isKeyValid() {
    const key = localStorage.getItem('app_key');
    const expire = Number(localStorage.getItem('app_expire') || 0);
    if (!key || !expire) return false;
    return Date.now() < expire;
  }

  // Blacklist functions
  function isBlacklisted(key) {
    return blacklistKeys.includes(key);
  }

  function addBlacklist(key) {
    if (!blacklistKeys.includes(key)) {
      blacklistKeys.push(key);
      localStorage.setItem('blacklistKeys', JSON.stringify(blacklistKeys));
    }
  }

  // Format remaining time for countdown display
  function formatTime(ms) {
    if (ms <= 0) return '00:00:00';
    const totalSeconds = Math.floor(ms / 1000);
    const h = Math.floor(totalSeconds / 3600).toString().padStart(2, '0');
    const m = Math.floor((totalSeconds % 3600) / 60).toString().padStart(2, '0');
    const s = (totalSeconds % 60).toString().padStart(2, '0');
    return `${h}:${m}:${s}`;
  }

  // Update device info in Vietnamese
  function updateDeviceInfo() {
    const ua = navigator.userAgent;
    let device = 'Thiết bị không xác định';
    let version = 'Phiên bản không xác định';

    if (/android/i.test(ua)) {
      device = 'Thiết bị Android';
      const match = ua.match(/Android\s([\d\.]+)/);
      version = match ? match[1] : version;
    } else if (/iphone|ipad|ipod/i.test(ua)) {
      device = 'Thiết bị iOS';
      const match = ua.match(/OS\s([\d_]+)/);
      version = match ? match[1].replace(/_/g, '.') : version;
    } else if (/windows/i.test(ua)) {
      device = 'Windows PC';
      const match = ua.match(/Windows NT\s([\d\.]+)/);
      version = match ? match[1] : version;
    } else if (/macintosh/i.test(ua)) {
      device = 'Máy Mac';
      const match = ua.match(/Mac OS X\s([\d_]+)/);
      version = match ? match[1].replace(/_/g, '.') : version;
    }

    deviceInfoSpan.textContent = `${device} - Phiên bản: ${version}`;
  }

  // Load functions state from localStorage
  function saveFuncState(name, checked) {
    localStorage.setItem('func_' + name, checked ? '1' : '0');
  }

  function loadFuncState(name) {
    return localStorage.getItem('func_' + name) === '1';
  }

  function loadFuncCheckboxes() {
    funcCheckboxes.forEach(chk => {
      chk.checked = loadFuncState(chk.dataset.func);
      chk.disabled = false;
    });
  }

  function updateFuncCheckboxes(enabled) {
    funcCheckboxes.forEach(chk => {
      chk.disabled = !enabled;
      if (!enabled) chk.checked = false;
    });
  }

  // Start countdown timer
  function startCountdown() {
    if (countdownInterval) clearInterval(countdownInterval);

    countdownInterval = setInterval(() => {
      const expire = Number(localStorage.getItem('app_expire') || 0);
      const remain = expire - Date.now();

      if (remain <= 0) {
        clearInterval(countdownInterval);
        log('🔴 Key đã hết hạn, vui lòng nhập lại key mới.');
        keyStatusSpan.textContent = 'OFFLINE';
        countdownSpan.textContent = '00:00:00';
        updateFuncCheckboxes(false);
        statusSection.classList.add('hidden');
        functionsSection.classList.add('hidden');
        loginSection.classList.remove('hidden');
        clearKey();
        stopEffects();
        showToast('Key đã hết hạn, liên hệ admin để mua key mới.', 4000);
        addBlacklist(localStorage.getItem('app_key') || '');
        return;
      }

      countdownSpan.textContent = formatTime(remain);
    }, 1000);
  }

  // Effects: rainbow background + bubbles
  function startEffects() {
    document.body.classList.add('rainbow-bg');
  }

  function stopEffects() {
    document.body.classList.remove('rainbow-bg');
  }

  // Create bubble animation (optional)
  let bubbleInterval = null