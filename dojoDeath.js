class SoundEngine {
      constructor() {
        this.ctx = null;
        this.masterGain = null;
        this.enabled = true;
        this.bgmTimer = null;
        this.bgmMode = 'none'; // 'none' | 'calm' | 'boss' | 'sad'
        this.stepIndex = 0;
      }

      ensureContext() {
        try {
          if (!this.enabled) return null;
          if (!this.ctx) {
            const AudioCtx = window.AudioContext || window.webkitAudioContext;
            if (AudioCtx) {
              this.ctx = new AudioCtx();
              this.masterGain = this.ctx.createGain();
              this.masterGain.gain.setValueAtTime(0.85, this.ctx.currentTime);
              this.masterGain.connect(this.ctx.destination);
            }
          }
          if (this.ctx && this.ctx.state === 'suspended') {
            this.ctx.resume().catch(() => {});
          }
          return this.ctx;
        } catch (err) {
          return null;
        }
      }

      getOutputNode() {
        return this.masterGain || (this.ctx ? this.ctx.destination : null);
      }

      setEnabled(val) {
        try {
          this.enabled = Boolean(val);
          if (!this.enabled) {
            this.stopBgm();
          } else {
            this.ensureContext();
            if (this.bgmMode !== 'none') {
              const mode = this.bgmMode;
              this.bgmMode = 'none';
              this.setBgm(mode);
            }
          }
        } catch (err) {}
      }

      stopBgm() {
        try {
          if (this.bgmTimer) {
            clearInterval(this.bgmTimer);
            this.bgmTimer = null;
          }
        } catch (err) {}
      }

      setBgm(mode) {
        try {
          if (this.bgmMode === mode && this.bgmTimer) return;
          this.bgmMode = mode;
          this.stepIndex = 0;
          this.stopBgm();
          if (!this.enabled || mode === 'none') return;

          if (mode === 'calm') {
            // Flauta Shakuhachi + vento e água serena (Menu, Treinamento e Vitória)
            this.playCalmTick();
            this.bgmTimer = setInterval(() => this.playCalmTick(), 560);
          } else if (mode === 'boss') {
            // Trilha eletrônica frenética inspirada em "Nekozilla" (Batalha contra Lacerda)
            this.playBossTick();
            this.bgmTimer = setInterval(() => this.playBossTick(), 145);
          } else if (mode === 'sad') {
            // Flauta fúnebre lenta e melancólica (Tela de Derrota)
            this.playSadTick();
            this.bgmTimer = setInterval(() => this.playSadTick(), 780);
          }
        } catch (err) {}
      }

      playCalmTick() {
        try {
          const ctx = this.ensureContext();
          const out = this.getOutputNode();
          if (!ctx || !out || ctx.state !== 'running') return;
          const now = ctx.currentTime;

          // Brisa suave / água corrente a cada 2 tempos
          if (this.stepIndex % 2 === 0) {
            this.playNoiseBurst(0.52, 360, 0.024);
          }

          // Pentatônica japonesa (Yo / Hirajoshi) com leve vibrato de flauta
          const scale = [293.66, 329.63, 392.00, 440.00, 587.33, 523.25, 440.00, 392.00, 329.63, 293.66];
          const freq = scale[this.stepIndex % scale.length];

          const osc = ctx.createOscillator();
          const lfo = ctx.createOscillator();
          const lfoGain = ctx.createGain();
          const gain = ctx.createGain();

          osc.type = 'sine';
          osc.frequency.setValueAtTime(freq, now);

          lfo.type = 'sine';
          lfo.frequency.setValueAtTime(5.2, now);
          lfoGain.gain.setValueAtTime(3.5, now);
          lfo.connect(lfoGain);
          lfoGain.connect(osc.frequency);

          gain.gain.setValueAtTime(0.0001, now);
          gain.gain.linearRampToValueAtTime(0.042, now + 0.14);
          gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.54);

          osc.connect(gain);
          gain.connect(out);
          osc.start(now);
          lfo.start(now);
          osc.stop(now + 0.55);
          lfo.stop(now + 0.55);

          // Nota grave de koto/drone a cada 4 passos
          if (this.stepIndex % 4 === 0) {
            const drone = ctx.createOscillator();
            const dGain = ctx.createGain();
            drone.type = 'triangle';
            drone.frequency.setValueAtTime(146.83, now);
            dGain.gain.setValueAtTime(0.03, now);
            dGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.95);
            drone.connect(dGain);
            dGain.connect(out);
            drone.start(now);
            drone.stop(now + 0.96);
          }

          this.stepIndex++;
        } catch (err) {}
      }

      playBossTick() {
        try {
          const ctx = this.ensureContext();
          const out = this.getOutputNode();
          if (!ctx || !out || ctx.state !== 'running') return;
          const now = ctx.currentTime;
          const step = this.stepIndex % 16;

          // Linha de baixo sintetizado estilo Electro/Glitch-Hop ("Nekozilla")
          const bassNotes = [73.42, 73.42, 146.83, 73.42, 87.31, 87.31, 98.00, 65.41];
          const bassFreq = bassNotes[step % bassNotes.length];
          const bass = ctx.createOscillator();
          const bassGain = ctx.createGain();
          bass.type = 'sawtooth';
          bass.frequency.setValueAtTime(bassFreq, now);

          const filter = ctx.createBiquadFilter();
          filter.type = 'lowpass';
          filter.Q.setValueAtTime(4.5, now);
          filter.frequency.setValueAtTime(step % 4 === 0 ? 1150 : 540, now);
          filter.frequency.exponentialRampToValueAtTime(220, now + 0.13);

          bassGain.gain.setValueAtTime(0.068, now);
          bassGain.gain.exponentialRampToValueAtTime(0.001, now + 0.14);

          bass.connect(filter);
          filter.connect(bassGain);
          bassGain.connect(out);
          bass.start(now);
          bass.stop(now + 0.145);

          // Chimbal eletrônico e caixa/bumbo
          if (step % 2 === 1) {
            this.playNoiseBurst(0.035, 6800, 0.025);
          }
          if (step % 4 === 0) {
            const kick = ctx.createOscillator();
            const kickGain = ctx.createGain();
            kick.type = 'sine';
            kick.frequency.setValueAtTime(150, now);
            kick.frequency.exponentialRampToValueAtTime(36, now + 0.11);
            kickGain.gain.setValueAtTime(0.11, now);
            kickGain.gain.exponentialRampToValueAtTime(0.001, now + 0.12);
            kick.connect(kickGain);
            kickGain.connect(out);
            kick.start(now);
            kick.stop(now + 0.125);
          } else if (step % 4 === 2) {
            this.playNoiseBurst(0.09, 1600, 0.055);
          }

          // Melodia principal chiptune/lead energética
          const leadMelody = [
            587.33, 0, 698.46, 880.00,
            783.99, 698.46, 587.33, 659.25,
            698.46, 880.00, 1046.50, 880.00,
            783.99, 698.46, 659.25, 523.25
          ];
          const leadFreq = leadMelody[step];
          if (leadFreq > 0) {
            const lead = ctx.createOscillator();
            const leadGain = ctx.createGain();
            lead.type = 'square';
            lead.frequency.setValueAtTime(leadFreq, now);
            leadGain.gain.setValueAtTime(0.03, now);
            leadGain.gain.exponentialRampToValueAtTime(0.0008, now + 0.13);
            lead.connect(leadGain);
            leadGain.connect(out);
            lead.start(now);
            lead.stop(now + 0.135);
          }

          this.stepIndex++;
        } catch (err) {}
      }

      playSadTick() {
        try {
          const ctx = this.ensureContext();
          const out = this.getOutputNode();
          if (!ctx || !out || ctx.state !== 'running') return;
          const now = ctx.currentTime;
          // Escala menor melancólica descendente
          const notes = [293.66, 261.63, 220.00, 196.00, 174.61, 164.81, 146.83, 146.83];
          const freq = notes[this.stepIndex % notes.length];

          const osc = ctx.createOscillator();
          const gain = ctx.createGain();
          osc.type = 'sine';
          osc.frequency.setValueAtTime(freq, now);
          osc.frequency.linearRampToValueAtTime(freq * 0.975, now + 0.72);

          gain.gain.setValueAtTime(0.0001, now);
          gain.gain.linearRampToValueAtTime(0.05, now + 0.2);
          gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.76);

          osc.connect(gain);
          gain.connect(out);
          osc.start(now);
          osc.stop(now + 0.77);

          this.stepIndex++;
        } catch (err) {}
      }

      playNoiseBurst(duration, cutoffFreq, volume) {
        try {
          const ctx = this.ensureContext();
          const out = this.getOutputNode();
          if (!ctx || !out || ctx.state !== 'running') return;
          const sampleCount = Math.max(1, Math.floor(ctx.sampleRate * duration));
          const buffer = ctx.createBuffer(1, sampleCount, ctx.sampleRate);
          const data = buffer.getChannelData(0);
          for (let i = 0; i < sampleCount; i++) {
            data[i] = Math.random() * 2 - 1;
          }
          const noise = ctx.createBufferSource();
          noise.buffer = buffer;

          const filter = ctx.createBiquadFilter();
          filter.type = 'bandpass';
          filter.frequency.setValueAtTime(cutoffFreq, ctx.currentTime);

          const gain = ctx.createGain();
          gain.gain.setValueAtTime(volume, ctx.currentTime);
          gain.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + duration);

          noise.connect(filter);
          filter.connect(gain);
          gain.connect(out);
          noise.start();
          noise.stop(ctx.currentTime + duration);
        } catch (err) {}
      }

      sfxStep() {
        this.playNoiseBurst(0.045, 900, 0.025);
      }

      sfxJump() {
        try {
          const ctx = this.ensureContext();
          const out = this.getOutputNode();
          if (!ctx || !out || ctx.state !== 'running') return;
          const now = ctx.currentTime;
          const osc = ctx.createOscillator();
          const gain = ctx.createGain();
          osc.type = 'sine';
          osc.frequency.setValueAtTime(180, now);
          osc.frequency.exponentialRampToValueAtTime(420, now + 0.14);
          gain.gain.setValueAtTime(0.055, now);
          gain.gain.exponentialRampToValueAtTime(0.001, now + 0.15);
          osc.connect(gain);
          gain.connect(out);
          osc.start(now);
          osc.stop(now + 0.16);
        } catch (err) {}
      }

      sfxSlash() {
        try {
          this.playNoiseBurst(0.11, 2400, 0.085);
          const ctx = this.ensureContext();
          const out = this.getOutputNode();
          if (!ctx || !out || ctx.state !== 'running') return;
          const now = ctx.currentTime;
          const osc = ctx.createOscillator();
          const gain = ctx.createGain();
          osc.type = 'sawtooth';
          osc.frequency.setValueAtTime(520, now);
          osc.frequency.exponentialRampToValueAtTime(140, now + 0.11);
          gain.gain.setValueAtTime(0.045, now);
          gain.gain.exponentialRampToValueAtTime(0.001, now + 0.12);
          osc.connect(gain);
          gain.connect(out);
          osc.start(now);
          osc.stop(now + 0.13);
        } catch (err) {}
      }

      sfxParry() {
        try {
          const ctx = this.ensureContext();
          const out = this.getOutputNode();
          if (!ctx || !out || ctx.state !== 'running') return;
          const now = ctx.currentTime;
          [1320, 1980, 2640].forEach((freq, idx) => {
            const osc = ctx.createOscillator();
            const gain = ctx.createGain();
            osc.type = idx === 0 ? 'triangle' : 'sine';
            osc.frequency.setValueAtTime(freq, now);
            gain.gain.setValueAtTime(0.085 / (idx + 1), now);
            gain.gain.exponentialRampToValueAtTime(0.0008, now + 0.28);
            osc.connect(gain);
            gain.connect(out);
            osc.start(now);
            osc.stop(now + 0.3);
          });
        } catch (err) {}
      }

      sfxHit(isHeavy = false) {
        try {
          this.playNoiseBurst(isHeavy ? 0.16 : 0.09, isHeavy ? 650 : 1200, isHeavy ? 0.11 : 0.075);
          const ctx = this.ensureContext();
          const out = this.getOutputNode();
          if (!ctx || !out || ctx.state !== 'running') return;
          const now = ctx.currentTime;
          const osc = ctx.createOscillator();
          const gain = ctx.createGain();
          osc.type = 'triangle';
          osc.frequency.setValueAtTime(isHeavy ? 120 : 165, now);
          osc.frequency.exponentialRampToValueAtTime(42, now + (isHeavy ? 0.18 : 0.11));
          gain.gain.setValueAtTime(isHeavy ? 0.11 : 0.075, now);
          gain.gain.exponentialRampToValueAtTime(0.001, now + (isHeavy ? 0.19 : 0.12));
          osc.connect(gain);
          gain.connect(out);
          osc.start(now);
          osc.stop(now + 0.2);
        } catch (err) {}
      }

      sfxVictory() {
        try {
          const ctx = this.ensureContext();
          const out = this.getOutputNode();
          if (!ctx || !out || ctx.state !== 'running') return;
          const notes = [440, 587.33, 659.25, 880];
          notes.forEach((freq, idx) => {
            const t = ctx.currentTime + idx * 0.11;
            const osc = ctx.createOscillator();
            const gain = ctx.createGain();
            osc.type = 'triangle';
            osc.frequency.setValueAtTime(freq, t);
            gain.gain.setValueAtTime(0.07, t);
            gain.gain.exponentialRampToValueAtTime(0.001, t + 0.38);
            osc.connect(gain);
            gain.connect(out);
            osc.start(t);
            osc.stop(t + 0.4);
          });
        } catch (err) {}
      }

      sfxClick() {
        try {
          const ctx = this.ensureContext();
          const out = this.getOutputNode();
          if (!ctx || !out || ctx.state !== 'running') return;
          const now = ctx.currentTime;
          const osc = ctx.createOscillator();
          const gain = ctx.createGain();
          osc.type = 'sine';
          osc.frequency.setValueAtTime(640, now);
          osc.frequency.exponentialRampToValueAtTime(880, now + 0.05);
          gain.gain.setValueAtTime(0.045, now);
          gain.gain.exponentialRampToValueAtTime(0.001, now + 0.06);
          osc.connect(gain);
          gain.connect(out);
          osc.start(now);
          osc.stop(now + 0.065);
        } catch (err) {}
      }
    }

    const sound = new SoundEngine();

    // -------------------------------------------------------------------------
    // 2. ESTADO GLOBAL DO JOGO
    // -------------------------------------------------------------------------
    const state = {
      screen: 'TITLE', // 'TITLE' | 'MENU' | 'TRAINING' | 'BOSS' | 'VICTORY' | 'DEFEAT'
      botTutorialEnabled: false,
      botTimer: 0,
      botActionCooldown: 0,
      botMoveDir: 1,
      hitstopTimer: 0,
      screenShake: 0,
      time: 0,
      width: 1280,
      height: 720,
      floorY: 540,
      maxComboReached: 0,

      tutorialStep: 0, // 0: mover, 1: pular/olhar/agachar, 2: atacar bonecos, 3: defletir
      tutorialProgress: 0,
      tutorialPulseTimer: 2.8,

      player: null,
      boss: null,
      dummies: [],
      particles: [],
      slashes: [],
      projectiles: [],
      floatingTexts: [],
      windLeaves: [],

      keys: {
        left: false,
        right: false,
        up: false,
        down: false,
        run: false,
        jump: false,
        attack: false,
        parry: false
      },
      gamepadPrevButtons: {}
    };

    const DEFEAT_QUOTES = [
      '“A lâmina que cai no chão não é o fim — é o pergaminho onde se escreve a próxima tentativa.”',
      '“Sob o crepúsculo púrpura, até a sombra recua para ganhar impulso.”',
      '“O Mestre não exige perfeição no primeiro golpe; exige que você se erga no segundo.”'
    ];

    function createPlayer() {
      return {
        x: state.width * 0.25,
        y: state.floorY,
        vx: 0,
        vy: 0,
        w: 36,
        h: 64,
        facing: 1,
        onGround: true,
        crouching: false,
        lookingUp: false,
        hp: 100,
        maxHp: 100,
        attackTimer: 0,
        attackCooldown: 0,
        attackHitIds: new Set(),
        parryTimer: 0,
        parryCooldown: 0,
        hurtTimer: 0,
        stepSoundTimer: 0,
        combo: 0,
        comboDecayTimer: 0
      };
    }

    function createDummies() {
      const baseX = Math.max(240, Math.min(state.width - 220, state.width * 0.56));
      return [
        {
          id: 'dummy-1',
          x: baseX,
          y: state.floorY,
          w: 38,
          h: 64,
          hp: 40,
          maxHp: 40,
          hitFlash: 0,
          tilt: 0,
          respawnTimer: 0
        },
        {
          id: 'dummy-2',
          x: Math.min(state.width - 80, baseX + 120),
          y: state.floorY,
          w: 38,
          h: 64,
          hp: 40,
          maxHp: 40,
          hitFlash: 0,
          tilt: 0,
          respawnTimer: 0
        }
      ];
    }

    function createBoss() {
      return {
        x: state.width * 0.74,
        y: state.floorY,
        vx: 0,
        vy: 0,
        w: 42,
        h: 72,
        facing: -1,
        hp: 220,
        maxHp: 220,
        phase: 1,
        fightElapsed: 0,
        aiState: 'idle',
        aiTimer: 0.85,
        attackTelegraphType: 'slash',
        attackHasHitPlayer: false,
        hitFlash: 0
      };
    }

    function initWindLeaves() {
      state.windLeaves = [];
      for (let i = 0; i < 26; i++) {
        state.windLeaves.push({
          x: Math.random() * state.width,
          y: Math.random() * state.height,
          vx: -45 - Math.random() * 55,
          vy: 12 + Math.random() * 24,
          size: 4 + Math.random() * 4,
          rot: Math.random() * Math.PI * 2,
          vRot: (Math.random() - 0.5) * 4,
          purple: Math.random() > 0.45
        });
      }
    }

    // -------------------------------------------------------------------------
    // 3. ELEMENTOS DE UI E TRANSIÇÃO DE TELAS
    // -------------------------------------------------------------------------
    const canvas = document.getElementById('gameCanvas');
    const ctx = canvas.getContext('2d');

    const ui = {
      titleScreen: document.getElementById('titleScreen'),
      menuScreen: document.getElementById('menuScreen'),
      victoryScreen: document.getElementById('victoryScreen'),
      defeatScreen: document.getElementById('defeatScreen'),
      helpModal: document.getElementById('helpModal'),
      gameplayHud: document.getElementById('gameplayHud'),
      tutorialHudContent: document.getElementById('tutorialHudContent'),
      bossHudContent: document.getElementById('bossHudContent'),
      phaseBadge: document.getElementById('phaseBadge'),
      botToggleBtn: document.getElementById('botToggleBtn'),
      botDot: document.getElementById('botDot'),
      botBtnLabel: document.getElementById('botBtnLabel'),
      botModePill: document.getElementById('botModePill'),
      skipToBossBtn: document.getElementById('skipToBossBtn'),
      soundToggleBtn: document.getElementById('soundToggleBtn'),
      toMenuBtn: document.getElementById('toMenuBtn'),
      josephHpText: document.getElementById('josephHpText'),
      josephHpBar: document.getElementById('josephHpBar'),
      parryStatusText: document.getElementById('parryStatusText'),
      comboCounterText: document.getElementById('comboCounterText'),
      tutStepLabel: document.getElementById('tutStepLabel'),
      tutInstructionText: document.getElementById('tutInstructionText'),
      tutProgressBar: document.getElementById('tutProgressBar'),
      bossPhaseLabel: document.getElementById('bossPhaseLabel'),
      bossHpText: document.getElementById('bossHpText'),
      bossHpBar: document.getElementById('bossHpBar'),
      victoryStatsBadge: document.getElementById('victoryStatsBadge'),
      defeatQuote: document.getElementById('defeatQuote'),
      touchControls: document.getElementById('touchControls'),
      controlsLegendPanel: document.getElementById('controlsLegendPanel')
    };

    function resizeCanvas() {
      const rect = canvas.getBoundingClientRect();
      state.width = Math.max(360, Math.floor(rect.width || window.innerWidth));
      state.height = Math.max(360, Math.floor(rect.height || window.innerHeight));
      canvas.width = state.width;
      canvas.height = state.height;
      // Posiciona a linha do chão mais acima (~73% da tela, garantindo pelo menos 96px de fundação inferior)
      state.floorY = Math.min(Math.floor(state.height * 0.73), state.height - 96);

      if (state.player) {
        state.player.y = Math.min(state.player.y, state.floorY);
        state.player.x = Math.max(40, Math.min(state.width - 40, state.player.x));
      }
      if (state.boss) {
        state.boss.y = Math.min(state.boss.y, state.floorY);
        state.boss.x = Math.max(120, Math.min(state.width - 60, state.boss.x));
      }
      if (state.dummies && state.dummies.length > 0) {
        const baseX = Math.max(220, Math.min(state.width - 220, state.width * 0.56));
        state.dummies[0].x = baseX;
        state.dummies[0].y = state.floorY;
        if (state.dummies[1]) {
          state.dummies[1].x = Math.min(state.width - 80, baseX + 115);
          state.dummies[1].y = state.floorY;
        }
      }
      if (state.windLeaves.length === 0) {
        initWindLeaves();
      }
      syncControlsPanelBelowFloor();
    }

    function syncControlsPanelBelowFloor() {
      const panel = ui.controlsLegendPanel;
      if (!panel) return;
      const underFloorHeight = Math.max(64, state.height - state.floorY);
      const topPos = Math.min(
        state.height - 46,
        state.floorY + Math.max(12, Math.floor((underFloorHeight - 44) * 0.45))
      );
      panel.style.top = `${topPos}px`;
      panel.style.bottom = 'auto';
      panel.style.left = '16px';
    }

    function updateBotUI() {
      const active = state.botTutorialEnabled;
      ui.botBtnLabel.textContent = active ? 'Bot Tutorial: ATIVO' : 'Bot Tutorial: OFF';
      ui.botDot.className = active
        ? 'w-2.5 h-2.5 rounded-full bg-emerald-400 shadow-[0_0_8px_#34d399]'
        : 'w-2.5 h-2.5 rounded-full bg-zinc-500';
      ui.botToggleBtn.className = active
        ? 'px-3 py-1.5 rounded-lg text-xs sm:text-sm font-semibold border transition flex items-center gap-2 cursor-pointer shadow-lg bg-emerald-950/85 hover:bg-emerald-900/85 text-emerald-200 border-emerald-400/60'
        : 'px-3 py-1.5 rounded-lg text-xs sm:text-sm font-semibold border transition flex items-center gap-2 cursor-pointer shadow-lg bg-[#171924]/92 hover:bg-[#222536] text-zinc-300 border-zinc-600/70';

      ui.botModePill.textContent = active ? 'BOT JOGANDO' : 'CONTROLE MANUAL';
      ui.botModePill.className = active
        ? 'text-[11px] font-bold px-2 py-0.5 rounded-full bg-emerald-900 text-emerald-100'
        : 'text-[11px] font-bold px-2 py-0.5 rounded-full bg-purple-900 text-purple-100';
    }

    function setScreen(nextScreen) {
      state.screen = nextScreen;

      // Garante que todos os overlays comecem ocultos e sem interceptar cliques
      [ui.titleScreen, ui.menuScreen, ui.victoryScreen, ui.defeatScreen].forEach((el) => {
        if (!el) return;
        el.classList.add('hidden');
        el.classList.remove('flex');
        el.style.pointerEvents = 'none';
      });
      ui.gameplayHud.classList.add('hidden');
      ui.skipToBossBtn.classList.add('hidden');
      ui.toMenuBtn.classList.add('hidden');
      if (ui.touchControls) {
        ui.touchControls.classList.add('hidden');
        ui.touchControls.classList.remove('flex');
      }
      if (ui.controlsLegendPanel) {
        ui.controlsLegendPanel.classList.add('hidden');
      }

      if (nextScreen === 'TITLE') {
        ui.titleScreen.classList.remove('hidden');
        ui.titleScreen.classList.add('flex');
        ui.titleScreen.style.pointerEvents = 'auto';
        ui.phaseBadge.textContent = 'Início';
        sound.setBgm('calm');
      } else if (nextScreen === 'MENU') {
        ui.menuScreen.classList.remove('hidden');
        ui.menuScreen.classList.add('flex');
        ui.menuScreen.style.pointerEvents = 'auto';
        ui.phaseBadge.textContent = 'Menu Principal';
        sound.setBgm('calm');
      } else if (nextScreen === 'TRAINING') {
        ui.gameplayHud.classList.remove('hidden');
        ui.tutorialHudContent.classList.remove('hidden');
        ui.bossHudContent.classList.add('hidden');
        ui.skipToBossBtn.classList.remove('hidden');
        ui.toMenuBtn.classList.remove('hidden');
        if (ui.touchControls) {
          ui.touchControls.classList.remove('hidden');
          ui.touchControls.classList.add('flex');
        }
        if (ui.controlsLegendPanel) {
          ui.controlsLegendPanel.classList.remove('hidden');
        }
        syncControlsPanelBelowFloor();
        ui.phaseBadge.textContent = 'Treinamento';
        sound.setBgm('calm');
      } else if (nextScreen === 'BOSS') {
        ui.gameplayHud.classList.remove('hidden');
        ui.tutorialHudContent.classList.add('hidden');
        ui.bossHudContent.classList.remove('hidden');
        ui.toMenuBtn.classList.remove('hidden');
        if (ui.touchControls) {
          ui.touchControls.classList.remove('hidden');
          ui.touchControls.classList.add('flex');
        }
        if (ui.controlsLegendPanel) {
          ui.controlsLegendPanel.classList.remove('hidden');
        }
        syncControlsPanelBelowFloor();
        ui.phaseBadge.textContent = 'Boss: Lacerda';
        sound.setBgm('boss');
      } else if (nextScreen === 'VICTORY') {
        ui.victoryScreen.classList.remove('hidden');
        ui.victoryScreen.classList.add('flex');
        ui.victoryScreen.style.pointerEvents = 'auto';
        ui.toMenuBtn.classList.remove('hidden');
        ui.phaseBadge.textContent = 'Vitória';
        if (ui.victoryStatsBadge && state.player) {
          ui.victoryStatsBadge.textContent = `Combo Máximo: ${state.maxComboReached} • Vida Restante: ${Math.ceil(state.player.hp)}/${state.player.maxHp}`;
        }
        sound.sfxVictory();
        sound.setBgm('calm');
      } else if (nextScreen === 'DEFEAT') {
        ui.defeatQuote.textContent = DEFEAT_QUOTES[Math.floor(Math.random() * DEFEAT_QUOTES.length)];
        ui.defeatScreen.classList.remove('hidden');
        ui.defeatScreen.classList.add('flex');
        ui.defeatScreen.style.pointerEvents = 'auto';
        ui.toMenuBtn.classList.remove('hidden');
        ui.phaseBadge.textContent = 'Derrota';
        sound.setBgm('sad');
      }
    }

    function resetKeys() {
      state.keys.left = false;
      state.keys.right = false;
      state.keys.up = false;
      state.keys.down = false;
      state.keys.run = false;
      state.keys.jump = false;
      state.keys.attack = false;
      state.keys.parry = false;
    }

    function startTutorial(useBot = false) {
      // Transição imediata de estado antes de qualquer chamada de áudio
      state.botTutorialEnabled = Boolean(useBot);
      state.maxComboReached = 0;
      resetKeys();
      state.player = createPlayer();
      state.dummies = createDummies();
      state.boss = null;
      state.particles = [];
      state.slashes = [];
      state.projectiles = [];
      state.floatingTexts = [];
      state.tutorialStep = 0;
      state.tutorialProgress = 0;
      state.tutorialPulseTimer = 2.6;
      state.botTimer = 0;
      state.botActionCooldown = 0.2;
      state.botMoveDir = 1;

      updateBotUI();
      setScreen('TRAINING');
      updateTutorialHud();
      updatePlayerHud();

      // Áudio assíncrono / blindado
      sound.ensureContext();
      sound.sfxClick();
    }

    function startBossFight() {
      resetKeys();
      if (!state.player) {
        state.player = createPlayer();
      } else {
        state.player.hp = state.player.maxHp;
        state.player.x = state.width * 0.25;
        state.player.y = state.floorY;
        state.player.vx = 0;
        state.player.vy = 0;
      }
      state.boss = createBoss();
      state.dummies = [];
      state.particles = [];
      state.slashes = [];
      state.projectiles = [];
      state.floatingTexts = [];
      state.botTimer = 0;
      state.botActionCooldown = 0.15;

      updateBotUI();
      setScreen('BOSS');
      updatePlayerHud();
      updateBossHud();
      spawnFloatingText(state.boss.x, state.boss.y - 95, 'MESTRA LACERDA DESAFIA VOCÊ!', '#e879f9');

      sound.ensureContext();
      sound.sfxClick();
    }

    function toggleBotTutorial() {
      state.botTutorialEnabled = !state.botTutorialEnabled;
      resetKeys();
      updateBotUI();
      if (state.player) {
        spawnFloatingText(
          state.player.x,
          state.player.y - 84,
          state.botTutorialEnabled ? 'BOT ATIVADO' : 'CONTROLE MANUAL',
          state.botTutorialEnabled ? '#34d399' : '#c084fc'
        );
      }
      sound.ensureContext();
      sound.sfxClick();
    }

    function disableBotOnManualInput() {
      if (state.botTutorialEnabled && (state.screen === 'TRAINING' || state.screen === 'BOSS')) {
        state.botTutorialEnabled = false;
        resetKeys();
        updateBotUI();
        if (state.player) {
          spawnFloatingText(state.player.x, state.player.y - 84, 'VOCÊ ASSUMIU O CONTROLE!', '#c084fc');
        }
      }
    }

    // -------------------------------------------------------------------------
    // 4. EFEITOS VISUAIS E PARTÍCULAS
    // -------------------------------------------------------------------------
    function spawnParticles(x, y, color, count = 12, speed = 220) {
      for (let i = 0; i < count; i++) {
        const angle = Math.random() * Math.PI * 2;
        const mag = 30 + Math.random() * speed;
        state.particles.push({
          x,
          y,
          vx: Math.cos(angle) * mag,
          vy: Math.sin(angle) * mag - 40,
          size: 3 + Math.random() * 4,
          color,
          life: 0.35 + Math.random() * 0.3,
          maxLife: 0.65
        });
      }
    }

    function spawnFloatingText(x, y, text, color = '#f3e8ff') {
      state.floatingTexts.push({
        x,
        y,
        vy: -42,
        text,
        color,
        life: 1.05,
        maxLife: 1.05
      });
    }

    // -------------------------------------------------------------------------
    // 5. AÇÕES DE COMBATE & MOVIMENTAÇÃO DE JOSEPH
    // -------------------------------------------------------------------------
    function triggerPlayerJump() {
      const p = state.player;
      if (!p || p.hurtTimer > 0) return;
      if (p.onGround) {
        p.vy = -560;
        p.onGround = false;
        p.crouching = false;
        sound.sfxJump();
        spawnParticles(p.x, p.y, '#c084fc', 7, 110);

        if (state.screen === 'TRAINING' && state.tutorialStep === 1) {
          advanceTutorialProgress(35);
        }
      }
    }

    function triggerPlayerAttack() {
      const p = state.player;
      if (!p || p.attackCooldown > 0 || p.hurtTimer > 0) return;

      p.attackTimer = 0.22;
      p.attackCooldown = 0.32;
      p.attackHitIds.clear();
      sound.sfxSlash();

      const reachX = p.x + p.facing * 52;
      const reachY = p.y - (p.crouching ? 24 : 38);
      state.slashes.push({
        x: reachX,
        y: reachY,
        facing: p.facing,
        life: 0.18,
        maxLife: 0.18,
        color: '#c084fc'
      });
    }

    function triggerPlayerParry() {
      const p = state.player;
      if (!p || p.parryCooldown > 0 || p.hurtTimer > 0) return;

      p.parryTimer = 0.28;
      p.parryCooldown = 0.55;
      sound.sfxParry();
      spawnParticles(p.x + p.facing * 18, p.y - 36, '#38bdf8', 10, 140);
    }

    function damagePlayer(amount, sourceX) {
      const p = state.player;
      if (!p || p.hurtTimer > 0) return false;

      if (p.parryTimer > 0) {
        p.parryTimer = 0;
        p.parryCooldown = 0.12;
        p.combo += 1;
        state.maxComboReached = Math.max(state.maxComboReached, p.combo);
        p.comboDecayTimer = 4.0;
        state.hitstopTimer = 0.065;
        state.screenShake = 8;
        sound.sfxParry();
        spawnParticles(p.x + p.facing * 20, p.y - 36, '#38bdf8', 22, 280);
        spawnFloatingText(p.x, p.y - 78, 'DEFLEXÃO PERFEITA!', '#38bdf8');

        if (state.screen === 'TRAINING' && state.tutorialStep === 3) {
          advanceTutorialProgress(55);
        }
        return false;
      }

      p.hp = Math.max(0, p.hp - amount);
      p.hurtTimer = 0.45;
      p.combo = 0;
      const pushDir = p.x < sourceX ? -1 : 1;
      p.vx = pushDir * 240;
      p.vy = -190;
      p.onGround = false;

      state.screenShake = 10;
      sound.sfxHit(true);
      spawnParticles(p.x, p.y - 34, '#f43f5e', 16, 230);
      spawnFloatingText(p.x, p.y - 72, `-${amount}`, '#fb7185');
      updatePlayerHud();

      if (p.hp <= 0 && state.screen === 'BOSS') {
        setScreen('DEFEAT');
      } else if (p.hp <= 0 && state.screen === 'TRAINING') {
        p.hp = p.maxHp;
        updatePlayerHud();
      }
      return true;
    }

    // -------------------------------------------------------------------------
    // 6. BOT TUTORIAL INTELIGENTE (DEMONSTRAÇÃO AUTOMÁTICA)
    // -------------------------------------------------------------------------
    function updateBotAI(dt) {
      const p = state.player;
      if (!p || !state.botTutorialEnabled) return;

      state.botTimer += dt;
      state.botActionCooldown = Math.max(0, state.botActionCooldown - dt);

      state.keys.left = false;
      state.keys.right = false;
      state.keys.up = false;
      state.keys.down = false;
      state.keys.run = false;

      if (state.screen === 'TRAINING') {
        if (state.tutorialStep === 0) {
          state.keys.run = state.botTimer > 1.2;
          if (p.x > state.width * 0.44) state.botMoveDir = -1;
          if (p.x < state.width * 0.16) state.botMoveDir = 1;
          if (state.botMoveDir > 0) state.keys.right = true;
          else state.keys.left = true;
        } else if (state.tutorialStep === 1) {
          const cycle = state.botTimer % 2.4;
          if (cycle < 0.7) {
            state.keys.up = true;
          } else if (cycle < 1.4) {
            state.keys.down = true;
          } else if (p.onGround && state.botActionCooldown <= 0) {
            triggerPlayerJump();
            state.botActionCooldown = 0.85;
          }
        } else if (state.tutorialStep === 2) {
          const target = state.dummies.find((d) => d.hp > 0) || state.dummies[0];
          if (target) {
            const dist = target.x - p.x;
            if (Math.abs(dist) > 58) {
              state.keys.run = true;
              if (dist > 0) state.keys.right = true;
              else state.keys.left = true;
            } else {
              p.facing = dist >= 0 ? 1 : -1;
              if (state.botActionCooldown <= 0) {
                triggerPlayerAttack();
                state.botActionCooldown = 0.42;
              }
            }
          }
        } else if (state.tutorialStep === 3) {
          const incomingProj = state.projectiles.find((pr) => Math.abs(pr.x - p.x) < 115);
          if (incomingProj) {
            p.facing = incomingProj.x >= p.x ? 1 : -1;
            if (state.botActionCooldown <= 0) {
              triggerPlayerParry();
              state.botActionCooldown = 0.65;
            }
          } else {
            const desiredX = state.width * 0.32;
            if (Math.abs(p.x - desiredX) > 18) {
              if (p.x < desiredX) state.keys.right = true;
              else state.keys.left = true;
            }
          }
        }
      } else if (state.screen === 'BOSS' && state.boss) {
        const b = state.boss;
        const dist = b.x - p.x;
        const absDist = Math.abs(dist);
        const incomingProj = state.projectiles.find((pr) => Math.abs(pr.x - p.x) < 110);

        if (incomingProj || (b.aiState === 'windup' && absDist < 115)) {
          p.facing = dist >= 0 ? 1 : -1;
          if (state.botActionCooldown <= 0) {
            triggerPlayerParry();
            state.botActionCooldown = 0.62;
          }
        } else if (absDist > 64) {
          state.keys.run = true;
          if (dist > 0) state.keys.right = true;
          else state.keys.left = true;
        } else {
          p.facing = dist >= 0 ? 1 : -1;
          if (state.botActionCooldown <= 0) {
            triggerPlayerAttack();
            state.botActionCooldown = 0.38;
          }
        }
      }
    }

    // -------------------------------------------------------------------------
    // 7. ATUALIZAÇÃO DA LÓGICA (TUTORIAL, BOSS LACERDA, FÍSICA, PARTÍCULAS)
    // -------------------------------------------------------------------------
    function pollGamepad() {
      try {
        if (!navigator.getGamepads) return;
        const pads = navigator.getGamepads();
        const pad = pads && pads[0];
        if (!pad) return;

        const axisX = pad.axes[0] || 0;
        const axisY = pad.axes[1] || 0;
        const btnLeft = (pad.buttons[14] && pad.buttons[14].pressed) || axisX < -0.45;
        const btnRight = (pad.buttons[15] && pad.buttons[15].pressed) || axisX > 0.45;
        const btnUp = (pad.buttons[12] && pad.buttons[12].pressed) || axisY < -0.45;
        const btnDown = (pad.buttons[13] && pad.buttons[13].pressed) || axisY > 0.45;
        const btnRun = Boolean((pad.buttons[4] && pad.buttons[4].pressed) || (pad.buttons[5] && pad.buttons[5].pressed));
        const btnJump = Boolean(pad.buttons[0] && pad.buttons[0].pressed);
        const btnAttack = Boolean(pad.buttons[2] && pad.buttons[2].pressed);
        const btnParry = Boolean(pad.buttons[1] && pad.buttons[1].pressed);

        if (btnLeft || btnRight || btnUp || btnDown || btnJump || btnAttack || btnParry) {
          disableBotOnManualInput();
        }

        if (!state.botTutorialEnabled) {
          state.keys.left = btnLeft;
          state.keys.right = btnRight;
          state.keys.up = btnUp;
          state.keys.down = btnDown;
          state.keys.run = btnRun;
        }

        if (btnJump && !state.gamepadPrevButtons.jump && (state.screen === 'TRAINING' || state.screen === 'BOSS')) {
          triggerPlayerJump();
        }
        if (btnAttack && !state.gamepadPrevButtons.attack && (state.screen === 'TRAINING' || state.screen === 'BOSS')) {
          triggerPlayerAttack();
        }
        if (btnParry && !state.gamepadPrevButtons.parry && (state.screen === 'TRAINING' || state.screen === 'BOSS')) {
          triggerPlayerParry();
        }

        state.gamepadPrevButtons = {
          jump: btnJump,
          attack: btnAttack,
          parry: btnParry
        };
      } catch (err) {}
    }

    function updateGame(rawDt) {
      const dt = Math.min(0.033, rawDt);
      state.time += dt;
      pollGamepad();

      if (state.screenShake > 0) {
        state.screenShake = Math.max(0, state.screenShake - dt * 36);
      }

      for (const leaf of state.windLeaves) {
        leaf.x += leaf.vx * dt;
        leaf.y += (leaf.vy + Math.sin(state.time * 2 + leaf.rot) * 14) * dt;
        leaf.rot += leaf.vRot * dt;
        if (leaf.x < -20) {
          leaf.x = state.width + 20;
          leaf.y = Math.random() * state.height;
        }
        if (leaf.y > state.height + 20) {
          leaf.y = -15;
        }
      }

      if (state.hitstopTimer > 0) {
        state.hitstopTimer -= dt;
        return;
      }

      if (state.screen !== 'TRAINING' && state.screen !== 'BOSS') {
        return;
      }

      if (state.botTutorialEnabled) {
        updateBotAI(dt);
      }

      updatePlayer(dt);

      if (state.screen === 'TRAINING') {
        updateTutorialLogic(dt);
      } else if (state.screen === 'BOSS') {
        updateBossLogic(dt);
      }

      updateProjectiles(dt);
      updateParticlesAndFx(dt);
      updatePlayerHud();
    }

    function updatePlayer(dt) {
      const p = state.player;
      if (!p) return;

      p.attackTimer = Math.max(0, p.attackTimer - dt);
      p.attackCooldown = Math.max(0, p.attackCooldown - dt);
      p.parryTimer = Math.max(0, p.parryTimer - dt);
      p.parryCooldown = Math.max(0, p.parryCooldown - dt);
      p.hurtTimer = Math.max(0, p.hurtTimer - dt);

      if (p.combo > 0) {
        p.comboDecayTimer -= dt;
        if (p.comboDecayTimer <= 0) {
          p.combo = 0;
        }
      }

      const isRunning = Boolean(state.keys.run && !p.crouching);
      const moveSpeed = isRunning ? 435 : 290;
      let moveInput = 0;
      if (state.keys.left) moveInput -= 1;
      if (state.keys.right) moveInput += 1;

      p.crouching = Boolean(state.keys.down && p.onGround);
      p.lookingUp = Boolean(state.keys.up && !p.crouching);

      if (p.hurtTimer <= 0) {
        if (moveInput !== 0) {
          p.vx = moveInput * (p.crouching ? moveSpeed * 0.5 : moveSpeed);
          p.facing = moveInput;
          if (p.onGround && !p.crouching) {
            p.stepSoundTimer -= dt;
            if (p.stepSoundTimer <= 0) {
              p.stepSoundTimer = isRunning ? 0.16 : 0.24;
              sound.sfxStep();
            }
          }
        } else {
          p.vx *= 0.72;
          if (Math.abs(p.vx) < 8) p.vx = 0;
        }
      }

      if (state.screen === 'TRAINING') {
        if (state.tutorialStep === 0 && Math.abs(p.vx) > 40) {
          advanceTutorialProgress(dt * (isRunning ? 58 : 42));
        } else if (state.tutorialStep === 1 && (p.crouching || p.lookingUp)) {
          advanceTutorialProgress(dt * 48);
        }
      }

      p.vy += 1480 * dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;

      if (p.y >= state.floorY) {
        p.y = state.floorY;
        p.vy = 0;
        p.onGround = true;
      }

      p.x = Math.max(36, Math.min(state.width - 36, p.x));

      if (p.attackTimer > 0) {
        const hitBoxX = p.x + p.facing * 52;
        const hitRange = 54;

        if (state.screen === 'TRAINING') {
          for (const d of state.dummies) {
            if (d.hp > 0 && !p.attackHitIds.has(d.id) && Math.abs(d.x - hitBoxX) <= hitRange) {
              p.attackHitIds.add(d.id);
              d.hp = Math.max(0, d.hp - 20);
              d.hitFlash = 0.2;
              d.tilt = p.facing * 0.35;
              p.combo += 1;
              state.maxComboReached = Math.max(state.maxComboReached, p.combo);
              p.comboDecayTimer = 3.5;
              state.hitstopTimer = 0.04;
              state.screenShake = 5;
              sound.sfxHit(false);
              spawnParticles(d.x, d.y - 36, '#e9d5ff', 14, 210);
              spawnFloatingText(d.x, d.y - 74, '-20', '#f3e8ff');

              if (d.hp <= 0) {
                d.respawnTimer = 2.0;
                spawnFloatingText(d.x, d.y - 92, 'BONECO QUEBRADO!', '#c084fc');
              }
              if (state.tutorialStep === 2) {
                advanceTutorialProgress(35);
              }
            }
          }
        } else if (state.screen === 'BOSS' && state.boss) {
          const b = state.boss;
          if (!p.attackHitIds.has('boss') && Math.abs(b.x - hitBoxX) <= hitRange + 14) {
            p.attackHitIds.add('boss');
            const dmg = 16 + Math.min(10, p.combo * 2);
            b.hp = Math.max(0, b.hp - dmg);
            b.hitFlash = 0.18;
            b.vx = p.facing * 120;
            p.combo += 1;
            state.maxComboReached = Math.max(state.maxComboReached, p.combo);
            p.comboDecayTimer = 3.8;
            state.hitstopTimer = 0.045;
            state.screenShake = 6;
            sound.sfxHit(false);
            spawnParticles(b.x, b.y - 38, '#c084fc', 16, 240);
            spawnFloatingText(b.x, b.y - 82, `-${dmg}`, '#f0abfc');
            updateBossHud();

            if (b.hp <= 0) {
              spawnParticles(b.x, b.y - 40, '#a855f7', 40, 320);
              setScreen('VICTORY');
            }
          }
        }
      }
    }

    function advanceTutorialProgress(amount) {
      state.tutorialProgress = Math.min(100, state.tutorialProgress + amount);
      if (state.tutorialProgress >= 100) {
        state.tutorialStep += 1;
        state.tutorialProgress = 0;
        state.botTimer = 0;
        if (state.player) {
          spawnFloatingText(state.player.x, state.player.y - 90, 'ETAPA CONCLUÍDA!', '#34d399');
          sound.sfxParry();
        }
        if (state.tutorialStep > 3) {
          startBossFight();
          return;
        }
      }
      updateTutorialHud();
    }

    function updateTutorialLogic(dt) {
      for (const d of state.dummies) {
        if (d.hitFlash > 0) d.hitFlash = Math.max(0, d.hitFlash - dt);
        if (Math.abs(d.tilt) > 0.001) d.tilt *= 0.85;
        if (d.hp <= 0 && d.respawnTimer > 0) {
          d.respawnTimer -= dt;
          if (d.respawnTimer <= 0) {
            d.hp = d.maxHp;
            spawnParticles(d.x, d.y - 32, '#a855f7', 12, 140);
          }
        }
      }

      if (state.tutorialStep === 3) {
        state.tutorialPulseTimer -= dt;
        if (state.tutorialPulseTimer <= 0) {
          state.tutorialPulseTimer = 2.3;
          const orbX = state.width * 0.76;
          state.projectiles.push({
            x: orbX,
            y: state.floorY - 36,
            vx: -310,
            radius: 11,
            damage: 10,
            fromBoss: false,
            color: '#c084fc'
          });
          spawnFloatingText(orbX, state.floorY - 70, 'ONDA DE TREINO! DEFLITA (Q/X)', '#e879f9');
        }
      }
    }

    function updateBossLogic(dt) {
      const b = state.boss;
      const p = state.player;
      if (!b || !p) return;

      b.fightElapsed += dt;
      if (b.hitFlash > 0) b.hitFlash = Math.max(0, b.hitFlash - dt);

      const hpRatio = b.hp / b.maxHp;
      if (hpRatio < 0.38 || b.fightElapsed > 42) {
        b.phase = 3;
      } else if (hpRatio < 0.72 || b.fightElapsed > 20) {
        b.phase = 2;
      } else {
        b.phase = 1;
      }

      const speedMult = 1 + (b.phase - 1) * 0.28 + Math.min(0.35, b.fightElapsed * 0.005);
      const dist = p.x - b.x;
      const absDist = Math.abs(dist);

      b.aiTimer -= dt;

      if (b.aiState === 'idle') {
        b.facing = dist >= 0 ? 1 : -1;
        b.vx *= 0.8;
        if (b.aiTimer <= 0) {
          if (absDist > 210 && Math.random() < 0.55) {
            b.aiState = 'windup';
            b.attackTelegraphType = 'wave';
            b.aiTimer = Math.max(0.36, 0.58 / speedMult);
            b.attackHasHitPlayer = false;
          } else {
            b.aiState = 'chase';
            b.aiTimer = Math.max(0.45, 0.9 / speedMult);
          }
        }
      } else if (b.aiState === 'chase') {
        b.facing = dist >= 0 ? 1 : -1;
        b.vx = b.facing * 260 * speedMult;
        if (absDist < 82 || b.aiTimer <= 0) {
          b.vx = 0;
          b.aiState = 'windup';
          b.attackTelegraphType = absDist < 120 ? 'slash' : 'wave';
          b.aiTimer = Math.max(0.34, 0.55 / speedMult);
          b.attackHasHitPlayer = false;
        }
      } else if (b.aiState === 'windup') {
        b.facing = dist >= 0 ? 1 : -1;
        b.vx *= 0.75;
        if (b.aiTimer <= 0) {
          b.aiState = 'strike';
          b.aiTimer = 0.22;
          sound.sfxSlash();

          if (b.attackTelegraphType === 'slash') {
            b.vx = b.facing * 380 * speedMult;
            state.slashes.push({
              x: b.x + b.facing * 54,
              y: b.y - 38,
              facing: b.facing,
              life: 0.22,
              maxLife: 0.22,
              color: '#f43f5e'
            });
          } else {
            const projCount = b.phase === 3 ? 2 : 1;
            for (let i = 0; i < projCount; i++) {
              state.projectiles.push({
                x: b.x + b.facing * 30,
                y: b.y - 36 - i * 24,
                vx: b.facing * (340 + b.phase * 55),
                radius: 12,
                damage: 14,
                fromBoss: true,
                color: '#f43f5e'
              });
            }
          }
        }
      } else if (b.aiState === 'strike') {
        if (b.attackTelegraphType === 'slash' && !b.attackHasHitPlayer) {
          if (Math.abs((b.x + b.facing * 45) - p.x) < 58 && Math.abs(b.y - p.y) < 55) {
            b.attackHasHitPlayer = true;
            const parried = !damagePlayer(16, b.x);
            if (parried) {
              b.vx = -b.facing * 260;
              b.hp = Math.max(0, b.hp - 12);
              spawnFloatingText(b.x, b.y - 88, 'POSTURA QUEBRADA -12!', '#38bdf8');
              updateBossHud();
              if (b.hp <= 0) {
                setScreen('VICTORY');
                return;
              }
            }
          }
        }
        if (b.aiTimer <= 0) {
          b.aiState = 'recover';
          b.aiTimer = Math.max(0.32, 0.62 / speedMult);
        }
      } else if (b.aiState === 'recover') {
        b.vx *= 0.82;
        if (b.aiTimer <= 0) {
          b.aiState = 'idle';
          b.aiTimer = Math.max(0.22, 0.45 / speedMult);
        }
      }

      b.vy += 1480 * dt;
      b.x += b.vx * dt;
      b.y += b.vy * dt;

      if (b.y >= state.floorY) {
        b.y = state.floorY;
        b.vy = 0;
      }
      b.x = Math.max(48, Math.min(state.width - 48, b.x));
      updateBossHud();
    }

    function updateProjectiles(dt) {
      const p = state.player;
      for (let i = state.projectiles.length - 1; i >= 0; i--) {
        const pr = state.projectiles[i];
        pr.x += pr.vx * dt;

        if (Math.random() < 0.65) {
          spawnParticles(pr.x, pr.y, pr.color, 1, 45);
        }

        if (p && Math.abs(pr.x - p.x) < 28 && Math.abs(pr.y - (p.y - 34)) < 36) {
          if (p.parryTimer > 0) {
            pr.vx = -pr.vx * 1.35;
            pr.color = '#38bdf8';
            pr.reflected = true;
            p.parryTimer = 0;
            p.combo += 1;
            p.comboDecayTimer = 4.0;
            state.hitstopTimer = 0.055;
            state.screenShake = 7;
            sound.sfxParry();
            spawnParticles(pr.x, pr.y, '#38bdf8', 18, 250);
            spawnFloatingText(p.x, p.y - 80, 'GOLPE DEFLETIDO!', '#38bdf8');
            if (state.screen === 'TRAINING' && state.tutorialStep === 3) {
              advanceTutorialProgress(55);
            }
            continue;
          } else if (!pr.reflected) {
            damagePlayer(pr.damage, pr.x);
            state.projectiles.splice(i, 1);
            continue;
          }
        }

        if (pr.reflected && state.boss && Math.abs(pr.x - state.boss.x) < 34) {
          state.boss.hp = Math.max(0, state.boss.hp - 24);
          state.boss.hitFlash = 0.22;
          sound.sfxHit(true);
          spawnParticles(state.boss.x, state.boss.y - 38, '#38bdf8', 22, 260);
          spawnFloatingText(state.boss.x, state.boss.y - 86, 'CONTRA-ATAQUE -24!', '#38bdf8');
          updateBossHud();
          state.projectiles.splice(i, 1);
          if (state.boss.hp <= 0) {
            setScreen('VICTORY');
          }
          continue;
        }

        if (pr.x < -60 || pr.x > state.width + 60) {
          state.projectiles.splice(i, 1);
        }
      }
    }

    function updateParticlesAndFx(dt) {
      for (let i = state.particles.length - 1; i >= 0; i--) {
        const pt = state.particles[i];
        pt.x += pt.vx * dt;
        pt.y += pt.vy * dt;
        pt.vy += 420 * dt;
        pt.life -= dt;
        if (pt.life <= 0) state.particles.splice(i, 1);
      }

      for (let i = state.slashes.length - 1; i >= 0; i--) {
        state.slashes[i].life -= dt;
        if (state.slashes[i].life <= 0) state.slashes.splice(i, 1);
      }

      for (let i = state.floatingTexts.length - 1; i >= 0; i--) {
        const ft = state.floatingTexts[i];
        ft.y += ft.vy * dt;
        ft.life -= dt;
        if (ft.life <= 0) state.floatingTexts.splice(i, 1);
      }
    }

    // -------------------------------------------------------------------------
    // 8. ATUALIZAÇÃO DOS ELEMENTOS DO HUD
    // -------------------------------------------------------------------------
    function updatePlayerHud() {
      const p = state.player;
      if (!p) return;
      ui.josephHpText.textContent = `${Math.ceil(p.hp)} / ${p.maxHp}`;
      ui.josephHpBar.style.width = `${Math.max(0, (p.hp / p.maxHp) * 100)}%`;
      ui.parryStatusText.textContent = p.parryCooldown > 0
        ? `Deflexão: Recarregando (${p.parryCooldown.toFixed(1)}s)`
        : 'Deflexão (Q / X): Pronta';
      ui.comboCounterText.textContent = `Combo: ${p.combo}`;
    }

    function updateTutorialHud() {
      const steps = [
        'Passo 1: Caminhe e corra pelo Dojo (A / D e Shift + A / D).',
        'Passo 2: Olhe para cima (W), abaixe-se (S) e pule (Espaço).',
        'Passo 3: Golpeie os bonecos de treino com a katana (Clique Esq. / Z).',
        'Passo 4: Deflita a energia no momento exato do impacto (Q / X).'
      ];
      const idx = Math.min(3, state.tutorialStep);
      ui.tutStepLabel.textContent = `Passo ${idx + 1}/4`;
      ui.tutInstructionText.textContent = steps[idx];
      ui.tutProgressBar.style.width = `${Math.min(100, Math.round(state.tutorialProgress))}%`;
    }

    function updateBossHud() {
      const b = state.boss;
      if (!b) return;
      ui.bossHpText.textContent = `${Math.ceil(b.hp)} / ${b.maxHp}`;
      ui.bossHpBar.style.width = `${Math.max(0, (b.hp / b.maxHp) * 100)}%`;
      ui.bossPhaseLabel.textContent = b.phase === 1
        ? 'Fase 1 • Serenidade'
        : b.phase === 2
          ? 'Fase 2 • Crepúsculo'
          : 'Fase 3 • Fúria Púrpura';
    }

    // -------------------------------------------------------------------------
    // 9. RENDERIZAÇÃO PIXEL ART 2D NO CANVAS (DOJO FEUDAL NOTURNO)
    // -------------------------------------------------------------------------
    function renderGame() {
      const w = state.width;
      const h = state.height;
      const floorY = state.floorY;

      ctx.save();
      if (state.screenShake > 0.2) {
        const sx = (Math.random() - 0.5) * state.screenShake;
        const sy = (Math.random() - 0.5) * state.screenShake;
        ctx.translate(sx, sy);
      }

      const skyGrad = ctx.createLinearGradient(0, 0, 0, floorY);
      skyGrad.addColorStop(0, '#07080d');
      skyGrad.addColorStop(0.55, '#131122');
      skyGrad.addColorStop(1, '#26143d');
      ctx.fillStyle = skyGrad;
      ctx.fillRect(0, 0, w, h);

      const moonX = w * 0.8;
      const moonY = h * 0.2;
      const moonGlow = ctx.createRadialGradient(moonX, moonY, 10, moonX, moonY, 150);
      moonGlow.addColorStop(0, 'rgba(216, 180, 254, 0.55)');
      moonGlow.addColorStop(0.45, 'rgba(168, 85, 247, 0.18)');
      moonGlow.addColorStop(1, 'rgba(168, 85, 247, 0)');
      ctx.fillStyle = moonGlow;
      ctx.beginPath();
      ctx.arc(moonX, moonY, 150, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = '#f3e8ff';
      ctx.beginPath();
      ctx.arc(moonX, moonY, 34, 0, Math.PI * 2);
      ctx.fill();

      drawDojoArchitecture(w, h, floorY);

      for (const leaf of state.windLeaves) {
        ctx.save();
        ctx.translate(leaf.x, leaf.y);
        ctx.rotate(leaf.rot);
        ctx.fillStyle = leaf.purple ? 'rgba(192, 132, 252, 0.55)' : 'rgba(230, 213, 184, 0.45)';
        ctx.fillRect(-leaf.size / 2, -leaf.size / 4, leaf.size, leaf.size / 2);
        ctx.restore();
      }

      if (state.screen === 'TRAINING') {
        for (const d of state.dummies) {
          drawTrainingDummy(d);
        }
      }

      if (state.screen === 'BOSS' && state.boss) {
        drawBossLacerda(state.boss);
      }

      if (state.player && (state.screen === 'TRAINING' || state.screen === 'BOSS')) {
        drawPlayerJoseph(state.player);
      } else if (state.screen === 'TITLE' || state.screen === 'MENU') {
        drawMenuPreviewCharacters(w, floorY);
      }

      for (const pr of state.projectiles) {
        ctx.save();
        ctx.fillStyle = pr.color;
        ctx.shadowColor = pr.color;
        ctx.shadowBlur = 14;
        ctx.beginPath();
        ctx.arc(pr.x, pr.y, pr.radius, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#ffffff';
        ctx.beginPath();
        ctx.arc(pr.x, pr.y, pr.radius * 0.45, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }

      for (const sl of state.slashes) {
        const alpha = sl.life / sl.maxLife;
        ctx.save();
        ctx.strokeStyle = sl.color;
        ctx.globalAlpha = alpha;
        ctx.lineWidth = 7;
        ctx.shadowColor = sl.color;
        ctx.shadowBlur = 16;
        ctx.beginPath();
        const startAng = sl.facing > 0 ? -Math.PI * 0.45 : Math.PI * 0.55;
        const endAng = sl.facing > 0 ? Math.PI * 0.45 : Math.PI * 1.45;
        ctx.arc(sl.x - sl.facing * 24, sl.y, 46, startAng, endAng);
        ctx.stroke();
        ctx.restore();
      }

      for (const pt of state.particles) {
        ctx.save();
        ctx.globalAlpha = Math.max(0, pt.life / pt.maxLife);
        ctx.fillStyle = pt.color;
        ctx.fillRect(Math.round(pt.x), Math.round(pt.y), Math.round(pt.size), Math.round(pt.size));
        ctx.restore();
      }

      for (const ft of state.floatingTexts) {
        ctx.save();
        ctx.globalAlpha = Math.min(1, ft.life * 1.4);
        ctx.font = 'bold 15px Oswald, sans-serif';
        ctx.textAlign = 'center';
        ctx.fillStyle = '#09090b';
        ctx.fillText(ft.text, ft.x + 1.5, ft.y + 1.5);
        ctx.fillStyle = ft.color;
        ctx.fillText(ft.text, ft.x, ft.y);
        ctx.restore();
      }

      ctx.restore();
    }

    function drawDojoArchitecture(w, h, floorY) {
      const marginX = Math.max(24, w * 0.06);
      const innerW = w - marginX * 2;
      const topBeamY = Math.max(68, floorY - 265);

      ctx.fillStyle = '#131520';
      ctx.fillRect(marginX, topBeamY, innerW, floorY - topBeamY);

      const panelCount = Math.max(4, Math.floor(innerW / 150));
      const panelW = innerW / panelCount;
      for (let i = 0; i < panelCount; i++) {
        const px = marginX + i * panelW + 8;
        const pw = panelW - 16;
        const py = topBeamY + 26;
        const ph = floorY - topBeamY - 40;

        ctx.fillStyle = 'rgba(230, 213, 184, 0.06)';
        ctx.fillRect(px, py, pw, ph);
        ctx.strokeStyle = 'rgba(168, 85, 247, 0.16)';
        ctx.lineWidth = 2;
        ctx.strokeRect(px, py, pw, ph);
      }

      const scrollW = 86;
      const scrollH = 122;
      const scrollX = w * 0.5 - scrollW / 2;
      const scrollY = topBeamY + 34;
      ctx.fillStyle = '#e6d5b8';
      ctx.fillRect(scrollX, scrollY, scrollW, scrollH);
      ctx.strokeStyle = '#5c4328';
      ctx.lineWidth = 2;
      ctx.strokeRect(scrollX, scrollY, scrollW, scrollH);
      ctx.fillStyle = '#2b1c0e';
      ctx.fillRect(scrollX - 6, scrollY - 4, scrollW + 12, 6);
      ctx.fillRect(scrollX - 6, scrollY + scrollH - 2, scrollW + 12, 6);

      ctx.fillStyle = '#23180f';
      ctx.font = 'bold 26px Oswald, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('武', w * 0.5, scrollY + 52);
      ctx.fillText('道', w * 0.5, scrollY + 94);

      ctx.fillStyle = '#1b1d2b';
      ctx.fillRect(marginX - 10, topBeamY - 14, innerW + 20, 22);
      ctx.fillStyle = '#a855f7';
      ctx.fillRect(marginX - 10, topBeamY + 6, innerW + 20, 3);

      const lanternPositions = [marginX + 36, w - marginX - 36];
      lanternPositions.forEach((lx) => {
        const ly = topBeamY + 36;
        ctx.strokeStyle = '#3f3f46';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(lx, topBeamY + 8);
        ctx.lineTo(lx, ly);
        ctx.stroke();

        const glow = ctx.createRadialGradient(lx, ly + 14, 4, lx, ly + 14, 70);
        glow.addColorStop(0, 'rgba(192, 132, 252, 0.45)');
        glow.addColorStop(1, 'rgba(168, 85, 247, 0)');
        ctx.fillStyle = glow;
      ctx.beginPath();
      ctx.arc(lx, ly + 14, 70, 0, Math.PI * 2);
      ctx.fill();
      });

      // Fundação inferior escura abaixo da linha do chão do Dojo
      ctx.fillStyle = '#0e1018';
      ctx.fillRect(0, floorY, w, h - floorY);

      // Viga de madeira e pedra da base do tatame
      ctx.fillStyle = '#1b1d2b';
      ctx.fillRect(0, floorY + 3, w, 10);

      // Linha neon púrpura que delimita o chão jogável
      ctx.fillStyle = '#a855f7';
      ctx.fillRect(0, floorY, w, 3);

      ctx.strokeStyle = 'rgba(168, 85, 247, 0.14)';
      ctx.lineWidth = 1;
      for (let x = 0; x < w; x += 64) {
        ctx.beginPath();
        ctx.moveTo(x, floorY + 13);
        ctx.lineTo(x - 24, h);
        ctx.stroke();
      }
    }

    function drawTrainingDummy(d) {
      ctx.save();
      ctx.translate(d.x, d.y);
      ctx.rotate(d.tilt);

      if (d.hp <= 0) {
        ctx.globalAlpha = 0.28;
      }

      ctx.fillStyle = '#4a3520';
      ctx.fillRect(-16, -6, 32, 6);
      ctx.fillRect(-4, -56, 8, 50);

      ctx.fillStyle = d.hitFlash > 0 ? '#ffffff' : '#d6b88d';
      ctx.fillRect(-14, -50, 28, 30);
      ctx.strokeStyle = '#5c4328';
      ctx.lineWidth = 2;
      ctx.strokeRect(-14, -50, 28, 30);

      ctx.fillStyle = '#7e22ce';
      ctx.fillRect(-12, -64, 24, 14);
      ctx.fillStyle = '#f3e8ff';
      ctx.fillRect(-4, -59, 8, 4);

      ctx.restore();
    }

    function drawPlayerJoseph(p) {
      ctx.save();
      ctx.translate(p.x, p.y);

      if (p.hurtTimer > 0 && Math.floor(state.time * 24) % 2 === 0) {
        ctx.globalAlpha = 0.45;
      }

      const scaleY = p.crouching ? 0.72 : 1;
      ctx.scale(p.facing, scaleY);

      ctx.fillStyle = 'rgba(0,0,0,0.45)';
      ctx.beginPath();
      ctx.ellipse(0, 0, 18, 5, 0, 0, Math.PI * 2);
      ctx.fill();

      const walkOffset = p.onGround && Math.abs(p.vx) > 25 ? Math.sin(state.time * 18) * 5 : 0;
      ctx.fillStyle = '#18181b';
      ctx.fillRect(-10 + walkOffset, -22, 8, 22);
      ctx.fillRect(2 - walkOffset, -22, 8, 22);

      ctx.fillStyle = '#2e1065';
      ctx.fillRect(-14, -48, 28, 28);
      ctx.strokeStyle = '#a855f7';
      ctx.lineWidth = 1.5;
      ctx.strokeRect(-14, -48, 28, 28);

      ctx.fillStyle = '#e6d5b8';
      ctx.fillRect(-14, -27, 28, 5);

      const headTilt = p.lookingUp ? -3 : 0;
      ctx.fillStyle = '#f1c27d';
      ctx.fillRect(-10, -64 + headTilt, 20, 16);

      ctx.fillStyle = '#9333ea';
      ctx.fillRect(-11, -62 + headTilt, 22, 5);
      ctx.fillRect(-17, -60 + headTilt, 7, 11);

      ctx.fillStyle = '#ffffff';
      ctx.fillRect(3, -57 + headTilt, 4, 3);

      ctx.save();
      ctx.translate(10, -34);
      if (p.attackTimer > 0) {
        ctx.rotate(0.85);
      } else if (p.parryTimer > 0) {
        ctx.rotate(-1.1);
      } else {
        ctx.rotate(-0.35);
      }
      ctx.fillStyle = '#e4e4e7';
      ctx.fillRect(0, -3, 34, 4);
      ctx.fillStyle = '#a855f7';
      ctx.fillRect(-2, -6, 4, 10);
      ctx.restore();

      if (p.parryTimer > 0) {
        ctx.strokeStyle = '#38bdf8';
        ctx.lineWidth = 3;
        ctx.shadowColor = '#38bdf8';
        ctx.shadowBlur = 14;
        ctx.beginPath();
        ctx.arc(4, -34, 34, -Math.PI * 0.45, Math.PI * 0.45);
        ctx.stroke();
      }

      ctx.restore();
    }

    function drawBossLacerda(b) {
      ctx.save();
      ctx.translate(b.x, b.y);
      ctx.scale(b.facing, 1);

      ctx.fillStyle = 'rgba(0,0,0,0.5)';
      ctx.beginPath();
      ctx.ellipse(0, 0, 22, 6, 0, 0, Math.PI * 2);
      ctx.fill();

      const bodyColor = b.hitFlash > 0 ? '#ffffff' : '#581c87';
      ctx.fillStyle = bodyColor;
      ctx.fillRect(-16, -56, 32, 46);
      ctx.strokeStyle = '#f43f5e';
      ctx.lineWidth = 2;
      ctx.strokeRect(-16, -56, 32, 46);

      ctx.fillStyle = '#f43f5e';
      ctx.fillRect(-16, -32, 32, 6);

      ctx.fillStyle = '#f1c27d';
      ctx.fillRect(-11, -72, 22, 16);
      ctx.fillStyle = '#18181b';
      ctx.fillRect(-13, -75, 26, 7);
      ctx.fillRect(-16, -72, 6, 26);

      ctx.fillStyle = '#fb7185';
      ctx.fillRect(4, -65, 5, 3);

      ctx.save();
      ctx.translate(12, -38);
      if (b.aiState === 'windup') {
        ctx.rotate(-1.35);
      } else if (b.aiState === 'strike') {
        ctx.rotate(0.95);
      } else {
        ctx.rotate(-0.4);
      }
      ctx.fillStyle = '#fda4af';
      ctx.fillRect(0, -3, 42, 4);
      ctx.restore();

      ctx.restore();

      if (b.aiState === 'windup') {
        ctx.save();
        ctx.font = 'bold 20px Oswald, sans-serif';
        ctx.textAlign = 'center';
        ctx.fillStyle = '#fb7185';
        ctx.shadowColor = '#f43f5e';
        ctx.shadowBlur = 12;
        ctx.fillText('⚡ GOLPE IMINENTE!', b.x, b.y - 88);
        ctx.restore();
      }
    }

    function drawMenuPreviewCharacters(w, floorY) {
      const dummyJoseph = {
        x: w * 0.24,
        y: floorY,
        vx: 0,
        facing: 1,
        onGround: true,
        crouching: false,
        lookingUp: false,
        hurtTimer: 0,
        attackTimer: 0,
        parryTimer: 0
      };
      const dummyBoss = {
        x: w * 0.76,
        y: floorY,
        facing: -1,
        hitFlash: 0,
        aiState: 'idle'
      };
      drawPlayerJoseph(dummyJoseph);
      drawBossLacerda(dummyBoss);
    }

    // -------------------------------------------------------------------------
    // 10. EVENTOS DE BOTÕES, TECLADO E TOUCH (BIND DIRETO E IMEDIATO)
    // -------------------------------------------------------------------------
    function bindUIEvents() {
      const titleScreen = document.getElementById('titleScreen');
      const enterMenuBtn = document.getElementById('enterMenuBtn');
      const quickDirectPlayBtn = document.getElementById('quickDirectPlayBtn');
      const startBotBtn = document.getElementById('startBotBtn');
      const startManualBtn = document.getElementById('startManualBtn');
      const directBossBtn = document.getElementById('directBossBtn');
      const botToggleBtn = document.getElementById('botToggleBtn');
      const skipToBossBtn = document.getElementById('skipToBossBtn');
      const soundToggleBtn = document.getElementById('soundToggleBtn');
      const toMenuBtn = document.getElementById('toMenuBtn');
      const restartBattleBtn = document.getElementById('restartBattleBtn');
      const victoryMenuBtn = document.getElementById('victoryMenuBtn');
      const riseAgainBtn = document.getElementById('riseAgainBtn');
      const defeatMenuBtn = document.getElementById('defeatMenuBtn');
      const helpBtn = document.getElementById('helpBtn');
      const closeHelpBtn = document.getElementById('closeHelpBtn');

      const goToMenu = () => {
        sound.ensureContext();
        sound.sfxClick();
        setScreen('MENU');
      };

      if (titleScreen) {
        titleScreen.onclick = (e) => {
          if (e.target && (e.target.id === 'quickDirectPlayBtn' || e.target.closest('#quickDirectPlayBtn'))) return;
          goToMenu();
        };
      }
      if (enterMenuBtn) {
        enterMenuBtn.onclick = (e) => {
          e.stopPropagation();
          goToMenu();
        };
      }
      if (quickDirectPlayBtn) {
        quickDirectPlayBtn.onclick = (e) => {
          e.stopPropagation();
          startTutorial(false);
        };
      }
      if (startBotBtn) {
        startBotBtn.onclick = () => startTutorial(true);
      }
      if (startManualBtn) {
        startManualBtn.onclick = () => startTutorial(false);
      }
      if (directBossBtn) {
        directBossBtn.onclick = () => startBossFight();
      }
      if (botToggleBtn) {
        botToggleBtn.onclick = () => toggleBotTutorial();
      }
      if (skipToBossBtn) {
        skipToBossBtn.onclick = () => startBossFight();
      }
      if (soundToggleBtn) {
        soundToggleBtn.onclick = () => {
          sound.setEnabled(!sound.enabled);
          soundToggleBtn.textContent = sound.enabled ? '🔊 Som: ON' : '🔇 Som: OFF';
        };
      }
      if (toMenuBtn) {
        toMenuBtn.onclick = () => {
          resetKeys();
          setScreen('MENU');
          sound.sfxClick();
        };
      }
      if (restartBattleBtn) {
        restartBattleBtn.onclick = () => startBossFight();
      }
      if (victoryMenuBtn) {
        victoryMenuBtn.onclick = () => {
          resetKeys();
          setScreen('MENU');
          sound.sfxClick();
        };
      }
      if (riseAgainBtn) {
        riseAgainBtn.onclick = () => startBossFight();
      }
      if (defeatMenuBtn) {
        defeatMenuBtn.onclick = () => {
          resetKeys();
          setScreen('MENU');
          sound.sfxClick();
        };
      }
      if (helpBtn && ui.helpModal) {
        helpBtn.onclick = () => {
          ui.helpModal.classList.remove('hidden');
          ui.helpModal.classList.add('flex');
          ui.helpModal.style.pointerEvents = 'auto';
          sound.sfxClick();
        };
      }
      if (closeHelpBtn && ui.helpModal) {
        closeHelpBtn.onclick = () => {
          ui.helpModal.classList.add('hidden');
          ui.helpModal.classList.remove('flex');
          ui.helpModal.style.pointerEvents = 'none';
          sound.sfxClick();
        };
      }
    }

    window.addEventListener('keydown', (e) => {
      const code = e.code;

      // Tela 1 (Título): Qualquer tecla avança para o Menu Principal (e ativa o áudio)
      if (state.screen === 'TITLE' && !e.repeat) {
        if (ui.helpModal && !ui.helpModal.classList.contains('hidden')) return;
        e.preventDefault();
        sound.ensureContext();
        sound.sfxClick();
        setScreen('MENU');
        return;
      }

      // Tela 2 (Menu Principal): Enter ou Espaço inicia o jogo manualmente; B inicia com Bot
      if (state.screen === 'MENU' && !e.repeat) {
        if (code === 'Enter' || code === 'Space') {
          e.preventDefault();
          startTutorial(false);
          return;
        }
        if (code === 'KeyB') {
          e.preventDefault();
          startTutorial(true);
          return;
        }
      }

      if (['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', 'Space'].includes(code)) {
        e.preventDefault();
      }

      if (code === 'KeyB' && !e.repeat) {
        toggleBotTutorial();
        return;
      }

      const isGameplayInput = [
        'KeyA', 'ArrowLeft', 'KeyD', 'ArrowRight',
        'KeyW', 'ArrowUp', 'KeyS', 'ArrowDown',
        'Space', 'KeyJ', 'KeyZ', 'KeyQ', 'KeyK', 'KeyX'
      ].includes(code);

      if (isGameplayInput) {
        disableBotOnManualInput();
      }

      if (code === 'KeyA' || code === 'ArrowLeft') state.keys.left = true;
      if (code === 'KeyD' || code === 'ArrowRight') state.keys.right = true;
      if (code === 'KeyW' || code === 'ArrowUp') state.keys.up = true;
      if (code === 'KeyS' || code === 'ArrowDown') state.keys.down = true;
      if (code === 'ShiftLeft' || code === 'ShiftRight') state.keys.run = true;

      if (code === 'Space' && !e.repeat) {
        state.keys.jump = true;
        if (state.screen === 'TRAINING' || state.screen === 'BOSS') {
          triggerPlayerJump();
        }
      }

      if ((code === 'KeyJ' || code === 'KeyZ') && !e.repeat) {
        state.keys.attack = true;
        if (state.screen === 'TRAINING' || state.screen === 'BOSS') {
          triggerPlayerAttack();
        }
      }

      if ((code === 'KeyQ' || code === 'KeyK' || code === 'KeyX') && !e.repeat) {
        state.keys.parry = true;
        if (state.screen === 'TRAINING' || state.screen === 'BOSS') {
          triggerPlayerParry();
        }
      }
    });

    window.addEventListener('keyup', (e) => {
      const code = e.code;
      if (code === 'KeyA' || code === 'ArrowLeft') state.keys.left = false;
      if (code === 'KeyD' || code === 'ArrowRight') state.keys.right = false;
      if (code === 'KeyW' || code === 'ArrowUp') state.keys.up = false;
      if (code === 'KeyS' || code === 'ArrowDown') state.keys.down = false;
      if (code === 'ShiftLeft' || code === 'ShiftRight') state.keys.run = false;
      if (code === 'Space') state.keys.jump = false;
      if (code === 'KeyJ' || code === 'KeyZ') state.keys.attack = false;
      if (code === 'KeyQ' || code === 'KeyK' || code === 'KeyX') state.keys.parry = false;
    });

    canvas.addEventListener('mousedown', (e) => {
      if (e.button === 0 && (state.screen === 'TRAINING' || state.screen === 'BOSS')) {
        disableBotOnManualInput();
        if (state.player) {
          const rect = canvas.getBoundingClientRect();
          const clickX = e.clientX - rect.left;
          state.player.facing = clickX >= state.player.x ? 1 : -1;
        }
        triggerPlayerAttack();
      }
    });

    function bindHoldButton(id, onStart, onEnd) {
      const el = document.getElementById(id);
      if (!el) return;
      const start = (ev) => {
        ev.preventDefault();
        disableBotOnManualInput();
        onStart();
      };
      const end = (ev) => {
        ev.preventDefault();
        if (onEnd) onEnd();
      };
      el.addEventListener('touchstart', start, { passive: false });
      el.addEventListener('touchend', end, { passive: false });
      el.addEventListener('mousedown', start);
      el.addEventListener('mouseup', end);
    }

    bindHoldButton('touchLeft', () => { state.keys.left = true; }, () => { state.keys.left = false; });
    bindHoldButton('touchRight', () => { state.keys.right = true; }, () => { state.keys.right = false; });
    bindHoldButton('touchUp', () => { state.keys.up = true; }, () => { state.keys.up = false; });
    bindHoldButton('touchDown', () => { state.keys.down = true; }, () => { state.keys.down = false; });
    bindHoldButton('touchJump', () => { triggerPlayerJump(); }, null);
    bindHoldButton('touchParry', () => { triggerPlayerParry(); }, null);
    bindHoldButton('touchAttack', () => { triggerPlayerAttack(); }, null);

    // -------------------------------------------------------------------------
    // 11. LOOP PRINCIPAL & INICIALIZAÇÃO IMEDIATA
    // -------------------------------------------------------------------------
    let lastTimestamp = performance.now();

    function gameLoop(now) {
      const dt = (now - lastTimestamp) / 1000;
      lastTimestamp = now;

      updateGame(dt);
      renderGame();

      requestAnimationFrame(gameLoop);
    }

    window.addEventListener('resize', resizeCanvas);

    // Inicialização imediata (script está no final do body, todos os elementos já existem)
    resizeCanvas();
    bindUIEvents();
    updateBotUI();
    setScreen('TITLE');
    requestAnimationFrame(gameLoop);