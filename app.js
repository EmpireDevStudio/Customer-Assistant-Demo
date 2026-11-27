/* ==========================================================================
   TABLESIDE — Modular Vanilla ES6+ Engine (Zero Dependencies)
   ========================================================================== */
(() => {
  'use strict';

  // ------------------------------------------------------------------------
  // 0. ONBOARDING & DEMO MODE CONFIGURATION (Edit Here)
  // ------------------------------------------------------------------------
  const TOUR_CONFIG = {
    demoMode: true,                   // Enable/disable the 5-minute demo follow-up
    autoStartForFirstTimeUsers: true, // Automatically show Welcome Screen on first visit
    demoNotificationDelayMs: 300000,  // 5 minutes (300,000 ms) after entering the app
    websiteUrl: '',                   // Set main website URL (e.g. 'https://example.com')
    contactUrl: '',                   // Set contact URL or mailto (e.g. 'mailto:hello@example.com')
    allowReplay: true,                // Allow users to replay the guided tour anytime
    storageNamespace: 'ts_onboarding_v1'
  };

  // Data-driven guided tour steps (edit, add, remove, or reorder safely)
  const TOUR_STEPS = [
    {
      id: 'step-context',
      target: '[data-tour="env-pill"]',
      kicker: 'LIVE CONTEXT',
      title: 'Weather & Meal-Hour Radar',
      description: 'Tableside checks your local weather and the time of day automatically—so rainy evenings lean cozy and warm afternoons stay crisp.',
      preferredPosition: 'bottom',
      mood: 'curious',
      ensureView: 'view-home'
    },
    {
      id: 'step-solo',
      target: '[data-tour="solo-play"]',
      kicker: 'SOLO 20Q',
      title: '20 Quick Swipes, Zero Guesswork',
      description: 'Swipe right for Yes, left for No, or down for Maybe. Key cards even flip over so you can set a budget cap, spice limit, or texture vibe mid-game.',
      preferredPosition: 'bottom',
      mood: 'excited',
      ensureView: 'view-home'
    },
    {
      id: 'step-group',
      target: '[data-tour="group-table"]',
      kicker: 'TABLE MODE',
      title: 'Pass One Phone Around the Table',
      description: 'Dining with friends? Add 2 to 8 diners and pass the phone—everyone answers the same question in turn, and Tableside builds one unified Order Ticket.',
      preferredPosition: 'bottom',
      mood: 'pointing',
      ensureView: 'view-home'
    },
    {
      id: 'step-menu',
      target: '[data-tour="menu-browse"]',
      kicker: 'DIRECT ORDER',
      title: 'Browse & Order Straight from the Menu',
      description: 'Already know what you want? Open the full Starlight Diner menu, filter by category, and tap + ADD to build a server-ready ticket anytime.',
      preferredPosition: 'bottom',
      mood: 'curious',
      ensureView: 'view-home'
    },
    {
      id: 'step-dna',
      target: '[data-tour="flavor-dna"]',
      kicker: 'FLAVOR DNA',
      title: 'Your Personal Taste Radar',
      description: 'Each completed 20Q round sharpens your 7-axis Flavor DNA chart and tracks your favorite categories, go-to pairings, and dining hours.',
      preferredPosition: 'top',
      mood: 'excited',
      ensureView: 'view-home'
    },
    {
      id: 'step-profile',
      target: '[data-tour="saved-profile"]',
      kicker: 'SAFETY SHIELD',
      title: 'Always-On Allergy & Diet Protection',
      description: 'Set your allergies, dietary rules, and max heat level here. Ineligible dishes are filtered out automatically, and allergies are flagged in red on your ticket.',
      preferredPosition: 'top',
      mood: 'pointing',
      ensureView: 'view-home'
    },
    {
      id: 'step-privacy',
      target: '[data-tour="privacy-settings"]',
      kicker: 'ON DEVICE',
      title: '100% Local Privacy & Replay Controls',
      description: 'Your taste profile and order history stay strictly in your browser—no accounts or servers. Open Settings anytime to toggle animations, reset data, or replay this tour.',
      preferredPosition: 'bottom',
      mood: 'happy',
      ensureView: 'view-home'
    }
  ];

  const DINER_COLORS = ['#D93829', '#1F8A8C', '#E8A828', '#2952A3', '#E66C2C', '#7C3A82', '#2E7D32', '#B8336A'];
  const ALLERGENS = ['dairy', 'gluten', 'nuts', 'shellfish', 'soy', 'eggs', 'sesame'];
  const DIETARY_RULES = ['vegan', 'vegetarian', 'glutenFree', 'dairyFree'];
  const FLAVOR_AXES = ['savory', 'salty', 'sweet', 'sour', 'spicy', 'rich', 'fresh'];
  const FLOATING_FOOD_ICONS = ['🍔', '🍟', '🥞', '🥤', '🥧', '🌭', '🥗', '🍳', '🍦', '🍗', '🧀', '🍋', '☕', '🍪', '🥓'];

  const haptic = (ms = 12) => {
    try { if (navigator.vibrate) navigator.vibrate(ms); } catch {}
  };

  // ------------------------------------------------------------------------
  // 1. StorageManager
  // ------------------------------------------------------------------------
  const StorageManager = {
    KEYS: {
      PROFILE: 'ts_user_profile_v1',
      HISTORY: 'ts_order_history_v1',
      SETTINGS: 'ts_app_settings_v1',
      TELEMETRY: 'ts_internal_signals_v1'
    },
    safeGet(key, fallback) {
      try {
        const raw = localStorage.getItem(key);
        return raw ? JSON.parse(raw) : fallback;
      } catch { return fallback; }
    },
    safeSet(key, val) {
      try { localStorage.setItem(key, JSON.stringify(val)); } catch {}
    },
    getProfile() {
      return this.safeGet(this.KEYS.PROFILE, {
        gamesPlayed: 0,
        allergies: [],
        dietary: [],
        maxSpice: 3,
        flavorSums: { savory: 5, salty: 5, sweet: 5, sour: 4, spicy: 3, rich: 5, fresh: 5 },
        categoryCounts: {},
        pairingCounts: {},
        periodCounts: {},
        totalSpendSum: 0
      });
    },
    saveProfile(p) { this.safeSet(this.KEYS.PROFILE, p); },
    getHistory() { return this.safeGet(this.KEYS.HISTORY, []); },
    saveHistory(h) { this.safeSet(this.KEYS.HISTORY, h.slice(0, 20)); },
    getSettings() { return this.safeGet(this.KEYS.SETTINGS, { soundEnabled: true, floatingIconsEnabled: true }); },
    saveSettings(s) { this.safeSet(this.KEYS.SETTINGS, s); },
    getTelemetry() {
      return this.safeGet(this.KEYS.TELEMETRY, {
        avgDecisionMs: 2200,
        undoCount: 0,
        maybeRate: 0,
        budgetAbortCount: 0,
        upsellRejectStreak: 0,
        overrideCount: 0,
        weatherSensitivity: 1.0,
        hiddenFlavorDelta: { savory: 0, salty: 0, sweet: 0, sour: 0, spicy: 0, rich: 0, fresh: 0 }
      });
    },
    saveTelemetry(t) { this.safeSet(this.KEYS.TELEMETRY, t); },
    resetScope(scope) {
      try {
        if (scope === 'stats' || scope === 'all') {
          const p = this.getProfile();
          p.gamesPlayed = 0;
          p.flavorSums = { savory: 5, salty: 5, sweet: 5, sour: 4, spicy: 3, rich: 5, fresh: 5 };
          p.categoryCounts = {};
          p.pairingCounts = {};
          p.periodCounts = {};
          p.totalSpendSum = 0;
          this.saveProfile(p);
        }
        if (scope === 'prefs' || scope === 'all') {
          const p = this.getProfile();
          p.allergies = [];
          p.dietary = [];
          p.maxSpice = 3;
          this.saveProfile(p);
        }
        if (scope === 'history' || scope === 'all') {
          localStorage.removeItem(this.KEYS.HISTORY);
        }
        if (scope === 'all') {
          localStorage.removeItem(this.KEYS.PROFILE);
          localStorage.removeItem(this.KEYS.TELEMETRY);
        }
      } catch {}
    }
  };

  // ------------------------------------------------------------------------
  // 2. FloatingFoodBg (15 Unique Icons Drifting Bottom -> Top)
  // ------------------------------------------------------------------------
  const FloatingFoodBg = {
    enabled: true,
    init() {
      const settings = StorageManager.getSettings();
      this.enabled = settings.floatingIconsEnabled !== false;
      const layer = document.getElementById('floating-bg-layer');
      if (!layer) return;

      layer.innerHTML = FLOATING_FOOD_ICONS.map((icon, idx) => {
        const left = (4 + ((idx * 6.2) % 88) + (Math.random() * 4 - 2)).toFixed(1);
        const dur = (15 + (idx % 5) * 3.1 + Math.random() * 2.5).toFixed(1);
        const delay = (-Math.random() * 18).toFixed(1);
        const size = (1.35 + (idx % 3) * 0.45).toFixed(2);
        const sway = ((idx % 2 === 0 ? 1 : -1) * (14 + (idx % 4) * 7)).toFixed(0);
        const rotMid = ((idx % 2 === 0 ? 1 : -1) * (8 + (idx % 5) * 4)).toFixed(0);
        const rotEnd = ((idx % 2 === 0 ? -1 : 1) * (10 + (idx % 4) * 5)).toFixed(0);
        const maxOp = (0.20 + (idx % 3) * 0.05).toFixed(2);
        return `<span class="float-food-icon" style="left:${left}%;font-size:${size}rem;--dur:${dur}s;--delay:${delay}s;--sway:${sway}px;--rot-mid:${rotMid}deg;--rot-end:${rotEnd}deg;--max-op:${maxOp}">${icon}</span>`;
      }).join('');

      this.applyVisibility();
    },
    applyVisibility() {
      const layer = document.getElementById('floating-bg-layer');
      if (layer) layer.classList.toggle('is-paused', !this.enabled);
      const btn = document.getElementById('btn-toggle-bg-icons');
      if (btn) {
        btn.textContent = this.enabled ? 'ON' : 'OFF';
        btn.classList.toggle('active', this.enabled);
        btn.setAttribute('aria-pressed', String(this.enabled));
      }
    },
    toggle() {
      this.enabled = !this.enabled;
      const s = StorageManager.getSettings();
      s.floatingIconsEnabled = this.enabled;
      StorageManager.saveSettings(s);
      this.applyVisibility();
    }
  };

  // ------------------------------------------------------------------------
  // 3. AudioEngine
  // ------------------------------------------------------------------------
  const AudioEngine = {
    ctx: null,
    enabled: true,
    init() { this.enabled = StorageManager.getSettings().soundEnabled !== false; },
    ensureCtx() {
      if (!this.enabled) return null;
      if (!this.ctx) {
        const AC = window.AudioContext || window.webkitAudioContext;
        if (AC) this.ctx = new AC();
      }
      if (this.ctx && this.ctx.state === 'suspended') this.ctx.resume().catch(() => {});
      return this.ctx;
    },
    playSwipe(dir) {
      const ctx = this.ensureCtx();
      if (!ctx) return;
      const now = ctx.currentTime;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = dir === 'down' ? 'triangle' : 'sine';
      const startFreq = dir === 'right' ? 320 : dir === 'left' ? 240 : 180;
      const endFreq = dir === 'right' ? 520 : dir === 'left' ? 140 : 160;
      osc.frequency.setValueAtTime(startFreq, now);
      osc.frequency.exponentialRampToValueAtTime(endFreq, now + 0.11);
      gain.gain.setValueAtTime(0.12, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.12);
      osc.connect(gain).connect(ctx.destination);
      osc.start(now);
      osc.stop(now + 0.12);
    },
    playFlip() {
      const ctx = this.ensureCtx();
      if (!ctx) return;
      const now = ctx.currentTime;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'square';
      osc.frequency.setValueAtTime(440, now);
      osc.frequency.setValueAtTime(660, now + 0.05);
      gain.gain.setValueAtTime(0.06, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.11);
      osc.connect(gain).connect(ctx.destination);
      osc.start(now);
      osc.stop(now + 0.11);
    },
    playClick() {
      const ctx = this.ensureCtx();
      if (!ctx) return;
      const now = ctx.currentTime;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(780, now);
      gain.gain.setValueAtTime(0.07, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.045);
      osc.connect(gain).connect(ctx.destination);
      osc.start(now);
      osc.stop(now + 0.05);
    },
    playUndo() {
      const ctx = this.ensureCtx();
      if (!ctx) return;
      const now = ctx.currentTime;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(480, now);
      osc.frequency.exponentialRampToValueAtTime(220, now + 0.14);
      gain.gain.setValueAtTime(0.1, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.15);
      osc.connect(gain).connect(ctx.destination);
      osc.start(now);
      osc.stop(now + 0.15);
    },
    playBell() {
      const ctx = this.ensureCtx();
      if (!ctx) return;
      const now = ctx.currentTime;
      [1046.5, 2093, 3136].forEach((freq, idx) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(freq, now);
        gain.gain.setValueAtTime(0.14 / (idx + 1), now);
        gain.gain.exponentialRampToValueAtTime(0.0008, now + 0.75);
        osc.connect(gain).connect(ctx.destination);
        osc.start(now);
        osc.stop(now + 0.76);
      });
    }
  };

  // ------------------------------------------------------------------------
  // 4. ContextEngine
  // ------------------------------------------------------------------------
  const ContextEngine = {
    state: { tempC: 19, condition: 'mild', mealPeriod: 'lunch', cityLabel: 'Local' },
    resolveMealPeriod(meta) {
      const now = new Date();
      const mins = now.getHours() * 60 + now.getMinutes();
      const toMins = (hhmm) => { const [h, m] = hhmm.split(':').map(Number); return h * 60 + m; };
      for (const [name, range] of Object.entries(meta.mealPeriods || {})) {
        const s = toMins(range.start), e = toMins(range.end);
        if (s < e ? (mins >= s && mins < e) : (mins >= s || mins < e)) return name;
      }
      return 'lunch';
    },
    async init(meta) {
      this.state.mealPeriod = this.resolveMealPeriod(meta);
      this.state.cityLabel = meta.defaultCity || 'Local';
      let lat = meta.defaultCoords?.lat ?? 41.8781;
      let lon = meta.defaultCoords?.lon ?? -87.6298;
      if (navigator.geolocation) {
        try {
          const pos = await new Promise((res, rej) => navigator.geolocation.getCurrentPosition(res, rej, { timeout: 2500 }));
          lat = pos.coords.latitude;
          lon = pos.coords.longitude;
        } catch {}
      }
      try {
        const url = `https://api.open-meteo.com/v1/forecast?latitude=${lat.toFixed(3)}&longitude=${lon.toFixed(3)}&current=temperature_2m,precipitation,weather_code&timezone=auto`;
        const resp = await fetch(url);
        if (resp.ok) {
          const data = await resp.json();
          const cur = data.current || {};
          const temp = typeof cur.temperature_2m === 'number' ? cur.temperature_2m : 19;
          const precip = cur.precipitation || 0;
          const code = cur.weather_code || 0;
          this.state.tempC = Math.round(temp);
          if (precip > 0.2 || (code >= 51 && code <= 99)) this.state.condition = 'rainy';
          else if (temp <= 11) this.state.condition = 'cold';
          else if (temp >= 26) this.state.condition = 'hot';
          else this.state.condition = 'clear';
        }
      } catch {}
    },
    formatPrice(amount, meta) {
      try {
        return new Intl.NumberFormat(meta.locale || 'en-US', { style: 'currency', currency: meta.currency || 'USD' }).format(amount);
      } catch {
        return `$${Number(amount).toFixed(2)}`;
      }
    }
  };

  // ------------------------------------------------------------------------
  // 5. QuestionEngine
  // ------------------------------------------------------------------------
  const QUESTION_BANK = [
    { id: 'q-comfort', cat: 'MOOD', icon: '🍔', text: 'Are you craving warm, hearty comfort food right now?', sub: 'Burgers, melts, or rich classics.', weights: { savory: 3, rich: 3, heaviness: 2 }, temp: 'hot' },
    { id: 'q-allergy-flip', cat: 'SAFETY', icon: '🛡️', text: 'Any allergies or dietary rules we need to protect?', sub: 'Swipe YES to toggle allergies & diet on the back.', flipType: 'allergy', anchorStep: 2 },
    { id: 'q-fresh', cat: 'VIBE', icon: '🥗', text: 'Want something crisp, light, and refreshing instead?', sub: 'Salads, slaws, and bright flavors.', weights: { fresh: 4, sour: 2, heaviness: -3 }, temp: 'cold' },
    { id: 'q-sweet', cat: 'FLAVOR', icon: '🥞', text: 'Is your sweet tooth calling the shots today?', sub: 'Griddle cakes, shakes, or sweet glazes.', weights: { sweet: 4, savory: -2 } },
    { id: 'q-budget-flip', cat: 'BUDGET', icon: '💵', text: 'Are we keeping an eye on the budget today?', sub: 'Swipe YES to set a price cap (also hides upsells).', flipType: 'budget', anchorStep: 5 },
    { id: 'q-crispy', cat: 'TEXTURE', icon: '🍟', text: 'Do you want serious crunch in every bite?', sub: 'Crispy coatings, fries, or toasted bread.', texture: 'crispy', weights: { salty: 2 } },
    { id: 'q-savory', cat: 'FLAVOR', icon: '🧀', text: 'Craving bold, savory, umami-packed richness?', sub: 'Seared meats, melted cheese, deep flavor.', weights: { savory: 4, rich: 3 } },
    { id: 'q-brothy', cat: 'TEXTURE', icon: '🍲', text: 'Does something warm, soupy, or saucy sound good?', sub: 'Bisques, dips, and cozy bowls.', texture: 'brothy', temp: 'hot' },
    { id: 'q-tangy', cat: 'FLAVOR', icon: '🍋', text: 'Do you like bright, tangy, or citrusy zip?', sub: 'Pickles, lemon, vinegar, or tart fruit.', weights: { sour: 4, fresh: 2 } },
    { id: 'q-spice-flip', cat: 'HEAT', icon: '🌶️', text: 'Up for some spicy kick or bold heat today?', sub: 'Swipe YES to dial in your exact heat limit.', flipType: 'spice', anchorStep: 10 },
    { id: 'q-quick', cat: 'PACE', icon: '⏱️', text: 'In a hurry and want something quick out of the kitchen?', sub: 'Fast prep dishes ready in under 10 mins.', fastPrep: true },
    { id: 'q-melty', cat: 'TEXTURE', icon: '🧈', text: 'Does gooey melted cheese or creamy richness sound right?', sub: 'Melts, cheddar sauces, or velvety textures.', texture: 'melty', weights: { rich: 3 } },
    { id: 'q-salty', cat: 'FLAVOR', icon: '🧂', text: 'Craving something classic and satisfyingly salty?', sub: 'Seasoned fries, seared patties, crisp bacon.', weights: { salty: 4 } },
    { id: 'q-breakfast', cat: 'STYLE', icon: '🍳', text: 'In the mood for breakfast-style diner classics?', sub: 'Eggs, griddle cakes, and morning favorites.', periodHint: 'breakfast' },
    { id: 'q-texture-flip', cat: 'VIBE', icon: '✨', text: 'Got a very specific texture or vibe in mind?', sub: 'Swipe YES to pick your exact texture craving.', flipType: 'texture', anchorStep: 15 },
    { id: 'q-handheld', cat: 'FORMAT', icon: '🥪', text: 'Do you want a handheld burger, melt, or sandwich?', sub: 'Two-hand diner classics.', keywordHint: ['melt', 'burger', 'chicken', 'dip'] },
    { id: 'q-treat', cat: 'INDULGE', icon: '🌟', text: 'Want to treat yourself to a Chef’s Special today?', sub: 'Signature house favorites.', preferSpecial: true },
    { id: 'q-cold-plate', cat: 'TEMP', icon: '🧊', text: 'Prefer your meal chilled or room-temp rather than piping hot?', sub: 'Cool salads and crisp plates.', temp: 'cold' },
    { id: 'q-late-crave', cat: 'VIBE', icon: '🌙', text: 'Feeling a bold, late-night diner style indulgence?', sub: 'Big flavor, zero regrets.', weights: { rich: 3, salty: 2, heaviness: 2 } },
    { id: 'q-classic', cat: 'STYLE', icon: '🍽️', text: 'Stick to timeless, crowd-pleasing flavors over experimental ones?', sub: 'Safe, beloved diner staples.', preferClassic: true },
    { id: 'q-fluffy', cat: 'TEXTURE', icon: '🧇', text: 'How about something soft, fluffy, or flaky?', sub: 'Brioche, pancakes, or tender fish.', texture: 'fluffy' },
    { id: 'q-lean', cat: 'BODY', icon: '🌿', text: 'Want to leave feeling light rather than stuffed?', sub: 'Lower heaviness, balanced portions.', weights: { heaviness: -3, fresh: 2 } },
    { id: 'q-juicy', cat: 'TEXTURE', icon: '🥩', text: 'Looking for something juicy and seared off the grill?', sub: 'Steaks, patties, and brined chicken.', texture: 'juicy' },
    { id: 'q-sweet-savory', cat: 'FLAVOR', icon: '🍯', text: 'Enjoy a mix of sweet & savory on the same plate?', sub: 'Caramelized onions, glazes, or maple.', weights: { sweet: 2, savory: 2 } },
    { id: 'q-no-mess', cat: 'FORMAT', icon: '🍴', text: 'Prefer a fork-and-knife plate over a messy sandwich?', sub: 'Neat sit-down plates.', keywordHint: ['steak', 'cobb', 'bisque', 'stack'] }
  ];

  const QuestionEngine = {
    createPlayerState(baseProfile) {
      return {
        askedIds: [],
        historyStack: [],
        flavorVec: { savory: 0, salty: 0, sweet: 0, sour: 0, spicy: 0, rich: 0, fresh: 0 },
        heavinessBias: 0,
        tempPref: null,
        textures: [],
        allergies: [...(baseProfile.allergies || [])],
        dietary: [...(baseProfile.dietary || [])],
        maxSpice: baseProfile.maxSpice ?? 3,
        budgetCap: null,
        budgetActive: false,
        fastPrep: false,
        preferSpecial: false,
        maybeCount: 0,
        questionStartTs: performance.now()
      };
    },
    pickNextQuestion(stepNumber, askedPoolIds, viableItems) {
      const anchor = QUESTION_BANK.find(q => q.anchorStep === stepNumber && !askedPoolIds.includes(q.id));
      if (anchor) return anchor;

      const remaining = QUESTION_BANK.filter(q => !askedPoolIds.includes(q.id) && !q.anchorStep);
      if (remaining.length === 0) return QUESTION_BANK[stepNumber % QUESTION_BANK.length];

      const lastCat = askedPoolIds.length ? QUESTION_BANK.find(q => q.id === askedPoolIds[askedPoolIds.length - 1])?.cat : null;
      let bestQ = remaining[0], bestGain = -Infinity;

      for (const q of remaining) {
        let yesMatches = 0;
        for (const item of viableItems) {
          if (q.texture && item.textures?.includes(q.texture)) yesMatches++;
          else if (q.temp && item.temperature === q.temp) yesMatches++;
          else if (q.weights) {
            const topAxis = Object.keys(q.weights)[0];
            if ((item.flavorProfile?.[topAxis] || 0) >= 6) yesMatches++;
          } else yesMatches += 0.5;
        }
        const ratio = viableItems.length ? yesMatches / viableItems.length : 0.5;
        let gain = 1 - Math.abs(ratio - 0.5) * 2;
        if (q.cat === lastCat) gain -= 0.4;
        gain += Math.random() * 0.08;
        if (gain > bestGain) { bestGain = gain; bestQ = q; }
      }
      return bestQ;
    }
  };

  // ------------------------------------------------------------------------
  // 6. TelemetryEngine (100% Invisible)
  // ------------------------------------------------------------------------
  const TelemetryEngine = {
    recordSwipe(question, dir, decisionMs, playerState) {
      const tel = StorageManager.getTelemetry();
      tel.avgDecisionMs = Math.round(tel.avgDecisionMs * 0.85 + decisionMs * 0.15);
      if (dir === 'down') playerState.maybeCount++;
      if (playerState.askedIds.length >= 19) {
        tel.maybeRate = Number((tel.maybeRate * 0.7 + (playerState.maybeCount / 20) * 0.3).toFixed(2));
      }
      StorageManager.saveTelemetry(tel);
    },
    recordUndo() { const t = StorageManager.getTelemetry(); t.undoCount++; StorageManager.saveTelemetry(t); },
    recordBudgetAbort() { const t = StorageManager.getTelemetry(); t.budgetAbortCount++; StorageManager.saveTelemetry(t); },
    recordUpsellAction(accepted) { const t = StorageManager.getTelemetry(); t.upsellRejectStreak = accepted ? 0 : t.upsellRejectStreak + 1; StorageManager.saveTelemetry(t); },
    recordRunnerUpOverride(topItem, chosenItem) {
      if (!topItem || !chosenItem || topItem.id === chosenItem.id) return;
      const tel = StorageManager.getTelemetry();
      tel.overrideCount++;
      for (const axis of FLAVOR_AXES) {
        const diff = (chosenItem.flavorProfile?.[axis] || 0) - (topItem.flavorProfile?.[axis] || 0);
        tel.hiddenFlavorDelta[axis] = Math.max(-5, Math.min(5, (tel.hiddenFlavorDelta[axis] || 0) + diff * 0.15));
      }
      StorageManager.saveTelemetry(tel);
    }
  };

  // ------------------------------------------------------------------------
  // 7. ScoringEngine & PairingEngine
  // ------------------------------------------------------------------------
  const ScoringEngine = {
    filterViable(items, playerState, categories = ['mains']) {
      return items.filter(item => {
        if (item.is86d) return false;
        if (categories && !categories.includes(item.category)) return false;
        if (playerState.allergies.some(a => item.allergens?.includes(a))) return false;
        if (playerState.dietary.some(d => !item.dietary?.includes(d))) return false;
        if (item.spiceLevel > playerState.maxSpice) return false;
        if (playerState.budgetActive && playerState.budgetCap && item.price > playerState.budgetCap) return false;
        return true;
      });
    },
    scoreItems(items, playerState, meta) {
      const tel = StorageManager.getTelemetry();
      const env = ContextEngine.state;
      const profile = StorageManager.getProfile();
      const viable = this.filterViable(items, playerState, ['mains']);
      const pool = viable.length ? viable : items.filter(i => !i.is86d && i.category === 'mains');

      const scored = pool.map(item => {
        let qScore = 0;
        for (const axis of FLAVOR_AXES) {
          qScore += (playerState.flavorVec[axis] || 0) * ((item.flavorProfile?.[axis] || 0) / 10) * 3.2;
        }
        if (playerState.tempPref && item.temperature === playerState.tempPref) qScore += 10;
        for (const tex of playerState.textures) if (item.textures?.includes(tex)) qScore += 7;
        if (playerState.fastPrep && item.prepTimeMins <= 10) qScore += 8;

        let envScore = 0;
        if (item.weatherAffinity?.includes(env.condition)) envScore += 10 * tel.weatherSensitivity;
        if (item.mealPeriods?.includes(env.mealPeriod)) envScore += 14;

        let profScore = 0;
        for (const axis of FLAVOR_AXES) profScore += ((profile.flavorSums?.[axis] || 5) / 10) * ((item.flavorProfile?.[axis] || 0) / 10) * 2;

        let bizScore = 0;
        if (item.isChefSpecial) bizScore += (meta.weights?.chefSpecialBoost ?? 12);
        if (item.marginTier === 'high') bizScore += (meta.weights?.highMarginBoost ?? 8);
        if (tel.maybeRate > 0.35 && item.isChefSpecial) bizScore += 8;

        let secretScore = 0;
        for (const axis of FLAVOR_AXES) secretScore += (tel.hiddenFlavorDelta?.[axis] || 0) * ((item.flavorProfile?.[axis] || 0) / 10);

        const total = qScore + envScore + profScore + bizScore + secretScore;
        const posTotal = Math.max(1, Math.abs(qScore) + envScore + profScore + bizScore);
        return {
          item,
          score: total,
          breakdown: {
            swipesPct: Math.max(20, Math.min(70, Math.round((Math.abs(qScore) / posTotal) * 100))),
            envPct: Math.max(10, Math.min(45, Math.round((envScore / posTotal) * 100))),
            dnaPct: Math.max(10, Math.min(40, Math.round(((profScore + bizScore) / posTotal) * 100)))
          }
        };
      });

      scored.sort((a, b) => b.score - a.score);
      const maxScore = scored[0]?.score || 1;
      return scored.map((entry, idx) => ({
        ...entry,
        matchPct: Math.max(68, Math.min(99, Math.round(98 - idx * 4 - Math.max(0, (maxScore - entry.score) * 0.4))))
      }));
    }
  };

  const PairingEngine = {
    getDrinkPairing(mainItem, allItems, playerState) {
      const drinks = ScoringEngine.filterViable(allItems, playerState, ['drinks']);
      if (!drinks.length) return null;
      const idealIds = mainItem.pairings?.idealDrinkIds || [];
      const explicit = drinks.find(d => idealIds.includes(d.id));
      if (explicit) return { item: explicit, reason: 'CHEF PAIRING' };

      const period = ContextEngine.state.mealPeriod;
      let best = drinks[0], bestScore = -1;
      for (const d of drinks) {
        let s = 0;
        if (mainItem.spiceLevel >= 3 && d.textures?.includes('creamy')) s += 15;
        if ((mainItem.flavorProfile?.rich || 0) >= 7 && d.textures?.includes('fizzy')) s += 14;
        if (d.mealPeriods?.includes(period)) s += 10;
        if (d.marginTier === 'high') s += 5;
        if (s > bestScore) { bestScore = s; best = d; }
      }
      return { item: best, reason: mainItem.spiceLevel >= 3 ? 'HEAT SOOTHER' : 'PALATE CLEANSER' };
    },
    getSmartUpsells(mainItem, allItems, playerState, cartIds) {
      if (playerState.budgetActive) return [];
      const tel = StorageManager.getTelemetry();
      if (tel.upsellRejectStreak >= 4) return [];
      const candidates = ScoringEngine.filterViable(allItems, playerState, ['sides', 'desserts', 'starters'])
        .filter(i => !cartIds.includes(i.id));
      const preferredIds = [...(mainItem.pairings?.idealSideIds || []), ...(mainItem.pairings?.idealDessertIds || [])];
      candidates.sort((a, b) => {
        const aScore = (preferredIds.includes(a.id) ? 20 : 0) + (a.marginTier === 'high' ? 8 : 0);
        const bScore = (preferredIds.includes(b.id) ? 20 : 0) + (b.marginTier === 'high' ? 8 : 0);
        return bScore - aScore;
      });
      return candidates.slice(0, 2);
    }
  };

  // ------------------------------------------------------------------------
  // 8. OnboardingEngine (Welcome, Spotlight Tour, Completion, 5-Min Demo)
  // ------------------------------------------------------------------------
  const OnboardingEngine = {
    state: {
      phase: 'idle', // 'idle' | 'welcome' | 'tour' | 'complete'
      stepIdx: 0,
      validSteps: [],
      demoTimerId: null,
      lastFocusedEl: null,
      rafPosId: null
    },

    getSaved() {
      return StorageManager.safeGet(TOUR_CONFIG.storageNamespace, {
        status: 'new', // 'new' | 'completed' | 'skipped'
        demoEnteredAt: null,
        demoFollowupShown: false,
        demoFollowupDismissed: false
      });
    },

    saveState(patch) {
      const current = this.getSaved();
      StorageManager.safeSet(TOUR_CONFIG.storageNamespace, { ...current, ...patch });
    },

    init() {
      this.bindEvents();
      this.applyReplayVisibility();

      const saved = this.getSaved();
      if (saved.status === 'new' && TOUR_CONFIG.autoStartForFirstTimeUsers) {
        setTimeout(() => this.openWelcome(), 220);
      } else if (saved.status === 'completed' || saved.status === 'skipped') {
        this.maybeResumeDemoTimer();
      }
    },

    applyReplayVisibility() {
      const topBtn = document.getElementById('btn-tour-replay');
      const settingsBtn = document.getElementById('btn-settings-replay-tour');
      if (topBtn) topBtn.hidden = !TOUR_CONFIG.allowReplay;
      if (settingsBtn && settingsBtn.parentElement) {
        settingsBtn.parentElement.hidden = !TOUR_CONFIG.allowReplay;
      }
    },

    openWelcome() {
      if (this.state.phase !== 'idle') return;
      this.state.lastFocusedEl = document.activeElement;
      this.state.phase = 'welcome';
      const overlay = document.getElementById('ts-welcome-overlay');
      if (!overlay) return;
      overlay.hidden = false;
      const startBtn = document.getElementById('ts-welcome-start');
      if (startBtn) setTimeout(() => startBtn.focus(), 60);
    },

    closeWelcome() {
      const overlay = document.getElementById('ts-welcome-overlay');
      if (overlay) overlay.hidden = true;
    },

    startTour(isReplay = false) {
      AudioEngine.playClick();
      haptic(10);
      this.closeWelcome();
      const privacyModal = document.getElementById('privacy-modal');
      if (privacyModal) privacyModal.hidden = true;

      if (isReplay) {
        this.state.lastFocusedEl = document.activeElement;
      }

      // Ensure home view is visible so primary tour targets exist in layout
      if (!document.getElementById('view-home')?.classList.contains('active')) {
        App.renderHome();
      }

      this.state.validSteps = TOUR_STEPS.filter(s => {
        const el = document.querySelector(s.target);
        return Boolean(el);
      });

      if (!this.state.validSteps.length) {
        this.finishTourToApp('completed');
        return;
      }

      this.state.phase = 'tour';
      this.state.stepIdx = 0;

      const layer = document.getElementById('ts-tour-layer');
      if (layer) layer.hidden = false;

      this.renderStep();
      const nextBtn = document.getElementById('ts-tour-next');
      if (nextBtn) setTimeout(() => nextBtn.focus(), 80);
    },

    renderStep() {
      const steps = this.state.validSteps;
      const step = steps[this.state.stepIdx];
      if (!step) {
        this.openCompletion();
        return;
      }

      if (step.ensureView && !document.getElementById(step.ensureView)?.classList.contains('active')) {
        App.showView(step.ensureView);
      }

      const targetEl = document.querySelector(step.target);
      if (!targetEl || targetEl.offsetParent === null) {
        // Gracefully skip missing or hidden target
        if (this.state.stepIdx < steps.length - 1) {
          this.state.stepIdx++;
          this.renderStep();
        } else {
          this.openCompletion();
        }
        return;
      }

      const panel = document.getElementById('ts-tour-panel');
      if (panel) {
        panel.classList.add('is-transitioning');
        panel.classList.remove('mood-curious', 'mood-excited', 'mood-pointing', 'mood-happy');
        if (step.mood) panel.classList.add(`mood-${step.mood}`);
      }

      const total = steps.length;
      const num = this.state.stepIdx + 1;
      document.getElementById('ts-step-counter').textContent = `${String(num).padStart(2, '0')} / ${String(total).padStart(2, '0')}`;
      document.getElementById('ts-step-kicker').textContent = step.kicker;
      document.getElementById('ts-step-title').textContent = step.title;
      document.getElementById('ts-step-desc').textContent = step.description;
      document.getElementById('ts-panel-progress-fill').style.width = `${(num / total) * 100}%`;

      const prevBtn = document.getElementById('ts-tour-prev');
      const nextBtn = document.getElementById('ts-tour-next');
      prevBtn.disabled = this.state.stepIdx === 0;
      nextBtn.textContent = num === total ? 'FINISH →' : 'NEXT →';

      // Scroll target comfortably into view before measuring
      const rect = targetEl.getBoundingClientRect();
      const outOfView = rect.top < 72 || rect.bottom > window.innerHeight - 90;
      if (outOfView) {
        targetEl.scrollIntoView({ behavior: 'smooth', block: 'center' });
        setTimeout(() => {
          this.positionSpotlightAndPanel(targetEl, step.preferredPosition);
          if (panel) panel.classList.remove('is-transitioning');
        }, 320);
      } else {
        this.positionSpotlightAndPanel(targetEl, step.preferredPosition);
        setTimeout(() => { if (panel) panel.classList.remove('is-transitioning'); }, 140);
      }
    },

    positionSpotlightAndPanel(targetEl, preferredPos = 'bottom') {
      const ring = document.getElementById('ts-spotlight-ring');
      const panel = document.getElementById('ts-tour-panel');
      if (!ring || !panel || !targetEl) return;

      const r = targetEl.getBoundingClientRect();
      const pad = 6;
      const vw = window.innerWidth;
      const vh = window.innerHeight;

      const spotTop = Math.max(4, r.top - pad);
      const spotLeft = Math.max(4, r.left - pad);
      const spotW = Math.min(vw - 8, r.width + pad * 2);
      const spotH = Math.min(vh - 8, r.height + pad * 2);

      ring.style.top = `${spotTop}px`;
      ring.style.left = `${spotLeft}px`;
      ring.style.width = `${spotW}px`;
      ring.style.height = `${spotH}px`;

      // Measure panel dimensions
      const pRect = panel.getBoundingClientRect();
      const panelW = pRect.width || Math.min(380, vw - 24);
      const panelH = pRect.height || 220;
      const gap = 14;
      const margin = 12;

      let top = 0;
      let left = 0;

      if (vw < 640) {
        // Mobile: keep centered horizontally; dock below if target is in upper half, above if lower half
        left = Math.max(margin, (vw - panelW) / 2);
        const spaceBelow = vh - (spotTop + spotH) - margin;
        const spaceAbove = spotTop - margin;
        if (preferredPos === 'top' && spaceAbove >= panelH + gap) {
          top = spotTop - panelH - gap;
        } else if (spaceBelow >= panelH + gap) {
          top = spotTop + spotH + gap;
        } else if (spaceAbove >= panelH + gap) {
          top = spotTop - panelH - gap;
        } else {
          // Fallback: anchor cleanly to opposite edge from target center
          const targetCenterY = spotTop + spotH / 2;
          top = targetCenterY > vh / 2 ? margin + 52 : vh - panelH - margin;
        }
      } else {
        // Desktop / Tablet: smart placement around target
        const spaceBelow = vh - (spotTop + spotH) - margin;
        const spaceAbove = spotTop - margin;
        left = spotLeft + spotW / 2 - panelW / 2;
        left = Math.max(margin, Math.min(vw - panelW - margin, left));

        if (preferredPos === 'top' && spaceAbove >= panelH + gap) {
          top = spotTop - panelH - gap;
        } else if (spaceBelow >= panelH + gap) {
          top = spotTop + spotH + gap;
        } else if (spaceAbove >= panelH + gap) {
          top = spotTop - panelH - gap;
        } else {
          top = Math.max(margin, Math.min(vh - panelH - margin, vh / 2 - panelH / 2));
        }
      }

      top = Math.max(margin, Math.min(vh - panelH - margin, top));
      left = Math.max(margin, Math.min(vw - panelW - margin, left));

      panel.style.top = `${Math.round(top)}px`;
      panel.style.left = `${Math.round(left)}px`;
    },

    nextStep() {
      AudioEngine.playClick();
      if (this.state.stepIdx < this.state.validSteps.length - 1) {
        this.state.stepIdx++;
        this.renderStep();
      } else {
        this.openCompletion();
      }
    },

    prevStep() {
      AudioEngine.playClick();
      if (this.state.stepIdx > 0) {
        this.state.stepIdx--;
        this.renderStep();
      }
    },

    openCompletion() {
      AudioEngine.playBell();
      haptic([15, 30, 15]);
      const tourLayer = document.getElementById('ts-tour-layer');
      if (tourLayer) tourLayer.hidden = true;

      this.state.phase = 'complete';
      const total = this.state.validSteps.length || TOUR_STEPS.length;
      const badge = document.getElementById('ts-complete-badge');
      if (badge) badge.textContent = `${String(total).padStart(2, '0')} / ${String(total).padStart(2, '0')} ✓`;

      const overlay = document.getElementById('ts-complete-overlay');
      if (overlay) overlay.hidden = false;

      const startBtn = document.getElementById('ts-complete-start');
      if (startBtn) setTimeout(() => startBtn.focus(), 60);
    },

    skipOnboarding() {
      AudioEngine.playClick();
      this.finishTourToApp('skipped');
    },

    finishTourToApp(outcomeStatus = 'completed') {
      this.closeWelcome();
      const tourLayer = document.getElementById('ts-tour-layer');
      if (tourLayer) tourLayer.hidden = true;
      const completeOverlay = document.getElementById('ts-complete-overlay');
      if (completeOverlay) completeOverlay.hidden = true;

      this.state.phase = 'idle';

      const prev = this.getSaved();
      const firstExitIntoApp = !prev.demoEnteredAt;
      this.saveState({
        status: outcomeStatus,
        demoEnteredAt: prev.demoEnteredAt || Date.now()
      });

      if (this.state.lastFocusedEl && typeof this.state.lastFocusedEl.focus === 'function') {
        try { this.state.lastFocusedEl.focus(); } catch {}
      }

      if (firstExitIntoApp) {
        this.startDemoFollowUpTimer(TOUR_CONFIG.demoNotificationDelayMs);
      } else {
        this.maybeResumeDemoTimer();
      }
    },

    // Stage 4: Five-Minute Demo Follow-Up Timer & Persistence
    maybeResumeDemoTimer() {
      if (!TOUR_CONFIG.demoMode) return;
      const saved = this.getSaved();
      if (saved.demoFollowupDismissed || saved.demoFollowupShown) return;
      if (!saved.demoEnteredAt) return;

      const elapsed = Date.now() - saved.demoEnteredAt;
      const remaining = Math.max(0, TOUR_CONFIG.demoNotificationDelayMs - elapsed);
      this.startDemoFollowUpTimer(remaining);
    },

    startDemoFollowUpTimer(delayMs) {
      if (!TOUR_CONFIG.demoMode) return;
      const saved = this.getSaved();
      if (saved.demoFollowupDismissed || saved.demoFollowupShown) return;

      if (this.state.demoTimerId) {
        clearTimeout(this.state.demoTimerId);
        this.state.demoTimerId = null;
      }

      this.state.demoTimerId = setTimeout(() => {
        this.state.demoTimerId = null;
        this.showDemoFollowUp();
      }, Math.max(0, delayMs));
    },

    showDemoFollowUp() {
      if (!TOUR_CONFIG.demoMode) return;
      if (this.state.phase !== 'idle') {
        // Wait until user finishes replaying tour before showing follow-up
        this.startDemoFollowUpTimer(4000);
        return;
      }
      const saved = this.getSaved();
      if (saved.demoFollowupDismissed || saved.demoFollowupShown) return;

      this.saveState({ demoFollowupShown: true });
      const banner = document.getElementById('ts-demo-followup');
      if (banner) {
        banner.hidden = false;
        AudioEngine.playClick();
      }
    },

    dismissDemoFollowUp() {
      AudioEngine.playClick();
      const banner = document.getElementById('ts-demo-followup');
      if (banner) banner.hidden = true;
      this.saveState({ demoFollowupDismissed: true });
    },

    handleDemoAction(type) {
      AudioEngine.playClick();
      const url = type === 'website' ? TOUR_CONFIG.websiteUrl : TOUR_CONFIG.contactUrl;
      if (url && typeof url === 'string' && url.trim().length > 0) {
        window.open(url.trim(), '_blank', 'noopener,noreferrer');
      } else {
        const label = type === 'website' ? 'websiteUrl' : 'contactUrl';
        App.showToast(`Configure ${label} in TOUR_CONFIG to enable this link.`);
      }
    },

    repositionOnViewportChange() {
      if (this.state.phase !== 'tour') return;
      if (this.state.rafPosId) cancelAnimationFrame(this.state.rafPosId);
      this.state.rafPosId = requestAnimationFrame(() => {
        const step = this.state.validSteps[this.state.stepIdx];
        if (!step) return;
        const targetEl = document.querySelector(step.target);
        if (targetEl) this.positionSpotlightAndPanel(targetEl, step.preferredPosition);
      });
    },

    bindEvents() {
      document.getElementById('ts-welcome-start')?.addEventListener('click', () => this.startTour(false));
      document.getElementById('ts-welcome-skip')?.addEventListener('click', () => this.skipOnboarding());

      document.getElementById('ts-tour-next')?.addEventListener('click', () => this.nextStep());
      document.getElementById('ts-tour-prev')?.addEventListener('click', () => this.prevStep());
      document.getElementById('ts-tour-skip')?.addEventListener('click', () => this.skipOnboarding());
      document.getElementById('ts-tour-close')?.addEventListener('click', () => this.skipOnboarding());

      document.getElementById('ts-complete-start')?.addEventListener('click', () => {
        AudioEngine.playClick();
        this.finishTourToApp('completed');
      });

      document.getElementById('btn-tour-replay')?.addEventListener('click', () => this.startTour(true));
      document.getElementById('btn-settings-replay-tour')?.addEventListener('click', () => this.startTour(true));

      document.getElementById('ts-demo-dismiss')?.addEventListener('click', () => this.dismissDemoFollowUp());
      document.getElementById('ts-demo-website')?.addEventListener('click', () => this.handleDemoAction('website'));
      document.getElementById('ts-demo-contact')?.addEventListener('click', () => this.handleDemoAction('contact'));

      window.addEventListener('resize', () => this.repositionOnViewportChange());
      window.addEventListener('scroll', () => this.repositionOnViewportChange(), { passive: true });

      document.addEventListener('visibilitychange', () => {
        if (document.visibilityState === 'visible') {
          this.maybeResumeDemoTimer();
        }
      });

      document.addEventListener('keydown', (e) => {
        if (this.state.phase === 'idle') return;
        if (e.key === 'Escape') {
          e.preventDefault();
          if (this.state.phase === 'complete') this.finishTourToApp('completed');
          else this.skipOnboarding();
        } else if (this.state.phase === 'tour') {
          if (e.key === 'ArrowRight') { e.preventDefault(); this.nextStep(); }
          else if (e.key === 'ArrowLeft') { e.preventDefault(); this.prevStep(); }
        }
      });
    }
  };

  // ------------------------------------------------------------------------
  // 9. UIController & App State
  // ------------------------------------------------------------------------
  const App = {
    menuData: null,
    mode: 'solo',
    diners: [],
    directMenuCart: [],
    activeMenuCat: 'all',
    currentStep: 1,
    currentDinerIdx: 0,
    revealDinerIdx: 0,
    roundAskedIds: [],
    roundQuestionHistory: [],
    currentStepQuestion: null,
    activeQuestion: null,
    isFlipped: false,
    pendingFlipData: {},
    activeChoice: null,
    activeRunnerIdx: 0,

    async init() {
      AudioEngine.init();
      FloatingFoodBg.init();
      await this.loadMenu();
      await ContextEngine.init(this.menuData.restaurantMeta);
      this.bindEvents();
      this.renderHeaderContext();
      this.renderHome();
      OnboardingEngine.init();
    },

    async loadMenu() {
      const inlineEl = document.getElementById('inline-menu-json');
      if (inlineEl) {
        this.menuData = JSON.parse(inlineEl.textContent);
        return;
      }
      try {
        const resp = await fetch('menu.json');
        if (resp.ok) this.menuData = await resp.json();
      } catch {}
    },

    showView(viewId) {
      document.querySelectorAll('.view').forEach(v => { v.classList.remove('active'); v.hidden = true; });
      const target = document.getElementById(viewId);
      if (target) { target.hidden = false; target.classList.add('active'); }

      const tabBar = document.getElementById('mobile-tab-bar');
      tabBar.hidden = (viewId === 'view-game');
      document.querySelectorAll('.tab-item').forEach(t => t.classList.remove('active'));
      if (viewId === 'view-home') document.getElementById('tab-home').classList.add('active');
      if (viewId === 'view-group-lobby') document.getElementById('tab-group').classList.add('active');
      if (viewId === 'view-menu') document.getElementById('tab-menu').classList.add('active');

      window.scrollTo({ top: 0, behavior: 'instant' });
    },

    showToast(msg) {
      const el = document.getElementById('toast-banner');
      el.textContent = msg;
      el.hidden = false;
      clearTimeout(this._toastTimer);
      this._toastTimer = setTimeout(() => { el.hidden = true; }, 2500);
    },

    renderHeaderContext() {
      const meta = this.menuData.restaurantMeta;
      document.getElementById('restaurant-name-label').textContent = meta.name;
      const env = ContextEngine.state;
      const iconMap = { cold: '❄️', rainy: '🌧️', hot: '🔥', clear: '☀️', mild: '🌤️' };
      document.getElementById('env-period-icon').textContent = iconMap[env.condition] || '☀️';
      document.getElementById('env-status-text').textContent = `${env.tempC}°C • ${env.mealPeriod.toUpperCase()}`;
      document.getElementById('sound-icon').textContent = AudioEngine.enabled ? '🔊' : '🔇';
    },

    computeTastePersona(profile) {
      if (profile.gamesPlayed === 0) return '★ FIRST-TIME GUEST';
      const sorted = Object.entries(profile.flavorSums || {}).sort((a, b) => b[1] - a[1]);
      const top = sorted[0]?.[0] || 'savory';
      const personas = {
        savory: '★ SAVORY CONNOISSEUR',
        sweet: '★ SWEET TOOTH ROYALTY',
        spicy: '★ HEAT SEEKER',
        fresh: '★ FRESH & CRISP PURIST',
        rich: '★ COMFORT CLASSICIST',
        salty: '★ CRUNCH CAPTAIN',
        sour: '★ TANGY TRAILBLAZER'
      };
      return personas[top] || '★ DINER REGULAR';
    },

    renderHome() {
      const profile = StorageManager.getProfile();
      const history = StorageManager.getHistory();
      const meta = this.menuData.restaurantMeta;
      const env = ContextEngine.state;

      document.getElementById('home-persona-badge').textContent = this.computeTastePersona(profile);
      document.getElementById('home-context-forecast').textContent =
        `It's ${env.tempC}°C (${env.condition}) during ${env.mealPeriod} hours at ${meta.name}. Play 20Q for a smart recommendation or order directly from the menu.`;

      document.getElementById('games-played-badge').textContent = `${profile.gamesPlayed} GAMES`;
      document.getElementById('history-count-badge').textContent = `${history.length} SAVED`;

      const topCat = Object.entries(profile.categoryCounts || {}).sort((a, b) => b[1] - a[1])[0]?.[0] || '—';
      const topPair = Object.entries(profile.pairingCounts || {}).sort((a, b) => b[1] - a[1])[0]?.[0] || '—';
      const favPeriod = Object.entries(profile.periodCounts || {}).sort((a, b) => b[1] - a[1])[0]?.[0] || '—';
      const avgSpend = profile.gamesPlayed > 0 && profile.totalSpendSum > 0
        ? ContextEngine.formatPrice(profile.totalSpendSum / profile.gamesPlayed, meta)
        : '—';

      document.getElementById('stat-top-category').textContent = topCat.toUpperCase();
      document.getElementById('stat-top-pairing').textContent = topPair;
      document.getElementById('stat-avg-spend').textContent = avgSpend;
      document.getElementById('stat-fav-period').textContent = favPeriod.toUpperCase();

      const top3 = Object.entries(profile.flavorSums || {}).sort((a, b) => b[1] - a[1]).slice(0, 3);
      const maxF = Math.max(10, ...Object.values(profile.flavorSums || {}));
      document.getElementById('flavor-top-bars').innerHTML = top3.map(([axis, val]) => {
        const pct = Math.round((val / maxF) * 100);
        return `
          <div class="flavor-bar-row">
            <span>${axis.toUpperCase()}</span>
            <div class="flavor-bar-track"><div class="flavor-bar-fill" style="width:${pct}%"></div></div>
            <span>${pct}%</span>
          </div>
        `;
      }).join('');

      document.getElementById('home-allergy-pills').innerHTML = ALLERGENS.map(a =>
        `<button type="button" class="toggle-chip textured-paper ${profile.allergies.includes(a) ? 'allergy-active' : ''}" data-home-allergy="${a}">${a.toUpperCase()}</button>`
      ).join('');

      document.getElementById('home-dietary-pills').innerHTML = DIETARY_RULES.map(d =>
        `<button type="button" class="toggle-chip textured-paper ${profile.dietary.includes(d) ? 'active' : ''}" data-home-diet="${d}">${d.replace(/([A-Z])/g, ' $1').toUpperCase()}</button>`
      ).join('');

      document.getElementById('home-spice-range').value = profile.maxSpice;
      document.getElementById('home-spice-label').textContent = `${profile.maxSpice}/5`;

      const histEl = document.getElementById('home-order-history');
      histEl.innerHTML = history.length === 0
        ? `<p class="empty-note">No saved tickets yet. Finish a 20Q session or order from the menu to log your first ticket!</p>`
        : history.slice(0, 5).map(h =>
            `<div class="history-item textured-paper"><span><strong>${h.summary}</strong><br><small>${h.date}</small></span><strong>${h.total}</strong></div>`
          ).join('');

      this.drawFlavorCanvas(profile.flavorSums);
      this.showView('view-home');
    },

    drawFlavorCanvas(flavorSums) {
      const canvas = document.getElementById('flavor-dna-canvas');
      if (!canvas) return;
      const ctx = canvas.getContext('2d');
      const w = canvas.width, h = canvas.height;
      ctx.clearRect(0, 0, w, h);

      const cx = w / 2, cy = h / 2 + 4, maxR = 72, count = FLAVOR_AXES.length;
      const maxVal = Math.max(10, ...Object.values(flavorSums || {}));

      ctx.strokeStyle = 'rgba(26, 24, 23, 0.18)';
      ctx.lineWidth = 1.5;
      [0.33, 0.66, 1].forEach(scale => {
        ctx.beginPath();
        for (let i = 0; i < count; i++) {
          const ang = (Math.PI * 2 * i) / count - Math.PI / 2;
          const x = cx + Math.cos(ang) * maxR * scale;
          const y = cy + Math.sin(ang) * maxR * scale;
          i === 0 ? ctx.moveTo(x, y) : ctx.lineTo(x, y);
        }
        ctx.closePath();
        ctx.stroke();
      });

      ctx.beginPath();
      FLAVOR_AXES.forEach((axis, i) => {
        const val = (flavorSums?.[axis] ?? 5) / maxVal;
        const ang = (Math.PI * 2 * i) / count - Math.PI / 2;
        const x = cx + Math.cos(ang) * maxR * Math.max(0.15, val);
        const y = cy + Math.sin(ang) * maxR * Math.max(0.15, val);
        i === 0 ? ctx.moveTo(x, y) : ctx.lineTo(x, y);
      });
      ctx.closePath();
      ctx.fillStyle = 'rgba(31, 138, 140, 0.35)';
      ctx.fill();
      ctx.strokeStyle = '#1A1817';
      ctx.lineWidth = 2.5;
      ctx.stroke();

      ctx.fillStyle = '#1A1817';
      ctx.font = 'bold 10px system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      FLAVOR_AXES.forEach((axis, i) => {
        const ang = (Math.PI * 2 * i) / count - Math.PI / 2;
        ctx.fillText(axis.toUpperCase(), cx + Math.cos(ang) * (maxR + 18), cy + Math.sin(ang) * (maxR + 16));
      });
    },

    // --- Solo & Group Launch ---
    startSoloGame() {
      AudioEngine.playClick();
      haptic(10);
      this.mode = 'solo';
      const profile = StorageManager.getProfile();
      this.diners = [{
        name: 'You',
        color: DINER_COLORS[0],
        state: QuestionEngine.createPlayerState(profile),
        cart: [],
        ranked: []
      }];
      this.currentStep = 1;
      this.currentDinerIdx = 0;
      this.roundAskedIds = [];
      this.roundQuestionHistory = [];
      this.currentStepQuestion = null;
      this.showView('view-game');
      this.renderCurrentQuestion();
    },

    openGroupLobby() {
      AudioEngine.playClick();
      if (this.mode !== 'group') this.diners = [];
      this.renderGroupList();
      this.showView('view-group-lobby');
    },

    renderGroupList() {
      const list = document.getElementById('group-diner-list');
      list.innerHTML = this.diners.map((d, idx) => `
        <div class="diner-row textured-paper">
          <span class="diner-tag">
            <span class="diner-dot" style="background:${d.color}"></span>
            <span>${d.name}</span>
          </span>
          <button type="button" class="btn-small textured-enamel" data-remove-diner="${idx}">REMOVE</button>
        </div>
      `).join('');
      const startBtn = document.getElementById('btn-group-start');
      startBtn.disabled = this.diners.length < 2;
      startBtn.querySelector('span').textContent = this.diners.length >= 2
        ? `START TABLE 20Q (${this.diners.length} DINERS)`
        : 'START TABLE 20Q (ADD 2+ DINERS)';
    },

    startGroupGame() {
      AudioEngine.playClick();
      haptic(12);
      this.mode = 'group';
      const emptyProfile = { allergies: [], dietary: [], maxSpice: 3 };
      this.diners.forEach(d => {
        d.state = QuestionEngine.createPlayerState(emptyProfile);
        d.cart = [];
        d.ranked = [];
      });
      this.currentStep = 1;
      this.currentDinerIdx = 0;
      this.roundAskedIds = [];
      this.roundQuestionHistory = [];
      this.currentStepQuestion = null;
      this.showView('view-game');
      this.renderCurrentQuestion();
    },

    renderCurrentQuestion() {
      const diner = this.diners[this.currentDinerIdx];
      const pState = diner.state;
      const viable = ScoringEngine.filterViable(this.menuData.items, pState, ['mains']);

      if (this.currentDinerIdx === 0 || !this.currentStepQuestion) {
        if (!this.roundQuestionHistory[this.currentStep - 1]) {
          const picked = QuestionEngine.pickNextQuestion(this.currentStep, this.roundAskedIds, viable);
          this.roundQuestionHistory[this.currentStep - 1] = picked;
          if (!this.roundAskedIds.includes(picked.id)) this.roundAskedIds.push(picked.id);
        }
        this.currentStepQuestion = this.roundQuestionHistory[this.currentStep - 1];
      }

      this.activeQuestion = this.currentStepQuestion;
      pState.questionStartTs = performance.now();
      this.isFlipped = false;

      const card = document.getElementById('swipe-card');
      card.classList.remove('is-flipped');
      card.style.transition = 'none';
      card.style.transform = 'translate3d(0,0,0) rotate(0deg)';
      this.updateStamps(0, 0);

      document.getElementById('game-progress-fill').style.width = `${(this.currentStep / 20) * 100}%`;
      document.getElementById('game-progress-label').textContent = `QUESTION ${this.currentStep} OF 20`;
      document.getElementById('btn-game-undo').disabled = (this.currentStep === 1 && this.currentDinerIdx === 0);

      const scoredPreview = ScoringEngine.scoreItems(this.menuData.items, pState, this.menuData.restaurantMeta);
      const topContenders = scoredPreview.filter(s => s.matchPct >= 82).length || scoredPreview.length;
      document.getElementById('live-narrow-ticker').textContent =
        `🎯 Narrowing ${viable.length} eligible dishes → ${topContenders} top contenders`;

      const turnBanner = document.getElementById('group-turn-banner');
      if (this.mode === 'group') {
        turnBanner.hidden = false;
        turnBanner.style.backgroundColor = diner.color;
        turnBanner.style.color = '#FFFDF7';
        document.getElementById('turn-diner-dot').style.backgroundColor = '#FFFDF7';
        document.getElementById('turn-diner-name').textContent = `PASS TO: ${diner.name.toUpperCase()} (${this.currentDinerIdx + 1}/${this.diners.length})`;
      } else {
        turnBanner.hidden = true;
      }

      document.getElementById('card-q-num').textContent = `Q${String(this.currentStep).padStart(2, '0')}`;
      document.getElementById('card-q-cat').textContent = this.activeQuestion.cat;
      document.getElementById('card-q-icon').textContent = this.activeQuestion.icon;
      document.getElementById('card-q-text').textContent = this.activeQuestion.text;
      document.getElementById('card-q-sub').textContent = this.activeQuestion.sub;
    },

    handleAnswer(dir) {
      if (this.isFlipped) return;
      const diner = this.diners[this.currentDinerIdx];
      const pState = diner.state;
      const q = this.activeQuestion;
      const decisionMs = performance.now() - pState.questionStartTs;

      if (dir === 'right' && q.flipType) {
        AudioEngine.playFlip();
        haptic(15);
        this.openFlipBack(q.flipType, pState);
        return;
      }

      AudioEngine.playSwipe(dir);
      haptic(10);
      TelemetryEngine.recordSwipe(q, dir, decisionMs, pState);

      pState.historyStack.push(JSON.stringify({
        askedIds: pState.askedIds, flavorVec: pState.flavorVec, heavinessBias: pState.heavinessBias,
        tempPref: pState.tempPref, textures: pState.textures, allergies: pState.allergies,
        dietary: pState.dietary, maxSpice: pState.maxSpice, budgetCap: pState.budgetCap,
        budgetActive: pState.budgetActive, fastPrep: pState.fastPrep, preferSpecial: pState.preferSpecial
      }));

      const mult = dir === 'right' ? (decisionMs < 900 ? 1.25 : decisionMs > 4500 ? 0.7 : 1.0) : dir === 'left' ? -1.0 : 0;
      if (mult !== 0) {
        if (q.weights) {
          for (const [axis, w] of Object.entries(q.weights)) {
            if (axis === 'heaviness') pState.heavinessBias += w * mult;
            else pState.flavorVec[axis] = (pState.flavorVec[axis] || 0) + w * mult;
          }
        }
        if (q.temp && mult > 0) pState.tempPref = q.temp;
        if (q.texture && mult > 0 && !pState.textures.includes(q.texture)) pState.textures.push(q.texture);
        if (q.fastPrep && mult > 0) pState.fastPrep = true;
        if (q.preferSpecial && mult > 0) pState.preferSpecial = true;
      }

      pState.askedIds.push(q.id);
      this.advanceTurn();
    },

    openFlipBack(flipType, pState) {
      this.isFlipped = true;
      const card = document.getElementById('swipe-card');
      card.style.transition = '';
      card.style.transform = '';
      card.classList.add('is-flipped');

      const body = document.getElementById('flip-back-body');
      const title = document.getElementById('flip-back-title');
      this.pendingFlipData = { flipType };

      if (flipType === 'allergy') {
        title.textContent = 'TOGGLE ALLERGIES & DIET';
        this.pendingFlipData.allergies = [...pState.allergies];
        this.pendingFlipData.dietary = [...pState.dietary];
        body.innerHTML = `
          <div class="pref-label">Allergies (Excluded Automatically)</div>
          <div class="chip-grid">${ALLERGENS.map(a => `<button type="button" class="toggle-chip textured-paper ${pState.allergies.includes(a) ? 'allergy-active' : ''}" data-flip-allergy="${a}">${a.toUpperCase()}</button>`).join('')}</div>
          <div class="pref-label" style="margin-top:8px">Dietary Rules</div>
          <div class="chip-grid">${DIETARY_RULES.map(d => `<button type="button" class="toggle-chip textured-paper ${pState.dietary.includes(d) ? 'active' : ''}" data-flip-diet="${d}">${d.replace(/([A-Z])/g, ' $1').toUpperCase()}</button>`).join('')}</div>
        `;
      } else if (flipType === 'budget') {
        title.textContent = 'SET MEAL BUDGET CAP';
        this.pendingFlipData.budgetCap = pState.budgetCap || 15;
        body.innerHTML = `
          <p class="hero-copy" style="margin-bottom:6px">Pick your max main-dish budget. We'll also keep upsells turned off.</p>
          <div class="pref-label">Max Price: <strong id="flip-budget-val">${ContextEngine.formatPrice(this.pendingFlipData.budgetCap, this.menuData.restaurantMeta)}</strong></div>
          <input id="flip-budget-range" class="comic-slider" type="range" min="10" max="25" step="1" value="${this.pendingFlipData.budgetCap}">
        `;
      } else if (flipType === 'spice') {
        title.textContent = 'DIAL IN HEAT LIMIT';
        this.pendingFlipData.maxSpice = pState.maxSpice;
        body.innerHTML = `
          <div class="pref-label">Max Chili Level: <strong id="flip-spice-val">${pState.maxSpice}/5</strong></div>
          <input id="flip-spice-range" class="comic-slider" type="range" min="0" max="5" step="1" value="${pState.maxSpice}">
        `;
      } else if (flipType === 'texture') {
        title.textContent = 'PICK YOUR TEXTURE VIBE';
        this.pendingFlipData.textures = [...pState.textures];
        const opts = ['crispy', 'melty', 'brothy', 'fresh', 'fluffy', 'juicy'];
        body.innerHTML = `<div class="chip-grid">${opts.map(t => `<button type="button" class="toggle-chip textured-paper ${pState.textures.includes(t) ? 'active' : ''}" data-flip-tex="${t}">${t.toUpperCase()}</button>`).join('')}</div>`;
      }
    },

    acceptFlipBack() {
      AudioEngine.playClick();
      haptic(12);
      const diner = this.diners[this.currentDinerIdx];
      const pState = diner.state;
      pState.historyStack.push(JSON.stringify({
        askedIds: pState.askedIds, flavorVec: pState.flavorVec, heavinessBias: pState.heavinessBias,
        tempPref: pState.tempPref, textures: pState.textures, allergies: pState.allergies,
        dietary: pState.dietary, maxSpice: pState.maxSpice, budgetCap: pState.budgetCap,
        budgetActive: pState.budgetActive, fastPrep: pState.fastPrep, preferSpecial: pState.preferSpecial
      }));

      const d = this.pendingFlipData;
      if (d.flipType === 'allergy') { pState.allergies = d.allergies; pState.dietary = d.dietary; }
      else if (d.flipType === 'budget') { pState.budgetActive = true; pState.budgetCap = Number(d.budgetCap); }
      else if (d.flipType === 'spice') { pState.maxSpice = Number(d.maxSpice); }
      else if (d.flipType === 'texture') { pState.textures = d.textures; }

      pState.askedIds.push(this.activeQuestion.id);
      this.isFlipped = false;
      this.advanceTurn();
    },

    advanceTurn() {
      if (this.currentDinerIdx < this.diners.length - 1) {
        this.currentDinerIdx++;
        this.renderCurrentQuestion();
      } else if (this.currentStep < 20) {
        this.currentStep++;
        this.currentDinerIdx = 0;
        this.currentStepQuestion = null;
        this.renderCurrentQuestion();
      } else {
        AudioEngine.playBell();
        haptic([20, 40, 20]);
        this.diners.forEach(d => {
          d.ranked = ScoringEngine.scoreItems(this.menuData.items, d.state, this.menuData.restaurantMeta);
        });
        this.revealDinerIdx = 0;
        this.renderRevealForDiner();
        this.showView('view-result');
      }
    },

    undoLastQuestion() {
      if (this.currentStep === 1 && this.currentDinerIdx === 0) return;
      AudioEngine.playUndo();
      TelemetryEngine.recordUndo();

      if (this.currentDinerIdx > 0) this.currentDinerIdx--;
      else {
        this.currentStep--;
        this.currentDinerIdx = this.diners.length - 1;
        this.currentStepQuestion = this.roundQuestionHistory[this.currentStep - 1];
      }

      const diner = this.diners[this.currentDinerIdx];
      if (diner.state.historyStack.length) {
        Object.assign(diner.state, JSON.parse(diner.state.historyStack.pop()));
      }
      this.renderCurrentQuestion();
    },

    // --- Reveal, Runners-Up, Pairing & Upsell Gate ---
    renderRevealForDiner() {
      const diner = this.diners[this.revealDinerIdx];
      const ranked = diner.ranked;
      this.activeRunnerIdx = 0;
      const top = ranked[0];
      this.activeChoice = top.item;
      diner.cart = [top.item];

      const groupBanner = document.getElementById('result-diner-header');
      if (this.mode === 'group') {
        groupBanner.hidden = false;
        groupBanner.style.backgroundColor = diner.color;
        groupBanner.style.color = '#FFFDF7';
        document.getElementById('result-diner-title').textContent = `PICK FOR ${diner.name.toUpperCase()}`;
      } else {
        groupBanner.hidden = true;
      }

      const shield = document.getElementById('result-allergy-shield');
      if (diner.state.allergies.length > 0) {
        shield.hidden = false;
        shield.textContent = `🛡️ ${diner.state.allergies.map(a => a.toUpperCase()).join(' & ')}-FREE`;
      } else {
        shield.hidden = true;
      }

      this.renderTopPickCard(top);

      const runnersEl = document.getElementById('runners-up-list');
      const others = ranked.slice(1, 6);
      const soldOut = this.menuData.items.filter(i => i.is86d && i.category === 'mains');
      runnersEl.innerHTML = [
        ...others.map(r => `
          <div class="item-row-card textured-paper">
            <div><strong>${r.item.name}</strong><br><small>${r.matchPct}% match • ${ContextEngine.formatPrice(r.item.price, this.menuData.restaurantMeta)}</small></div>
            <button type="button" class="btn-small textured-enamel" data-pick-runner="${r.item.id}">PICK THIS</button>
          </div>
        `),
        ...soldOut.map(s => `
          <div class="item-row-card is-86d">
            <div><strong>${s.name}</strong><br><small>Unavailable right now</small></div>
            <span class="stamp-86d">86'D / SOLD OUT</span>
          </div>
        `)
      ].join('');
      document.getElementById('runners-up-panel').hidden = true;

      this.renderPairingsAndUpsells(diner);

      const isLastDiner = this.revealDinerIdx >= this.diners.length - 1;
      document.getElementById('finalize-btn-text').textContent = isLastDiner
        ? 'FINALIZE MY ORDER'
        : `DONE — PASS TO ${this.diners[this.revealDinerIdx + 1].name.toUpperCase()}`;
    },

    renderTopPickCard(entry) {
      const { item, matchPct, breakdown } = entry;
      const meta = this.menuData.restaurantMeta;
      document.getElementById('result-context-tag').textContent = `Tuned for ${ContextEngine.state.condition} weather & ${ContextEngine.state.mealPeriod}`;
      document.getElementById('result-heading').textContent = item.name;
      document.getElementById('result-desc').textContent = item.description;
      document.getElementById('result-price').textContent = ContextEngine.formatPrice(item.price, meta);
      document.getElementById('result-match-pct').textContent = `${matchPct}% MATCH`;
      document.getElementById('result-why-won').textContent =
        `Why this won: ${breakdown.swipesPct}% Your 20Q Swipes • ${breakdown.envPct}% Weather/Hour • ${breakdown.dnaPct}% Flavor DNA`;

      document.getElementById('result-tags').innerHTML = [
        ...(item.textures || []).map(t => `<span class="flavor-tag">${t.toUpperCase()}</span>`),
        ...(item.isChefSpecial ? ['<span class="flavor-tag">★ CHEF SPECIAL</span>'] : [])
      ].join('');
    },

    renderPairingsAndUpsells(diner) {
      const meta = this.menuData.restaurantMeta;
      const pairing = PairingEngine.getDrinkPairing(this.activeChoice, this.menuData.items, diner.state);
      const pairEl = document.getElementById('pairing-card-content');
      if (pairing) {
        document.getElementById('pairing-reason-badge').textContent = pairing.reason;
        const inCart = diner.cart.some(c => c.id === pairing.item.id);
        pairEl.innerHTML = `
          <div><strong>${pairing.item.name}</strong><br><small>${pairing.item.description} (${ContextEngine.formatPrice(pairing.item.price, meta)})</small></div>
          <button type="button" class="btn-small textured-enamel" data-toggle-addon="${pairing.item.id}">${inCart ? '✓ ADDED' : '+ ADD'}</button>
        `;
      }

      const upsellPanel = document.getElementById('upsell-gate-panel');
      const upsells = PairingEngine.getSmartUpsells(this.activeChoice, this.menuData.items, diner.state, diner.cart.map(c => c.id));
      if (upsells.length === 0) {
        upsellPanel.hidden = true;
      } else {
        upsellPanel.hidden = false;
        document.getElementById('upsell-list').innerHTML = upsells.map(u => {
          const added = diner.cart.some(c => c.id === u.id);
          return `
            <div class="item-row-card textured-paper">
              <div><strong>${u.name}</strong><br><small>${ContextEngine.formatPrice(u.price, meta)} • ${u.description}</small></div>
              <button type="button" class="btn-small textured-enamel" data-toggle-addon="${u.id}">${added ? '✓ ADDED' : '+ ADD'}</button>
            </div>
          `;
        }).join('');
      }
    },

    finalizeDinerOrTable() {
      const diner = this.diners[this.revealDinerIdx];
      if (this.mode === 'solo') {
        const profile = StorageManager.getProfile();
        profile.gamesPlayed++;
        const sub = diner.cart.reduce((s, c) => s + c.price, 0);
        profile.totalSpendSum = (profile.totalSpendSum || 0) + sub;
        const period = ContextEngine.state.mealPeriod;
        profile.periodCounts = profile.periodCounts || {};
        profile.periodCounts[period] = (profile.periodCounts[period] || 0) + 1;
        for (const axis of FLAVOR_AXES) {
          profile.flavorSums[axis] = Math.round(((profile.flavorSums[axis] || 5) * 0.8) + ((this.activeChoice.flavorProfile?.[axis] || 5) * 0.2));
        }
        profile.categoryCounts[this.activeChoice.category] = (profile.categoryCounts[this.activeChoice.category] || 0) + 1;
        const drink = diner.cart.find(c => c.category === 'drinks');
        if (drink) profile.pairingCounts[drink.name] = (profile.pairingCounts[drink.name] || 0) + 1;
        StorageManager.saveProfile(profile);
      }

      if (this.revealDinerIdx < this.diners.length - 1) {
        AudioEngine.playClick();
        this.revealDinerIdx++;
        this.renderRevealForDiner();
        window.scrollTo({ top: 0, behavior: 'smooth' });
      } else {
        AudioEngine.playBell();
        haptic([20, 30, 20]);
        this.renderOrderTicket();
        this.showView('view-ticket');
      }
    },

    renderOrderTicket() {
      const meta = this.menuData.restaurantMeta;
      document.getElementById('ticket-meta').textContent = `${meta.name} • ${new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}`;
      let grandTotal = 0;

      const html = this.diners.map(d => {
        const sub = d.cart.reduce((s, item) => s + item.price, 0);
        grandTotal += sub;
        const allergyLine = d.state.allergies.length
          ? `<div class="ticket-allergy-alert">⚠️ ALLERGY: ${d.state.allergies.map(a => a.toUpperCase()).join(', ')} — Inform Server</div>`
          : '';
        return `
          <div class="ticket-diner-block">
            <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:6px">
              <span class="diner-tag"><span class="diner-dot" style="background:${d.color}"></span>${d.name.toUpperCase()}</span>
              <strong>${ContextEngine.formatPrice(sub, meta)}</strong>
            </div>
            ${d.cart.map(c => `<div style="display:flex;justify-content:space-between;font-size:0.9rem"><span>• ${c.name}</span><span>${ContextEngine.formatPrice(c.price, meta)}</span></div>`).join('')}
            ${allergyLine}
          </div>
        `;
      }).join('');

      document.getElementById('ticket-body').innerHTML = html;
      const formattedTotal = ContextEngine.formatPrice(grandTotal, meta);
      document.getElementById('ticket-grand-total').textContent = formattedTotal;

      const hist = StorageManager.getHistory();
      hist.unshift({
        summary: this.diners.map(d => d.cart[0]?.name).filter(Boolean).join(', '),
        total: formattedTotal,
        date: new Date().toLocaleDateString()
      });
      StorageManager.saveHistory(hist);
    },

    // --- Direct Order From Full Menu ---
    renderMenuBrowser(cat = this.activeMenuCat) {
      this.activeMenuCat = cat;
      const meta = this.menuData.restaurantMeta;
      const items = this.menuData.items.filter(i => cat === 'all' || i.category === cat);
      document.getElementById('menu-browser-list').innerHTML = items.map(i => {
        const qty = this.directMenuCart.filter(c => c.id === i.id).length;
        return `
          <div class="item-row-card textured-paper ${i.is86d ? 'is-86d' : ''}">
            <div>
              <strong>${i.name}</strong> ${i.isChefSpecial ? '★' : ''}<br>
              <small>${i.description}</small>
            </div>
            ${i.is86d ? '<span class="stamp-86d">86\'D</span>' : `
              <div class="menu-item-actions">
                <strong>${ContextEngine.formatPrice(i.price, meta)}</strong>
                <button type="button" class="btn-small ${qty > 0 ? 'btn-secondary' : ''} textured-enamel" data-menu-add="${i.id}">
                  ${qty > 0 ? `✓ IN ORDER (${qty})` : '+ ADD'}
                </button>
              </div>
            `}
          </div>
        `;
      }).join('');

      const bar = document.getElementById('menu-order-bar');
      if (this.directMenuCart.length > 0) {
        bar.hidden = false;
        const total = this.directMenuCart.reduce((s, x) => s + x.price, 0);
        document.getElementById('menu-order-count').textContent = `${this.directMenuCart.length} ITEM${this.directMenuCart.length > 1 ? 'S' : ''} IN ORDER`;
        document.getElementById('menu-order-total').textContent = ContextEngine.formatPrice(total, meta);
      } else {
        bar.hidden = true;
      }
    },

    sendDirectMenuToTicket() {
      if (!this.directMenuCart.length) return;
      AudioEngine.playBell();
      haptic([15, 30, 15]);
      const profile = StorageManager.getProfile();
      this.diners = [{
        name: 'Direct Menu Order',
        color: DINER_COLORS[0],
        state: { allergies: [...(profile.allergies || [])] },
        cart: [...this.directMenuCart]
      }];
      this.renderOrderTicket();
      this.directMenuCart = [];
      this.showView('view-ticket');
    },

    bindEvents() {
      document.getElementById('btn-home-logo').addEventListener('click', () => { AudioEngine.playClick(); this.renderHome(); });
      document.getElementById('btn-start-solo').addEventListener('click', () => this.startSoloGame());
      document.getElementById('btn-start-group').addEventListener('click', () => this.openGroupLobby());
      document.getElementById('btn-browse-menu').addEventListener('click', () => { AudioEngine.playClick(); this.renderMenuBrowser('all'); this.showView('view-menu'); });
      document.getElementById('btn-menu-back').addEventListener('click', () => { AudioEngine.playClick(); this.renderHome(); });
      document.getElementById('btn-group-back').addEventListener('click', () => { AudioEngine.playClick(); this.renderHome(); });
      document.getElementById('btn-ticket-home').addEventListener('click', () => { AudioEngine.playClick(); this.renderHome(); });

      document.getElementById('tab-home').addEventListener('click', () => { AudioEngine.playClick(); this.renderHome(); });
      document.getElementById('tab-solo').addEventListener('click', () => this.startSoloGame());
      document.getElementById('tab-group').addEventListener('click', () => this.openGroupLobby());
      document.getElementById('tab-menu').addEventListener('click', () => { AudioEngine.playClick(); this.renderMenuBrowser('all'); this.showView('view-menu'); });

      document.getElementById('btn-sound-toggle').addEventListener('click', () => {
        AudioEngine.enabled = !AudioEngine.enabled;
        const s = StorageManager.getSettings();
        s.soundEnabled = AudioEngine.enabled;
        StorageManager.saveSettings(s);
        this.renderHeaderContext();
        if (AudioEngine.enabled) AudioEngine.playClick();
      });

      document.getElementById('btn-toggle-bg-icons').addEventListener('click', () => {
        AudioEngine.playClick();
        FloatingFoodBg.toggle();
      });

      document.getElementById('home-allergy-pills').addEventListener('click', (e) => {
        const a = e.target.dataset.homeAllergy;
        if (!a) return;
        AudioEngine.playClick();
        const p = StorageManager.getProfile();
        p.allergies = p.allergies.includes(a) ? p.allergies.filter(x => x !== a) : [...p.allergies, a];
        StorageManager.saveProfile(p);
        this.renderHome();
      });

      document.getElementById('home-dietary-pills').addEventListener('click', (e) => {
        const d = e.target.dataset.homeDiet;
        if (!d) return;
        AudioEngine.playClick();
        const p = StorageManager.getProfile();
        p.dietary = p.dietary.includes(d) ? p.dietary.filter(x => x !== d) : [...p.dietary, d];
        StorageManager.saveProfile(p);
        this.renderHome();
      });

      document.getElementById('home-spice-range').addEventListener('input', (e) => {
        const p = StorageManager.getProfile();
        p.maxSpice = Number(e.target.value);
        StorageManager.saveProfile(p);
        document.getElementById('home-spice-label').textContent = `${p.maxSpice}/5`;
      });

      document.getElementById('group-add-form').addEventListener('submit', (e) => {
        e.preventDefault();
        const input = document.getElementById('group-name-input');
        const name = input.value.trim();
        if (!name || this.diners.length >= 8) return;
        AudioEngine.playClick();
        this.diners.push({ name, color: DINER_COLORS[this.diners.length % DINER_COLORS.length], state: null, cart: [], ranked: [] });
        input.value = '';
        this.renderGroupList();
      });

      document.getElementById('group-diner-list').addEventListener('click', (e) => {
        const idx = e.target.dataset.removeDiner;
        if (idx === undefined) return;
        AudioEngine.playClick();
        this.diners.splice(Number(idx), 1);
        this.renderGroupList();
      });

      document.getElementById('btn-group-start').addEventListener('click', () => this.startGroupGame());

      document.getElementById('btn-game-quit').addEventListener('click', () => { AudioEngine.playClick(); this.renderHome(); });
      document.getElementById('btn-game-undo').addEventListener('click', () => this.undoLastQuestion());
      document.getElementById('btn-act-no').addEventListener('click', () => this.handleAnswer('left'));
      document.getElementById('btn-act-maybe').addEventListener('click', () => this.handleAnswer('down'));
      document.getElementById('btn-act-yes').addEventListener('click', () => this.handleAnswer('right'));
      document.getElementById('btn-flip-accept').addEventListener('click', () => this.acceptFlipBack());
      document.getElementById('btn-flip-cancel').addEventListener('click', () => {
        AudioEngine.playClick();
        if (this.pendingFlipData?.flipType === 'budget') TelemetryEngine.recordBudgetAbort();
        this.isFlipped = false;
        document.getElementById('swipe-card').classList.remove('is-flipped');
      });

      document.getElementById('flip-back-body').addEventListener('click', (e) => {
        const { flipAllergy, flipDiet, flipTex } = e.target.dataset;
        if (flipAllergy) {
          AudioEngine.playClick();
          const arr = this.pendingFlipData.allergies;
          this.pendingFlipData.allergies = arr.includes(flipAllergy) ? arr.filter(x => x !== flipAllergy) : [...arr, flipAllergy];
          e.target.classList.toggle('allergy-active');
        } else if (flipDiet) {
          AudioEngine.playClick();
          const arr = this.pendingFlipData.dietary;
          this.pendingFlipData.dietary = arr.includes(flipDiet) ? arr.filter(x => x !== flipDiet) : [...arr, flipDiet];
          e.target.classList.toggle('active');
        } else if (flipTex) {
          AudioEngine.playClick();
          const arr = this.pendingFlipData.textures;
          this.pendingFlipData.textures = arr.includes(flipTex) ? arr.filter(x => x !== flipTex) : [...arr, flipTex];
          e.target.classList.toggle('active');
        }
      });

      document.getElementById('flip-back-body').addEventListener('input', (e) => {
        if (e.target.id === 'flip-budget-range') {
          this.pendingFlipData.budgetCap = Number(e.target.value);
          document.getElementById('flip-budget-val').textContent = ContextEngine.formatPrice(e.target.value, this.menuData.restaurantMeta);
        } else if (e.target.id === 'flip-spice-range') {
          this.pendingFlipData.maxSpice = Number(e.target.value);
          document.getElementById('flip-spice-val').textContent = `${e.target.value}/5`;
        }
      });

      document.getElementById('btn-toggle-runners').addEventListener('click', () => {
        AudioEngine.playClick();
        const p = document.getElementById('runners-up-panel');
        p.hidden = !p.hidden;
      });
      document.getElementById('btn-quick-reroll').addEventListener('click', () => {
        AudioEngine.playClick();
        haptic(10);
        const diner = this.diners[this.revealDinerIdx];
        if (!diner.ranked.length) return;
        this.activeRunnerIdx = (this.activeRunnerIdx + 1) % diner.ranked.length;
        const next = diner.ranked[this.activeRunnerIdx];
        TelemetryEngine.recordRunnerUpOverride(diner.ranked[0].item, next.item);
        this.activeChoice = next.item;
        diner.cart = [next.item];
        this.renderTopPickCard(next);
        this.renderPairingsAndUpsells(diner);
        this.showToast(`Showing #${this.activeRunnerIdx + 1} match: ${next.item.name}`);
      });
      document.getElementById('btn-select-top-pick').addEventListener('click', () => {
        AudioEngine.playClick();
        this.showToast(`${this.activeChoice.name} selected!`);
      });
      document.getElementById('runners-up-list').addEventListener('click', (e) => {
        const id = e.target.dataset.pickRunner;
        if (!id) return;
        AudioEngine.playClick();
        const diner = this.diners[this.revealDinerIdx];
        const idx = diner.ranked.findIndex(r => r.item.id === id);
        if (idx >= 0) {
          this.activeRunnerIdx = idx;
          const found = diner.ranked[idx];
          TelemetryEngine.recordRunnerUpOverride(diner.ranked[0].item, found.item);
          this.activeChoice = found.item;
          diner.cart = [found.item];
          this.renderTopPickCard(found);
          this.renderPairingsAndUpsells(diner);
          this.showToast(`Switched to ${found.item.name}`);
        }
      });

      document.getElementById('view-result').addEventListener('click', (e) => {
        const addonId = e.target.dataset.toggleAddon;
        if (!addonId) return;
        AudioEngine.playClick();
        const diner = this.diners[this.revealDinerIdx];
        const exists = diner.cart.some(c => c.id === addonId);
        if (exists) {
          diner.cart = diner.cart.filter(c => c.id !== addonId);
          TelemetryEngine.recordUpsellAction(false);
        } else {
          const item = this.menuData.items.find(i => i.id === addonId);
          if (item) diner.cart.push(item);
          TelemetryEngine.recordUpsellAction(true);
        }
        this.renderPairingsAndUpsells(diner);
      });

      document.getElementById('btn-finalize-order').addEventListener('click', () => this.finalizeDinerOrTable());

      // Menu Browser Tabs & Direct Order Add
      document.getElementById('menu-cat-tabs').addEventListener('click', (e) => {
        const cat = e.target.dataset.cat;
        if (!cat) return;
        AudioEngine.playClick();
        document.querySelectorAll('.cat-tab').forEach(t => t.classList.remove('active'));
        e.target.classList.add('active');
        this.renderMenuBrowser(cat);
      });

      document.getElementById('menu-browser-list').addEventListener('click', (e) => {
        const id = e.target.dataset.menuAdd;
        if (!id) return;
        const item = this.menuData.items.find(i => i.id === id && !i.is86d);
        if (!item) return;
        AudioEngine.playClick();
        haptic(10);
        this.directMenuCart.push(item);
        this.renderMenuBrowser(this.activeMenuCat);
        this.showToast(`Added ${item.name}`);
      });

      document.getElementById('btn-menu-to-ticket').addEventListener('click', () => this.sendDirectMenuToTicket());

      this.bindPrivacyControls();
      this.bindSwipePhysics();
    },

    updateStamps(dx, dy) {
      const yes = document.querySelector('.stamp-yes');
      const no = document.querySelector('.stamp-no');
      const maybe = document.querySelector('.stamp-maybe');
      if (!yes || !no || !maybe) return;
      yes.style.opacity = dx > 20 ? Math.min(1, dx / 90) : 0;
      no.style.opacity = dx < -20 ? Math.min(1, -dx / 90) : 0;
      maybe.style.opacity = dy > 25 && Math.abs(dx) < 55 ? Math.min(1, dy / 90) : 0;
    },

    bindSwipePhysics() {
      const card = document.getElementById('swipe-card');
      let startX = 0, startY = 0, curX = 0, curY = 0, dragging = false;

      card.addEventListener('pointerdown', (e) => {
        if (this.isFlipped || e.target.closest('button, input')) return;
        dragging = true;
        startX = e.clientX;
        startY = e.clientY;
        card.style.transition = 'none';
        try { card.setPointerCapture(e.pointerId); } catch {}
      });

      card.addEventListener('pointermove', (e) => {
        if (!dragging) return;
        curX = e.clientX - startX;
        curY = e.clientY - startY;
        card.style.transform = `translate3d(${curX}px, ${curY}px, 0) rotate(${curX * 0.045}deg)`;
        this.updateStamps(curX, curY);
      });

      const release = () => {
        if (!dragging) return;
        dragging = false;
        card.style.transition = 'transform 0.25s ease';
        if (curX > 85) this.handleAnswer('right');
        else if (curX < -85) this.handleAnswer('left');
        else if (curY > 85) this.handleAnswer('down');
        else {
          card.style.transform = 'translate3d(0,0,0) rotate(0deg)';
          this.updateStamps(0, 0);
        }
        curX = 0; curY = 0;
      };

      card.addEventListener('pointerup', release);
      card.addEventListener('pointercancel', release);
    },

    bindPrivacyControls() {
      const modal = document.getElementById('privacy-modal');
      const confirmBox = document.getElementById('reset-confirm-box');
      let pendingResetTarget = null;
      let activeCancel = null;

      document.getElementById('btn-privacy-open').addEventListener('click', () => {
        AudioEngine.playClick();
        confirmBox.hidden = true;
        modal.hidden = false;
      });
      document.getElementById('btn-privacy-close').addEventListener('click', () => {
        AudioEngine.playClick();
        if (activeCancel) activeCancel();
        modal.hidden = true;
      });

      document.querySelectorAll('.hold-reset-btn').forEach(btn => {
        const ringFg = btn.querySelector('.ring-fg');
        const fillBar = btn.querySelector('.hold-fill-bar');
        const circumference = 94.25;
        let rafId = null;
        let startTime = 0;

        const cancelHold = () => {
          if (rafId) cancelAnimationFrame(rafId);
          rafId = null;
          if (ringFg) ringFg.style.strokeDashoffset = String(circumference);
          if (fillBar) fillBar.style.width = '0%';
          activeCancel = null;
        };

        const tick = (now) => {
          const progress = Math.min(1, (now - startTime) / 3000);
          if (ringFg) ringFg.style.strokeDashoffset = String(circumference * (1 - progress));
          if (fillBar) fillBar.style.width = `${progress * 100}%`;
          if (progress >= 1) {
            cancelHold();
            AudioEngine.playBell();
            haptic([25, 40, 25]);
            pendingResetTarget = btn.dataset.resetTarget;
            confirmBox.hidden = false;
          } else {
            rafId = requestAnimationFrame(tick);
          }
        };

        const startHold = (e) => {
          e.preventDefault();
          if (activeCancel) activeCancel();
          confirmBox.hidden = true;
          startTime = performance.now();
          activeCancel = cancelHold;
          rafId = requestAnimationFrame(tick);
        };

        btn.addEventListener('pointerdown', startHold);
        btn.addEventListener('contextmenu', (e) => e.preventDefault());
      });

      window.addEventListener('pointerup', () => { if (activeCancel) activeCancel(); });
      window.addEventListener('pointercancel', () => { if (activeCancel) activeCancel(); });

      document.getElementById('btn-confirm-cancel').addEventListener('click', () => {
        AudioEngine.playClick();
        confirmBox.hidden = true;
      });
      document.getElementById('btn-confirm-delete').addEventListener('click', () => {
        if (!pendingResetTarget) return;
        StorageManager.resetScope(pendingResetTarget);
        AudioEngine.playUndo();
        haptic(15);
        confirmBox.hidden = true;
        modal.hidden = true;
        this.renderHome();
        this.showToast('Deleted from your personal device.');
      });
    }
  };

  document.addEventListener('DOMContentLoaded', () => App.init());
})();