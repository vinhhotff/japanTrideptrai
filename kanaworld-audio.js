// ========== KANAWORLD AUDIO: PROCEDURAL WEB AUDIO RAILWAY SOUNDSCAPE ==========
// Zero-dependency Web Audio synthesizer:
//  - Speed-synced rail joint rhythm ("gatan-goton"), completely silent when train stops
//  - SL C62 steam locomotive chug puffs & air-brake hiss
//  - Authentic Japanese fumikiri crossing bell ("kan-kan-kan")
//  - JR station departure melody ("hassha melody")
//  - Soft looping pink-noise rain ambience scaled by live rainAmount

const RailAudioEngine = {
    enabled: false,
    volume: 0.35,
    ctx: null,
    masterGain: null,
    rainGain: null,
    rainSrc: null,
    tunnelGain: null,
    tunnelSrc: null,
    noiseBuffer: null,
    jointAccum: 0,
    chugAccum: 0,
    bellTimer: 0,
    cricketTimer: 1.8,
    lastMelodyTime: 0,

    loadPrefs() {
        try {
            const en = localStorage.getItem('kanapop_rail_audio');
            if (en === '1' || en === 'true') this.enabled = true;
            const vol = parseFloat(localStorage.getItem('kanapop_rail_audio_vol'));
            if (Number.isFinite(vol)) this.volume = Math.max(0, Math.min(1, vol));
        } catch (e) {}
    },

    ensureContext() {
        if (this.ctx) {
            if (this.ctx.state === 'suspended') {
                this.ctx.resume().catch(() => {});
            }
            return true;
        }
        const AudioCtx = window.AudioContext || window.webkitAudioContext;
        if (!AudioCtx) return false;
        try {
            const ctx = new AudioCtx();
            const master = ctx.createGain();
            master.gain.value = 0;
            master.connect(ctx.destination);

            // Reusable 2-second pink-ish noise buffer for rain, steam & track joints
            const len = ctx.sampleRate * 2;
            const buf = ctx.createBuffer(1, len, ctx.sampleRate);
            const data = buf.getChannelData(0);
            let b0 = 0, b1 = 0, b2 = 0, b3 = 0, b4 = 0, b5 = 0, b6 = 0;
            for (let i = 0; i < len; i++) {
                const white = Math.random() * 2 - 1;
                b0 = 0.99886 * b0 + white * 0.0555179;
                b1 = 0.99332 * b1 + white * 0.0750759;
                b2 = 0.96900 * b2 + white * 0.1538520;
                b3 = 0.86650 * b3 + white * 0.3104856;
                b4 = 0.55000 * b4 + white * 0.5329522;
                b5 = -0.7616 * b5 - white * 0.0168980;
                data[i] = (b0 + b1 + b2 + b3 + b4 + b5 + b6 + white * 0.5362) * 0.045;
                b6 = white * 0.115926;
            }

            // Looping soft rain bed
            const rainSrc = ctx.createBufferSource();
            rainSrc.buffer = buf;
            rainSrc.loop = true;
            const rainFilter = ctx.createBiquadFilter();
            rainFilter.type = 'bandpass';
            rainFilter.frequency.value = 1150;
            rainFilter.Q.value = 0.55;
            const rainGain = ctx.createGain();
            rainGain.gain.value = 0;
            rainSrc.connect(rainFilter);
            rainFilter.connect(rainGain);
            rainGain.connect(master);
            rainSrc.start();

            // Looping hollow tunnel echo bed
            const tunnelSrc = ctx.createBufferSource();
            tunnelSrc.buffer = buf;
            tunnelSrc.loop = true;
            const tunnelFilter = ctx.createBiquadFilter();
            tunnelFilter.type = 'lowpass';
            tunnelFilter.frequency.value = 195;
            tunnelFilter.Q.value = 2.2;
            const tunnelGain = ctx.createGain();
            tunnelGain.gain.value = 0;
            tunnelSrc.connect(tunnelFilter);
            tunnelFilter.connect(tunnelGain);
            tunnelGain.connect(master);
            tunnelSrc.start();

            this.ctx = ctx;
            this.masterGain = master;
            this.rainGain = rainGain;
            this.rainSrc = rainSrc;
            this.tunnelGain = tunnelGain;
            this.tunnelSrc = tunnelSrc;
            this.noiseBuffer = buf;
            return true;
        } catch (e) {
            return false;
        }
    },

    setEnabled(flag) {
        this.enabled = Boolean(flag);
        try { localStorage.setItem('kanapop_rail_audio', this.enabled ? '1' : '0'); } catch (e) {}
        if (this.enabled) this.ensureContext();
        if (this.masterGain && this.ctx) {
            const now = this.ctx.currentTime;
            this.masterGain.gain.cancelScheduledValues(now);
            this.masterGain.gain.setTargetAtTime(this.enabled ? this.volume * 0.45 : 0, now, 0.08);
        }
        if (typeof syncRailAudioUI === 'function') syncRailAudioUI();
    },

    setVolume(val) {
        const v = Number(val);
        this.volume = Math.max(0, Math.min(1, Number.isFinite(v) ? v : 0.35));
        try { localStorage.setItem('kanapop_rail_audio_vol', this.volume.toFixed(2)); } catch (e) {}
        if (this.masterGain && this.ctx && this.enabled) {
            this.masterGain.gain.setTargetAtTime(this.volume * 0.45, this.ctx.currentTime, 0.06);
        }
        if (typeof syncRailAudioUI === 'function') syncRailAudioUI();
    },

    playRailJointHit(offsetSec, intensity = 1) {
        if (!this.ctx || !this.masterGain || !this.noiseBuffer) return;
        const t = this.ctx.currentTime + offsetSec;
        // Low woody thud
        const osc = this.ctx.createOscillator();
        const og = this.ctx.createGain();
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(102, t);
        osc.frequency.exponentialRampToValueAtTime(52, t + 0.065);
        og.gain.setValueAtTime(0.0001, t);
        og.gain.linearRampToValueAtTime(0.16 * intensity, t + 0.006);
        og.gain.exponentialRampToValueAtTime(0.0001, t + 0.075);
        osc.connect(og);
        og.connect(this.masterGain);
        osc.start(t);
        osc.stop(t + 0.085);

        // Metallic click burst
        const src = this.ctx.createBufferSource();
        src.buffer = this.noiseBuffer;
        const filt = this.ctx.createBiquadFilter();
        filt.type = 'bandpass';
        filt.frequency.value = 560;
        filt.Q.value = 1.6;
        const ng = this.ctx.createGain();
        ng.gain.setValueAtTime(0.0001, t);
        ng.gain.linearRampToValueAtTime(0.18 * intensity, t + 0.004);
        ng.gain.exponentialRampToValueAtTime(0.0001, t + 0.055);
        src.connect(filt);
        filt.connect(ng);
        ng.connect(this.masterGain);
        src.start(t, Math.random() * 1.4, 0.07);
    },

    playRailJoint(speedNorm = 1) {
        const vol = 0.45 + Math.min(0.65, speedNorm * 0.55);
        this.playRailJointHit(0, vol);
        this.playRailJointHit(0.115, vol * 0.78);
    },

    playSteamChug(speedNorm = 1) {
        if (!this.ctx || !this.masterGain || !this.noiseBuffer) return;
        const t = this.ctx.currentTime;
        const src = this.ctx.createBufferSource();
        src.buffer = this.noiseBuffer;
        const filt = this.ctx.createBiquadFilter();
        filt.type = 'lowpass';
        filt.frequency.setValueAtTime(280 + Math.min(260, speedNorm * 220), t);
        const g = this.ctx.createGain();
        g.gain.setValueAtTime(0.0001, t);
        g.gain.linearRampToValueAtTime(0.22, t + 0.025);
        g.gain.exponentialRampToValueAtTime(0.0001, t + 0.16);
        src.connect(filt);
        filt.connect(g);
        g.connect(this.masterGain);
        src.start(t, Math.random() * 1.2, 0.18);
    },

    playBrakeHiss() {
        if (!this.enabled || !this.ctx || !this.masterGain || !this.noiseBuffer) return;
        const t = this.ctx.currentTime;
        const src = this.ctx.createBufferSource();
        src.buffer = this.noiseBuffer;
        const filt = this.ctx.createBiquadFilter();
        filt.type = 'bandpass';
        filt.frequency.setValueAtTime(1950, t);
        filt.frequency.exponentialRampToValueAtTime(920, t + 0.65);
        filt.Q.value = 1.2;
        const g = this.ctx.createGain();
        g.gain.setValueAtTime(0.0001, t);
        g.gain.linearRampToValueAtTime(0.20, t + 0.06);
        g.gain.exponentialRampToValueAtTime(0.0001, t + 0.72);
        src.connect(filt);
        filt.connect(g);
        g.connect(this.masterGain);
        src.start(t, Math.random() * 1.0, 0.75);
    },

    playCrossingBell() {
        if (!this.ctx || !this.masterGain) return;
        const t = this.ctx.currentTime;
        [740, 808].forEach((freq, i) => {
            const osc = this.ctx.createOscillator();
            osc.type = i === 0 ? 'sine' : 'triangle';
            osc.frequency.setValueAtTime(freq, t);
            const g = this.ctx.createGain();
            g.gain.setValueAtTime(0.0001, t);
            g.gain.linearRampToValueAtTime(i === 0 ? 0.095 : 0.045, t + 0.008);
            g.gain.exponentialRampToValueAtTime(0.0001, t + 0.38);
            osc.connect(g);
            g.connect(this.masterGain);
            osc.start(t);
            osc.stop(t + 0.40);
        });
    },

    playDepartureMelody() {
        if (!this.enabled || !this.ctx || !this.masterGain) return;
        const nowMs = Date.now();
        if (nowMs - this.lastMelodyTime < 2500) return;
        this.lastMelodyTime = nowMs;

        // Warm JR-style hassha electric-piano arpeggio
        const notes = [523.25, 659.25, 783.99, 987.77, 1046.50, 783.99, 659.25, 783.99];
        const t0 = this.ctx.currentTime + 0.02;
        notes.forEach((freq, idx) => {
            const t = t0 + idx * 0.145;
            const osc = this.ctx.createOscillator();
            const osc2 = this.ctx.createOscillator();
            osc.type = 'sine';
            osc2.type = 'triangle';
            osc.frequency.setValueAtTime(freq, t);
            osc2.frequency.setValueAtTime(freq * 2, t);
            const g = this.ctx.createGain();
            const g2 = this.ctx.createGain();
            g.gain.setValueAtTime(0.0001, t);
            g.gain.linearRampToValueAtTime(0.11, t + 0.015);
            g.gain.exponentialRampToValueAtTime(0.0001, t + 0.42);
            g2.gain.setValueAtTime(0.0001, t);
            g2.gain.linearRampToValueAtTime(0.022, t + 0.012);
            g2.gain.exponentialRampToValueAtTime(0.0001, t + 0.22);
            osc.connect(g);
            osc2.connect(g2);
            g.connect(this.masterGain);
            g2.connect(this.masterGain);
            osc.start(t); osc2.start(t);
            osc.stop(t + 0.45); osc2.stop(t + 0.25);
        });
    },

    playCricketChirp() {
        if (!this.enabled || !this.ctx || !this.masterGain) return;
        const t0 = this.ctx.currentTime + 0.01;
        // Soft 3-pulse suzumushi chirp (4150Hz + gentle 4320Hz beat)
        for (let p = 0; p < 3; p++) {
            const t = t0 + p * 0.115;
            const osc1 = this.ctx.createOscillator();
            const osc2 = this.ctx.createOscillator();
            osc1.type = 'sine';
            osc2.type = 'sine';
            osc1.frequency.setValueAtTime(4150, t);
            osc2.frequency.setValueAtTime(4320, t);
            const g = this.ctx.createGain();
            g.gain.setValueAtTime(0.0001, t);
            g.gain.linearRampToValueAtTime(0.016, t + 0.018);
            g.gain.exponentialRampToValueAtTime(0.0001, t + 0.092);
            osc1.connect(g);
            osc2.connect(g);
            g.connect(this.masterGain);
            osc1.start(t); osc2.start(t);
            osc1.stop(t + 0.10); osc2.stop(t + 0.10);
        }
    },

    playFireworkPop() {
        if (!this.enabled || !this.ctx || !this.masterGain || !this.noiseBuffer) return;
        const t = this.ctx.currentTime;
        // Soft distant muffled noise thump
        const src = this.ctx.createBufferSource();
        src.buffer = this.noiseBuffer;
        const filt = this.ctx.createBiquadFilter();
        filt.type = 'lowpass';
        filt.frequency.setValueAtTime(220, t);
        const ng = this.ctx.createGain();
        ng.gain.setValueAtTime(0.0001, t);
        ng.gain.linearRampToValueAtTime(0.13, t + 0.018);
        ng.gain.exponentialRampToValueAtTime(0.0001, t + 0.38);
        src.connect(filt);
        filt.connect(ng);
        ng.connect(this.masterGain);
        src.start(t, Math.random() * 1.1, 0.42);
        // Subtle low sine boom
        const osc = this.ctx.createOscillator();
        const og = this.ctx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(68, t);
        osc.frequency.exponentialRampToValueAtTime(34, t + 0.32);
        og.gain.setValueAtTime(0.0001, t);
        og.gain.linearRampToValueAtTime(0.08, t + 0.015);
        og.gain.exponentialRampToValueAtTime(0.0001, t + 0.36);
        osc.connect(og);
        og.connect(this.masterGain);
        osc.start(t);
        osc.stop(t + 0.38);
    },

    update(dt, state = {}) {
        if (!this.enabled || !this.ctx || !this.masterGain || document.hidden) {
            if (this.masterGain && this.ctx) {
                this.masterGain.gain.setTargetAtTime(0, this.ctx.currentTime, 0.08);
            }
            return;
        }
        if (this.ctx.state === 'suspended') return;

        const now = this.ctx.currentTime;
        this.masterGain.gain.setTargetAtTime(this.volume * 0.45, now, 0.1);

        // Soft looping rain volume
        const rainAmt = Math.max(0, Math.min(1, state.rainAmount || 0));
        if (this.rainGain) {
            this.rainGain.gain.setTargetAtTime(rainAmt * 0.28, now, 0.25);
        }

        const vel = state.trainVel || 0;
        // Hollow tunnel echo rumble when train passes inside hillside tunnel
        if (this.tunnelGain) {
            const targetTunnel = (state.inTunnel && vel > 5) ? Math.min(0.32, (vel / 65) * 0.28) : 0;
            this.tunnelGain.gain.setTargetAtTime(targetTunnel, now, 0.14);
        }

        // Gentle nighttime crickets (suzumushi) in calm non-winter outdoor nights
        if ((state.nightAmount || 0) > 0.55 && rainAmt < 0.25 && !state.isWinter && !state.inTunnel) {
            this.cricketTimer -= dt;
            if (this.cricketTimer <= 0) {
                this.cricketTimer = 1.8 + Math.random() * 2.4;
                this.playCricketChirp();
            }
        }
        // Gatan-goton track joint rhythm (completely silent when stopped!)
        if (vel > 3) {
            this.jointAccum += vel * dt;
            if (this.jointAccum >= 92) {
                this.jointAccum -= 92;
                this.playRailJoint(Math.min(1.5, vel / 70));
            }
        } else {
            this.jointAccum = 0;
        }

        // SL C62 steam chug rhythm
        if (state.isSteam && vel > 4) {
            this.chugAccum += vel * dt;
            if (this.chugAccum >= 34) {
                this.chugAccum -= 34;
                this.playSteamChug(Math.min(1.5, vel / 55));
            }
        } else {
            this.chugAccum = 0;
        }

        // Fumikiri crossing bell chime ("kan-kan-kan")
        if (state.crossingRinging) {
            this.bellTimer -= dt;
            if (this.bellTimer <= 0) {
                this.bellTimer = 0.52;
                this.playCrossingBell();
            }
        } else {
            this.bellTimer = 0;
        }
    }
};

RailAudioEngine.loadPrefs();

function toggleRailAudio() {
    RailAudioEngine.setEnabled(!RailAudioEngine.enabled);
}

function setRailAudioVolume(v) {
    RailAudioEngine.setVolume(v);
}

function syncRailAudioUI() {
    const en = RailAudioEngine.enabled;
    const pct = Math.round(RailAudioEngine.volume * 100);
    const btn = document.getElementById('btn-rail-audio');
    if (btn) btn.textContent = en ? '🔊 Âm tàu: Bật' : '🔇 Âm tàu: Tắt';
    const sbBtn = document.getElementById('standby-audio-btn');
    if (sbBtn) {
        sbBtn.textContent = en ? '🔊' : '🔇';
        sbBtn.title = en ? `Âm thanh đường sắt: Bật (${pct}%)` : 'Âm thanh đường sắt: Tắt';
    }
    const slider = document.getElementById('rail-audio-vol');
    if (slider && document.activeElement !== slider) slider.value = String(pct);
    const valEl = document.getElementById('rail-audio-val');
    if (valEl) valEl.textContent = `${pct}%`;
}
