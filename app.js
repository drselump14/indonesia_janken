function game() {
  const I18N = {
    ja: {
      lang_toggle: 'EN',
      lead: '5秒以内に手を選べ。<br>選ばなければ <b>負け</b>。',
      start: '▶ スタート',
      again: '▶ もう一回',
      hint: 'えらべ！',
      score_you: 'あなた',
      score_draw: '引き分け',
      verdict_win: '🎉 あなたの勝ち',
      verdict_lose: '💀 あなたの負け',
      verdict_draw: '🤝 引き分け',
      verdict_timeout: '⏰ 時間切れ',
      reason_draw: '<b>同じ手</b>。もう一回！',
      reason_timeout: '時間内に<b>選ばなかった</b>。',
      you_lbl: 'あなた',
      cycle_gajah: '🐘 ゾウ',     cycle_manusia: '🧍 ニンゲン', cycle_semut: '🐜 アリ',
      finger_gajah: '親指',        finger_manusia: '人差し指',    finger_semut: '小指',
      cycle_beats: 'かつ',
      name_gajah: 'ゾウ',          name_manusia: 'ニンゲン',      name_semut: 'アリ',
      rom_gajah: '親指 · Gajah',   rom_manusia: '人差し指 · Manusia', rom_semut: '小指 · Semut',
      reasons: {
        'gajah-manusia': '🐘 ゾウは <b>ニンゲン</b> を\n踏みつぶす',
        'manusia-semut': '🧍 ニンゲンは <b>アリ</b> を\n踏みつぶす',
        'semut-gajah':   '🐜 アリは <b>ゾウ</b> の\n耳の中に入る',
      },
    },
    en: {
      lang_toggle: '日本語',
      lead: 'Choose within 5 seconds<br>or you <b>lose</b>.',
      start: '▶ Start',
      again: '▶ Play Again',
      hint: 'Choose!',
      score_you: 'You',
      score_draw: 'Draw',
      verdict_win: '🎉 You Win!',
      verdict_lose: '💀 You Lose!',
      verdict_draw: '🤝 Draw',
      verdict_timeout: "⏰ Time's Up",
      reason_draw: '<b>Same hand</b>. Try again!',
      reason_timeout: "You didn't <b>choose in time</b>.",
      you_lbl: 'You',
      cycle_gajah: '🐘 Elephant', cycle_manusia: '🧍 Human',    cycle_semut: '🐜 Ant',
      finger_gajah: 'Thumb',      finger_manusia: 'Index',       finger_semut: 'Pinky',
      cycle_beats: 'beats',
      name_gajah: 'Elephant',     name_manusia: 'Human',         name_semut: 'Ant',
      rom_gajah: 'Thumb · Gajah', rom_manusia: 'Index · Manusia', rom_semut: 'Pinky · Semut',
      reasons: {
        'gajah-manusia': '🐘 Elephant <b>tramples</b>\nthe Human',
        'manusia-semut': '🧍 Human <b>steps on</b>\nthe Ant',
        'semut-gajah':   "🐜 Ant <b>crawls into</b>\nElephant's ear",
      },
    },
  };

  const DATA = {
    gajah:   { emoji: '🐘', beats: 'manusia', hand: '#hand-thumb' },
    manusia: { emoji: '🧍', beats: 'semut',   hand: '#hand-index' },
    semut:   { emoji: '🐜', beats: 'gajah',   hand: '#hand-pinky' },
  };
  const KEYS = ['gajah', 'manusia', 'semut'];
  const DURATION = 5000, TICK = 50, R = 44, CIRCUMF = 2 * Math.PI * R;

  return {
    lang: 'ja',
    view: 'idle',
    scores: { you: 0, draw: 0, cpu: 0 },
    accepting: false,
    countdown: 5,
    verdict: '',
    verdictCls: 'verdict',
    matchupHtml: '',
    reason: '',
    _lastRender: null,
    _timerId: null,
    _elapsed: 0,
    _lastSec: 5,

    init() {
      const prog = document.getElementById('prog');
      if (prog) prog.style.strokeDasharray = CIRCUMF;
      this.$watch('lang', () => {
        if (this._lastRender && this.view === 'result') {
          const { outcome, winnerKey, loserKey, userKey, cpuKey } = this._lastRender;
          this._render(outcome, winnerKey, loserKey, userKey, cpuKey);
        }
      });
    },

    t(key) { return I18N[this.lang][key]; },
    toggleLang() { this.lang = this.lang === 'ja' ? 'en' : 'ja'; },
    beginGame() { this._startRound(); },

    _startRound() {
      this._elapsed = 0;
      this._lastSec = DURATION / 1000;
      this.countdown = this._lastSec;
      this.accepting = false;
      this.view = 'timer';
      const prog = document.getElementById('prog');
      const countEl = document.getElementById('count');
      if (prog) { prog.classList.remove('urgent'); prog.style.strokeDashoffset = 0; }
      if (countEl) countEl.classList.remove('urgent', 'tick');
      clearInterval(this._timerId);
      this._timerId = setInterval(() => this._tick(), TICK);
      this.accepting = true;
    },

    _tick() {
      this._elapsed += TICK;
      const frac = Math.min(this._elapsed / DURATION, 1);
      const prog = document.getElementById('prog');
      const countEl = document.getElementById('count');
      if (prog) prog.style.strokeDashoffset = (CIRCUMF * frac).toFixed(2);
      const remaining = Math.max(0, Math.ceil((DURATION - this._elapsed) / 1000));
      if (remaining !== this._lastSec && remaining > 0) {
        this._lastSec = remaining;
        this.countdown = remaining;
        if (countEl) { countEl.classList.remove('tick'); void countEl.offsetWidth; countEl.classList.add('tick'); }
        if (remaining === 1) this._vibrate(15);
      }
      const urgent = remaining <= 1;
      if (prog) prog.classList.toggle('urgent', urgent);
      if (countEl) countEl.classList.toggle('urgent', urgent);
      if (this._elapsed >= DURATION) { clearInterval(this._timerId); this._timerId = null; this._onTimeout(); }
    },

    _stopTimer() { clearInterval(this._timerId); this._timerId = null; this.accepting = false; },

    _onTimeout() {
      this._stopTimer();
      const cpu = KEYS[Math.floor(Math.random() * 3)];
      this.scores.cpu++; this._bumpScore('cpu'); this._vibrate([20, 40, 20]);
      this._render('timeout', null, null, null, cpu);
    },

    pick(choice) {
      if (!this.accepting) return;
      this._stopTimer();
      const cpu = KEYS[Math.floor(Math.random() * 3)];
      const p = DATA[choice];
      let outcome, winnerKey = null, loserKey = null;
      if (choice === cpu) {
        outcome = 'draw'; this.scores.draw++; this._bumpScore('draw'); this._vibrate(20);
      } else if (p.beats === cpu) {
        outcome = 'win'; winnerKey = choice; loserKey = cpu; this.scores.you++; this._bumpScore('you'); this._vibrate([10, 30, 10]);
      } else {
        outcome = 'lose'; winnerKey = cpu; loserKey = choice; this.scores.cpu++; this._bumpScore('cpu'); this._vibrate(40);
      }
      this._render(outcome, winnerKey, loserKey, choice, cpu);
    },

    _render(outcome, winnerKey, loserKey, userKey, cpuKey) {
      this._lastRender = { outcome, winnerKey, loserKey, userKey, cpuKey };
      const vmap = {
        win: this.t('verdict_win'), lose: this.t('verdict_lose'),
        draw: this.t('verdict_draw'), timeout: this.t('verdict_timeout'),
      };
      this.verdict = vmap[outcome];
      this.verdictCls = 'verdict ' + (outcome === 'timeout' ? 'lose' : outcome);
      const youLbl = this.t('you_lbl');
      if (outcome === 'draw') {
        this.matchupHtml = this._side(userKey, 'draw', youLbl) +
          `<span class="beat draw text-[1.3rem] font-extrabold">＝</span>` +
          this._side(cpuKey, 'draw', 'CPU');
        this.reason = this.t('reason_draw');
      } else if (outcome === 'timeout') {
        this.matchupHtml =
          `<span class="side lose flex flex-col items-center gap-1"><span class="text-[2.4rem] leading-none">⌛</span><span class="text-[0.62rem] font-bold tracking-[0.06em] uppercase opacity-70">${youLbl}</span></span>` +
          `<span class="beat lose text-[1.3rem] font-extrabold">&lt;</span>` +
          this._side(cpuKey, 'win', 'CPU');
        this.reason = this.t('reason_timeout');
      } else if (outcome === 'win') {
        this.matchupHtml = this._side(winnerKey, 'win', youLbl) +
          `<span class="beat win text-[1.3rem] font-extrabold">&gt;</span>` +
          this._side(loserKey, 'lose', 'CPU');
        this.reason = I18N[this.lang].reasons[`${winnerKey}-${loserKey}`] || '';
      } else {
        this.matchupHtml = this._side(loserKey, 'lose', youLbl) +
          `<span class="beat lose text-[1.3rem] font-extrabold">&lt;</span>` +
          this._side(winnerKey, 'win', 'CPU');
        this.reason = I18N[this.lang].reasons[`${winnerKey}-${loserKey}`] || '';
      }
      this.view = 'result';
    },

    _side(key, cls, lbl) {
      const d = DATA[key];
      return `<span class="side ${cls} flex flex-col items-center gap-1 will-change-transform">` +
        `<svg class="w-[34px] h-[34px]"><use href="${d.hand}"/></svg>` +
        `<span class="text-[2.4rem] leading-none">${d.emoji}</span>` +
        (lbl ? `<span class="text-[0.62rem] font-bold tracking-[0.06em] uppercase opacity-70">${lbl}</span>` : '') +
        `</span>`;
    },

    showIdle() { this._stopTimer(); this.view = 'idle'; },

    resetAll() {
      this._stopTimer();
      this.scores = { you: 0, draw: 0, cpu: 0 };
      ['you', 'draw', 'cpu'].forEach(w => {
        const el = document.getElementById('score-' + w);
        if (el) el.classList.remove('bump');
      });
      this.view = 'idle';
      this._vibrate(10);
    },

    _bumpScore(which) {
      this.$nextTick(() => {
        const el = document.getElementById('score-' + which);
        if (!el) return;
        el.classList.remove('bump'); void el.offsetWidth; el.classList.add('bump');
      });
    },

    _vibrate(pattern) { if (navigator.vibrate) navigator.vibrate(pattern); },
  };
}
