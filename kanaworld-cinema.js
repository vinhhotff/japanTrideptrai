// ========== KANAWORLD CINEMA EDITION: 32-BIT HD-2D JAPAN RAIL FILM ENGINE ==========
// Features:
//  - Continuous 24-hour dynamic day/night sky with manual presets & time slider
//  - Uniform +15.5% scale-up & harmonized proportions across characters, trains, stations & scenery
//  - Zero-collision 2-track architecture (distant elevated viaduct for passing trains + main hero line)
//  - Cinema Film Director (CRUISE -> STATION_STOP -> BREAKDOWN_REPAIR -> TRAIN_SWAP at Fumikiri)
//  - 5 detailed Japanese Hero Trains (N700S Shinkansen, SL C62 Steam w/ rods, Shonan Local, Sunrise Express, Doctor Yellow)

const JOURNEY_STOP_SEC = 85;
const JOURNEY_BLEND_SEC = 8;

const BAYER_4 = [
    [0, 8, 2, 10],
    [12, 4, 14, 6],
    [3, 11, 1, 9],
    [15, 7, 13, 5]
];

function kwHash(n) {
    const s = Math.sin(n * 12.9898 + 78.233) * 43758.5453;
    return s - Math.floor(s);
}

function kwClamp(v, lo, hi) {
    return v < lo ? lo : (v > hi ? hi : v);
}

function kwSmooth(t) {
    const x = kwClamp(t, 0, 1);
    return x * x * (3 - 2 * x);
}

const _kwMixCache = new Map();
function kwMix(a, b, t) {
    if (!a || !b || a[0] !== '#' || b[0] !== '#') return a || b || '#000000';
    const k = Math.round(kwClamp(t, 0, 1) * 100) / 100;
    const key = a + b + k;
    let v = _kwMixCache.get(key);
    if (v) return v;
    const r1 = parseInt(a.slice(1, 3), 16), g1 = parseInt(a.slice(3, 5), 16), b1 = parseInt(a.slice(5, 7), 16);
    const r2 = parseInt(b.slice(1, 3), 16), g2 = parseInt(b.slice(3, 5), 16), b2 = parseInt(b.slice(5, 7), 16);
    const r = Math.round(r1 + (r2 - r1) * k).toString(16).padStart(2, '0');
    const g = Math.round(g1 + (g2 - g1) * k).toString(16).padStart(2, '0');
    const bl = Math.round(b1 + (b2 - b1) * k).toString(16).padStart(2, '0');
    v = '#' + r + g + bl;
    if (_kwMixCache.size > 2400) _kwMixCache.clear();
    _kwMixCache.set(key, v);
    return v;
}

const SEASON_DEFS = {
    spring: {
        leaf: ['#881337', '#be123c', '#f43f5e', '#fb7185', '#ffe4e6'],
        grass: ['#2f8f4e', '#46b864', '#7ce08c'],
        hill: '#3c9b64', trunk: '#47303c',
        fall: ['#ffb3c6', '#ff85a1', '#ffe5ec'],
        tint: '#f8e6ee', tintAmt: 0.08,
        snow: false
    },
    summer: {
        leaf: ['#064e3b', '#145f39', '#1f9d55', '#4ade80', '#bbf7d0'],
        grass: ['#1c6e38', '#2da04e', '#65d178'],
        hill: '#258d52', trunk: '#473626',
        fall: ['#fde68a', '#fef08a', '#d9f99d'],
        tint: '#c7ecff', tintAmt: 0.06,
        snow: false
    },
    autumn: {
        leaf: ['#6b1414', '#a8221e', '#dc5318', '#f59e0b', '#fde68a'],
        grass: ['#8c6223', '#b88632', '#dfbb5c'],
        hill: '#a85a1c', trunk: '#422c22',
        fall: ['#ea580c', '#f59e0b', '#dc2626'],
        tint: '#ffdcb3', tintAmt: 0.09,
        snow: false
    },
    winter: {
        leaf: ['#0f3d33', '#165a48', '#287a60', '#dbe7f4', '#ffffff'],
        grass: ['#b8cde3', '#d6e4f2', '#eef4fa'],
        hill: '#a8bfd6', trunk: '#3a303f',
        fall: ['#e8f2fc', '#dbeafe', '#f4f8ff'],
        tint: '#d9ecff', tintAmt: 0.10,
        snow: true
    }
};

// Smooth 24-hour sky atmospheric keyframes
const SKY_KEYFRAMES = [
    {
        h: 0.0,
        sky: ['#060b22', '#0b1438', '#142152', '#1d306d', '#2b4080', '#3d4f8a', '#525782', '#645c7d'],
        cloud: ['#56659e', '#3c4a7d', '#252f59', '#161c3d'],
        sun: ['#fffce3', '#ece5b7', '#5a68a6'],
        waterTint: '#12244a', groundTint: '#0e1630',
        night: 1.0, dusk: 0.0, stars: 1.0, dark: 0.44
    },
    {
        h: 4.7,
        sky: ['#070d29', '#0e1942', '#1a285c', '#293975', '#3e4884', '#5c588c', '#7c658f', '#8f6b88'],
        cloud: ['#6a74a8', '#4b5587', '#2f3761', '#1c2242'],
        sun: ['#fffce3', '#f2e6b0', '#6974ab'],
        waterTint: '#1b2d59', groundTint: '#161e38',
        night: 0.90, dusk: 0.12, stars: 0.85, dark: 0.36
    },
    {
        h: 5.8,
        sky: ['#2a468c', '#4564a8', '#6883c2', '#95a3d4', '#cbb0cf', '#f0b2a1', '#f7b286', '#f2c98c'],
        cloud: ['#fff1e3', '#ffd0ba', '#d99091', '#825c80'],
        sun: ['#fffbe8', '#ffd87a', '#f29b79'],
        waterTint: '#4f6d9e', groundTint: '#4f3e4f',
        night: 0.25, dusk: 0.65, stars: 0.18, dark: 0.14
    },
    {
        h: 7.4,
        sky: ['#2477d1', '#3f93e3', '#67b0f0', '#96ccf8', '#c1e2fc', '#e2eff8', '#f5e1d8', '#f2d9c2'],
        cloud: ['#ffffff', '#f5f0f0', '#d4d9e8', '#a3b3cf'],
        sun: ['#fffef2', '#ffe994', '#ffd0a6'],
        waterTint: '#4e91c4', groundTint: '#596b73',
        night: 0.0, dusk: 0.12, stars: 0.0, dark: 0.02
    },
    {
        h: 12.0,
        sky: ['#146cd1', '#2686e3', '#49a3f2', '#70bdf7', '#9dd3fc', '#c2e4fc', '#daeff7', '#e8f3eb'],
        cloud: ['#ffffff', '#f0f7fd', '#c2dbf2', '#89add4'],
        sun: ['#fffff5', '#ffea94', '#bae0ff'],
        waterTint: '#3e8fc2', groundTint: '#426b4a',
        night: 0.0, dusk: 0.0, stars: 0.0, dark: 0.0
    },
    {
        h: 16.0,
        sky: ['#2172c7', '#3b8ad9', '#61a5e6', '#8ec0ed', '#bad6ee', '#e3d9cc', '#f2cfa3', '#ebc28f'],
        cloud: ['#fffcf4', '#f7ead9', '#dec4ad', '#a694a8'],
        sun: ['#fffbe6', '#ffe07a', '#f2b878'],
        waterTint: '#4583b3', groundTint: '#6e5c3e',
        night: 0.0, dusk: 0.20, stars: 0.0, dark: 0.04
    },
    {
        h: 17.7,
        sky: ['#262363', '#47317f', '#783d8a', '#b34b80', '#e0676b', '#f28c57', '#faaf57', '#f0c47a'],
        cloud: ['#ffdaa3', '#f59c7f', '#bc5d80', '#633770'],
        sun: ['#fff8d9', '#ffd159', '#f27f44'],
        waterTint: '#4f3a6b', groundTint: '#4f2c33',
        night: 0.16, dusk: 1.0, stars: 0.12, dark: 0.16
    },
    {
        h: 19.0,
        sky: ['#0f1740', '#1d245c', '#333178', '#543c82', '#7d4a7d', '#a65c72', '#b8716e', '#9c6e78'],
        cloud: ['#c78d99', '#8a5d80', '#4f3b6e', '#2a244f'],
        sun: ['#fff7cf', '#f0d890', '#876396'],
        waterTint: '#252957', groundTint: '#241f3b',
        night: 0.65, dusk: 0.55, stars: 0.58, dark: 0.30
    },
    {
        h: 20.6,
        sky: ['#080e2b', '#0e1945', '#18285c', '#233875', '#34498a', '#485991', '#5f648c', '#706582'],
        cloud: ['#6473ab', '#46548a', '#2b3563', '#192042'],
        sun: ['#fffce0', '#f0e5ad', '#6270a8'],
        waterTint: '#15274d', groundTint: '#121a36',
        night: 0.96, dusk: 0.06, stars: 0.95, dark: 0.41
    },
    {
        h: 24.0,
        sky: ['#060b22', '#0b1438', '#142152', '#1d306d', '#2b4080', '#3d4f8a', '#525782', '#645c7d'],
        cloud: ['#56659e', '#3c4a7d', '#252f59', '#161c3d'],
        sun: ['#fffce3', '#ece5b7', '#5a68a6'],
        waterTint: '#12244a', groundTint: '#0e1630',
        night: 1.0, dusk: 0.0, stars: 1.0, dark: 0.44
    }
];

function sampleSkyAt(hour) {
    const h = ((hour % 24) + 24) % 24;
    let a = SKY_KEYFRAMES[0], b = SKY_KEYFRAMES[SKY_KEYFRAMES.length - 1];
    for (let i = 0; i < SKY_KEYFRAMES.length - 1; i++) {
        if (h >= SKY_KEYFRAMES[i].h && h <= SKY_KEYFRAMES[i + 1].h) {
            a = SKY_KEYFRAMES[i];
            b = SKY_KEYFRAMES[i + 1];
            break;
        }
    }
    const span = Math.max(0.001, b.h - a.h);
    const t = kwSmooth((h - a.h) / span);
    return {
        sky: a.sky.map((c, i) => kwMix(c, b.sky[i], t)),
        cloud: a.cloud.map((c, i) => kwMix(c, b.cloud[i], t)),
        sun: a.sun.map((c, i) => kwMix(c, b.sun[i], t)),
        waterTint: kwMix(a.waterTint, b.waterTint, t),
        groundTint: kwMix(a.groundTint, b.groundTint, t),
        night: a.night + (b.night - a.night) * t,
        dusk: a.dusk + (b.dusk - a.dusk) * t,
        stars: a.stars + (b.stars - a.stars) * t,
        dark: a.dark + (b.dark - a.dark) * t
    };
}

const SKY_MODE_ORDER = ['auto', 'day', 'sunset', 'night'];
const SKY_MODE_META = {
    auto:   { label: 'Tự động',   icon: '◐', hour: null },
    day:    { label: 'Sáng',      icon: '☀', hour: 10.5 },
    sunset: { label: 'Hoàng hôn', icon: '🌇', hour: 17.7 },
    night:  { label: 'Tối',       icon: '☾', hour: 22.0 }
};

function getDayPhaseLabel(hour) {
    const h = ((hour % 24) + 24) % 24;
    if (h >= 5.0 && h < 7.0) return 'Bình minh';
    if (h >= 7.0 && h < 11.5) return 'Sáng';
    if (h >= 11.5 && h < 16.0) return 'Trưa';
    if (h >= 16.0 && h < 18.6) return 'Hoàng hôn';
    if (h >= 18.6 && h < 20.2) return 'Chạng vạng';
    return 'Đêm';
}

function formatSimClock(hour) {
    const hNorm = ((hour % 24) + 24) % 24;
    const hh = Math.floor(hNorm);
    const mm = Math.floor((hNorm - hh) * 60);
    return `${String(hh).padStart(2, '0')}:${String(mm).padStart(2, '0')}`;
}

const WEATHER_MODE_ORDER = ['auto', 'clear', 'rain', 'snow'];
const WEATHER_MODE_META = {
    auto:  { label: 'Tự động', icon: '◐' },
    clear: { label: 'Quang',   icon: '☀' },
    rain:  { label: 'Mưa',     icon: '🌧' },
    snow:  { label: 'Tuyết',   icon: '❄' }
};

const JOURNEY_STOPS = [
    { key: 'tokyo',       name: 'Tokyo',        jp: '東京',   place: 'Skytree · Tokyo Tower',      season: 'spring', seasonVi: 'Xuân', density: 1.00, landmark: 'tokyo',       mid: 'city',          near: 'cityLow',  fg: 'city',   ground: 'land',  field: ['#7ca87d', '#649266', '#4d7850'], viaduct: 'concrete' },
    { key: 'osaka',       name: 'Osaka',        jp: '大阪',   place: 'Lâu đài Osaka · Hào nước',   season: 'summer', seasonVi: 'Hạ',   density: 1.00, landmark: 'osaka',       mid: 'cityMid',       near: 'shops',    fg: 'city',   ground: 'land',  field: ['#6ba868', '#528e50', '#3d733c'], viaduct: 'concrete' },
    { key: 'kyoto',       name: 'Kyoto',        jp: '京都',   place: 'Kiyomizu · Fushimi Inari',   season: 'autumn', seasonVi: 'Thu',  density: 0.55, landmark: 'kyoto',       mid: 'templeHills',   near: 'machiya',  fg: 'maple',  ground: 'land',  field: ['#7c5a34', '#644728', '#4f3820'], viaduct: 'stone' },
    { key: 'itsukushima', name: 'Itsukushima',  jp: '厳島',   place: 'Torii nổi · Núi Misen',      season: 'spring', seasonVi: 'Xuân', density: 0.35, landmark: 'itsukushima', mid: 'sea',           near: 'seaside',  fg: 'pine',   ground: 'water', water: ['#9bcbe3', '#73b2d6', '#5095c4', '#3c7ab0', '#2b5f94'], viaduct: 'concrete' },
    { key: 'fuji',        name: 'Núi Phú Sĩ',   jp: '富士山', place: 'Hồ Kawaguchi · Chureito',    season: 'autumn', seasonVi: 'Thu',  density: 0.45, landmark: 'fuji',        mid: 'lakeHills',     near: 'pampas',   fg: 'maple',  ground: 'water', water: ['#8ec2e6', '#67a9d9', '#498ec4', '#3574ab', '#255a8f'], viaduct: 'stone' },
    { key: 'shirakawa',   name: 'Shirakawa-go', jp: '白川郷', place: 'Làng mái tranh Gassho',      season: 'winter', seasonVi: 'Đông', density: 0.30, landmark: 'shirakawa',   mid: 'snowMountains', near: 'gassho',   fg: 'pine',   ground: 'land',  field: ['#cfdceb', '#b8cbe0', '#9eb5cf'], viaduct: 'timber' },
    { key: 'furano',      name: 'Furano',       jp: '富良野', place: 'Đồi oải hương · Trang trại', season: 'summer', seasonVi: 'Hạ',   density: 0.35, landmark: 'furano',      mid: 'farmland',      near: 'lavender', fg: 'grass',  ground: 'land',  field: ['#6cb061', '#54964c', '#407a39'], viaduct: 'timber' }
];

const WORLD_SCENES = JOURNEY_STOPS.map(s => ({ key: s.key, label: `${s.name} · ${s.seasonVi}` }));

// 5 Detailed Hero Trains (uniform +15% scale, ~22-24px body height)
const TRAIN_FLEET = [
    { key: 'shinkansen',   name: 'N700S Shinkansen',     short: 'N700S',    cruise: 74, cars: 5, carW: 50, carH: 22, gap: 2, noseLen: 28, engineOffset: 105 },
    { key: 'steamSL',      name: 'SL C62 Hơi Nước',      short: 'SL C62',   cruise: 50, cars: 3, carW: 48, carH: 20, gap: 2, noseLen: 0,  locoLen: 46, tenderLen: 24, engineOffset: 92 },
    { key: 'localJR',      name: 'JR Shonan Địa Phương', short: 'Shonan',   cruise: 56, cars: 4, carW: 52, carH: 22, gap: 2, noseLen: 0,  engineOffset: 76 },
    { key: 'sunriseExp',   name: 'Sunrise Express',      short: 'Sunrise',  cruise: 64, cars: 4, carW: 54, carH: 23, gap: 2, noseLen: 14, engineOffset: 88 },
    { key: 'doctorYellow', name: 'Doctor Yellow JR',     short: 'Dr.Yellow',cruise: 70, cars: 4, carW: 50, carH: 22, gap: 2, noseLen: 26, engineOffset: 92 }
];

const KanaWorldEngine = {
    bitDepth: 32,
    // Balanced widescreen cinema scale (fits full 760px Grand Station & twin copper domes cleanly!)
    pixelScale: 1.58,
    sceneKey: 'tokyo',
    stopIndex: 0,
    canvas: null, ctx: null,
    layer: null, lctx: null,
    snap: null, sctx: null, snapAlpha: 0, hasDrawn: false,
    w: 760, h: 430, lay: null,
    t: 0, journeyT: 0, journeySpeed: 1, lastNow: 0,
    mouseNX: 0, mouseNY: 0, smoothMX: 0, smoothMY: 0,
    trainBoost: 0, windBoost: 0,

    // Day/Night sky state
    skyMode: 'auto',
    dayTime: 10.5,
    targetDayTime: null,
    bgCache: {},
    bgCacheOrder: [],
    ditherCache: {},
    ditherCacheOrder: [],
    glowCache: {},
    glowCacheOrder: [],
    neonSignCache: {},
    tunnelFrontCache: {},
    tunnelFrontOrder: [],
    vignetteCache: {},
    bayerPatterns: {},
    bayerPatternOrder: [],
    milkyWayCanvas: null,
    _palFrameCache: {},

    // World-coordinate cinema train & camera physics
    WORLD_CELL: 2600,
    trainIdx: 0,
    trainWorldX: 0,
    trainVel: 74,
    camX: -380,
    prevCamX: null,
    camLead: 0,
    camLockX: 0,
    camMode: 'follow',
    wheelPhase: 0,
    doorOpen: 0,
    hazardOn: false,
    headlightFlicker: 1,
    signalAspect: 'green', // 'green' | 'yellow' | 'red' | 'redBlink'
    hornPulse: 0,

    // Cinema Film Director state
    episode: 'cruise',       // 'cruise' | 'station' | 'breakdown' | 'swap'
    epPhase: 'run',
    epTimer: 0,
    cruiseDuration: 14,
    epSeqIdx: 0,
    epCaption: 'Đang lướt qua cảnh đẹp Nhật Bản',
    captionAlpha: 1,
    activeStation: null,
    activeBreakdown: null,
    activeCrossing: null,
    pendingNextTrainIdx: null,
    stationFacadeCache: {},
    stationFacadeOrder: [],

    // Dynamic Weather state
    weatherMode: 'auto', // 'auto' | 'clear' | 'rain' | 'snow'
    rainAmount: 0,
    snowAmount: 0,
    autoWeatherTimer: 65,
    autoRainActive: false,
    rainDrops: [],

    // Particles & entities
    clouds: [], stars: [], particles: [], birds: [], fireflies: [],
    wireBirds: [], critters: [],
    streetActors: [],
    fireworks: [], spiritLanterns: [], shootingStars: [], pantSparks: [],
    smokePuffs: [], weldSparks: [],
    passTrain: null, passTimer: 4, ambientFwTimer: 7,
    rafId: null,

    init() {
        if (this.canvas) return;
        // Load saved sky & weather settings
        try {
            const sm = localStorage.getItem('kanapop_sky_mode');
            if (sm && SKY_MODE_META[sm]) this.skyMode = sm;
            const sh = parseFloat(localStorage.getItem('kanapop_sky_hour'));
            if (Number.isFinite(sh)) this.dayTime = ((sh % 24) + 24) % 24;
            const wm = localStorage.getItem('kanapop_weather_mode');
            if (wm && WEATHER_MODE_META[wm]) this.weatherMode = wm;
        } catch (e) {}

        const canvas = document.createElement('canvas');
        canvas.id = 'kanaworld-canvas';
        document.body.insertBefore(canvas, document.body.firstChild);
        this.canvas = canvas;
        this.ctx = canvas.getContext('2d');
        this.resize();
        this.seedEntities();
        this.camX = this.trainWorldX - this.w * 0.50;
        this.prevCamX = this.camX;
        this.seedStreetActors();
        this.seedWireBirds();
        this.seedCritters();
        this.lastNow = Date.now();
        this.triggerPassingTrain(); // Show distant 2-track life right away

        window.addEventListener('resize', () => this.resize());
        window.addEventListener('mousemove', (e) => {
            const iw = window.innerWidth || 1;
            const ih = window.innerHeight || 1;
            this.mouseNX = (e.clientX / iw) * 2 - 1;
            this.mouseNY = (e.clientY / ih) * 2 - 1;
        }, { passive: true });
        window.addEventListener('click', (e) => {
            const t = e.target;
            if (!t || (t.closest && t.closest('header, button, input, select, textarea, a, label, .word-card, .drill3-arena, .drill3-review-card, .mascot-portrait-card, .stat-card, .panel, .session-setup, .pixel-buddy-bar, .kp-popover, .study-dock, .kp-modal-overlay, .arena-restore-pill, #standby-lock-overlay .standby-top-stack, #standby-lock-overlay .standby-bottom-unlock'))) return;
            if (!this.lay) return;
            const iw = window.innerWidth || 1;
            const ih = window.innerHeight || 1;
            const cx = Math.round((e.clientX / iw) * this.w);
            const cy = Math.round((e.clientY / ih) * this.h);
            if (cy >= this.h - 24) {
                for (let i = 0; i < JOURNEY_STOPS.length; i++) {
                    const dx = this.w - 16 - (JOURNEY_STOPS.length - i) * 11;
                    if (Math.abs(cx - (dx + 3)) <= 5) {
                        this.setScene(JOURNEY_STOPS[i].key);
                        return;
                    }
                }
            }
            if (cy < this.lay.midBase) {
                this.spawnFirework(cx, cy, 24);
            } else {
                this.trainBoost = Math.min(5.0, this.trainBoost + 1.8);
                this.windBoost = Math.min(2.0, this.windBoost + 0.8);
                const g = this.trainGeom();
                if (g.spec.key === 'shinkansen' || g.spec.key === 'doctorYellow' || g.spec.key === 'localJR' || g.spec.key === 'sunriseExp') {
                    const px = g.x0 + Math.round(g.carW * 1.5);
                    for (let i = 0; i < 6; i++) {
                        this.pantSparks.push({ x: px, y: g.wireY, vx: (Math.random() - 0.6) * 2.0, vy: -0.9 - Math.random() * 1.0, life: 1 });
                    }
                } else {
                    for (let i = 0; i < 4; i++) this.emitSmoke(g.chimneyX, g.chimneyY, false, 1.3);
                }
                if (!this.passTrain) this.triggerPassingTrain();
            }
        }, { passive: true });

        const loop = () => {
            this.rafId = requestAnimationFrame(loop);
            if (document.hidden) { this.lastNow = Date.now(); return; }
            this.update();
            this.draw();
        };
        this.rafId = requestAnimationFrame(loop);
        if (typeof syncSkyControlsUI === 'function') syncSkyControlsUI();
        if (typeof syncWeatherControlsUI === 'function') syncWeatherControlsUI();
        if (typeof syncRailAudioUI === 'function') syncRailAudioUI();
    },

    resize() {
        if (!this.canvas) return;
        const iw = window.innerWidth || 1280;
        const ih = window.innerHeight || 720;
        // Balanced widescreen cinema framing so both domes & full 5-car train fit comfortably
        const effScale = Math.max(this.pixelScale, iw / 945);
        this.w = Math.max(560, Math.ceil(iw / effScale));
        this.h = Math.max(330, Math.ceil(ih / effScale));
        this.canvas.width = this.w;
        this.canvas.height = this.h;
        if (this.ctx) this.ctx.imageSmoothingEnabled = false;
        const mk = () => {
            const c = document.createElement('canvas');
            c.width = this.w; c.height = this.h;
            const x = c.getContext('2d');
            if (x) x.imageSmoothingEnabled = false;
            return [c, x];
        };
        [this.layer, this.lctx] = mk();
        [this.snap, this.sctx] = mk();
        this.lay = {
            horizon:  Math.round(this.h * 0.54),
            midBase:  Math.round(this.h * 0.625),
            farRail:  Math.round(this.h * 0.695), // Dedicated elevated distant viaduct (zero collision!)
            nearBase: Math.round(this.h * 0.765),
            rail:     Math.round(this.h * 0.88)   // Foreground Hero Main Line
        };
        this.bgCache = {};
        this.bgCacheOrder = [];
        this.stationFacadeCache = {};
        this.stationFacadeOrder = [];
        this.tunnelFrontCache = {};
        this.tunnelFrontOrder = [];
        this.vignetteCache = {};
        this.milkyWayCanvas = null;
        this._palFrameCache = {};
        if (this.camMode === 'follow') this.camX = this.trainWorldX - this.w * 0.50;
    },

    // ---- 100% pure pixel raster primitives (path-batched & sprite-cached for 60fps!) ----
    pxCircle(ctx, cx, cy, r, color) {
        const icx = Math.round(cx), icy = Math.round(cy);
        const ir = Math.max(1, Math.round(r));
        ctx.fillStyle = color;
        const r2 = ir * ir;
        ctx.beginPath();
        for (let dy = -ir; dy <= ir; dy++) {
            const dx = Math.floor(Math.sqrt(Math.max(0, r2 - dy * dy)));
            ctx.rect(icx - dx, icy + dy, dx * 2 + 1, 1);
        }
        ctx.fill();
    },
    pxEllipse(ctx, cx, cy, rx, ry, color) {
        const icx = Math.round(cx), icy = Math.round(cy);
        const irx = Math.max(1, Math.round(rx)), iry = Math.max(1, Math.round(ry));
        const iry2 = iry * iry;
        ctx.fillStyle = color;
        ctx.beginPath();
        for (let dy = -iry; dy <= iry; dy++) {
            const norm = 1 - (dy * dy) / iry2;
            if (norm < 0) continue;
            const dx = Math.floor(Math.sqrt(norm) * irx);
            ctx.rect(icx - dx, icy + dy, dx * 2 + 1, 1);
        }
        ctx.fill();
    },
    pxLine(ctx, x0, y0, x1, y1, color, thickness = 1) {
        let ix0 = Math.round(x0), iy0 = Math.round(y0);
        const ix1 = Math.round(x1), iy1 = Math.round(y1);
        const dx = Math.abs(ix1 - ix0), dy = Math.abs(iy1 - iy0);
        const sx = ix0 < ix1 ? 1 : -1, sy = iy0 < iy1 ? 1 : -1;
        let err = dx - dy;
        ctx.fillStyle = color;
        const half = Math.floor(thickness / 2);
        let guard = 0;
        ctx.beginPath();
        while (guard++ < 2500) {
            ctx.rect(ix0 - half, iy0 - half, thickness, thickness);
            if (ix0 === ix1 && iy0 === iy1) break;
            const e2 = err * 2;
            if (e2 > -dy) { err -= dy; ix0 += sx; }
            if (e2 < dx) { err += dx; iy0 += sy; }
        }
        ctx.fill();
    },
    pxDitherCircle(ctx, cx, cy, r, color, density = 0.5) {
        const ir = Math.max(1, Math.round(r));
        const dq = Math.round(kwClamp(density, 0, 1) * 16);
        if (dq <= 0) return;
        const key = `${color}_${ir}_${dq}`;
        let sprite = this.ditherCache[key];
        if (!sprite) {
            const size = ir * 2 + 1;
            const off = document.createElement('canvas');
            off.width = size; off.height = size;
            const oc = off.getContext('2d');
            if (oc) {
                oc.imageSmoothingEnabled = false;
                const r2 = ir * ir;
                oc.fillStyle = color;
                oc.beginPath();
                for (let dy = -ir; dy <= ir; dy++) {
                    const dxMax = Math.floor(Math.sqrt(Math.max(0, r2 - dy * dy)));
                    const py = ir + dy;
                    const row = BAYER_4[py & 3];
                    for (let dx = -dxMax; dx <= dxMax; dx++) {
                        const k = 1 - (dx * dx + dy * dy) / r2;
                        if (row[(ir + dx) & 3] < dq * (0.3 + k * 0.92)) oc.rect(ir + dx, py, 1, 1);
                    }
                }
                oc.fill();
            }
            sprite = off;
            this.ditherCache[key] = sprite;
            this.ditherCacheOrder.push(key);
            if (this.ditherCacheOrder.length > 120) {
                const oldKey = this.ditherCacheOrder.shift();
                delete this.ditherCache[oldKey];
            }
        }
        ctx.drawImage(sprite, Math.round(cx) - ir, Math.round(cy) - ir);
    },
    getBayerPattern(ctx, color, level) {
        const lv = Math.max(1, Math.min(15, level));
        const key = `${color}_${lv}`;
        let pat = this.bayerPatterns[key];
        if (!pat) {
            const tile = document.createElement('canvas');
            tile.width = 4; tile.height = 4;
            const tc = tile.getContext('2d');
            tc.fillStyle = color;
            for (let y = 0; y < 4; y++) {
                const row = BAYER_4[y];
                for (let x = 0; x < 4; x++) {
                    if (row[x] < lv) tc.fillRect(x, y, 1, 1);
                }
            }
            pat = ctx.createPattern(tile, 'repeat');
            this.bayerPatterns[key] = pat;
            this.bayerPatternOrder.push(key);
            if (this.bayerPatternOrder.length > 160) {
                const oldKey = this.bayerPatternOrder.shift();
                delete this.bayerPatterns[oldKey];
            }
        }
        return pat;
    },
    pxDitherBand(ctx, x, y, width, height, color, density = 0.5) {
        const ix = Math.round(x), iy = Math.round(y);
        const iw = Math.max(1, Math.round(width)), ih = Math.max(1, Math.round(height));
        for (let dy = 0; dy < ih; dy++) {
            const frac = (dy + 1) / ih;
            const lv = Math.floor(density * frac * 16);
            if (lv <= 0) continue;
            ctx.fillStyle = this.getBayerPattern(ctx, color, lv);
            ctx.fillRect(ix, iy + dy, iw, 1);
        }
    },
    bands(c, y0, y1, colors, seam) {
        const w = this.w;
        const n = colors.length;
        const bh = Math.ceil((y1 - y0) / n);
        for (let i = 0; i < n; i++) {
            const y = y0 + i * bh;
            c.fillStyle = colors[i];
            c.fillRect(0, y, w, bh + 1);
            if (i < n - 1 && seam > 0) {
                const top = y + bh - seam;
                const nextCol = colors[i + 1];
                for (let dy = 0; dy < seam; dy++) {
                    const lv = Math.floor((dy / seam) * 16);
                    if (lv <= 0) continue;
                    c.fillStyle = this.getBayerPattern(c, nextCol, lv);
                    c.fillRect(0, top + dy, w, 1);
                }
            }
        }
    },

    // ---- Sky & palette computation (live 24h dynamic lighting) ----
    setSkyMode(mode) {
        if (!SKY_MODE_META[mode]) mode = 'auto';
        this.skyMode = mode;
        const meta = SKY_MODE_META[mode];
        if (meta.hour !== null) {
            this.targetDayTime = meta.hour;
        } else {
            this.targetDayTime = null;
        }
        try { localStorage.setItem('kanapop_sky_mode', mode); } catch (e) {}
        this.captionAlpha = 1;
        if (typeof syncSkyControlsUI === 'function') syncSkyControlsUI();
    },

    setSkyHour(hour) {
        const h = ((Number(hour) % 24) + 24) % 24;
        if (!Number.isFinite(h)) return;
        this.dayTime = h;
        this.targetDayTime = null;
        // When dragging slider, switch to matching preset label or keep manual
        if (h >= 20 || h < 5.2) this.skyMode = 'night';
        else if ((h >= 16.5 && h < 20) || (h >= 5.2 && h < 7.0)) this.skyMode = 'sunset';
        else this.skyMode = 'day';
        try {
            localStorage.setItem('kanapop_sky_hour', h.toFixed(2));
            localStorage.setItem('kanapop_sky_mode', this.skyMode);
        } catch (e) {}
        if (typeof syncSkyControlsUI === 'function') syncSkyControlsUI();
    },

    getLightDir() {
        const hNorm = ((this.dayTime % 24) + 24) % 24;
        if (hNorm >= 5.2 && hNorm <= 18.8) {
            const u = (hNorm - 5.2) / (18.8 - 5.2);
            const sx = 0.12 + u * 0.76;
            return { dx: sx <= 0.5 ? -1 : 1, strength: 0.72 + Math.sin(u * Math.PI) * 0.28 };
        }
        const mNorm = hNorm >= 18.3 ? (hNorm - 18.3) / 11.5 : (hNorm + 5.7) / 11.5;
        const mx = 0.16 + mNorm * 0.68;
        return { dx: mx <= 0.5 ? -1 : 1, strength: 0.36 };
    },

    shadeFace(base, pal, side) {
        if (side === pal.lightDx) {
            return kwMix(base, pal.sun[1], kwClamp(0.18 * pal.lightK, 0, 0.32));
        }
        return kwMix(base, '#1a1f3a', kwClamp(0.32 + pal.dark * 0.14, 0, 0.58));
    },

    winColor(pal, hashVal) {
        if (pal.litStrength > 0.15) {
            const thresh = 0.96 - pal.litStrength * 0.62;
            return hashVal > thresh ? '#ffe39a' : '#26243b';
        }
        return hashVal > 0.42 ? '#d2ecfa' : '#7f9cb5';
    },

    kwHexToRgba(hex, alpha) {
        const h = (typeof hex === 'string' && hex[0] === '#') ? hex.slice(1) : 'ffe39a';
        const v = h.length === 3 ? h.split('').map(c => c + c).join('') : h.padEnd(6, '0').slice(0, 6);
        const n = parseInt(v, 16);
        const r = (n >> 16) & 255, g = (n >> 8) & 255, b = n & 255;
        return `rgba(${r},${g},${b},${kwClamp(alpha, 0, 1).toFixed(3)})`;
    },

    drawGlow(ctx, x, y, r, color, pal) {
        if (!pal || pal.litStrength <= 0.12) return;
        const ix = Math.round(x), iy = Math.round(y);
        const ir = Math.max(4, Math.round(r * 1.15 / 2) * 2);
        const key = `${color}_${ir}`;
        let sprite = this.glowCache[key];
        if (!sprite) {
            const size = ir * 2;
            const off = document.createElement('canvas');
            off.width = size; off.height = size;
            const oc = off.getContext('2d');
            if (oc) {
                const grad = oc.createRadialGradient(ir, ir, 0, ir, ir, ir);
                grad.addColorStop(0, this.kwHexToRgba(color, 1));
                grad.addColorStop(0.5, this.kwHexToRgba(color, 0.35));
                grad.addColorStop(1, this.kwHexToRgba(color, 0));
                oc.fillStyle = grad;
                oc.fillRect(0, 0, size, size);
            }
            sprite = off;
            this.glowCache[key] = sprite;
            this.glowCacheOrder.push(key);
            if (this.glowCacheOrder.length > 64) {
                const oldKey = this.glowCacheOrder.shift();
                delete this.glowCache[oldKey];
            }
        }
        const prevAlpha = ctx.globalAlpha;
        ctx.globalAlpha = prevAlpha * kwClamp(0.14 + 0.28 * pal.litStrength, 0.14, 0.42);
        ctx.drawImage(sprite, ix - ir, iy - ir);
        ctx.globalAlpha = prevAlpha;
    },

    litBox(ctx, x, y, w, h, base, pal) {
        const ix = Math.round(x), iy = Math.round(y);
        const iw = Math.max(1, Math.round(w)), ih = Math.max(1, Math.round(h));
        const litC = this.shadeFace(base, pal, pal.lightDx);
        const shdC = this.shadeFace(base, pal, -pal.lightDx);
        const band = Math.max(1, Math.round(iw * 0.35));
        ctx.fillStyle = base;
        ctx.fillRect(ix, iy, iw, ih);
        if (pal.lightDx < 0) {
            ctx.fillStyle = litC; ctx.fillRect(ix, iy, band, ih);
            ctx.fillStyle = shdC; ctx.fillRect(ix + iw - band, iy, band, ih);
        } else {
            ctx.fillStyle = shdC; ctx.fillRect(ix, iy, band, ih);
            ctx.fillStyle = litC; ctx.fillRect(ix + iw - band, iy, band, ih);
        }
        ctx.fillStyle = kwMix(litC, '#ffffff', 0.18); ctx.fillRect(ix, iy, iw, 1);
        ctx.fillStyle = kwMix(shdC, '#000000', 0.22); ctx.fillRect(ix, iy + ih - 1, iw, 1);
    },

    moundSurfaceY(x, cx, baseY, halfW, height, seed = 0) {
        const t = (x - cx) / Math.max(1, halfW);
        if (Math.abs(t) >= 1) return baseY;
        const bell = Math.pow(1 - t * t, 1.32);
        const bump = Math.sin((x - cx) * 0.042 + seed) * 2.5 + Math.cos((x - cx) * 0.095 - seed) * 1.2;
        return Math.round(baseY - Math.max(0, height * bell + bump * (1 - t * t)));
    },

    litMound(ctx, cx, baseY, halfW, height, base, pal, seed = 0) {
        const x0 = Math.max(0, Math.round(cx - halfW));
        const x1 = Math.min(this.w, Math.round(cx + halfW));
        const litC = this.shadeFace(base, pal, pal.lightDx);
        const shdC = this.shadeFace(base, pal, -pal.lightDx);
        const rimC = kwMix(litC, '#ffffff', 0.14);
        const term = 12;
        const litRects = [], rimRects = [], shdRects = [], dotRects = [];
        for (let x = x0; x <= x1; x++) {
            const sy = this.moundSurfaceY(x, cx, baseY, halfW, height, seed);
            const h = baseY - sy;
            if (h <= 0) continue;
            const dPeak = (x - cx) * (-pal.lightDx); // > 0 means facing toward sun
            if (dPeak > term) {
                litRects.push(x, sy, h);
                rimRects.push(x, sy);
            } else if (dPeak < -term) {
                shdRects.push(x, sy, h);
            } else {
                const frac = (dPeak + term) / (term * 2);
                const th = frac * 16;
                shdRects.push(x, sy, h);
                const colIdx = x & 3;
                for (let y = sy; y < baseY; y++) {
                    if (BAYER_4[y & 3][colIdx] < th) dotRects.push(x, y);
                }
            }
        }
        if (shdRects.length) {
            ctx.fillStyle = shdC; ctx.beginPath();
            for (let i = 0; i < shdRects.length; i += 3) ctx.rect(shdRects[i], shdRects[i + 1], 1, shdRects[i + 2]);
            ctx.fill();
        }
        if (litRects.length) {
            ctx.fillStyle = litC; ctx.beginPath();
            for (let i = 0; i < litRects.length; i += 3) ctx.rect(litRects[i], litRects[i + 1], 1, litRects[i + 2]);
            ctx.fill();
        }
        if (dotRects.length) {
            ctx.fillStyle = litC; ctx.beginPath();
            for (let i = 0; i < dotRects.length; i += 2) ctx.rect(dotRects[i], dotRects[i + 1], 1, 1);
            ctx.fill();
        }
        if (rimRects.length) {
            ctx.fillStyle = rimC; ctx.beginPath();
            for (let i = 0; i < rimRects.length; i += 2) ctx.rect(rimRects[i], rimRects[i + 1], 1, 2);
            ctx.fill();
        }
    },

    getPal(si, skipCache = false) {
        if (!skipCache && this._palFrameCache && this._palFrameCache[si]) {
            return this._palFrameCache[si];
        }
        const st = JOURNEY_STOPS[si];
        const sea = SEASON_DEFS[st.season];
        const sample = sampleSkyAt(this.dayTime);
        const sky = sample.sky.map(c => kwMix(c, sea.tint, sea.tintAmt * (1 - sample.night * 0.7)));
        const cloud = sample.cloud;
        const haze = sky[6];
        const dark = sample.dark;
        const night = sample.night;
        const dusk = sample.dusk;
        const lit = night > 0.22 || dusk > 0.55;
        const litStrength = kwClamp(Math.max(night, dusk * 0.85), 0, 1);
        const ld = this.getLightDir();

        const shade = (hex, extra = 1.0) => kwMix(hex, sample.groundTint, kwClamp(dark * 1.15 * extra, 0, 0.76));
        const waterCols = st.water
            ? st.water.map((c, idx) => kwMix(c, sample.waterTint, kwClamp(dark * (0.85 + idx * 0.08) + dusk * 0.16, 0, 0.72)))
            : null;
        const fieldCols = st.field
            ? st.field.map(c => shade(c, 0.92))
            : null;

        const out = {
            st, sea, sky, cloud, sun: sample.sun, haze,
            night, dusk, starAlpha: sample.stars, dark, lit, litStrength,
            lightDx: ld.dx, lightK: ld.strength,
            groundTint: sample.groundTint,
            water: waterCols, field: fieldCols,
            farMtn:  shade(kwMix(kwMix(sea.hill, '#6d84c4', 0.52), haze, 0.62), 0.72),
            farMtn2: shade(kwMix(kwMix(sea.hill, '#5372ad', 0.36), haze, 0.44), 0.80),
            midHill: shade(kwMix(sea.hill, haze, 0.30), 0.86),
            nearHill: shade(kwMix(sea.hill, '#13281f', 0.24), 0.92),
            snowLit: kwMix('#f6f9fd', kwMix('#ffdec7', '#89a4d9', night), dusk * 0.35 + night * 0.42),
            snowShd: shade(kwMix('#8aa8d9', haze, 0.22), 0.82),
            ink: lit ? '#120e24' : '#1e2536',
            bld: [
                shade(kwMix('#8f8bb5', haze, 0.42), 0.85),
                shade(kwMix('#ab9ca8', haze, 0.42), 0.85),
                shade(kwMix('#7997b8', haze, 0.42), 0.85),
                shade(kwMix('#9aadad', haze, 0.42), 0.85)
            ],
            torii: shade('#e63b2c', 0.62), toriiShd: shade('#9f2020', 0.72),
            gold: kwMix('#f7c948', '#ffe38a', litStrength * 0.2), goldDk: '#c9931d',
            wood: shade('#6b4732', 0.85), woodDk: shade('#42291c', 0.85),
            roof: shade('#383f50', 0.82), roofHi: shade('#5b657d', 0.78),
            glow: '#ffe08a',
            grass: sea.grass.map(c => shade(c, 0.9))
        };
        if (!skipCache && this._palFrameCache) this._palFrameCache[si] = out;
        return out;
    },

    buildBgBucket(si, bucket) {
        const key = `${si}_${bucket}_${this.w}x${this.h}`;
        if (this.bgCache[key]) return this.bgCache[key];
        const off = document.createElement('canvas');
        off.width = this.w; off.height = this.h;
        const c = off.getContext('2d');
        const saveT = this.dayTime;
        this.dayTime = bucket / 6;
        const pal = this.getPal(si, true), st = pal.st, L = this.lay;
        this.dayTime = saveT;

        if (st.ground === 'water') {
            this.bands(c, 0, L.horizon + 2, pal.sky, 11);
            this.bands(c, L.horizon, L.nearBase + 8, pal.water, 7);
            this.bands(c, L.nearBase + 8, this.h, [pal.grass[0], pal.grass[1]], 5);
        } else {
            const hazeBase = kwMix(pal.field[0], pal.haze, 0.62);
            this.bands(c, 0, L.midBase + 2, [...pal.sky, hazeBase], 11);
            this.bands(c, L.midBase, this.h, pal.field, 10);
        }
        this.bgCache[key] = off;
        this.bgCacheOrder.push(key);
        if (this.bgCacheOrder.length > 18) {
            const oldKey = this.bgCacheOrder.shift();
            delete this.bgCache[oldKey];
        }
        return off;
    },

    drawSkyBackground(ctx, si) {
        const hNorm = ((this.dayTime % 24) + 24) % 24;
        const pos = hNorm * 6;
        const b0 = Math.floor(pos) % 144;
        const b1 = (b0 + 1) % 144;
        const frac = pos - Math.floor(pos);
        ctx.drawImage(this.buildBgBucket(si, b0), 0, 0);
        if (frac > 0.04) {
            ctx.save();
            ctx.globalAlpha = frac;
            ctx.drawImage(this.buildBgBucket(si, b1), 0, 0);
            ctx.restore();
        }
    },

    seedEntities() {
        this.clouds = Array.from({ length: 10 }, (_, i) => ({
            rx: (i / 10) * 1.2 + Math.random() * 0.05,
            ry: 0.08 + (i % 4) * 0.08 + Math.random() * 0.02,
            cw: 72 + (i % 3) * 34,
            ch: 17 + (i % 3) * 6,
            spd: 0.0026 + (i % 2) * 0.0014
        }));
        this.stars = Array.from({ length: 150 }, () => ({
            rx: Math.random(), ry: Math.random() * 0.44,
            phase: Math.random() * 6.28,
            sz: Math.random() < 0.14 ? 2 : 1
        }));
        this.particles = Array.from({ length: 56 }, (_, i) => ({
            rx: Math.random(), ry: Math.random(), near: i % 3 === 0,
            vx: -0.018 - Math.random() * 0.026, vy: 0.025 + Math.random() * 0.038,
            phase: Math.random() * 6.28
        }));
        this.birds = Array.from({ length: 6 }, (_, i) => ({
            rx: 0.14 + i * 0.032, ry: 0.14 + Math.abs(i - 2.5) * 0.018,
            spd: 0.011 + (i % 2) * 0.002, phase: i * 0.6
        }));
        this.fireflies = Array.from({ length: 28 }, () => ({
            rx: Math.random(), ry: 0.48 + Math.random() * 0.34,
            phase: Math.random() * 6.28
        }));
        this.rainDrops = Array.from({ length: 130 }, (_, i) => ({
            rx: Math.random(), ry: Math.random(),
            spd: 0.95 + Math.random() * 0.55,
            len: i % 3 === 0 ? 11 : 7,
            near: i % 3 === 0
        }));
    },

    setWeatherMode(mode) {
        if (!WEATHER_MODE_META[mode]) mode = 'auto';
        this.weatherMode = mode;
        try { localStorage.setItem('kanapop_weather_mode', mode); } catch (e) {}
        if (mode === 'rain') { this.rainAmount = Math.max(this.rainAmount, 0.35); }
        if (mode === 'snow') { this.snowAmount = Math.max(this.snowAmount, 0.35); }
        if (typeof syncWeatherControlsUI === 'function') syncWeatherControlsUI();
    },

    stopIndexOf(key) {
        const i = JOURNEY_STOPS.findIndex(s => s.key === key);
        return i < 0 ? 0 : i;
    },

    setScene(key) {
        const idx = this.stopIndexOf(key);
        const total = JOURNEY_STOPS.length * JOURNEY_STOP_SEC;
        if (this.hasDrawn && this.sctx && this.canvas) {
            this.sctx.drawImage(this.canvas, 0, 0);
            this.snapAlpha = 1;
        }
        this.journeyT = (idx * JOURNEY_STOP_SEC + 1) % total;
        this.stopIndex = idx;
        this.sceneKey = JOURNEY_STOPS[idx].key;
        try { localStorage.setItem('kanapop_world_scene', this.sceneKey); } catch (e) {}

        // Fix station/scene mismatch when switching stops mid-journey!
        const st = JOURNEY_STOPS[idx];
        const newArch = (idx === 0 || idx === 6) ? 'brickDome' : ((idx === 1 || idx === 4) ? 'modernAtrium' : 'grandTimber');
        if (this.activeStation) {
            if (this.episode === 'station' && (this.epPhase === 'approach' || this.epPhase === 'doors_open')) {
                this.activeStation.stopName = st.name;
                this.activeStation.stopJp = st.jp;
                this.activeStation.archStyle = newArch;
                this.stationFacadeCache = {};
                this.stationFacadeOrder = [];
                if (this.epPhase === 'doors_open') this.setCaption(`Đại ga ${st.jp} ${st.name} · Mở cửa đón & trả khách`);
                else this.setCaption(`Sắp vào đại ga ${st.jp} ${st.name}`);
            } else if (this.episode === 'cruise') {
                this.activeStation = null;
                this.setCaption(`Đang lướt qua ${st.name} · ${this.getTrainSpec().short}`);
            }
        } else if (this.episode === 'cruise') {
            this.setCaption(`Đang lướt qua ${st.name} · ${this.getTrainSpec().short}`);
        }
        this.refreshLabel();
    },

    refreshLabel() {
        const st = JOURNEY_STOPS[this.stopIndex];
        const btn = document.getElementById('btn-world-scene');
        if (btn && st) btn.textContent = `Chặng ${this.stopIndex + 1}/7: ${st.name} · ${st.seasonVi}`;
        if (typeof StandbyScreen !== 'undefined') StandbyScreen.render();
    },

    // ---- Hero Train Geometry (world-aligned to screen via this.camX) ----
    getTrainSpec(idx = this.trainIdx) {
        return TRAIN_FLEET[((idx % TRAIN_FLEET.length) + TRAIN_FLEET.length) % TRAIN_FLEET.length];
    },

    getTrainTotalLen(spec = this.getTrainSpec()) {
        if (spec.key === 'steamSL') {
            return spec.locoLen + 2 + spec.tenderLen + 3 + spec.cars * spec.carW + (spec.cars - 1) * spec.gap;
        }
        return spec.cars * spec.carW + (spec.cars - 1) * spec.gap + spec.noseLen * 2;
    },

    trainGeom() {
        const L = this.lay || { rail: Math.round(this.h * 0.88) };
        const spec = this.getTrainSpec();
        const total = this.getTrainTotalLen(spec);
        const half = Math.round(total / 2);
        const centerSX = Math.round(this.trainWorldX - this.camX);
        const leftSX = centerSX - half;
        const rightSX = centerSX + half;
        const wheelBottom = L.rail - 2;
        const y = wheelBottom - spec.carH - 3;
        const wireY = y - 10;
        const x0 = spec.key === 'steamSL' ? leftSX : (leftSX + spec.noseLen);
        const chimneyX = spec.key === 'steamSL' ? (rightSX - 10) : (rightSX - 28);
        const chimneyY = y - 5;
        return {
            spec, total, half, centerSX, leftSX, rightSX,
            x0, y, wheelBottom, wireY, chimneyX, chimneyY,
            carW: spec.carW, carH: spec.carH, gap: spec.gap, noseLen: spec.noseLen, cars: spec.cars
        };
    },

    // ---- Typing & user interactions ----
    onKeyHit() {
        this.trainBoost = Math.min(4.2, this.trainBoost + 0.65);
        this.windBoost = Math.min(2.0, this.windBoost + 0.36);
        if (this.pantSparks.length < 20 && this.lay && this.episode === 'cruise') {
            const g = this.trainGeom();
            if (g.spec.key === 'steamSL') {
                this.emitSmoke(g.chimneyX, g.chimneyY, false, 1.0);
            } else {
                const px = g.x0 + Math.round(g.carW * 1.5);
                for (let i = 0; i < 3; i++) {
                    this.pantSparks.push({ x: px, y: g.wireY, vx: (Math.random() - 0.65) * 1.6, vy: -0.7 - Math.random() * 0.8, life: 1 });
                }
            }
        }
    },
    onWordComplete(wordText, streak = 1) {
        this.trainBoost = Math.min(5.0, this.trainBoost + 1.4);
        this.spawnFirework(null, null, streak >= 5 ? 24 : 18);
        this.spawnSpiritLantern(wordText || '花');
    },
    onCombo() {
        this.trainBoost = 5.6;
        this.windBoost = 2.2;
        const w = this.w, h = this.h;
        this.spawnFirework(w * 0.28, h * 0.22, 24);
        setTimeout(() => this.spawnFirework(w * 0.50, h * 0.16, 28), 150);
        setTimeout(() => this.spawnFirework(w * 0.74, h * 0.23, 24), 300);
        this.shootingStars.push({ x: w * 0.12, y: 20, vx: 5.2, vy: 2.1, life: 1 });
    },

    // ---- Distant 2nd-Track Passing Trains (Bi-directional on L.farRail, ZERO COLLISION!) ----
    triggerPassingTrain(forceKind = null) {
        if (this.passTrain && !forceKind) return;
        const kinds = ['shinkansen', 'localJR', 'doctorYellow', 'freight'];
        const kind = forceKind || kinds[Math.floor(Math.random() * kinds.length)];
        const dir = Math.random() < 0.7 ? -1 : 1;
        this.passTrain = {
            x: dir < 0 ? this.w + 190 : -220,
            dir,
            speed: kind === 'shinkansen' || kind === 'doctorYellow' ? 148 : (kind === 'freight' ? 72 : 98),
            kind
        };
    },

    // ---- Particle spawners ----
    emitSmoke(worldX, worldY, dark = false, scale = 1.0) {
        if (this.smokePuffs.length > 90) this.smokePuffs.shift();
        this.smokePuffs.push({
            wx: worldX + (Math.random() - 0.5) * 4,
            wy: worldY,
            vx: -10 - Math.random() * 14 - this.trainVel * 0.18,
            vy: -14 - Math.random() * 12,
            r: (2.2 + Math.random() * 1.4) * scale,
            grow: (4.2 + Math.random() * 2.2) * scale,
            life: 1.0,
            decay: dark ? 0.34 : 0.42,
            dark
        });
    },
    emitWeldSparks(worldX, worldY, count = 4, orange = false) {
        if (this.weldSparks.length > 80) return;
        for (let i = 0; i < count; i++) {
            const ang = -Math.PI * (0.1 + Math.random() * 0.8);
            const spd = 22 + Math.random() * 52;
            this.weldSparks.push({
                wx: worldX,
                wy: worldY,
                vx: Math.cos(ang) * spd,
                vy: Math.sin(ang) * spd - 14,
                life: 0.45 + Math.random() * 0.35,
                color: orange
                    ? (Math.random() > 0.35 ? '#fbbf24' : '#fb7185')
                    : (Math.random() > 0.4 ? '#e0f2fe' : '#fde047')
            });
        }
    },
    spawnFirework(tx = null, ty = null, count = 20) {
        if (this.fireworks.length > 130) return;
        const pal = window.__currentThemeParticleColors || ['#ff5c8a', '#fbbf24', '#38bdf8', '#fde047'];
        const cx = tx !== null ? tx : (this.w * (0.2 + Math.random() * 0.6));
        const cy = ty !== null ? ty : (this.h * (0.1 + Math.random() * 0.22));
        const c1 = pal[Math.floor(Math.random() * pal.length)];
        for (let i = 0; i < count; i++) {
            const a = (Math.PI * 2 * i) / count + (Math.random() - 0.5) * 0.12;
            const s = 1.1 + Math.random() * 1.0;
            this.fireworks.push({ x: cx, y: cy, px: cx, py: cy, vx: Math.cos(a) * s, vy: Math.sin(a) * s, life: 1, color: i % 4 === 0 ? '#fff9d6' : c1 });
        }
        const inner = Math.max(8, Math.floor(count * 0.45));
        for (let i = 0; i < inner; i++) {
            const a = (Math.PI * 2 * i) / inner + 0.18;
            const s = 0.55 + Math.random() * 0.35;
            this.fireworks.push({ x: cx, y: cy, px: cx, py: cy, vx: Math.cos(a) * s, vy: Math.sin(a) * s, life: 0.9, color: '#fef08a' });
        }
    },
    spawnSpiritLantern(text) {
        if (this.spiritLanterns.length >= 7) this.spiritLanterns.shift();
        this.spiritLanterns.push({ x: this.w * (0.2 + Math.random() * 0.6), y: this.h * 0.66, vy: -0.6 - Math.random() * 0.2, phase: Math.random() * 6.28, life: 1, text: String(text || '').slice(0, 6) });
    },

    // ---- Cinema Film Director Episodes ----
    setCaption(text) {
        if (this.epCaption !== text) {
            this.epCaption = text;
            this.captionAlpha = 1;
        }
    },

    triggerEvent(kind) {
        // Clean reset of active episode props so manual triggers always work smoothly
        this.doorOpen = 0;
        this.hazardOn = false;
        this.headlightFlicker = 1;
        this.signalAspect = 'green';
        this.activeStation = null;
        this.activeBreakdown = null;
        this.activeCrossing = null;
        this.camMode = 'follow';

        if (kind === 'station') {
            this.startStationEpisode();
        } else if (kind === 'breakdown') {
            this.startBreakdownEpisode();
        } else if (kind === 'swap') {
            this.startSwapEpisode();
        } else {
            this.episode = 'cruise';
            this.epPhase = 'run';
            this.epTimer = 0;
            this.cruiseDuration = 16;
            this.setCaption(`Đang chạy · ${this.getTrainSpec().name}`);
        }
    },

    startStationEpisode() {
        const stop = JOURNEY_STOPS[this.stopIndex];
        const halfSpan = 380; // Monumental 760px Mega Grand Station!
        const minWX = this.trainWorldX + Math.max(460, this.w * 0.65);
        const stationWX = this.findSafeWorldSlot(minWX, halfSpan + 60);
        const archStyle = (this.stopIndex === 0 || this.stopIndex === 6)
            ? 'brickDome'
            : ((this.stopIndex === 1 || this.stopIndex === 4) ? 'modernAtrium' : 'grandTimber');

        this.episode = 'station';
        this.epPhase = 'approach';
        this.epTimer = 0;
        this.signalAspect = 'yellow';
        this.setCaption(`Sắp vào đại ga ${stop.jp} ${stop.name}`);

        const colors = ['#ec4899', '#0ea5e9', '#f59e0b', '#6366f1', '#10b981', '#e11d48', '#8b5cf6', '#f97316'];
        const passengers = [
            { ox: -250, col: colors[0], hair: '#2b1e19', state: 'wait', targetOx: -140, bag: 'suitcase' },
            { ox: -165, col: colors[1], hair: '#1e293b', state: 'wait', targetOx: -102, bag: 'briefcase' },
            { ox: -118, col: colors[2], hair: '#47303c', state: 'wait', targetOx: -58,  bag: 'randoseru', kid: true },
            { ox: -26,  col: colors[3], hair: '#2b1e19', state: 'wait', targetOx: -10,  bag: 'none' },
            { ox: 48,   col: colors[4], hair: '#57534e', state: 'wait', targetOx: 44,   bag: 'briefcase' },
            { ox: 126,  col: colors[6], hair: '#1e293b', state: 'wait', targetOx: 98,   bag: 'suitcase' },
            { ox: 215,  col: colors[7], hair: '#2b1e19', state: 'wait', targetOx: 138,  bag: 'none' }
        ];
        const alighting = [
            { ox: -135, col: colors[5], hair: '#1e293b', state: 'hidden', targetOx: -275, bag: 'suitcase' },
            { ox: -62,  col: '#2563eb', hair: '#2b1e19', state: 'hidden', targetOx: -205, bag: 'briefcase' },
            { ox: 4,    col: '#db2777', hair: '#47303c', state: 'hidden', targetOx: 168,  bag: 'none' },
            { ox: 58,   col: '#0f766e', hair: '#1e293b', state: 'hidden', targetOx: 224,  bag: 'suitcase' },
            { ox: 112,  col: '#ca8a04', hair: '#2b1e19', state: 'hidden', targetOx: 268,  bag: 'briefcase' }
        ];
        const bridgeWalkers = [
            { ox: -210, vel: 16, col: colors[1], hair: '#1e293b' },
            { ox: -40,  vel: -14, col: colors[0], hair: '#2b1e19' },
            { ox: 85,   vel: 18, col: colors[3], hair: '#47303c' },
            { ox: 195,  vel: -15, col: colors[4], hair: '#1e293b' }
        ];
        this.activeStation = {
            wx: stationWX,
            width: 760,
            archStyle,
            stopName: stop.name,
            stopJp: stop.jp,
            passengers,
            alighting,
            lateRunner: { ox: -310, targetOx: -135, state: 'hidden', col: '#0284c7', hair: '#1e293b' },
            bridgeWalkers,
            masterOx: 186,
            attendantOx: -186,
            masterWave: false,
            masterFlag: false,
            whistleEmote: 0
        };
    },

    startBreakdownEpisode() {
        const spec = this.getTrainSpec();
        this.episode = 'breakdown';
        this.epPhase = 'sputter';
        this.epTimer = 0;
        this.signalAspect = 'redBlink';
        this.hazardOn = true;
        this.setCaption(`Cảnh báo: ${spec.short} gặp sự cố kỹ thuật!`);
        this.activeBreakdown = {
            stopWX: Math.round(this.trainWorldX + Math.max(120, this.trainVel * 2.0)),
            trolleyWX: 0,
            trolleyVisible: false,
            driver: { ox: 0, visible: false, emote: '' },
            mech1: { ox: 0, visible: false, crouch: false, weld: false, emote: '' },
            mech2: { ox: 0, visible: false, crouch: false, wrench: false, emote: '' },
            smokeRate: 1.0,
            sparkTimer: 0
        };
    },

    startSwapEpisode() {
        const nextIdx = (this.trainIdx + 1) % TRAIN_FLEET.length;
        const crossingWX = this.findSafeWorldSlot(this.trainWorldX + Math.max(380, this.w * 0.58), 160);
        this.episode = 'swap';
        this.epPhase = 'approach_crossing';
        this.epTimer = 0;
        this.pendingNextTrainIdx = nextIdx;
        this.signalAspect = 'green';
        this.setCaption(`Sắp tới đường ngang · chuẩn bị đón ${TRAIN_FLEET[nextIdx].name}`);
        this.activeCrossing = {
            wx: crossingWX,
            gateAngle: 0,
            flashOn: true,
            truckProgress: 0,
            cyclistProgress: 0,
            walkerProgress: 0
        };
    },

    updateDirector(dt) {
        const spec = this.getTrainSpec();
        const cruiseSpeed = spec.cruise + this.trainBoost * 16;
        this.epTimer += dt;
        if (this.hornPulse > 0) this.hornPulse = Math.max(0, this.hornPulse - dt * 1.4);

        // Steam locomotive continuous chimney chuffing & cylinder steam
        if (spec.key === 'steamSL' && this.trainVel > 6 && this.episode !== 'breakdown') {
            const chuffRate = 0.08 + (1 - Math.min(1, this.trainVel / 60)) * 0.14;
            if (Math.random() < dt / chuffRate) {
                const half = Math.round(this.getTrainTotalLen(spec) / 2);
                const chimWX = this.trainWorldX + half - 10;
                const chimWY = (this.lay ? this.lay.rail : 370) - 31;
                this.emitSmoke(chimWX, chimWY, false, 1.0 + Math.min(0.6, this.trainVel / 100));
            }
        }

        // Always animate upper-bridge walkers at an active Grand Station even while train is stopped!
        if (this.activeStation && this.activeStation.bridgeWalkers) {
            this.activeStation.bridgeWalkers.forEach(w => {
                w.ox += w.vel * dt;
                if (w.ox > 280) w.vel = -Math.abs(w.vel);
                if (w.ox < -280) w.vel = Math.abs(w.vel);
            });
        }

        if (this.episode === 'cruise') {
            this.doorOpen += (0 - this.doorOpen) * Math.min(1, dt * 6);
            this.hazardOn = false;
            this.headlightFlicker = 1;
            this.signalAspect = 'green';
            this.camMode = 'follow';
            this.trainVel += (cruiseSpeed - this.trainVel) * Math.min(1, dt * 2.4);
            this.trainWorldX += this.trainVel * dt;
            this.camLead = Math.max(0, this.camLead - this.trainVel * 0.35 * dt);
            this.camX = this.trainWorldX - this.w * 0.50 + this.camLead;

            if (this.epTimer >= this.cruiseDuration) {
                const seq = ['station', 'swap', 'station', 'swap', 'station', 'breakdown'];
                const nextEp = seq[this.epSeqIdx % seq.length];
                this.epSeqIdx++;
                if (nextEp === 'station') this.startStationEpisode();
                else if (nextEp === 'breakdown') this.startBreakdownEpisode();
                else this.startSwapEpisode();
            }
        } else if (this.episode === 'station') {
            const stn = this.activeStation;
            if (!stn) { this.triggerEvent('cruise'); return; }

            if (this.epPhase === 'approach') {
                const dist = stn.wx - this.trainWorldX;
                const desired = dist > 12 ? kwClamp(dist * 0.72, 10, cruiseSpeed) : 0;
                this.trainVel += (desired - this.trainVel) * Math.min(1, dt * 4.5);
                this.trainWorldX += this.trainVel * dt;
                this.camLead = Math.max(0, this.camLead - this.trainVel * 0.35 * dt);
                this.camX = this.trainWorldX - this.w * 0.50 + this.camLead;
                if (dist < 130) this.signalAspect = 'red';
                if (spec.key === 'steamSL' && dist < 90 && Math.random() < dt * 7) {
                    const half = Math.round(this.getTrainTotalLen(spec) / 2);
                    this.emitSmoke(this.trainWorldX + half - 18, (this.lay ? this.lay.rail : 370) - 8, false, 0.9);
                }
                if (dist <= 6 || (dist <= 14 && this.trainVel < 12) || this.epTimer > 14.0) {
                    this.trainWorldX = stn.wx;
                    this.trainVel = 0;
                    this.camLead = 0;
                    this.camX = this.trainWorldX - this.w * 0.50; // Zero creep lock!
                    this.epPhase = 'doors_open';
                    this.epTimer = 0;
                    this.signalAspect = 'red';
                    this.setCaption(`Đại ga ${stn.stopJp} ${stn.stopName} · Mở cửa đón & trả khách`);
                    stn.alighting.forEach(p => { p.state = 'walk_out'; });
                    if (typeof RailAudioEngine !== 'undefined') RailAudioEngine.playBrakeHiss();
                }
            } else if (this.epPhase === 'doors_open') {
                this.trainVel = 0;
                this.camX = this.trainWorldX - this.w * 0.50; // 100% FROZEN background!
                this.doorOpen = Math.min(1, this.doorOpen + dt * 2.2);
                stn.passengers.forEach((p, idx) => {
                    if (this.epTimer > 1.2 + idx * 0.32 && p.state === 'wait') p.state = 'board';
                    if (p.state === 'board') {
                        const dx = p.targetOx - p.ox;
                        if (Math.abs(dx) < 2) p.state = 'boarded';
                        else p.ox += Math.sign(dx) * dt * 26;
                    }
                });
                stn.alighting.forEach(p => {
                    if (p.state === 'walk_out') {
                        const dx = p.targetOx - p.ox;
                        if (Math.abs(dx) < 2) p.state = 'done';
                        else p.ox += Math.sign(dx) * dt * 24;
                    }
                });
                if (this.epTimer > 6.8 && !stn.masterFlag) {
                    stn.masterFlag = true;
                    stn.whistleEmote = 1.0;
                    this.setCaption(`Sắp khởi hành rời đại ga ${stn.stopJp} ${stn.stopName}`);
                    if (typeof RailAudioEngine !== 'undefined') RailAudioEngine.playDepartureMelody();
                }
                if (stn.lateRunner) {
                    if (this.epTimer > 6.3 && stn.lateRunner.state === 'hidden') stn.lateRunner.state = 'sprint';
                    if (stn.lateRunner.state === 'sprint') {
                        const dx = stn.lateRunner.targetOx - stn.lateRunner.ox;
                        if (Math.abs(dx) < 3) stn.lateRunner.state = 'boarded';
                        else stn.lateRunner.ox += Math.sign(dx) * dt * 68;
                    }
                }
                if (this.epTimer > 8.6) {
                    this.epPhase = 'depart';
                    this.epTimer = 0;
                    this.signalAspect = 'green';
                    this.hornPulse = 1.0;
                    stn.masterWave = true;
                }
            } else if (this.epPhase === 'depart') {
                this.doorOpen = Math.max(0, this.doorOpen - dt * 2.8);
                if (this.epTimer > 0.6) {
                    this.trainVel += (cruiseSpeed - this.trainVel) * Math.min(1, dt * 1.45);
                    this.trainWorldX += this.trainVel * dt;
                    if (spec.key === 'steamSL' && Math.random() < dt * 11) {
                        const half = Math.round(this.getTrainTotalLen(spec) / 2);
                        this.emitSmoke(this.trainWorldX + half - 10, (this.lay ? this.lay.rail : 370) - 31, false, 1.35);
                    }
                }
                this.camX = this.trainWorldX - this.w * 0.50 + this.camLead;
                if (this.epTimer > 1.8) {
                    this.setCaption(`Rời đại ga ${stn.stopName} · Tiếp tục hành trình`);
                }
                if (this.trainWorldX - stn.wx > stn.width * 0.5 + this.w * 0.55) {
                    this.episode = 'cruise';
                    this.epPhase = 'run';
                    this.epTimer = 0;
                    this.cruiseDuration = 22 + Math.round(Math.random() * 10);
                }
            }
        } else if (this.episode === 'breakdown') {
            const bd = this.activeBreakdown;
            if (!bd) { this.triggerEvent('cruise'); return; }
            const half = Math.round(this.getTrainTotalLen(spec) / 2);
            const engWX = this.trainWorldX + half - 28;
            const engWY = (this.lay ? this.lay.rail : 370) - 18;

            if (bd.smokeRate > 0.04 && Math.random() < dt * 9 * bd.smokeRate) {
                this.emitSmoke(engWX, engWY - 4, true, 0.8 + bd.smokeRate * 0.7);
            }

            if (this.epPhase === 'sputter') {
                this.hazardOn = true;
                this.headlightFlicker = Math.sin(this.t * 28) > -0.25 ? 1 : 0.25;
                this.trainVel = Math.max(0, this.trainVel - dt * 26);
                this.trainWorldX += this.trainVel * dt;
                if (this.trainVel > 0.5) {
                    this.camLead = Math.min(58, this.camLead + this.trainVel * 0.45 * dt);
                    this.camX = this.trainWorldX - this.w * 0.50 + this.camLead;
                }
                if (Math.random() < dt * 8) this.emitWeldSparks(engWX, engWY + 6, 3, true);
                if (this.trainVel <= 0.5 || this.epTimer > 3.6) {
                    this.trainVel = 0;
                    this.camLockX = this.camX; // Lock EXACT current camX (zero jump/creep!)
                    this.epPhase = 'inspect';
                    this.epTimer = 0;
                    bd.driver.visible = true;
                    bd.driver.ox = half - 10;
                    bd.driver.emote = 'radio';
                    this.setCaption('Lái tàu đang kiểm tra & gọi đội kỹ thuật JR');
                }
            } else if (this.epPhase === 'inspect') {
                this.trainVel = 0;
                this.camX = this.camLockX; // 100% frozen!
                this.headlightFlicker = Math.sin(this.t * 20) > 0.1 ? 0.85 : 0.35;
                const targetOx = half - 30;
                if (Math.abs(bd.driver.ox - targetOx) > 1.5) bd.driver.ox += Math.sign(targetOx - bd.driver.ox) * dt * 20;
                if (this.epTimer > 3.0) {
                    this.epPhase = 'crew_arrive';
                    this.epTimer = 0;
                    bd.trolleyVisible = true;
                    bd.trolleyWX = this.camX + this.w + 90;
                    this.setCaption('Xe bảo trì JR đang tiếp cận hiện trường...');
                }
            } else if (this.epPhase === 'crew_arrive') {
                this.trainVel = 0;
                this.camX = this.camLockX; // 100% frozen!
                const stopTrolleyWX = this.trainWorldX + half + 52;
                const d = bd.trolleyWX - stopTrolleyWX;
                if (d > 2) {
                    bd.trolleyWX -= kwClamp(d * 1.15, 16, 72) * dt;
                } else {
                    bd.trolleyWX = stopTrolleyWX;
                    bd.mech1.visible = true;
                    bd.mech1.ox = half + 32;
                    bd.mech2.visible = true;
                    bd.mech2.ox = half + 44;
                    this.epPhase = 'repairing';
                    this.epTimer = 0;
                    this.setCaption('Kỹ sư đang hàn & khắc phục sự cố đoàn tàu');
                }
            } else if (this.epPhase === 'repairing') {
                this.trainVel = 0;
                this.camX = this.camLockX; // 100% frozen!
                const m1Target = half - 22;
                const m2Target = half - 40;
                const m1Arr = Math.abs(bd.mech1.ox - m1Target) <= 1.8;
                const m2Arr = Math.abs(bd.mech2.ox - m2Target) <= 1.8;
                if (!m1Arr) bd.mech1.ox += Math.sign(m1Target - bd.mech1.ox) * dt * 26;
                if (!m2Arr) bd.mech2.ox += Math.sign(m2Target - bd.mech2.ox) * dt * 24;

                if (m1Arr) { bd.mech1.crouch = true; bd.mech1.weld = true; }
                if (m2Arr) { bd.mech2.crouch = true; bd.mech2.wrench = true; }

                if (m1Arr && this.epTimer < 6.8) {
                    bd.sparkTimer -= dt;
                    if (bd.sparkTimer <= 0) {
                        bd.sparkTimer = 0.08 + Math.random() * 0.14;
                        this.emitWeldSparks(this.trainWorldX + bd.mech1.ox - 4, (this.lay ? this.lay.rail : 370) - 10, 4, false);
                    }
                    bd.smokeRate = Math.max(0.08, 1.0 - (this.epTimer / 6.5));
                } else if (this.epTimer >= 6.8) {
                    bd.smokeRate = 0;
                    bd.mech1.crouch = false; bd.mech1.weld = false; bd.mech1.emote = 'ok';
                    bd.mech2.crouch = false; bd.mech2.wrench = false; bd.mech2.emote = 'ok';
                    this.headlightFlicker = 1;
                    this.setCaption('Sửa chữa hoàn tất! Đang kiểm tra an toàn...');
                }
                if (this.epTimer > 8.2) {
                    this.epPhase = 'tested_resume';
                    this.epTimer = 0;
                    bd.mech1.emote = ''; bd.mech2.emote = ''; bd.driver.emote = '';
                    this.signalAspect = 'green';
                    this.hazardOn = false;
                }
            } else if (this.epPhase === 'tested_resume') {
                const boardTarget = half + 40;
                const dTarget = half - 10;
                if (Math.abs(bd.mech1.ox - boardTarget) > 2) bd.mech1.ox += dt * 32;
                else bd.mech1.visible = false;
                if (Math.abs(bd.mech2.ox - boardTarget) > 2) bd.mech2.ox += dt * 30;
                else bd.mech2.visible = false;
                if (Math.abs(bd.driver.ox - dTarget) > 2) bd.driver.ox += dt * 24;
                else bd.driver.visible = false;

                if (!bd.mech1.visible && !bd.mech2.visible) bd.trolleyWX += dt * 66;
                if (this.epTimer <= 2.2) {
                    this.camX = this.camLockX;
                } else {
                    this.hornPulse = 1.0;
                    this.trainVel += (cruiseSpeed - this.trainVel) * Math.min(1, dt * 1.45);
                    this.trainWorldX += this.trainVel * dt;
                    this.camLead = Math.max(0, this.camLead - this.trainVel * 0.30 * dt);
                    this.camX = this.trainWorldX - this.w * 0.50 + this.camLead;
                    this.setCaption(`Đoàn tàu ${spec.short} đã hoạt động bình thường trở lại!`);
                }
                if (this.epTimer > 4.8 && bd.trolleyWX > this.camX + this.w + 130) {
                    this.activeBreakdown = null;
                    this.episode = 'cruise';
                    this.epPhase = 'run';
                    this.epTimer = 0;
                    this.cruiseDuration = 11;
                }
            }
        } else if (this.episode === 'swap') {
            const cr = this.activeCrossing;
            if (!cr) { this.triggerEvent('cruise'); return; }

            if (this.epPhase === 'approach_crossing') {
                this.trainVel += (cruiseSpeed - this.trainVel) * Math.min(1, dt * 2.2);
                this.trainWorldX += this.trainVel * dt;
                this.camLead = Math.max(0, this.camLead - this.trainVel * 0.35 * dt);
                this.camX = this.trainWorldX - this.w * 0.50 + this.camLead;
                if (this.trainWorldX >= cr.wx) {
                    this.camLockX = cr.wx - this.w * 0.50;
                    this.camX = this.camLockX;
                    this.camLead = 0;
                    this.epPhase = 'exit_old';
                    this.epTimer = 0;
                    this.setCaption(`Đổi đoàn tàu tại đường ngang: đón ${TRAIN_FLEET[this.pendingNextTrainIdx || 0].name}`);
                }
            } else if (this.epPhase === 'exit_old') {
                this.camX = this.camLockX; // 100% frozen!
                cr.flashOn = true;
                cr.gateAngle = Math.max(0, cr.gateAngle - dt * 2.5);
                this.trainVel += ((cruiseSpeed * 1.38) - this.trainVel) * Math.min(1, dt * 2.4);
                this.trainWorldX += this.trainVel * dt;
                const half = Math.round(this.getTrainTotalLen(spec) / 2);
                if (this.trainWorldX - half > this.camLockX + this.w + 140) {
                    this.epPhase = 'interlude';
                    this.epTimer = 0;
                    cr.flashOn = false;
                    this.setCaption('Đường ngang mở barie cho xe cộ qua lại');
                }
            } else if (this.epPhase === 'interlude') {
                this.camX = this.camLockX; // 100% frozen!
                cr.gateAngle = Math.min(1, cr.gateAngle + dt * 1.65);
                if (cr.gateAngle > 0.72) {
                    cr.truckProgress += dt * 0.45;
                    cr.cyclistProgress += dt * 0.38;
                    cr.walkerProgress += dt * 0.28;
                }
                if (this.epTimer > 4.3) {
                    this.epPhase = 'enter_new';
                    this.epTimer = 0;
                    cr.flashOn = true;
                    this.trainIdx = this.pendingNextTrainIdx !== null ? this.pendingNextTrainIdx : ((this.trainIdx + 1) % TRAIN_FLEET.length);
                    const nSpec = this.getTrainSpec();
                    const nHalf = Math.round(this.getTrainTotalLen(nSpec) / 2);
                    this.trainWorldX = this.camLockX - nHalf - 110;
                    this.trainVel = nSpec.cruise * 1.1;
                    this.hornPulse = 1.0;
                    this.setCaption(`Đoàn tàu mới vào tuyến: ${nSpec.name}`);
                }
            } else if (this.epPhase === 'enter_new') {
                cr.gateAngle = Math.max(0, cr.gateAngle - dt * 2.2);
                const nSpec = this.getTrainSpec();
                this.trainVel += (nSpec.cruise - this.trainVel) * Math.min(1, dt * 2.0);
                this.trainWorldX += this.trainVel * dt;
                if (this.trainWorldX < cr.wx) {
                    this.camX = this.camLockX; // Frozen until new train hits center!
                } else {
                    this.camX = this.trainWorldX - this.w * 0.50;
                    this.episode = 'cruise';
                    this.epPhase = 'run';
                    this.epTimer = 0;
                    this.cruiseDuration = 11;
                    this.setCaption(`Đang hành trình cùng ${nSpec.name}`);
                }
            }
        }

        // Keep active set-pieces alive until completely off-screen left (zero pop-out!)
        if (this.episode === 'cruise' && this.activeStation && (this.activeStation.wx + this.activeStation.width / 2) < this.camX - 100) {
            this.activeStation = null;
        }
        if (this.episode === 'cruise' && this.activeCrossing && (this.activeCrossing.wx + 160) < this.camX - 80) {
            this.activeCrossing = null;
        }

        this.wheelPhase += this.trainVel * dt * 0.22;
    },

    update() {
        const now = Date.now();
        let dt = (now - (this.lastNow || now)) / 1000;
        this.lastNow = now;
        if (!(dt > 0) || dt > 0.25) dt = 1 / 60;
        const k = dt * 60;
        this.t += dt * 2.28;

        // Smooth continuous day/night cycle or preset easing
        if (this.targetDayTime !== null) {
            let diff = this.targetDayTime - this.dayTime;
            while (diff > 12) diff -= 24;
            while (diff < -12) diff += 24;
            if (Math.abs(diff) < 0.03) {
                this.dayTime = this.targetDayTime;
                this.targetDayTime = null;
            } else {
                this.dayTime = ((this.dayTime + diff * Math.min(1, dt * 3.8)) % 24 + 24) % 24;
            }
        } else if (this.skyMode === 'auto') {
            this.dayTime = (this.dayTime + dt * 0.115) % 24; // ~3.5 minutes per full 24h cycle
        }
        // Keep slider UI gently in sync every ~0.25s
        if (Math.floor(this.t * 2) !== this._lastUiTick) {
            this._lastUiTick = Math.floor(this.t * 2);
            if (typeof syncSkyControlsUI === 'function') syncSkyControlsUI(true);
        }

        this.smoothMX += (this.mouseNX - this.smoothMX) * Math.min(1, 0.055 * k);
        this.smoothMY += (this.mouseNY - this.smoothMY) * Math.min(1, 0.055 * k);
        this.trainBoost *= Math.pow(0.96, k);
        this.windBoost *= Math.pow(0.95, k);

        this.updateDirector(dt);
        this.updateStreetActors(dt);
        this.updateWireBirds(dt);
        this.updateCritters(dt);

        // Distance-driven journey progression: landmarks & biomes FREEZE 100% when train stops!
        if (this.prevCamX === null) this.prevCamX = this.camX;
        const camDelta = Math.max(0, this.camX - this.prevCamX);
        this.prevCamX = this.camX;
        this.journeyT += (camDelta / 64) * this.journeySpeed;
        const total = JOURNEY_STOPS.length * JOURNEY_STOP_SEC;
        if (this.journeyT >= total) this.journeyT -= total;

        const idx = Math.floor(this.journeyT / JOURNEY_STOP_SEC);
        if (idx !== this.stopIndex) {
            this.stopIndex = idx;
            this.sceneKey = JOURNEY_STOPS[idx].key;
            try { localStorage.setItem('kanapop_world_scene', this.sceneKey); } catch (e) {}
            const st = JOURNEY_STOPS[idx];
            const newArch = (idx === 0 || idx === 6) ? 'brickDome' : ((idx === 1 || idx === 4) ? 'modernAtrium' : 'grandTimber');
            if (this.activeStation && this.episode === 'station' && (this.epPhase === 'approach' || this.epPhase === 'doors_open')) {
                this.activeStation.stopName = st.name;
                this.activeStation.stopJp = st.jp;
                this.activeStation.archStyle = newArch;
                this.stationFacadeCache = {};
                this.stationFacadeOrder = [];
                if (this.epPhase === 'doors_open') this.setCaption(`Đại ga ${st.jp} ${st.name} · Mở cửa đón & trả khách`);
                else this.setCaption(`Sắp vào đại ga ${st.jp} ${st.name}`);
            } else if (this.episode === 'cruise') {
                this.setCaption(`Đang lướt qua ${st.name} · ${this.getTrainSpec().short}`);
            }
            this.refreshLabel();
        }

        this.clouds.forEach(c => { c.rx -= (c.spd + this.windBoost * 0.0018) * dt; if (c.rx < -0.24) c.rx = 1.24; });
        this.particles.forEach(p => {
            p.rx += (p.vx - this.windBoost * 0.012 + Math.sin(this.t + p.phase) * 0.006) * dt * (p.near ? 1.5 : 1);
            p.ry += p.vy * dt * (p.near ? 1.45 : 1);
            if (p.rx < -0.04) p.rx = 1.03;
            if (p.ry > 1.02) { p.ry = -0.03; p.rx = Math.random(); }
        });
        this.birds.forEach(b => { b.rx -= b.spd * dt; if (b.rx < -0.1) b.rx = 1.1; });

        for (let i = this.smokePuffs.length - 1; i >= 0; i--) {
            const s = this.smokePuffs[i];
            s.wx += s.vx * dt;
            s.wy += s.vy * dt;
            s.vy *= Math.pow(0.75, dt * 3);
            s.r += s.grow * dt;
            s.life -= s.decay * dt;
            if (s.life <= 0) this.smokePuffs.splice(i, 1);
        }
        for (let i = this.weldSparks.length - 1; i >= 0; i--) {
            const sp = this.weldSparks[i];
            sp.wx += sp.vx * dt;
            sp.wy += sp.vy * dt;
            sp.vy += 120 * dt;
            sp.life -= dt;
            if (sp.life <= 0) this.weldSparks.splice(i, 1);
        }
        for (let i = this.pantSparks.length - 1; i >= 0; i--) {
            const s = this.pantSparks[i];
            s.x += s.vx; s.y += s.vy; s.vy += 0.06; s.life -= 0.075 * k;
            if (s.life <= 0) this.pantSparks.splice(i, 1);
        }

        const sample = sampleSkyAt(this.dayTime);
        if (sample.stars > 0.5 && Math.random() < 0.004 * k && this.shootingStars.length < 1) {
            this.shootingStars.push({ x: Math.random() * this.w * 0.55, y: 14 + Math.random() * 44, vx: 5.0, vy: 2.0, life: 1 });
        }
        if (sample.night > 0.45 && (this.stopIndex === 0 || this.stopIndex === 1 || this.stopIndex === 2 || this.stopIndex === 3 || this.stopIndex === 5)) {
            this.ambientFwTimer -= dt;
            if (this.ambientFwTimer <= 0) {
                this.ambientFwTimer = 12 + Math.random() * 8;
                if (this.fireworks.length < 18) {
                    this.spawnFirework(this.w * (0.16 + Math.random() * 0.68), this.h * (0.11 + Math.random() * 0.16), 16);
                    if (typeof RailAudioEngine !== 'undefined' && typeof RailAudioEngine.playFireworkPop === 'function') {
                        RailAudioEngine.playFireworkPop();
                    }
                }
            }
        }

        // Dynamic Weather evolution (auto / clear / rain / snow)
        const curStop = JOURNEY_STOPS[this.stopIndex];
        const isWinterStop = curStop && curStop.season === 'winter';
        let targetRain = 0, targetSnow = 0;
        if (this.weatherMode === 'rain') {
            targetRain = 1;
        } else if (this.weatherMode === 'snow') {
            targetSnow = 1;
        } else if (this.weatherMode === 'clear') {
            targetRain = 0; targetSnow = 0;
        } else {
            // Auto weather: gentle snow in winter, calm periodic rain showers elsewhere
            if (isWinterStop) {
                targetSnow = 0.85;
            } else {
                this.autoWeatherTimer -= dt;
                if (this.autoWeatherTimer <= 0) {
                    this.autoRainActive = !this.autoRainActive;
                    this.autoWeatherTimer = this.autoRainActive ? (32 + Math.random() * 20) : (70 + Math.random() * 40);
                }
                if (this.autoRainActive) targetRain = 0.82;
            }
        }
        this.rainAmount += (targetRain - this.rainAmount) * Math.min(1, dt * 0.45);
        this.snowAmount += (targetSnow - this.snowAmount) * Math.min(1, dt * 0.45);
        if (this.rainAmount > 0.02 && this.rainDrops) {
            const windX = -(0.28 + this.windBoost * 0.14 + this.trainVel * 0.0028);
            this.rainDrops.forEach(d => {
                d.rx += windX * d.spd * dt * 1.1;
                d.ry += d.spd * dt * 1.45;
                if (d.ry > 1.04) { d.ry = -0.05; d.rx = Math.random() * 1.25; }
                if (d.rx < -0.1) d.rx += 1.25;
            });
        }

        // Feed live state to procedural Web Audio Railway Soundscape
        if (typeof RailAudioEngine !== 'undefined') {
            const crossingRinging = Boolean(this.activeCrossing && this.activeCrossing.flashOn && Math.abs(this.activeCrossing.wx - this.camX - this.w * 0.5) < this.w * 0.72);
            RailAudioEngine.update(dt, {
                trainVel: this.trainVel,
                isSteam: this.getTrainSpec().key === 'steamSL',
                crossingRinging,
                rainAmount: this.rainAmount,
                inTunnel: this.isTrainInTunnel(),
                nightAmount: sample.night,
                isWinter: isWinterStop
            });
        }

        // Distant viaduct bi-directional passing train scheduler scaled by regional density
        const stopDensity = Math.max(0.45, (curStop && curStop.density) ? curStop.density : 0.6);
        this.passTimer -= dt;
        if (this.passTimer <= 0) {
            this.passTimer = (11 + Math.random() * 6) / stopDensity;
            this.triggerPassingTrain();
        }
        if (this.passTrain) {
            const ptDir = this.passTrain.dir || -1;
            const camRel = this.trainVel * 0.14;
            this.passTrain.x += (ptDir * this.passTrain.speed - camRel) * dt;
            if ((ptDir < 0 && this.passTrain.x < -340) || (ptDir > 0 && this.passTrain.x > this.w + 260)) {
                this.passTrain = null;
            }
        }

        for (let i = this.shootingStars.length - 1; i >= 0; i--) {
            const s = this.shootingStars[i];
            s.x += s.vx; s.y += s.vy; s.life -= 0.022 * k;
            if (s.life <= 0 || s.x > this.w + 50) this.shootingStars.splice(i, 1);
        }
        for (let i = this.fireworks.length - 1; i >= 0; i--) {
            const f = this.fireworks[i];
            f.px = f.x; f.py = f.y; f.x += f.vx; f.y += f.vy; f.vy += 0.026; f.vx *= 0.968; f.life -= 0.019 * k;
            if (f.life <= 0) this.fireworks.splice(i, 1);
        }
        for (let i = this.spiritLanterns.length - 1; i >= 0; i--) {
            const l = this.spiritLanterns[i];
            l.y += l.vy * k; l.x += Math.sin(this.t * 0.8 + l.phase) * 0.28; l.life -= 0.0055 * k;
            if (l.life <= 0 || l.y < -40) this.spiritLanterns.splice(i, 1);
        }
        if (this.snapAlpha > 0) this.snapAlpha = Math.max(0, this.snapAlpha - dt / 1.3);
        if (this.captionAlpha > 0.72) this.captionAlpha = Math.max(0.72, this.captionAlpha - dt * 0.08);
    },

    getState() {
        const n = JOURNEY_STOPS.length;
        const i = Math.min(n - 1, Math.floor(this.journeyT / JOURNEY_STOP_SEC));
        const u = this.journeyT - i * JOURNEY_STOP_SEC;
        const bs = JOURNEY_STOP_SEC - JOURNEY_BLEND_SEC;
        let blend = 0;
        if (u > bs) blend = kwSmooth((u - bs) / JOURNEY_BLEND_SEC);
        return { i, u, next: (i + 1) % n, uNext: u - JOURNEY_STOP_SEC, blend };
    },

    cells(camOff, cellW, fn) {
        const first = Math.floor(camOff / cellW) - 1;
        const last = Math.floor((camOff + this.w) / cellW) + 1;
        for (let i = first; i <= last; i++) fn(i, Math.round(i * cellW - camOff));
    },

    // Keep procedural bridges & vignettes out of active stations, crossings, and breakdown zones
    isWorldClearForProps(worldX, pad = 280) {
        if (this.activeStation && Math.abs(worldX - this.activeStation.wx) < pad + 120) return false;
        if (this.activeCrossing && Math.abs(worldX - this.activeCrossing.wx) < pad) return false;
        if (this.episode === 'breakdown' && Math.abs(worldX - this.trainWorldX) < pad + 100) return false;
        return true;
    },

    // ======================= HARMONIZED CHARACTER & NATURE SPRITES =======================
    pxPerson(ctx, x, base, opts = {}) {
        const rx = Math.round(x), by = Math.round(base);
        const sc = opts.kid ? 0.80 : 1.0;
        const phase = opts.phase || 0;
        const walk = opts.walk ? Math.round(Math.sin(phase) * 2.4 * sc) : 0;
        const bob = (opts.walk && Math.abs(walk) > 1) ? -1 : 0;
        const crouch = opts.crouch ? 3 : 0;
        const shirt = opts.shirt || '#3b82f6';
        const pants = opts.pants || '#334155';
        const hair = opts.hair || '#2b1e19';
        const hat = opts.hat || null; // 'cap' | 'hardhat' | 'conical' | 'master'

        const legH = Math.max(3, Math.round((opts.crouch ? 3 : 5) * sc));
        const torsoH = Math.max(4, Math.round(6 * sc));
        const torsoW = Math.max(5, Math.round(6 * sc));
        const headS = Math.max(4, Math.round(5 * sc));

        // Soft contact shadow
        ctx.fillStyle = 'rgba(12,18,32,0.26)';
        ctx.fillRect(rx - 4, by - 1, 9, 2);

        // Legs & shoes
        ctx.fillStyle = pants;
        ctx.fillRect(rx - 2 + walk, by - legH, 2, legH);
        ctx.fillRect(rx + 1 - walk, by - legH, 2, legH);
        ctx.fillStyle = '#0f172a';
        ctx.fillRect(rx - 3 + walk, by - 2, 3, 2);
        ctx.fillRect(rx + 1 - walk, by - 2, 3, 2);

        const ty = by - legH - torsoH + bob + crouch;
        // Backpack / randoseru
        if (opts.bag === 'randoseru') {
            ctx.fillStyle = shirt === '#e11d48' ? '#dc2626' : '#1d4ed8';
            ctx.fillRect(rx - 5, ty + 1, 3, 5);
        } else if (opts.bag === 'briefcase') {
            ctx.fillStyle = '#451a03';
            ctx.fillRect(rx + 3, ty + torsoH - 1, 4, 3);
        } else if (opts.bag === 'suitcase') {
            ctx.fillStyle = '#475569';
            ctx.fillRect(rx - 7, by - 6, 4, 6);
            ctx.fillStyle = '#94a3b8';
            ctx.fillRect(rx - 6, by - 9, 1, 3);
        }

        // Torso & optional neon high-vis vest
        ctx.fillStyle = shirt;
        ctx.fillRect(rx - Math.floor(torsoW / 2), ty, torsoW, torsoH);
        if (opts.highVis) {
            ctx.fillStyle = '#a3e635';
            ctx.fillRect(rx - Math.floor(torsoW / 2), ty, torsoW, torsoH - 1);
            ctx.fillStyle = '#fef9c3';
            ctx.fillRect(rx - Math.floor(torsoW / 2), ty + 2, torsoW, 1);
        }

        // Arms & tools
        ctx.fillStyle = '#fcd5b5';
        if (opts.wave) {
            ctx.fillRect(rx + 3, ty - 4, 2, 5);
            ctx.fillRect(rx - 4, ty + 1, 1, 4);
        } else if (opts.flag) {
            ctx.fillRect(rx + 3, ty - 2, 2, 3);
            ctx.fillStyle = '#16a34a';
            ctx.fillRect(rx + 5, ty - 6, 5, 4);
            ctx.fillStyle = '#f8fafc';
            ctx.fillRect(rx + 4, ty - 6, 1, 8);
        } else if (opts.weld) {
            ctx.fillRect(rx - 5, ty + 2, 3, 2);
            ctx.fillStyle = '#94a3b8';
            ctx.fillRect(rx - 7, ty + 1, 2, 2);
            if (Math.sin(this.t * 32) > -0.2) {
                this.pxDitherCircle(ctx, rx - 8, ty + 2, 7, '#7dd3fc', 0.55);
                ctx.fillStyle = '#ffffff';
                ctx.fillRect(rx - 9, ty + 1, 2, 2);
            }
        } else if (opts.wrench) {
            const wBob = Math.round(Math.sin(this.t * 12) * 1.5);
            ctx.fillRect(rx - 5, ty + 1 + wBob, 3, 2);
            ctx.fillStyle = '#cbd5e1';
            ctx.fillRect(rx - 7, ty + wBob, 3, 2);
        } else {
            ctx.fillRect(rx - 4, ty + 1, 1, 3);
            ctx.fillRect(rx + 3, ty + 1, 1, 3);
        }

        // Head
        const hy = ty - headS;
        ctx.fillStyle = '#fcd5b5';
        ctx.fillRect(rx - Math.floor(headS / 2), hy, headS, headS);
        ctx.fillStyle = '#1e1b26';
        ctx.fillRect(rx - 1, hy + 2, 1, 1);
        ctx.fillRect(rx + 1, hy + 2, 1, 1);

        // Hat / hair
        if (hat === 'hardhat') {
            ctx.fillStyle = '#facc15';
            ctx.fillRect(rx - 3, hy - 2, 7, 3);
            ctx.fillRect(rx - 4, hy, 9, 1);
        } else if (hat === 'master') {
            ctx.fillStyle = '#1e3a8a';
            ctx.fillRect(rx - 3, hy - 2, 7, 2);
            ctx.fillStyle = '#facc15';
            ctx.fillRect(rx - 2, hy - 1, 5, 1);
            ctx.fillStyle = '#0f172a';
            ctx.fillRect(rx - 3, hy, 8, 1);
        } else if (hat === 'conical') {
            ctx.fillStyle = '#e5c16c'; ctx.fillRect(rx - 5, hy, 11, 1);
            ctx.fillStyle = '#f2d98d'; ctx.fillRect(rx - 3, hy - 1, 7, 1);
            ctx.fillStyle = '#d4a64c'; ctx.fillRect(rx - 1, hy - 2, 3, 1);
        } else {
            ctx.fillStyle = hair;
            ctx.fillRect(rx - 3, hy - 1, 7, 2);
            ctx.fillRect(rx - 2, hy - 2, 5, 1);
        }

        // Emote bubbles
        if (opts.emote === 'radio') {
            const pulse = (this.t * 2.5) % 1;
            ctx.fillStyle = '#38bdf8';
            ctx.fillRect(rx + 4, hy - 4 - Math.round(pulse * 4), 2, 2);
            ctx.fillStyle = '#e0f2fe';
            ctx.fillRect(rx + 7, hy - 6 - Math.round(pulse * 4), 2, 2);
        } else if (opts.emote === 'ok') {
            ctx.fillStyle = '#16a34a';
            ctx.fillRect(rx - 3, hy - 10, 7, 6);
            ctx.fillStyle = '#f8fafc';
            ctx.fillRect(rx - 1, hy - 7, 2, 1);
            ctx.fillRect(rx, hy - 8, 2, 1);
            ctx.fillRect(rx + 1, hy - 9, 2, 1);
        } else if (opts.emote === 'whistle') {
            ctx.fillStyle = '#fde047';
            ctx.fillRect(rx - 2, hy - 9, 2, 4);
            ctx.fillRect(rx - 1, hy - 9, 4, 1);
        } else if (opts.emote === 'sweat') {
            ctx.fillStyle = '#ef4444';
            ctx.fillRect(rx, hy - 10, 2, 4);
            ctx.fillRect(rx, hy - 5, 2, 1);
            ctx.fillStyle = '#7dd3fc';
            ctx.fillRect(rx + 4, hy - 7, 2, 3);
        } else if (opts.emote === 'note') {
            const bob = Math.round(Math.sin(this.t * 6 + rx) * 2);
            ctx.fillStyle = '#f8fafc';
            ctx.fillRect(rx - 3, hy - 11 + bob, 7, 6);
            ctx.fillStyle = '#0ea5e9';
            ctx.fillRect(rx, hy - 10 + bob, 2, 4);
            ctx.fillRect(rx - 1, hy - 7 + bob, 2, 1);
            ctx.fillRect(rx + 1, hy - 10 + bob, 2, 1);
        } else if (opts.emote === 'heart') {
            const bob = Math.round(Math.sin(this.t * 5 + rx) * 2);
            ctx.fillStyle = '#f43f5e';
            ctx.fillRect(rx - 2, hy - 10 + bob, 2, 2);
            ctx.fillRect(rx + 1, hy - 10 + bob, 2, 2);
            ctx.fillRect(rx - 2, hy - 8 + bob, 5, 2);
            ctx.fillRect(rx - 1, hy - 6 + bob, 3, 1);
            ctx.fillRect(rx, hy - 5 + bob, 1, 1);
        }

        // Automatic pixel umbrella for outdoor characters during rain!
        if (!opts.indoor && !opts.crouch && hat !== 'hardhat' && hat !== 'master' && this.rainAmount > 0.35) {
            const umbPalette = ['#e0f2fe', '#ef4444', '#facc15', '#1e3a8a', '#f472b6'];
            const umbCol = umbPalette[Math.abs(Math.floor((shirt.charCodeAt(1) || 0) + (opts.kid ? 2 : 0))) % umbPalette.length];
            const uy = hy - 5;
            ctx.fillStyle = '#cbd5e1';
            ctx.fillRect(rx + 2, uy + 1, 1, hy - uy + 4);
            ctx.fillStyle = umbCol;
            ctx.fillRect(rx - 6, uy, 13, 2);
            ctx.fillRect(rx - 4, uy - 2, 9, 2);
            ctx.fillRect(rx - 2, uy - 3, 5, 1);
            ctx.fillStyle = 'rgba(255,255,255,0.55)';
            ctx.fillRect(rx - 3, uy - 2, 3, 1);
        }

        // Subtle winter breath puff in snow
        if (this.snowAmount > 0.35 && Math.sin(this.t * 1.4 + rx * 0.12) > 0.72) {
            ctx.fillStyle = 'rgba(240,248,255,0.72)';
            ctx.fillRect(rx + 3, hy + 2, 2, 2);
        }
    },

    pxKid(ctx, x, base, shirtC, hatC, runPhase = 0, waveArm = false, randoseru = false) {
        this.pxPerson(ctx, x, base, {
            kid: true, shirt: shirtC,
            hat: hatC === 'conical' ? 'conical' : null,
            hair: hatC === 'conical' ? '#2b1e19' : (hatC || '#2b1e19'),
            walk: runPhase !== 0, phase: runPhase, wave: waveArm,
            bag: randoseru ? 'randoseru' : 'none'
        });
    },

    pxBuffalo(ctx, x, base, dir = 1, grazePhase = 0, rider = false) {
        const rx = Math.round(x), by = Math.round(base);
        const d = dir >= 0 ? 1 : -1;
        const body = '#3b4252', hi = '#5a657a', shd = '#232933', horn = '#f8fafc';
        const nod = Math.round(Math.sin(grazePhase) * 2);
        const step = rider ? Math.round(Math.sin(grazePhase * 1.4) * 1.2) : 0;
        ctx.fillStyle = 'rgba(15,24,38,0.24)'; ctx.fillRect(rx - 13, by - 1, 26, 2);
        ctx.fillStyle = shd;
        ctx.fillRect(rx - 9 + step, by - 6, 3, 6);
        ctx.fillRect(rx + 5 - step, by - 6, 3, 6);
        ctx.fillStyle = body;
        ctx.fillRect(rx - 6 - step, by - 6, 3, 6);
        ctx.fillRect(rx + 8 + step, by - 6, 3, 6);
        ctx.fillStyle = body; ctx.fillRect(rx - 11, by - 14, 22, 9);
        ctx.fillStyle = hi; ctx.fillRect(rx - 10, by - 15, 20, 3);
        ctx.fillStyle = shd; ctx.fillRect(rx - 11, by - 7, 22, 2);
        const tx = rx - d * 12, sw = Math.round(Math.sin(grazePhase * 2.1));
        this.pxLine(ctx, tx + d, by - 12, tx - d * 2, by - 7 + sw, shd, 1);
        ctx.fillStyle = '#1e293b'; ctx.fillRect(tx - d * 2, by - 6 + sw, 2, 2);
        const hx = rx + d * 13, hy = by - 13 + (rider ? 0 : Math.max(0, nod + 1));
        ctx.fillStyle = body; ctx.fillRect(rx + d * 8, hy - 1, 7 * d, 6);
        ctx.fillStyle = body; ctx.fillRect(hx - 3, hy - 2, 8, 6);
        ctx.fillStyle = '#111827'; ctx.fillRect(hx + d * 3, hy + 1, 2, 2);
        ctx.fillStyle = '#ffffff'; ctx.fillRect(hx + d * 1, hy - 1, 1, 1);
        this.pxLine(ctx, hx - d * 1, hy - 2, hx - d * 6, hy - 6, horn, 1);
        this.pxLine(ctx, hx - d * 6, hy - 6, hx - d * 3, hy - 9, '#e2e8f0', 1);
        this.pxLine(ctx, hx + d * 1, hy - 2, hx - d * 2, hy - 8, horn, 1);
        if (rider) {
            this.pxPerson(ctx, rx, by - 12, { kid: true, shirt: '#f59e0b', hat: 'conical' });
        }
    },

    pxKite(ctx, handX, handY, kx, ky, color, tailC, phase = 0) {
        const bx = Math.round(kx + Math.sin(this.t * 1.9 + phase) * 4);
        const by = Math.round(ky + Math.cos(this.t * 2.4 + phase) * 3);
        this.pxLine(ctx, handX, handY, bx, by + 6, 'rgba(255,255,255,0.78)', 1);
        for (let dy = -7; dy <= 7; dy++) {
            const hw = Math.max(0, 7 - Math.abs(dy));
            ctx.fillStyle = dy < 0 ? color : tailC;
            ctx.fillRect(bx - hw, by + dy, hw + 1, 1);
            ctx.fillStyle = dy < 0 ? '#ffffff' : color;
            ctx.fillRect(bx + 1, by + dy, hw, 1);
        }
        ctx.fillStyle = '#78350f';
        ctx.fillRect(bx - 6, by, 13, 1);
        ctx.fillRect(bx, by - 6, 1, 13);
        for (let k = 1; k <= 8; k++) {
            const tx = bx - k * 2 + Math.round(Math.sin(this.t * 4.5 + phase + k * 0.7) * 2.2);
            const ty = by + 7 + k * 2;
            ctx.fillStyle = k % 2 === 0 ? tailC : '#ffffff';
            ctx.fillRect(tx, ty, 2, 2);
        }
    },

    tree(ctx, x, base, s, pal, sway = 0, forceLeaf = null) {
        const sea = pal.sea, lf = forceLeaf || sea.leaf;
        const rx = Math.round(x), by = Math.round(base), sx = Math.round(sway);
        const dLf = c => kwMix(c, pal.groundTint, pal.dark * 0.85);
        if (sea.snow && !forceLeaf) {
            ctx.fillStyle = sea.trunk;
            ctx.fillRect(rx - 2, by - Math.round(24 * s), Math.max(3, Math.round(4 * s)), Math.round(24 * s));
            this.pxLine(ctx, rx, by - 14 * s, rx - 12 * s, by - 28 * s, sea.trunk, 2);
            this.pxLine(ctx, rx, by - 17 * s, rx + 11 * s, by - 31 * s, sea.trunk, 2);
            this.pxLine(ctx, rx, by - 22 * s, rx, by - 38 * s, sea.trunk, 1);
            ctx.fillStyle = pal.snowLit;
            ctx.fillRect(rx - Math.round(13 * s), by - Math.round(29 * s), Math.round(8 * s), 2);
            ctx.fillRect(rx + Math.round(6 * s), by - Math.round(32 * s), Math.round(8 * s), 2);
            ctx.fillRect(rx - 3, by - Math.round(39 * s), 7, 2);
            return;
        }
        const tw = Math.max(3, Math.round(4.5 * s));
        ctx.fillStyle = kwMix(sea.trunk, pal.groundTint, pal.dark * 0.7);
        ctx.fillRect(rx - Math.floor(tw / 2), by - Math.round(20 * s), tw, Math.round(20 * s));
        this.pxLine(ctx, rx, by - 12 * s, rx - 10 * s, by - 22 * s, sea.trunk, Math.max(1, Math.round(2 * s)));
        this.pxLine(ctx, rx, by - 14 * s, rx + 10 * s, by - 22 * s, sea.trunk, Math.max(1, Math.round(2 * s)));
        const cs = [[-11, -24, 13, 9], [11, -23, 12, 9], [0, -32, 16, 11], [-6, -38, 10, 7], [7, -36, 9, 7]];
        const dx = pal.lightDx;
        cs.forEach(c => this.pxEllipse(ctx, rx + c[0] * s + sx, by + c[1] * s + 3, c[2] * s, c[3] * s, dLf(lf[0])));
        cs.forEach(c => this.pxEllipse(ctx, rx + c[0] * s + sx - dx * 1, by + c[1] * s + 1, c[2] * s * 0.94, c[3] * s * 0.9, dLf(lf[1])));
        cs.forEach(c => this.pxEllipse(ctx, rx + c[0] * s + sx + dx * 1, by + c[1] * s, c[2] * s * 0.84, c[3] * s * 0.8, dLf(lf[2])));
        cs.forEach(c => this.pxEllipse(ctx, rx + c[0] * s + sx + dx * 3, by + c[1] * s - 2, c[2] * s * 0.62, c[3] * s * 0.56, dLf(lf[3])));
        cs.forEach(c => this.pxEllipse(ctx, rx + c[0] * s + sx + dx * 4, by + c[1] * s - 4, c[2] * s * 0.34, c[3] * s * 0.28, dLf(lf[4])));
    },

    birch(ctx, x, base, s, sway = 0, pal = null) {
        const rx = Math.round(x), by = Math.round(base), sx = Math.round(sway);
        const dk = pal ? pal.dark * 0.78 : 0;
        const gt = pal ? pal.groundTint : '#000000';
        const dx = pal ? pal.lightDx : -1;
        const th = Math.round(28 * s);
        ctx.fillStyle = kwMix('#e8e6e0', gt, dk); ctx.fillRect(rx - 2, by - th, 4, th);
        ctx.fillStyle = kwMix('#c2c0b8', gt, dk); ctx.fillRect(dx < 0 ? rx + 1 : rx - 2, by - th, 1, th);
        for (let my = by - 5; my > by - th + 3; my -= 5) { ctx.fillStyle = '#3c3a35'; ctx.fillRect(rx - 2, my, 3, 1); }
        const cs = [[-7, -26, 9, 7], [7, -28, 9, 7], [0, -35, 11, 8]];
        cs.forEach(c => this.pxEllipse(ctx, rx + c[0] * s + sx, by + c[1] * s + 2, c[2] * s, c[3] * s, kwMix('#166534', gt, dk)));
        cs.forEach(c => this.pxEllipse(ctx, rx + c[0] * s + sx + dx, by + c[1] * s, c[2] * s * 0.88, c[3] * s * 0.82, kwMix('#22c55e', gt, dk)));
        cs.forEach(c => this.pxEllipse(ctx, rx + c[0] * s + sx + dx * 3, by + c[1] * s - 2, c[2] * s * 0.45, c[3] * s * 0.4, kwMix('#86efac', gt, dk)));
    },

    pine(ctx, x, base, s, pal) {
        const sea = pal.sea, rx = Math.round(x), by = Math.round(base);
        const PN = ['#0b3d24', '#166139', '#2b8a52'].map(c => kwMix(c, pal.groundTint, pal.dark * 0.72));
        ctx.fillStyle = '#4a3326';
        ctx.fillRect(rx - 2, by - Math.round(10 * s), Math.max(3, Math.round(4 * s)), Math.round(10 * s));
        for (let t = 0; t < 5; t++) {
            const tw = (24 - t * 4.0) * s, th = 12 * s;
            const ty = by - 6 * s - t * 8.5 * s;
            for (let r = 0; r < th; r++) {
                const half = Math.round((tw / 2) * (r / th));
                ctx.fillStyle = (r % 3 === 0) ? PN[0] : PN[1];
                ctx.fillRect(rx - half, Math.round(ty - th + r), half * 2 + 1, 1);
                if (sea.snow && r < th * 0.46) {
                    ctx.fillStyle = r < th * 0.25 ? pal.snowLit : pal.snowShd;
                    ctx.fillRect(rx - Math.max(0, half - 1), Math.round(ty - th + r), Math.max(1, half * 2 - 1), 1);
                } else {
                    const hiW = Math.max(1, Math.round(half * 0.65));
                    ctx.fillStyle = PN[2];
                    ctx.fillRect(pal.lightDx < 0 ? rx - half : rx + half - hiW + 1, Math.round(ty - th + r), hiW, 1);
                }
            }
        }
    },

    kuromatsu(ctx, x, base, s, pal) {
        const rx = Math.round(x), by = Math.round(base);
        const d = c => kwMix(c, pal.groundTint, pal.dark * 0.72);
        this.pxLine(ctx, rx, by, rx - 6 * s, by - 16 * s, '#473126', Math.max(3, Math.round(4 * s)));
        this.pxLine(ctx, rx - 6 * s, by - 16 * s, rx + 4 * s, by - 30 * s, '#473126', Math.max(2, Math.round(3 * s)));
        this.pxLine(ctx, rx - 2 * s, by - 22 * s, rx - 16 * s, by - 25 * s, '#473126', 2);
        this.pxLine(ctx, rx + 2 * s, by - 27 * s, rx + 18 * s, by - 29 * s, '#473126', 2);
        const pads = [[-16, -26, 13, 5], [17, -30, 14, 5], [4, -36, 15, 6], [-6, -21, 9, 4]];
        pads.forEach(p => {
            this.pxEllipse(ctx, rx + p[0] * s, by + p[1] * s + 2, p[2] * s, p[3] * s, d('#0b3b24'));
            this.pxEllipse(ctx, rx + p[0] * s, by + p[1] * s, p[2] * s * 0.9, p[3] * s * 0.85, d('#19693d'));
            this.pxEllipse(ctx, rx + p[0] * s - 2, by + p[1] * s - 1, p[2] * s * 0.52, p[3] * s * 0.5, d('#3aa362'));
        });
    },

    roof(ctx, cx, y, w, h, over, color, hi, snow, pal = null) {
        const snowTop = pal ? pal.snowLit : '#ffffff';
        for (let r = 0; r < h; r++) {
            const inset = Math.round((r / h) * (w / 2 - 3));
            const rw = Math.max(4, w + over * 2 - inset * 2);
            const rx = cx - Math.floor(rw / 2);
            ctx.fillStyle = r === h - 1 ? '#e8e4dc' : (r % 2 === 0 ? color : kwMix(color, '#000000', 0.14));
            ctx.fillRect(rx, y - r, rw, 1);
            if (snow && r > h * 0.35) {
                ctx.fillStyle = r > h * 0.7 ? snowTop : kwMix(snowTop, '#94a3b8', 0.25);
                ctx.fillRect(rx + 1, y - r, Math.max(1, rw - 2), 1);
            }
        }
        ctx.fillStyle = hi;
        ctx.fillRect(cx - Math.floor((w + over * 2) / 2), y, w + over * 2, 2);
    },

    stoneLantern(ctx, x, base, s, pal) {
        const rx = Math.round(x), by = Math.round(base);
        ctx.fillStyle = kwMix('#6f7782', pal.groundTint, pal.dark * 0.7);
        ctx.fillRect(rx - Math.round(4 * s), by - Math.round(3 * s), Math.round(8 * s), Math.round(3 * s));
        ctx.fillRect(rx - Math.round(2 * s), by - Math.round(14 * s), Math.round(4 * s), Math.round(11 * s));
        ctx.fillStyle = kwMix('#8d96a1', pal.groundTint, pal.dark * 0.6);
        ctx.fillRect(rx - Math.round(5 * s), by - Math.round(16 * s), Math.round(10 * s), Math.round(2 * s));
        ctx.fillRect(rx - Math.round(6 * s), by - Math.round(24 * s), Math.round(12 * s), Math.round(3 * s));
        ctx.fillRect(rx - Math.round(3 * s), by - Math.round(26 * s), Math.round(6 * s), Math.round(2 * s));
        if (pal.sea.snow) { ctx.fillStyle = pal.snowLit; ctx.fillRect(rx - Math.round(5 * s), by - Math.round(25 * s), Math.round(10 * s), 2); }
        this.drawGlow(ctx, rx, by - Math.round(19 * s), Math.round(11 * s), '#ffd36b', pal);
        ctx.fillStyle = pal.litStrength > 0.15 ? '#fff2b0' : '#d6cab0';
        ctx.fillRect(rx - Math.round(2 * s), by - Math.round(21 * s), Math.round(4 * s), Math.round(5 * s));
    },

    gassho(ctx, x, base, s, pal, glow = true) {
        const rx = Math.round(x), by = Math.round(base);
        const w = Math.round(68 * s), rh = Math.round(46 * s), wallH = Math.round(18 * s);
        const dk = pal.dark * 0.72;
        this.litBox(ctx, rx - Math.round(w * 0.41), by - 3, Math.round(w * 0.82), 3, kwMix('#6f7c8f', pal.groundTint, dk), pal);
        this.litBox(ctx, rx - Math.round(w * 0.39), by - wallH - 2, Math.round(w * 0.78), wallH, '#4a2e20', pal);
        for (let px = -0.32; px <= 0.32; px += 0.16) {
            ctx.fillStyle = '#291811';
            ctx.fillRect(rx + Math.round(w * px), by - wallH - 2, 2, wallH);
        }
        for (let r = 0; r < rh; r++) {
            const half = Math.round((w / 2) * (1 - r / rh));
            const y = by - wallH - 2 - r;
            ctx.fillStyle = (r % 4 < 2) ? kwMix('#8f6b32', pal.groundTint, dk) : kwMix('#6e5023', pal.groundTint, dk);
            ctx.fillRect(rx - half, y, half * 2 + 1, 1);
            if (pal.sea.snow) {
                const edgeW = Math.max(3, Math.round(6 * s));
                ctx.fillStyle = r % 6 === 0 ? pal.snowShd : pal.snowLit;
                ctx.fillRect(rx - half, y, Math.min(half, edgeW), 1);
                ctx.fillRect(rx + half - Math.min(half, edgeW) + 1, y, Math.min(half, edgeW), 1);
                if (r > rh * 0.72) { ctx.fillStyle = pal.snowLit; ctx.fillRect(rx - half, y, half * 2 + 1, 1); }
            }
        }
        const gw = Math.round(w * 0.34), gh = Math.round(rh * 0.74);
        for (let r = 0; r < gh; r++) {
            const half = Math.round(gw * (1 - r / gh));
            ctx.fillStyle = '#472c1e';
            ctx.fillRect(rx - half, by - wallH - 2 - r, half * 2 + 1, 1);
        }
        [0.25, 0.52, 0.76].forEach(frac => {
            const bHalf = Math.round(gw * (1 - frac));
            ctx.fillStyle = '#291811';
            ctx.fillRect(rx - bHalf, by - wallH - 2 - Math.round(gh * frac), bHalf * 2 + 1, 2);
        });
        const ex = rx + Math.round(w * 0.24);
        ctx.fillStyle = '#4f3222'; ctx.fillRect(ex - 6, by - 12, 12, 10);
        ctx.fillStyle = pal.snowLit; ctx.fillRect(ex - 8, by - 14, 16, 3);
        const litWin = glow && pal.litStrength > 0.15;
        if (litWin) this.drawGlow(ctx, rx, by - wallH - Math.round(6 * s), Math.round(24 * s), '#ffcf61', pal);
        [-0.24, -0.06, 0.12].forEach(ox => {
            const wx = rx + Math.round(w * ox), wy = by - Math.round(wallH * 0.72) - 2;
            ctx.fillStyle = litWin ? '#ffe9a6' : '#c7c2b8'; ctx.fillRect(wx, wy, Math.round(8 * s), Math.round(7 * s));
            ctx.fillStyle = '#472c1e'; ctx.fillRect(wx + Math.round(4 * s), wy, 1, Math.round(7 * s));
            ctx.fillRect(wx, wy + Math.round(3.5 * s), Math.round(8 * s), 1);
        });
        const w2 = Math.round(11 * s);
        ctx.fillStyle = litWin ? '#ffd978' : '#b8b3a8'; ctx.fillRect(rx - Math.floor(w2 / 2), by - wallH - Math.round(11 * s), w2, Math.round(7 * s));
        ctx.fillStyle = '#472c1e'; ctx.fillRect(rx, by - wallH - Math.round(11 * s), 1, Math.round(7 * s));
        ctx.fillStyle = litWin ? '#ffecad' : '#9c968d'; ctx.fillRect(rx - 3, by - wallH - Math.round(21 * s), 6, Math.round(5 * s));
    },

    machiya(ctx, x, base, s, pal, seed = 0) {
        const rx = Math.round(x), by = Math.round(base);
        const w = Math.round(48 * s), h = Math.round(34 * s);
        this.litBox(ctx, rx, by - 3, w, 3, '#645f5b', pal);
        this.litBox(ctx, rx, by - h, w, h - 3, '#3b251b', pal);
        ctx.fillStyle = '#523426'; ctx.fillRect(rx + 2, by - h + 2, w - 4, Math.round(h * 0.44));
        for (let sx = rx + 3; sx < rx + w - 3; sx += 3) {
            ctx.fillStyle = '#1f120d';
            ctx.fillRect(sx, by - Math.round(h * 0.5), 1, Math.round(h * 0.46));
        }
        if (pal.litStrength > 0.15) {
            ctx.fillStyle = `rgba(255, 200, 100, ${(0.12 + pal.litStrength * 0.34).toFixed(2)})`;
            ctx.fillRect(rx + 5, by - Math.round(h * 0.44), Math.round(w * 0.45), Math.round(h * 0.34));
        }
        const norenC = (seed % 2 === 0) ? '#2b4370' : '#a82834';
        ctx.fillStyle = norenC;
        const nw = Math.round(w * 0.34);
        ctx.fillRect(rx + Math.round(w * 0.56), by - Math.round(h * 0.48), nw, Math.round(h * 0.24));
        ctx.fillStyle = '#1f120d';
        ctx.fillRect(rx + Math.round(w * 0.56) + Math.floor(nw / 3), by - Math.round(h * 0.4), 1, Math.round(h * 0.16));
        ctx.fillRect(rx + Math.round(w * 0.56) + Math.floor(nw * 2 / 3), by - Math.round(h * 0.4), 1, Math.round(h * 0.16));
        [0.14, 0.6].forEach(ox => {
            const wx = rx + Math.round(w * ox), wy = by - Math.round(h * 0.86);
            const ww = Math.round(12 * s), wh = Math.round(8 * s);
            ctx.fillStyle = pal.litStrength > 0.2 ? '#ffe294' : '#ded4be';
            ctx.fillRect(wx, wy, ww, wh);
            ctx.fillStyle = '#3b2419';
            ctx.fillRect(wx + Math.floor(ww / 2), wy, 1, wh);
            ctx.fillRect(wx, wy + Math.floor(wh / 2), ww, 1);
        });
        ctx.fillStyle = '#2d3340'; ctx.fillRect(rx - 4, by - Math.round(h * 0.54), w + 8, 4);
        ctx.fillStyle = '#5c667d'; ctx.fillRect(rx - 4, by - Math.round(h * 0.54), w + 8, 1);
        this.roof(ctx, rx + Math.round(w / 2), by - h + 2, w, Math.round(12 * s), 5, pal.roof, pal.roofHi, pal.sea.snow, pal);
        const lx = rx + w - 4, ly = by - Math.round(h * 0.42);
        this.drawGlow(ctx, lx, ly + 3, 11, '#ffc957', pal);
        ctx.fillStyle = seed % 2 ? '#e63b2c' : '#ff9a3d';
        ctx.fillRect(lx - 3, ly, 6, 8);
        ctx.fillStyle = '#fff3b8';
        ctx.fillRect(lx - 2, ly + 2, 4, 4);
        ctx.fillStyle = '#1f120d';
        ctx.fillRect(lx - 3, ly - 1, 6, 1);
        ctx.fillRect(lx - 3, ly + 8, 6, 1);
    },

    // Crisp 8x6 sitting pixel cat with gently animated tail & glowing night eyes
    pxCat(ctx, x, base, variant = 'calico', pal = null) {
        const rx = Math.round(x), by = Math.round(base);
        const body = variant === 'orange' ? '#f59e0b' : (variant === 'tuxedo' ? '#1e293b' : '#f8fafc');
        const patch = variant === 'orange' ? '#b45309' : (variant === 'tuxedo' ? '#f8fafc' : '#ea580c');
        const earC = variant === 'tuxedo' ? '#0f172a' : (variant === 'orange' ? '#d97706' : '#1e293b');
        const sway = Math.round(Math.sin(this.t * 3.2 + rx * 0.1));
        // Swaying tail
        ctx.fillStyle = earC;
        ctx.fillRect(rx + 3, by - 2, 2, 1);
        ctx.fillRect(rx + 4 + sway, by - 5, 1, 3);
        // Body & patches
        ctx.fillStyle = body;
        ctx.fillRect(rx - 2, by - 4, 5, 4);
        ctx.fillStyle = patch;
        ctx.fillRect(rx, by - 3, 2, 2);
        // Head & pointed ears
        ctx.fillStyle = body;
        ctx.fillRect(rx - 3, by - 7, 5, 3);
        ctx.fillStyle = earC;
        ctx.fillRect(rx - 3, by - 8, 1, 1);
        ctx.fillRect(rx + 1, by - 8, 1, 1);
        // Eyes (glow warm gold at night!)
        ctx.fillStyle = (pal && pal.litStrength > 0.25) ? '#fde047' : '#0f172a';
        ctx.fillRect(rx - 2, by - 6, 1, 1);
        ctx.fillRect(rx, by - 6, 1, 1);
    },

    apartment(ctx, x, base, bw, bh, wall, pal, seed, hasShop = false, si = 0) {
        const rx = Math.round(x), by = Math.round(base);
        const wCol = kwMix(wall, pal.groundTint, pal.dark * 0.65);
        this.litBox(ctx, rx, by - bh, bw, bh, wCol, pal);
        ctx.fillStyle = kwMix(wCol, '#000000', 0.34); ctx.fillRect(rx - 1, by - bh - 3, bw + 2, 3);
        if (kwHash(seed + 4.2) > 0.35) {
            this.litBox(ctx, rx + 6, by - bh - 9, 10, 6, kwMix('#707e8c', pal.groundTint, pal.dark * 0.6), pal);
        }
        const sunnyDry = this.rainAmount < 0.25 && pal.night < 0.35 && !pal.sea.snow;
        const startBottom = hasShop ? by - 18 : by - 8;
        for (let wy = by - bh + 7, row = 0; wy < startBottom; wy += 12, row++) {
            ctx.fillStyle = kwMix(wCol, '#000000', 0.26); ctx.fillRect(rx + 2, wy + 7, bw - 4, 2);
            for (let wx = rx + 5, col = 0; wx < rx + bw - 8; wx += 11, col++) {
                const hVal = kwHash(seed + row * 7 + col * 3);
                ctx.fillStyle = this.winColor(pal, hVal);
                ctx.fillRect(wx, wy, 7, 6);
                if (pal.litStrength <= 0.15 && hVal > 0.42) { ctx.fillStyle = '#ffffff'; ctx.fillRect(wx, wy, 7, 1); }
            }
            // Weather-reactive balcony laundry & futons (only in calm dry daytime!)
            if (sunnyDry && bw >= 34 && kwHash(seed + row * 11 + 1.3) > 0.55) {
                const sway = Math.round(Math.sin(this.t * 3 + seed + row));
                if (kwHash(seed + row * 5.7) > 0.55) {
                    // Draped white Japanese futon airing on balcony rail
                    ctx.fillStyle = '#f8fafc';
                    ctx.fillRect(rx + 8, wy + 3, 9, 5);
                    ctx.fillStyle = '#e2e8f0';
                    ctx.fillRect(rx + 8, wy + 6, 9, 2);
                    ctx.fillStyle = '#fca5a5';
                    ctx.fillRect(rx + 9, wy + 4, 7, 1);
                } else {
                    // 3 pastel swaying shirts
                    const lCols = ['#bae6fd', '#fbcfe8', '#fef08a', '#f8fafc'];
                    for (let k = 0; k < 3; k++) {
                        ctx.fillStyle = lCols[(Math.abs(Math.floor(seed)) + row + k) % lCols.length];
                        ctx.fillRect(rx + 7 + k * 7 + (k % 2 === 0 ? sway : 0), wy + 1, 4, 5);
                    }
                }
            }
            if (row % 2 === 0 && bw > 34) {
                ctx.fillStyle = kwMix('#e2e8f0', pal.groundTint, pal.dark * 0.65);
                ctx.fillRect(rx + bw - 10, wy + 3, 4, 3);
            }
        }
        // Vertical glowing Japanese neon / kanji signboard for Tokyo & Osaka urban skyline (cached sprite!)
        if ((si === 0 || si === 1) && bh >= 36 && kwHash(seed + 19.3) > 0.52) {
            const sgIdx = Math.abs(Math.floor(seed * 3)) % 5;
            const glows = ['#ff5555', '#38bdf8', '#f59e0b', '#e879f9', '#f43f5e'];
            const lens = [4, 2, 2, 3, 1];
            const onRight = kwHash(seed + 7.1) > 0.45;
            const sx = onRight ? rx + bw - 1 : rx - 9;
            const sy = by - bh + 5;
            const sh = Math.min(bh - 14, lens[sgIdx] * 7 + 4);
            const lit = pal.litStrength > 0.14;
            if (lit) this.drawGlow(ctx, sx + 4, sy + Math.round(sh / 2), 14, glows[sgIdx], pal);
            const sp = this.getNeonSignSprite(sgIdx, lit);
            ctx.drawImage(sp, 0, 0, 9, sh, sx, sy, 9, sh);
        }
        if (hasShop) {
            const awningC = ['#2563eb', '#e11d48', '#15803d', '#d97706'][Math.abs(Math.floor(seed)) % 4];
            this.litBox(ctx, rx + 2, by - 16, bw - 4, 16, kwMix('#f5f0e6', pal.groundTint, pal.dark * 0.45), pal);
            for (let ax = rx; ax < rx + bw; ax += 4) {
                ctx.fillStyle = (((ax - rx) / 4) % 2 === 0) ? awningC : '#f1f5f9';
                ctx.fillRect(ax, by - 19, Math.min(4, rx + bw - ax), 4);
            }
            ctx.fillStyle = pal.litStrength > 0.15 ? '#ffe8a8' : '#bae6fd';
            ctx.fillRect(rx + 5, by - 12, Math.max(10, bw - 20), 9);
            this.drawGlow(ctx, rx + Math.round(bw * 0.35), by - 8, 12, '#ffdfa0', pal);
            ctx.fillStyle = '#ef4444'; ctx.fillRect(rx + bw - 11, by - 12, 6, 11);
            ctx.fillStyle = '#e0f2fe'; ctx.fillRect(rx + bw - 10, by - 11, 4, 4);
            ctx.fillStyle = '#ffffff'; ctx.fillRect(rx + bw - 10, by - 6, 4, 2);
        }
    },

    house(ctx, x, base, s, wall, roofC, pal, seed = 0) {
        const rx = Math.round(x), by = Math.round(base);
        const w = Math.round(36 * s), h = Math.round(21 * s);
        const wCol = kwMix(wall, pal.groundTint, pal.dark * 0.65);
        const rCol = kwMix(roofC, pal.groundTint, pal.dark * 0.7);
        this.litBox(ctx, rx - 1, by - 2, w + 2, 2, '#6c6e75', pal);
        this.litBox(ctx, rx, by - h, w, h - 2, wCol, pal);
        this.roof(ctx, rx + Math.round(w / 2), by - h, w + 2, Math.round(13 * s), 4, rCol, kwMix(rCol, '#ffffff', 0.22), pal.sea.snow, pal);
        [0.14, 0.62].forEach((ox, idx) => {
            const wx = rx + Math.round(w * ox), wy = by - Math.round(h * 0.72);
            ctx.fillStyle = this.winColor(pal, idx === 0 ? 0.78 : 0.48);
            ctx.fillRect(wx, wy, 7, 7);
            ctx.fillStyle = '#5a4a3f';
            ctx.fillRect(wx + 3, wy, 1, 7); ctx.fillRect(wx, wy + 3, 7, 1);
        });
        ctx.fillStyle = '#5e4332'; ctx.fillRect(rx + Math.round(w / 2) - 3, by - 11, 6, 9);
        if (seed && kwHash(seed + 13.7) > 0.72 && this.rainAmount < 0.3) {
            const cats = ['calico', 'orange', 'tuxedo'];
            this.pxCat(ctx, rx + Math.round(w * 0.72), by - h - Math.round(11 * s), cats[Math.abs(Math.floor(seed)) % 3], pal);
        }
    },

    pole(ctx, x, base, topY, pal) {
        const rx = Math.round(x);
        ctx.fillStyle = pal.ink;
        ctx.fillRect(rx, topY, 3, base - topY);
        ctx.fillStyle = kwMix(pal.ink, '#ffffff', 0.22);
        ctx.fillRect(rx, topY, 1, base - topY);
        ctx.fillStyle = pal.ink;
        ctx.fillRect(rx - 12, topY + 5, 27, 2);
        ctx.fillRect(rx - 9, topY + 13, 21, 2);
        ctx.fillStyle = '#e2e8f0';
        [-11, -5, 7, 13].forEach(dx => ctx.fillRect(rx + dx, topY + 3, 2, 2));
        ctx.fillStyle = '#475569';
        ctx.fillRect(rx + 4, topY + 20, 6, 9);
        ctx.fillStyle = '#94a3b8';
        ctx.fillRect(rx + 4, topY + 20, 2, 9);
    },

    cloud(ctx, cx, cy, cw, ch, pal) {
        const x = Math.round(cx), y = Math.round(cy), c = pal.cloud;
        const puffs = [[-0.36, 0.16, 0.22, 0.54], [-0.14, -0.24, 0.26, 0.80], [0.12, -0.14, 0.28, 0.76], [0.34, 0.12, 0.22, 0.58], [0.02, 0.22, 0.42, 0.40]];
        puffs.forEach(f => this.pxEllipse(ctx, x + f[0] * cw, y + f[1] * ch + 4, f[2] * cw, f[3] * ch, c[3]));
        puffs.forEach(f => this.pxEllipse(ctx, x + f[0] * cw, y + f[1] * ch + 2, f[2] * cw * 0.96, f[3] * ch * 0.94, c[2]));
        puffs.forEach(f => this.pxEllipse(ctx, x + f[0] * cw - 1, y + f[1] * ch, f[2] * cw * 0.92, f[3] * ch * 0.85, c[1]));
        puffs.forEach(f => this.pxEllipse(ctx, x + f[0] * cw - 2, y + f[1] * ch - 3, f[2] * cw * 0.65, f[3] * ch * 0.48, c[0]));
    },

    ryobuTorii(ctx, cx, base, sc, pal) {
        const x = Math.round(cx), by = Math.round(base);
        const pw = Math.max(4, Math.round(7 * sc)), ph = Math.round(70 * sc), span = Math.round(54 * sc);
        const drawCol = (px, wCol, hCol) => {
            ctx.fillStyle = pal.torii; ctx.fillRect(px, by - hCol, wCol, hCol);
            ctx.fillStyle = pal.toriiShd; ctx.fillRect(px + Math.floor(wCol * 0.62), by - hCol, Math.ceil(wCol * 0.38), hCol);
            ctx.fillStyle = '#252230'; ctx.fillRect(px - 1, by - Math.round(6 * sc), wCol + 2, Math.round(6 * sc));
        };
        drawCol(x - span, pw, ph);
        drawCol(x + span - pw, pw, ph);
        const legOff = Math.round(13 * sc), legH = Math.round(42 * sc), legW = Math.max(3, Math.round(4 * sc));
        drawCol(x - span - legOff, legW, legH);
        drawCol(x - span + pw + Math.round(5 * sc), legW, legH);
        drawCol(x + span - pw - legOff + Math.round(4 * sc), legW, legH);
        drawCol(x + span + Math.round(6 * sc), legW, legH);
        ctx.fillStyle = pal.torii;
        ctx.fillRect(x - span - legOff - 2, by - Math.round(35 * sc), legOff + pw + Math.round(14 * sc), 3);
        ctx.fillRect(x - span - legOff - 2, by - Math.round(22 * sc), legOff + pw + Math.round(14 * sc), 3);
        ctx.fillRect(x + span - pw - legOff + 2, by - Math.round(35 * sc), legOff + pw + Math.round(14 * sc), 3);
        ctx.fillRect(x + span - pw - legOff + 2, by - Math.round(22 * sc), legOff + pw + Math.round(14 * sc), 3);
        ctx.fillStyle = pal.torii; ctx.fillRect(x - span - Math.round(8 * sc), by - Math.round(48 * sc), span * 2 + Math.round(16 * sc), Math.max(3, Math.round(5 * sc)));
        ctx.fillStyle = pal.toriiShd; ctx.fillRect(x - span - Math.round(8 * sc), by - Math.round(43 * sc), span * 2 + Math.round(16 * sc), 2);
        ctx.fillStyle = pal.gold; ctx.fillRect(x - Math.round(6 * sc), by - Math.round(65 * sc), Math.round(12 * sc), Math.round(17 * sc));
        ctx.fillStyle = '#1b1d26'; ctx.fillRect(x - Math.round(4 * sc), by - Math.round(63 * sc), Math.round(8 * sc), Math.round(13 * sc));
        ctx.fillStyle = pal.gold; ctx.fillRect(x - 1, by - Math.round(61 * sc), 2, Math.round(9 * sc));
        ctx.fillStyle = pal.torii;
        ctx.fillRect(x - span - Math.round(14 * sc), by - ph - 2, span * 2 + Math.round(28 * sc), Math.max(3, Math.round(5 * sc)));
        ctx.fillRect(x - span - Math.round(19 * sc), by - ph - Math.round(6 * sc), Math.round(11 * sc), Math.round(4 * sc));
        ctx.fillRect(x + span + Math.round(8 * sc), by - ph - Math.round(6 * sc), Math.round(11 * sc), Math.round(4 * sc));
        ctx.fillStyle = '#252633';
        ctx.fillRect(x - span - Math.round(17 * sc), by - ph - Math.round(10 * sc), span * 2 + Math.round(34 * sc), Math.round(5 * sc));
        ctx.fillRect(x - span - Math.round(21 * sc), by - ph - Math.round(12 * sc), Math.round(9 * sc), Math.round(3 * sc));
        ctx.fillRect(x + span + Math.round(12 * sc), by - ph - Math.round(12 * sc), Math.round(9 * sc), Math.round(3 * sc));
        ctx.fillStyle = pal.gold;
        ctx.fillRect(x - span - Math.round(19 * sc), by - ph - Math.round(12 * sc), 2, 2);
        ctx.fillRect(x + span + Math.round(17 * sc), by - ph - Math.round(12 * sc), 2, 2);
    },

    pagoda(ctx, x, base, s, pal, snow = false, withPodium = true) {
        const cx = Math.round(x), by = Math.round(base);
        // Grounded stone podium (ishigaki base) so pagoda NEVER floats
        if (withPodium) {
            const pw = Math.round(58 * s);
            this.litBox(ctx, cx - Math.floor(pw / 2), by - Math.round(7 * s), pw, Math.round(9 * s), '#7a7773', pal);
            ctx.fillStyle = kwMix('#4a4642', pal.groundTint, pal.dark * 0.6);
            ctx.fillRect(cx - Math.floor(pw / 2) - 2, by - Math.round(7 * s), pw + 4, 2);
        }
        const y0 = withPodium ? by - Math.round(7 * s) : by;
        // Tall golden sōrin spire
        ctx.fillStyle = this.shadeFace(pal.gold, pal, pal.lightDx);
        ctx.fillRect(cx - 1, y0 - Math.round(138 * s), 2, Math.round(36 * s));
        for (let r = 0; r < 6; r++) ctx.fillRect(cx - Math.round(4 * s), y0 - Math.round((132 - r * 4.5) * s), Math.round(8 * s), 1);
        for (let f = 0; f < 5; f++) {
            const fw = Math.round((56 - f * 7.0) * s);
            const fx = cx - Math.floor(fw / 2);
            const fy = y0 - Math.round((f + 1) * 20 * s);
            const fh = Math.round(16 * s);
            // Lit/shadow split timber core wall
            this.litBox(ctx, fx + 4, fy + 4, fw - 8, fh, pal.wood, pal);
            // Vermilion columns & balcony rail
            ctx.fillStyle = this.shadeFace(pal.torii, pal, -1);
            ctx.fillRect(fx + 4, fy + 4, 2, fh);
            ctx.fillStyle = this.shadeFace(pal.torii, pal, 1);
            ctx.fillRect(fx + fw - 6, fy + 4, 2, fh);
            ctx.fillStyle = pal.torii;
            ctx.fillRect(fx + Math.floor(fw / 2) - 1, fy + 4, 2, fh);
            ctx.fillRect(fx + 1, fy + Math.round(13 * s), fw - 2, 2);
            ctx.fillStyle = pal.toriiShd;
            ctx.fillRect(fx + 2, fy + Math.round(15 * s), fw - 4, 1);
            // Unified window light glow (no daytime halo)
            if (pal.litStrength > 0.15) {
                this.drawGlow(ctx, cx, fy + Math.round(9 * s), Math.round(11 * s), '#ffd36b', pal);
                ctx.fillStyle = '#ffe39a';
                ctx.fillRect(fx + Math.round(fw * 0.24), fy + 6, Math.round(6 * s), Math.round(6 * s));
                ctx.fillRect(fx + Math.round(fw * 0.62), fy + 6, Math.round(6 * s), Math.round(6 * s));
            }
            // Curved eaves roof with underside shadow band & crisp gold trim
            const rW = fw + 18, rX = fx - 9;
            ctx.fillStyle = '#191d2b'; ctx.fillRect(rX + 1, fy + 5, rW - 2, 2); // crisp underside shadow line!
            this.litBox(ctx, rX, fy + 1, rW, 4, pal.roof, pal);
            ctx.fillStyle = this.shadeFace(pal.roof, pal, -1); ctx.fillRect(fx - 13, fy - 2, 6, 4);
            ctx.fillStyle = this.shadeFace(pal.roof, pal, 1); ctx.fillRect(fx + fw + 7, fy - 2, 6, 4);
            ctx.fillStyle = pal.gold; ctx.fillRect(rX + 1, fy + 4, rW - 2, 1);
            if (snow) { ctx.fillStyle = pal.snowLit; ctx.fillRect(fx - 12, fy - 3, fw + 24, 2); }
        }
    },

    // Deterministic civil world grid helpers: bridges & hillside tunnels NEVER pop in/out!
    isBridgeWorldX(wx, pad = 0) {
        const mod = ((wx % this.WORLD_CELL) + this.WORLD_CELL) % this.WORLD_CELL;
        return mod >= (180 - pad) && mod <= (460 + pad);
    },

    isTunnelWorldX(wx, pad = 0) {
        const ri = Math.floor(wx / this.WORLD_CELL);
        if (Math.abs(ri) % 2 !== 1) return false;
        const mod = ((wx % this.WORLD_CELL) + this.WORLD_CELL) % this.WORLD_CELL;
        return mod >= (1480 - pad) && mod <= (1800 + pad);
    },

    isTrainInTunnel() {
        return this.isTunnelWorldX(this.trainWorldX, 24);
    },

    findSafeWorldSlot(minWX, halfSpan) {
        const safeMin = Math.max(minWX, this.camX + this.w + halfSpan + 120);
        let ri = Math.floor(safeMin / this.WORLD_CELL);
        for (let guard = 0; guard < 16; guard++, ri++) {
            const corridors = (Math.abs(ri) % 2 === 0)
                ? [[520, 2520]]
                : [[520, 1400], [1880, 2520]];
            for (const [cLo, cHi] of corridors) {
                const lo = ri * this.WORLD_CELL + cLo + halfSpan;
                const hi = ri * this.WORLD_CELL + cHi - halfSpan;
                if (lo > hi) continue;
                const cand = Math.max(lo, safeMin);
                if (cand <= hi) return Math.round(cand);
            }
        }
        return Math.round(safeMin + 520);
    },

    getNeonSignSprite(sgIdx, lit) {
        const key = `${sgIdx}_${lit ? 1 : 0}`;
        if (this.neonSignCache[key]) return this.neonSignCache[key];
        const signs = [
            { txt: 'ラーメン', bg: '#7f1d1d', fg: '#fde047', glow: '#ff5555' },
            { txt: 'すし', bg: '#0c4a6e', fg: '#7dd3fc', glow: '#38bdf8' },
            { txt: '喫茶', bg: '#451a03', fg: '#fed7aa', glow: '#f59e0b' },
            { txt: 'ホテル', bg: '#4c1d95', fg: '#f5d0fe', glow: '#e879f9' },
            { txt: '酒', bg: '#831843', fg: '#fbcfe8', glow: '#f43f5e' }
        ];
        const sg = signs[sgIdx % signs.length];
        const sh = sg.txt.length * 7 + 4;
        const off = document.createElement('canvas');
        off.width = 9; off.height = Math.max(12, sh);
        const oc = off.getContext('2d');
        if (oc) {
            oc.imageSmoothingEnabled = false;
            oc.fillStyle = lit ? sg.bg : kwMix(sg.bg, '#1e293b', 0.4);
            oc.fillRect(0, 0, 9, sh);
            oc.fillStyle = lit ? sg.glow : kwMix(sg.fg, '#94a3b8', 0.35);
            oc.fillRect(0, 0, 1, sh);
            oc.font = 'bold 6px "Noto Sans JP", sans-serif';
            oc.textAlign = 'center';
            oc.fillStyle = lit ? sg.fg : '#f1f5f9';
            for (let ci = 0; ci < sg.txt.length; ci++) {
                const gy = 7 + ci * 7;
                if (gy > sh - 1) break;
                oc.fillText(sg.txt[ci], 5, gy);
            }
        }
        this.neonSignCache[key] = off;
        return off;
    },

    hillBand(ctx, camOff, baseY, amp, freq, phase, color, topColor, foliage, step = 2, pal = null, fillToY = null) {
        const w = this.w;
        const botY = fillToY !== null ? fillToY : (this.lay ? this.lay.nearBase + 4 : baseY + 40);
        const litC = pal ? this.shadeFace(color, pal, pal.lightDx) : kwMix(color, '#ffffff', 0.12);
        const shdC = pal ? this.shadeFace(color, pal, -pal.lightDx) : kwMix(color, '#161b33', 0.26);
        const ldx = pal ? pal.lightDx : -1;
        // 4 clean quantized tones batched into 4 GPU draw calls (ZERO vertical barcode striping!)
        const tones = [0, 0.33, 0.67, 1].map(t => kwMix(shdC, litC, t));
        const buckets = [[], [], [], []];
        const topLit = [], topShd = [];
        const folMap = foliage ? new Map() : null;
        for (let x = 0; x < w; x += step) {
            const wx = x + camOff;
            const y = Math.round(baseY - (amp * (0.55 + 0.3 * Math.sin(wx * freq + phase) + 0.15 * Math.sin(wx * freq * 2.7 + phase * 1.7))));
            const h = Math.max(0, botY - y);
            const slope = -Math.cos(wx * freq + phase) * ldx;
            const mixT = kwClamp((slope + 0.25) / 0.50, 0, 1);
            const tIdx = Math.min(3, Math.round(mixT * 3));
            if (h > 0) buckets[tIdx].push(x, y, h);
            if (foliage && ((x >> 2) & 1) === 0) {
                const fBase = foliage[(x >> 3) % foliage.length];
                const fCol = pal ? this.shadeFace(fBase, pal, tIdx >= 2 ? pal.lightDx : -pal.lightDx) : fBase;
                let arr = folMap.get(fCol);
                if (!arr) { arr = []; folMap.set(fCol, arr); }
                arr.push(x, y - 2);
            } else if (topColor) {
                if (tIdx >= 2) topLit.push(x, y);
                else topShd.push(x, y);
            }
        }
        for (let t = 0; t < 4; t++) {
            const arr = buckets[t];
            if (!arr.length) continue;
            ctx.fillStyle = tones[t]; ctx.beginPath();
            for (let i = 0; i < arr.length; i += 3) ctx.rect(arr[i], arr[i + 1], step, arr[i + 2]);
            ctx.fill();
        }
        if (folMap) {
            folMap.forEach((arr, fCol) => {
                ctx.fillStyle = fCol; ctx.beginPath();
                for (let i = 0; i < arr.length; i += 2) ctx.rect(arr[i], arr[i + 1], 3, 3);
                ctx.fill();
            });
        } else if (topColor) {
            if (topLit.length) {
                ctx.fillStyle = topColor; ctx.beginPath();
                for (let i = 0; i < topLit.length; i += 2) ctx.rect(topLit[i], topLit[i + 1], step, 1);
                ctx.fill();
            }
            if (topShd.length) {
                ctx.fillStyle = kwMix(topColor, shdC, 0.45); ctx.beginPath();
                for (let i = 0; i < topShd.length; i += 2) ctx.rect(topShd[i], topShd[i + 1], step, 1);
                ctx.fill();
            }
        }
    },

    // L1: Distant heavily-hazed mountain silhouette range (parallax 0.04, solid fill — zero seam/dither lines!)
    farRangeLayer(ctx, pal, si) {
        const L = this.lay, base = L.midBase + 4;
        const camOff = this.camX * 0.04 + si * 340;
        const amp = Math.round(this.h * 0.21);
        const rangeCol = kwMix(pal.farMtn, pal.haze, 0.56);
        this.hillBand(ctx, camOff, base, amp, 0.009, 0.7 + si * 0.9, rangeCol, kwMix(rangeCol, pal.sun[0], 0.12), null, 3, pal, L.nearBase + 4);
    },

    // L4: Varied natural canopy forest line + distant town rooftops grounded cleanly at viaduct deck (parallax 0.22)
    midTreeLineLayer(ctx, pal, si) {
        if (pal.st.ground === 'water') return;
        const L = this.lay, base = L.farRail;
        const camOff = this.camX * 0.22 + si * 510;
        const lfBase = kwMix(pal.sea.leaf[1], pal.haze, 0.30);
        const lfLit = this.shadeFace(kwMix(pal.sea.leaf[2], pal.haze, 0.28), pal, pal.lightDx);
        const lfShd = this.shadeFace(kwMix(pal.sea.leaf[0], pal.haze, 0.32), pal, -pal.lightDx);
        const roofBase = kwMix('#4b5563', pal.haze, 0.34);

        // Dark forest base tucked cleanly behind viaduct deck (never pokes below viaduct beam!)
        ctx.fillStyle = lfShd;
        ctx.fillRect(0, base - 4, this.w, 6);

        this.cells(camOff, 58, (i, x) => {
            const r = kwHash(i * 4.3 + si * 19);
            const r2 = kwHash(i * 7.1 + si * 31);
            // Occasional distant pitched town rooftop hazed naturally into backdrop
            if (r > 0.68 && pal.st.mid !== 'farmland') {
                const bx = x + 6 + Math.round(r2 * 12);
                const bw = 20 + Math.floor(r2 * 10);
                const bh = 12 + Math.floor(r * 8);
                this.litBox(ctx, bx, base - bh - 2, bw, bh + 2, kwMix('#d6cfc4', pal.haze, 0.34), pal);
                ctx.fillStyle = roofBase;
                ctx.fillRect(bx - 2, base - bh - 5, bw + 4, 4);
                ctx.fillRect(bx + 2, base - bh - 7, bw - 4, 2);
                if (pal.litStrength > 0.18) {
                    ctx.fillStyle = '#ffe39a';
                    ctx.fillRect(bx + 4, base - bh + 2, 3, 3);
                    if (bw > 22) ctx.fillRect(bx + 12, base - bh + 2, 3, 3);
                }
            }
            // Varied overlapping natural forest cluster (tall + low + occasional cedar peak)
            const h1 = 10 + Math.floor(r * 13);
            const h2 = 8 + Math.floor(r2 * 11);
            const h3 = 11 + Math.floor(kwHash(i * 2.1 + si) * 12);
            const w1 = 14 + Math.floor(r * 8);
            const w2 = 12 + Math.floor(r2 * 7);
            const clusters = [
                [x + 8, base - 4, w1, h1],
                [x + 28, base - 5, w2 + 2, h2],
                [x + 44, base - 4, w1 - 2, h3]
            ];
            clusters.forEach(([cx, cy, rw, rh]) => {
                this.pxEllipse(ctx, cx, cy, rw, Math.round(rh * 0.78), lfShd);
                this.pxEllipse(ctx, cx + pal.lightDx * 2, cy - 2, Math.round(rw * 0.84), Math.round(rh * 0.62), lfBase);
                this.pxEllipse(ctx, cx + pal.lightDx * 4, cy - 4, Math.round(rw * 0.45), Math.round(rh * 0.35), lfLit);
            });
            // Occasional pointed cedar / cypress silhouette breaking repetition
            if (r2 > 0.6 && !pal.sea.snow) {
                const px = x + 36;
                const ph = 18 + Math.floor(r * 10);
                for (let ry = 0; ry < ph; ry += 2) {
                    const hw = Math.max(1, Math.round((ry / ph) * 6));
                    ctx.fillStyle = ry % 4 === 0 ? lfLit : lfShd;
                    ctx.fillRect(px - hw, base - ph + ry, hw * 2 + 1, 2);
                }
            }
        });
    },

    // ======================= 7 ICONIC LANDMARKS (LIVE DAY/NIGHT LIGHTING) =======================
    lmTokyo(ctx, cx, base, pal) {
        const fx = cx - 230, fmh = 66, fmw = 160;
        for (let i = 0; i < fmh; i++) {
            const r = i / (fmh - 1);
            const hw = Math.round(fmw * 0.5 * (0.05 + Math.pow(r, 1.6) * 0.95));
            ctx.fillStyle = kwMix('#8fa8d6', pal.haze, 0.55);
            ctx.fillRect(fx - hw, base - fmh + i, hw * 2, 1);
            if (r < 0.3) { ctx.fillStyle = pal.snowLit; ctx.fillRect(fx - Math.round(hw * 0.9), base - fmh + i, Math.round(hw * 1.8), 1); }
        }
        const blds = [
            [-196, 22, 48, 2], [-170, 24, 62, 0], [-142, 20, 50, 3], [-116, 24, 70, 0], [-88, 22, 88, 1], [-64, 20, 64, 2],
            [44, 26, 80, 1], [74, 22, 94, 0], [100, 26, 60, 2], [130, 24, 76, 3], [158, 22, 56, 1], [184, 26, 68, 0]
        ];
        blds.forEach((b, i) => {
            const bx = cx + b[0], bw = b[1], bh = b[2], c = pal.bld[b[3]];
            this.litBox(ctx, bx, base - bh, bw, bh, c, pal);
            for (let wy = base - bh + 5; wy < base - 8; wy += 6) {
                for (let wx = bx + 4; wx < bx + bw - 4; wx += 4) {
                    const hv = kwHash(i * 23 + wx + wy);
                    ctx.fillStyle = this.winColor(pal, hv);
                    ctx.fillRect(wx, wy, 2, 3);
                }
            }
            ctx.fillStyle = kwMix(c, '#000000', 0.16);
            ctx.fillRect(bx + 4, base - bh - 5, bw - 8, 5);
            if (i === 4 || i === 7) {
                ctx.fillStyle = '#cbd5e1';
                ctx.fillRect(bx + Math.floor(bw / 2), base - bh - 16, 1, 11);
                if (pal.litStrength > 0.2 && Math.sin(this.t * 3 + i) > 0) {
                    ctx.fillStyle = '#ff4d6d'; ctx.fillRect(bx + Math.floor(bw / 2), base - bh - 17, 2, 2);
                }
            }
        });
        // Tokyo Tower
        const tx = cx - 18, th = 94;
        ctx.fillStyle = kwMix('#e8dfd8', pal.groundTint, pal.dark * 0.55); ctx.fillRect(tx - 16, base - 10, 32, 10);
        ctx.fillStyle = '#e8412f'; ctx.fillRect(tx - 17, base - 11, 34, 2);
        for (let b = 0; b < 9; b++) {
            const r0 = b / 9, r1 = (b + 1) / 9;
            const y0 = base - r0 * th, y1 = base - r1 * th;
            const w0 = 16 * Math.pow(1 - r0 * 0.9, 1.4), w1 = 16 * Math.pow(1 - r1 * 0.9, 1.4);
            const col = b % 2 === 0 ? (pal.litStrength > 0.2 ? '#ff6347' : '#e8412f') : (pal.litStrength > 0.2 ? '#ffeed6' : '#f4f1ef');
            this.pxLine(ctx, tx - w0, y0, tx - w1, y1, col, 2);
            this.pxLine(ctx, tx + w0, y0, tx + w1, y1, col, 2);
            this.pxLine(ctx, tx - w0, y0, tx + w1, y1, col, 1);
            this.pxLine(ctx, tx + w0, y0, tx - w1, y1, col, 1);
        }
        const d1y = base - Math.round(th * 0.44), d2y = base - Math.round(th * 0.78);
        if (pal.litStrength > 0.2) this.pxDitherCircle(ctx, tx, d1y - 4, 22, '#ff8e53', pal.litStrength * 0.24);
        ctx.fillStyle = '#f4f1ef'; ctx.fillRect(tx - 15, d1y - 8, 30, 8);
        ctx.fillStyle = '#e8412f'; ctx.fillRect(tx - 16, d1y - 10, 32, 3);
        ctx.fillStyle = '#ffe39a'; for (let i = 0; i < 6; i++) ctx.fillRect(tx - 12 + i * 4, d1y - 6, 2, 3);
        ctx.fillStyle = '#f4f1ef'; ctx.fillRect(tx - 8, d2y - 5, 16, 5);
        ctx.fillStyle = '#ffe39a'; ctx.fillRect(tx - 6, d2y - 3, 12, 2);
        ctx.fillStyle = '#f4f1ef'; ctx.fillRect(tx - 1, base - th - 16, 2, 16);
        if (Math.sin(this.t * 4) > -0.2) { this.pxDitherCircle(ctx, tx, base - th - 17, 6, '#ff4d6d', 0.6); ctx.fillStyle = '#ffe0e8'; ctx.fillRect(tx - 1, base - th - 18, 2, 2); }
        // Tokyo Skytree
        const sx = cx + 26, sh = 132;
        const sc = kwMix('#eef5fc', pal.haze, 0.16), ss = kwMix('#93b1d4', pal.haze, 0.18);
        for (let y = 0; y < sh; y++) {
            const r = y / sh;
            const hw = r < 0.62 ? Math.round(11 - (r / 0.62) * 8) : (r < 0.8 ? 3 : 1);
            const by = base - y;
            ctx.fillStyle = sc; ctx.fillRect(sx - hw, by, 2, 1); ctx.fillRect(sx + hw - 2, by, 2, 1);
            if (r < 0.62 && y % 8 === 0) { ctx.fillStyle = ss; ctx.fillRect(sx - hw, by, hw * 2, 1); }
            if (r >= 0.62 && r < 0.8) { ctx.fillStyle = sc; ctx.fillRect(sx - 4, by, 8, 1); }
        }
        const sd1 = base - Math.round(sh * 0.60), sd2 = base - Math.round(sh * 0.75);
        if (pal.litStrength > 0.2) {
            this.pxDitherCircle(ctx, sx, sd1 - 3, 18, '#38bdf8', pal.litStrength * 0.30);
            this.pxDitherCircle(ctx, sx, sd2 - 2, 12, '#a78bfa', pal.litStrength * 0.26);
        }
        ctx.fillStyle = sc; ctx.fillRect(sx - 9, sd1 - 6, 18, 6); ctx.fillRect(sx - 6, sd2 - 4, 12, 4);
        ctx.fillStyle = '#38bdf8'; for (let i = 0; i < 4; i++) ctx.fillRect(sx - 7 + i * 4, sd1 - 4, 2, 3);
        ctx.fillStyle = '#7dd3fc'; ctx.fillRect(sx - 7, sd2 - 4, 14, 2);
        ctx.fillStyle = sc; ctx.fillRect(sx - 1, base - sh - 16, 2, 16);
        this.pxDitherCircle(ctx, sx, base - sh - 17, 6, '#7dd3fc', 0.56);
    },

    lmOsaka(ctx, cx, base, pal) {
        ctx.fillStyle = kwMix('#3a90ad', pal.groundTint, pal.dark * 0.6); ctx.fillRect(cx - 190, base - 3, 380, 7);
        ctx.fillStyle = kwMix('#62b8d4', pal.groundTint, pal.dark * 0.5); ctx.fillRect(cx - 190, base - 3, 380, 2);
        const stone = kwMix('#9aa3ad', pal.groundTint, pal.dark * 0.65), stoneDk = kwMix('#68727f', pal.groundTint, pal.dark * 0.65);
        ctx.fillStyle = stone; ctx.fillRect(cx - 118, base - 18, 42, 18);
        ctx.fillStyle = kwMix('#f5f1e8', pal.groundTint, pal.dark * 0.45); ctx.fillRect(cx - 112, base - 30, 28, 12);
        ctx.fillStyle = '#2d936f'; ctx.fillRect(cx - 116, base - 32, 36, 3);
        ctx.fillStyle = kwMix('#f5f1e8', pal.groundTint, pal.dark * 0.45); ctx.fillRect(cx - 106, base - 39, 16, 7);
        ctx.fillStyle = '#2d936f'; ctx.fillRect(cx - 109, base - 41, 22, 3);
        for (let r = 0; r < 24; r++) {
            const curve = Math.pow(r / 24, 1.35) * 13;
            const hw = Math.round(86 - curve);
            ctx.fillStyle = stone; ctx.fillRect(cx - hw, base - r, hw * 2, 1);
            if (r % 4 === 0) { ctx.fillStyle = stoneDk; ctx.fillRect(cx - hw, base - r, hw * 2, 1); }
        }
        if (pal.litStrength > 0.2) this.pxDitherCircle(ctx, cx, base - 64, 52, '#ffd36b', pal.litStrength * 0.24);
        const green = kwMix('#258f6a', pal.groundTint, pal.dark * 0.4), greenHi = kwMix('#5fd1a4', pal.groundTint, pal.dark * 0.35), gold = '#f7c948';
        for (let k = 0; k < 5; k++) {
            const tw = 68 - k * 10, th = 13;
            const ty = base - 24 - k * (th + 4);
            const wallC = k === 4 ? '#22262e' : kwMix('#f5f1e8', pal.groundTint, pal.dark * 0.32);
            this.litBox(ctx, cx - Math.floor(tw / 2), ty - th, tw, th, wallC, pal);
            if (k === 4) { ctx.fillStyle = gold; ctx.fillRect(cx - Math.floor(tw / 2) + 2, ty - th + 3, tw - 4, 1); }
            ctx.fillStyle = (k === 4 || pal.litStrength > 0.22) ? '#ffe39a' : '#3a3d47';
            for (let wx = cx - Math.floor(tw / 2) + 5; wx < cx + Math.floor(tw / 2) - 6; wx += 8) ctx.fillRect(wx, ty - th + 5, 3, 4);
            ctx.fillStyle = '#14241e'; ctx.fillRect(cx - Math.floor(tw / 2) - 6, ty + 3, tw + 12, 2);
            this.litBox(ctx, cx - Math.floor(tw / 2) - 7, ty, tw + 14, 4, green, pal);
            ctx.fillRect(cx - Math.floor(tw / 2) - 10, ty - 2, 5, 3);
            ctx.fillRect(cx + Math.floor(tw / 2) + 5, ty - 2, 5, 3);
            ctx.fillStyle = gold; ctx.fillRect(cx - Math.floor(tw / 2) - 7, ty + 4, tw + 14, 1);
        }
        const topY = base - 24 - 4 * 17 - 13;
        for (let r = 0; r < 10; r++) {
            const hw = Math.max(2, Math.round(17 - r * 1.6));
            ctx.fillStyle = r % 2 ? green : greenHi;
            ctx.fillRect(cx - hw, topY - r, hw * 2, 1);
        }
        ctx.fillStyle = gold;
        ctx.fillRect(cx - 7, topY - 13, 3, 4); ctx.fillRect(cx + 4, topY - 13, 3, 4);
        // Rotating Ferris wheel
        const fx = cx + 150, fy = base - 44, fr = 22;
        this.pxLine(ctx, fx - 12, base, fx, fy, '#475569', 2);
        this.pxLine(ctx, fx + 12, base, fx, fy, '#475569', 2);
        for (let s = 0; s < 16; s++) {
            const a0 = (s / 16) * Math.PI * 2, a1 = ((s + 1) / 16) * Math.PI * 2;
            this.pxLine(ctx, fx + Math.cos(a0) * fr, fy + Math.sin(a0) * fr, fx + Math.cos(a1) * fr, fy + Math.sin(a1) * fr, pal.lit ? '#fb7185' : '#e11d48', 1);
        }
        const cabCols = ['#ef4444', '#f59e0b', '#38bdf8', '#ec4899'];
        for (let k = 0; k < 8; k++) {
            const ang = (k * Math.PI) / 4 + this.t * 0.25;
            const gx = Math.round(fx + Math.cos(ang) * fr), gy = Math.round(fy + Math.sin(ang) * fr);
            this.pxLine(ctx, fx, fy, gx, gy, '#cbd5e1', 1);
            ctx.fillStyle = cabCols[k % 4]; ctx.fillRect(gx - 2, gy, 4, 4);
            if (pal.lit) { ctx.fillStyle = '#fef08a'; ctx.fillRect(gx - 1, gy + 1, 2, 2); }
        }
        ctx.fillStyle = '#f7c948'; ctx.fillRect(fx - 2, fy - 2, 4, 4);
    },

    lmKyoto(ctx, cx, base, pal) {
        const gBase = base + 4;
        // 2 wide overlapping natural autumn mounds with crisp lit/shadow split & Bayer terminator
        const mBackCX = cx + 105, mBackHW = 140, mBackH = 88;
        const mMainCX = cx - 40,  mMainHW = 195, mMainH = 74;
        this.litMound(ctx, mBackCX, gBase, mBackHW, mBackH, '#7d3a24', pal, 1.4);
        this.litMound(ctx, mMainCX, gBase, mMainHW, mMainH, '#914223', pal, 0.3);

        // Compute true combined hill surface height so EVERY pillar, step, torii & pagoda sits firmly grounded!
        const surfY = (x) => Math.min(
            this.moundSurfaceY(x, mBackCX, gBase, mBackHW, mBackH, 1.4),
            this.moundSurfaceY(x, mMainCX, gBase, mMainHW, mMainH, 0.3)
        );

        // Organic autumn maple tufts hugging both mounds (lit side bright gold/orange, shadow side deep crimson)
        const autumnCols = ['#b91c1c', '#dc5318', '#f59e0b', '#991b1b'];
        for (let tx = cx - 210; tx <= cx + 225; tx += 11) {
            const sy = surfY(tx);
            if (sy >= gBase - 6) continue;
            const dPeak = (tx - mMainCX) * (-pal.lightDx);
            const raw = autumnCols[Math.abs(Math.floor(kwHash(tx * 0.37) * autumnCols.length)) % autumnCols.length];
            const c = this.shadeFace(raw, pal, dPeak > 0 ? pal.lightDx : -pal.lightDx);
            this.pxEllipse(ctx, tx, sy + 1, 5 + (Math.abs(tx) % 3), 4, c);
        }

        // Kiyomizu-dera: cedar lattice pillars extend EXACTLY down to surfY(px) — zero floating!
        const kx = cx - 96, ky = surfY(kx) - 34;
        ctx.fillStyle = this.shadeFace('#472a1c', pal, -pal.lightDx);
        for (let px = kx - 28; px <= kx + 28; px += 9) {
            const pBot = surfY(px) + 2;
            ctx.fillRect(px, ky + 6, 3, Math.max(4, pBot - (ky + 6)));
        }
        ctx.fillStyle = '#5c3824';
        for (let py = ky + 14; py < ky + 34; py += 9) ctx.fillRect(kx - 28, py, 59, 2);
        this.litBox(ctx, kx - 32, ky + 2, 66, 5, '#6b422a', pal);
        ctx.fillStyle = pal.torii; ctx.fillRect(kx - 32, ky - 2, 66, 2);
        this.litBox(ctx, kx - 26, ky - 22, 54, 22, '#573626', pal);
        ctx.fillStyle = pal.litStrength > 0.15 ? '#ffe39a' : '#cbb89d';
        for (let wx = kx - 18; wx <= kx + 16; wx += 11) ctx.fillRect(wx, ky - 14, 6, 8);
        this.roof(ctx, kx + 1, ky - 22, 58, 17, 9, pal.roof, pal.roofHi, false, pal);
        this.tree(ctx, kx - 36, surfY(kx - 36) + 2, 0.78, pal, 0, SEASON_DEFS.autumn.leaf);
        this.tree(ctx, kx + 38, surfY(kx + 38) + 2, 0.80, pal, 0, SEASON_DEFS.autumn.leaf);

        // Fushimi Inari: REAL stacked stone steps following the hill slope + torii planted on each step (back-to-front!)
        const gates = 10;
        const startX = cx + 38, startStepX = cx - 32;
        for (let g = 0; g < gates; g++) {
            // g=0 is highest/furthest (drawn FIRST), g=gates-1 is lowest/nearest (drawn LAST)
            const t = g / (gates - 1);
            const gx = Math.round(startX + (startStepX - startX) * t);
            const gy = surfY(gx) + 3 + Math.round(t * 2);
            const sc = 0.42 + t * 0.24;
            const stepW = Math.round(28 * sc) + 4;
            // Individual stacked stone step hugging the slope (lit top, dark vertical riser)
            ctx.fillStyle = this.shadeFace('#8f8880', pal, pal.lightDx);
            ctx.fillRect(gx - Math.floor(stepW / 2), gy - 2, stepW, 2);
            ctx.fillStyle = this.shadeFace('#615b55', pal, -pal.lightDx);
            ctx.fillRect(gx - Math.floor(stepW / 2), gy, stepW, 3);
            // Torii gate planted right into the step
            const pw = Math.max(2, Math.round(3.5 * sc));
            const ph = Math.round(32 * sc);
            const span = Math.round(14 * sc);
            ctx.fillStyle = this.shadeFace(pal.torii, pal, -1);
            ctx.fillRect(gx - span, gy - ph, pw, ph);
            ctx.fillStyle = this.shadeFace(pal.torii, pal, 1);
            ctx.fillRect(gx + span - pw, gy - ph, pw, ph);
            // Crossbars (nuki & kasagi)
            ctx.fillStyle = pal.torii;
            ctx.fillRect(gx - span - 2, gy - Math.round(ph * 0.72), span * 2 + 4, Math.max(1, Math.round(2.5 * sc)));
            ctx.fillRect(gx - span - 3, gy - ph - 1, span * 2 + 6, Math.max(2, Math.round(3 * sc)));
            ctx.fillStyle = '#251e2b';
            ctx.fillRect(gx - span - 4, gy - ph - 3, span * 2 + 8, 2);
        }

        // Yasaka 5-story pagoda grounded on a solid stone podium right on the hill slope!
        const pagX = cx + 118;
        const pagY = surfY(pagX) + 4;
        this.pagoda(ctx, pagX, pagY, 0.70, pal, false, true);
        if (pal.litStrength > 0.15) this.drawGlow(ctx, cx + 14, surfY(cx + 14) - 24, 26, '#ffcf8a', pal);
    },

    lmItsukushima(ctx, cx, base, pal) {
        this.litMound(ctx, cx - 80, base + 4, 175, 82, kwMix('#2c7d52', pal.haze, 0.24), pal, 0.6);
        this.litMound(ctx, cx + 135, base + 4, 115, 58, kwMix('#2c7d52', pal.haze, 0.28), pal, 1.8);
        this.tree(ctx, cx - 182, base + 2, 0.85, pal, 0);
        const sx = cx - 178;
        ctx.fillStyle = pal.torii; ctx.fillRect(sx, base - 14, 122, 4);
        for (let p = sx + 2; p < sx + 122; p += 10) { ctx.fillStyle = pal.torii; ctx.fillRect(p, base - 10, 3, 18); }
        this.litBox(ctx, sx + 8, base - 30, 104, 16, kwMix('#f4efe6', pal.groundTint, pal.dark * 0.45), pal);
        ctx.fillStyle = pal.roof; ctx.fillRect(sx - 2, base - 34, 126, 5);
        for (let p = sx + 12; p < sx + 110; p += 12) { ctx.fillStyle = pal.torii; ctx.fillRect(p, base - 29, 2, 15); }
        this.roof(ctx, sx + 62, base - 46, 42, 12, 6, pal.roof, pal.roofHi, false, pal);
        const pagY = this.moundSurfaceY(cx + 152, cx + 135, base + 4, 115, 58, 1.8) + 4;
        this.pagoda(ctx, cx + 152, pagY, 0.62, pal, false, true);
        this.ryobuTorii(ctx, cx + 6, base + 20, 0.90, pal);
        for (let ry = 0; ry < 40; ry += 2) {
            const d = Math.round(Math.sin(this.t * 1.9 + ry * 0.45) * 3);
            ctx.fillStyle = ry % 4 === 0 ? 'rgba(230,59,44,0.34)' : 'rgba(159,32,32,0.20)';
            ctx.fillRect(cx + 6 - 68 + d, base + 22 + ry, 9, 1);
            ctx.fillRect(cx + 6 + 60 + d, base + 22 + ry, 9, 1);
        }
    },

    lmFuji(ctx, cx, base, pal) {
        for (let x = 0; x < this.w; x += 2) {
            const hh = 24 + Math.round(Math.sin((x - cx) * 0.012) * 12 + Math.cos((x - cx) * 0.028) * 6);
            ctx.fillStyle = kwMix(kwMix('#6c84bd', pal.haze, 0.56), pal.groundTint, pal.dark * 0.6);
            ctx.fillRect(x, base - hh, 2, hh + 2);
        }
        const mh = Math.round(this.h * 0.29), mw = Math.round(mh * 2.45), steps = Math.round(mh);
        const fujiBase = kwMix('#4d6db8', '#a64d57', pal.dusk * 0.68);
        const lit = this.shadeFace(kwMix(fujiBase, pal.haze, 0.14), pal, pal.lightDx);
        const shd = this.shadeFace(kwMix(fujiBase, pal.haze, 0.14), pal, -pal.lightDx);
        const mid = kwMix(lit, shd, 0.45);
        for (let i = 0; i < steps; i++) {
            const ratio = i / (steps - 1);
            const rowY = Math.round(base - mh * (1 - ratio));
            const halfW = Math.round((mw * 0.5) * (0.045 + Math.pow(ratio, 1.62) * 0.955));
            const leftCol = pal.lightDx < 0 ? lit : shd;
            const rightCol = pal.lightDx < 0 ? shd : lit;
            ctx.fillStyle = leftCol; ctx.fillRect(cx - halfW, rowY, halfW, 1);
            ctx.fillStyle = mid; ctx.fillRect(cx - Math.round(halfW * 0.12), rowY, Math.round(halfW * 0.24), 1);
            ctx.fillStyle = rightCol; ctx.fillRect(cx + Math.round(halfW * 0.12), rowY, Math.max(1, halfW - Math.round(halfW * 0.12)), 1);
            if (ratio < 0.40) {
                const jag = Math.sin(i * 0.55) * 4 + Math.cos(i * 1.15) * 2;
                if (ratio < 0.30 || jag > 0.15) {
                    const snowW = Math.round(halfW * (ratio < 0.25 ? 1.0 : Math.max(0.24, 1.0 - (ratio - 0.25) * 4.8)));
                    ctx.fillStyle = pal.lightDx < 0 ? pal.snowLit : pal.snowShd;
                    ctx.fillRect(cx - snowW, rowY, snowW, 1);
                    ctx.fillStyle = pal.lightDx < 0 ? pal.snowShd : pal.snowLit;
                    ctx.fillRect(cx, rowY, snowW, 1);
                }
            }
        }
        const drift = Math.round(Math.sin(this.t * 0.4) * 5);
        this.pxEllipse(ctx, cx + drift, base - mh - 5, Math.round(mw * 0.14), 5, pal.cloud[0]);
        this.pxEllipse(ctx, cx + drift + 4, base - mh - 3, Math.round(mw * 0.11), 3, pal.cloud[2]);
        for (let ry = 4; ry < 56; ry += 2) {
            const rw = Math.max(12, Math.round(mw * 0.50 - ry * 3.0));
            const d = Math.round(Math.sin(this.t * 2.0 + ry * 0.42) * 4);
            ctx.fillStyle = ry < 18 ? 'rgba(85,115,190,0.28)' : 'rgba(55,80,150,0.2)';
            ctx.fillRect(cx - Math.floor(rw / 2) + d, base + ry, rw, 1);
        }
        const px = cx + Math.round(mw * 0.35);
        this.litMound(ctx, px, base + 4, 58, 22, '#6d4b31', pal, 0.9);
        const py = this.moundSurfaceY(px, px, base + 4, 58, 22, 0.9) + 2;
        this.tree(ctx, px - 24, py + 2, 0.90, pal, 0, SEASON_DEFS.autumn.leaf);
        this.pagoda(ctx, px, py, 0.62, pal, false, true);
        this.tree(ctx, px + 26, py + 2, 0.86, pal, 0, SEASON_DEFS.autumn.leaf);
    },

    lmShirakawa(ctx, cx, base, pal) {
        ctx.fillStyle = pal.snowLit; ctx.fillRect(cx - 260, base - 5, 520, 8);
        ctx.fillStyle = pal.snowShd; ctx.fillRect(cx - 260, base + 1, 520, 3);
        [-200, -100, -10, 92, 188].forEach((dx, i) => {
            this.gassho(ctx, cx + dx, base - 2, i === 2 ? 0.84 : (0.66 + (i % 2) * 0.08), pal, true);
        });
        [-150, -54, 42, 140].forEach(dx => this.pine(ctx, cx + dx, base - 2, 0.72, pal));
        [-200, -100, 92, 188].forEach((dx, i) => {
            const sx = cx + dx, rise = (this.t * 7 + i * 19) % 44;
            const sw = Math.round(Math.sin(this.t * 0.8 + i) * 3);
            ctx.fillStyle = `rgba(220,232,248,${Math.max(0.08, 0.45 - rise / 100).toFixed(2)})`;
            ctx.fillRect(sx + sw, base - 72 - rise, 4, 3);
            ctx.fillRect(sx + sw + 2, base - 77 - rise, 5, 3);
        });
    },

    lmFurano(ctx, cx, base, pal) {
        const ridge = kwMix(kwMix('#6c84bd', pal.haze, 0.45), pal.groundTint, pal.dark * 0.55);
        for (let x = 0; x < this.w; x += 2) {
            const hh = 42 + Math.round(Math.abs(Math.sin((x - cx) * 0.013) * 28 + Math.sin((x - cx) * 0.044) * 10));
            ctx.fillStyle = ridge; ctx.fillRect(x, base - hh, 2, hh + 6);
            ctx.fillStyle = pal.snowLit; ctx.fillRect(x, base - hh, 2, Math.round(hh * 0.28));
        }
        const stripes = ['#8b5cf6', '#a855f7', '#fbbf24', '#fb7185', '#4ade80'].map(c => kwMix(c, pal.groundTint, pal.dark * 0.72));
        const hillTop = base - 10, hillBot = this.lay.farRail + 2;
        for (let y = hillTop; y < hillBot; y++) {
            const t = (y - hillTop) / Math.max(1, hillBot - hillTop);
            for (let x = 0; x < this.w; x += 4) {
                const curve = Math.sin((x - cx) * 0.008) * 10 * (1 - t);
                if (y < hillTop + 10 + curve) continue;
                const band = ((Math.floor(((x - cx) / (18 + t * 22)) + t * 2.5) % stripes.length) + stripes.length) % stripes.length;
                ctx.fillStyle = stripes[band];
                ctx.fillRect(x, y, 4, 1);
            }
        }
        const bx = cx - 32, by = base + 18;
        this.litBox(ctx, bx - 12, by - 2, 66, 5, '#594a3c', pal); // grounded foundation under barn & silo
        this.litBox(ctx, bx + 30, by - 30, 12, 30, kwMix('#eef2f6', pal.groundTint, pal.dark * 0.55), pal);
        this.pxEllipse(ctx, bx + 36, by - 30, 6, 4, '#dc2626');
        this.litBox(ctx, bx - 8, by - 20, 36, 20, kwMix('#b91c1c', pal.groundTint, pal.dark * 0.42), pal);
        ctx.fillStyle = '#f8fafc'; ctx.fillRect(bx + 4, by - 12, 12, 12);
        ctx.fillStyle = '#b91c1c'; ctx.fillRect(bx + 6, by - 10, 8, 8);
        this.pxLine(ctx, bx + 6, by - 10, bx + 13, by - 3, '#f8fafc', 1);
        this.pxLine(ctx, bx + 13, by - 10, bx + 6, by - 3, '#f8fafc', 1);
        this.roof(ctx, bx + 10, by - 20, 38, 12, 4, pal.roof, pal.roofHi, false, pal);
        this.birch(ctx, cx + 92, by - 3, 0.72, 0, pal);
        this.birch(ctx, cx + 110, by, 0.62, 0, pal);
    },

    landmark(ctx, pal, si, u) {
        const st = pal.st, w = this.w, L = this.lay;
        const x = Math.round(w * (0.90 - ((u + JOURNEY_BLEND_SEC) / (JOURNEY_STOP_SEC + JOURNEY_BLEND_SEC * 2)) * 0.80) + (-this.smoothMX * 6));
        const base = si === 3 ? L.horizon + 12 : (si === 4 ? L.horizon + 8 : L.midBase);
        switch (st.landmark) {
            case 'tokyo': this.lmTokyo(ctx, x, base, pal); break;
            case 'osaka': this.lmOsaka(ctx, x, base, pal); break;
            case 'kyoto': this.lmKyoto(ctx, x, base, pal); break;
            case 'itsukushima': this.lmItsukushima(ctx, x, base, pal); break;
            case 'fuji': this.lmFuji(ctx, x, base, pal); break;
            case 'shirakawa': this.lmShirakawa(ctx, x, base, pal); break;
            case 'furano': this.lmFurano(ctx, x, base, pal); break;
        }
    },

    // ======================= MID LAYER (parallax 0.14) =======================
    midLayer(ctx, pal, si) {
        const st = pal.st, L = this.lay, camOff = this.camX * 0.14 + 1000 * si;
        const base = L.midBase;
        if (st.mid === 'city' || st.mid === 'cityMid') {
            const tall = st.mid === 'city';
            this.cells(camOff, 24, (i, x) => {
                const r = kwHash(i * 3.17 + si * 57);
                const bh = Math.round((tall ? 18 : 14) + r * (tall ? 34 : 24));
                const bw = 20 + Math.floor(kwHash(i * 7.1) * 8);
                const c = pal.bld[Math.floor(kwHash(i * 1.9) * 4)];
                this.litBox(ctx, x, base - bh, bw, bh + 6, c, pal);
                for (let wy = base - bh + 5; wy < base - 4; wy += 8) for (let wx = x + 4; wx < x + bw - 5; wx += 6) {
                    const hv = kwHash(i * 13 + wx * 0.7 + wy);
                    ctx.fillStyle = this.winColor(pal, hv);
                    ctx.fillRect(wx, wy, 3, 4);
                }
            });
        } else if (st.mid === 'sea') {
            this.hillBand(ctx, camOff, L.horizon + 2, 22, 0.02, 0.5, kwMix('#3f966a', pal.haze, 0.44), null, null, 2, pal, L.horizon + 4);
            this.hillBand(ctx, camOff * 1.4, L.horizon + 4, 13, 0.036, 2.1, kwMix('#2d7a55', pal.haze, 0.30), null, null, 2, pal, L.horizon + 4);
            // Seto Inland Sea bay water (from shoreline down to nearBase)
            const seaTop = L.horizon + 4;
            const seaH = Math.max(20, L.nearBase + 4 - seaTop);
            ctx.fillStyle = kwMix('#1e5b88', pal.groundTint, pal.dark * 0.62);
            ctx.fillRect(0, seaTop, this.w, seaH);
            ctx.fillStyle = kwMix('#144066', pal.groundTint, pal.dark * 0.65);
            ctx.fillRect(0, seaTop + Math.round(seaH * 0.52), this.w, Math.ceil(seaH * 0.48));
            ctx.fillStyle = kwMix('#93c5fd', pal.groundTint, pal.dark * 0.45);
            ctx.fillRect(0, seaTop, this.w, 1);
            const glintCol = pal.litStrength > 0.25 ? 'rgba(253,230,138,0.20)' : 'rgba(186,230,253,0.25)';
            ctx.fillStyle = glintCol;
            for (let g = 0; g < 10; g++) {
                const gy = seaTop + 5 + Math.floor((g * (seaH - 10)) / 10);
                const gx = Math.round(((this.t * (12 + (g % 3) * 5) + g * 97 + si * 43) % (this.w + 48)) - 24);
                ctx.fillRect(gx, gy, 18 + (g % 3) * 8, 1);
            }
            for (let b = 0; b < 3; b++) {
                const bx = Math.round(this.w + 40 - ((this.t * (5 + b * 1.6) + b * 240) % (this.w + 80)));
                const by = L.horizon + 18 + b * 14;
                ctx.fillStyle = '#4a3a2a'; ctx.fillRect(bx - 9, by, 19, 3);
                ctx.fillStyle = pal.snowLit;
                for (let r = 0; r < 11; r++) ctx.fillRect(bx - 1 - Math.floor(r / 4), by - 2 - r, 2 + Math.floor(r / 2.8), 1);
            }
            this.drawWaterExtras(ctx, L.horizon + 38, si, pal);
        } else if (st.mid === 'lakeHills') {
            this.hillBand(ctx, camOff, base - 2, 32, 0.014, 0.9, pal.farMtn2, null, null, 2, pal, base + 2);
            this.hillBand(ctx, camOff * 1.5, base, 17, 0.028, 2.4, pal.midHill, null, null, 2, pal, base + 2);
            // Lake Kawaguchi water surface
            const lakeTop = base + 2;
            const lakeH = Math.max(16, L.nearBase + 4 - lakeTop);
            ctx.fillStyle = kwMix('#24598c', pal.groundTint, pal.dark * 0.62);
            ctx.fillRect(0, lakeTop, this.w, lakeH);
            ctx.fillStyle = kwMix('#183d63', pal.groundTint, pal.dark * 0.65);
            ctx.fillRect(0, lakeTop + Math.round(lakeH * 0.52), this.w, Math.ceil(lakeH * 0.48));
            ctx.fillStyle = pal.litStrength > 0.25 ? 'rgba(253,230,138,0.20)' : 'rgba(186,230,253,0.25)';
            for (let g = 0; g < 10; g++) {
                const gy = lakeTop + 4 + Math.floor((g * (lakeH - 8)) / 10);
                const gx = Math.round(((this.t * (10 + (g % 3) * 4) + g * 89) % (this.w + 48)) - 24);
                ctx.fillRect(gx, gy, 16 + (g % 3) * 6, 1);
            }
            this.drawWaterExtras(ctx, L.midBase + 16, si, pal);
        } else if (st.mid === 'snowMountains') {
            for (let x = 0; x < this.w; x += 2) {
                const wx = x + camOff * 0.55;
                const hh = 58 + Math.round(Math.abs(Math.sin(wx * 0.015) * 40 + Math.sin(wx * 0.042 + 1) * 14));
                ctx.fillStyle = kwMix(kwMix('#6f87c2', pal.haze, 0.32), pal.groundTint, pal.dark * 0.6);
                ctx.fillRect(x, base - hh, 2, hh + 6);
                ctx.fillStyle = pal.snowLit; ctx.fillRect(x, base - hh, 2, Math.round(hh * 0.42));
            }
            this.hillBand(ctx, camOff, base + 2, 22, 0.026, 1.0, pal.snowShd, pal.snowLit, null, 2, pal);
        } else if (st.mid === 'farmland') {
            this.hillBand(ctx, camOff, base - 4, 24, 0.012, 0.3, pal.farMtn2, null, null, 2, pal, L.nearBase + 4);
        } else {
            this.hillBand(ctx, camOff, base - 2, 30, 0.015, 0.2, pal.farMtn2, null, null, 2, pal, L.nearBase + 4);
            this.hillBand(ctx, camOff * 1.5, base + 1, 16, 0.028, 2.0, pal.midHill, null, null, 2, pal, L.nearBase + 4);
        }
    },

    drawWaterExtras(ctx, waterY, si, pal) {
        const lit = pal.litStrength > 0.16;
        // 1. Traditional wooden lantern boat
        const wx = Math.round(((this.t * 6.2 + si * 260) % (this.w + 140)) - 70);
        ctx.fillStyle = '#472c1e'; ctx.fillRect(wx - 13, waterY, 26, 3);
        ctx.fillRect(wx - 16, waterY - 2, 4, 2); ctx.fillRect(wx + 12, waterY - 2, 4, 2);
        ctx.fillStyle = '#1e293b'; ctx.fillRect(wx - 7, waterY - 6, 4, 6);
        ctx.fillStyle = '#e5c16c'; ctx.fillRect(wx - 9, waterY - 8, 8, 2);
        this.pxLine(ctx, wx - 6, waterY - 4, wx - 16, waterY + 3, '#a16207', 1);
        if (pal.litStrength > 0.1) this.drawGlow(ctx, wx + 11, waterY - 4, 10, '#ff9f43', pal);
        ctx.fillStyle = '#ff9f43'; ctx.fillRect(wx + 9, waterY - 6, 4, 4);
        ctx.fillStyle = '#fef08a'; ctx.fillRect(wx + 10, waterY - 5, 2, 2);

        // 2. Itsukushima Bay (si === 3): 2-deck Miyajima Passenger Ferry
        if (si === 3) {
            const fx = Math.round(((this.t * 11 + 140) % (this.w + 260)) - 130);
            const fy = waterY - 4;
            // Foaming white trailing wake
            for (let k = 1; k <= 10; k++) {
                const wy = fy + 4 + (k % 2);
                ctx.fillStyle = k < 5 ? 'rgba(248,250,252,0.72)' : 'rgba(224,242,254,0.36)';
                ctx.fillRect(fx - 26 - k * 5, wy, 4, 1);
            }
            // Hull (white upper, crimson waterline)
            ctx.fillStyle = '#b91c1c'; ctx.fillRect(fx - 24, fy + 1, 48, 3);
            ctx.fillStyle = '#f8fafc'; ctx.fillRect(fx - 26, fy - 4, 52, 5);
            ctx.fillStyle = '#cbd5e1'; ctx.fillRect(fx + 22, fy - 6, 4, 2);
            // Lower passenger deck
            ctx.fillStyle = '#f1f5f9'; ctx.fillRect(fx - 19, fy - 11, 38, 7);
            for (let kx = fx - 16; kx <= fx + 12; kx += 7) {
                ctx.fillStyle = lit ? '#ffe6a3' : '#38bdf8';
                ctx.fillRect(kx, fy - 9, 5, 3);
            }
            // Upper deck cabin & bridge
            ctx.fillStyle = '#e2e8f0'; ctx.fillRect(fx - 12, fy - 17, 26, 6);
            ctx.fillStyle = '#1e3a8a'; ctx.fillRect(fx - 12, fy - 12, 26, 1);
            for (let kx = fx - 9; kx <= fx + 8; kx += 6) {
                ctx.fillStyle = lit ? '#fef08a' : '#7dd3fc';
                ctx.fillRect(kx, fy - 16, 4, 3);
            }
            // Tiny passengers on upper deck rail
            ctx.fillStyle = '#ec4899'; ctx.fillRect(fx - 17, fy - 15, 2, 4);
            ctx.fillStyle = '#0ea5e9'; ctx.fillRect(fx + 15, fy - 15, 2, 4);
            // Red-and-black funnel + steam puff
            ctx.fillStyle = '#dc2626'; ctx.fillRect(fx - 4, fy - 23, 5, 6);
            ctx.fillStyle = '#0f172a'; ctx.fillRect(fx - 4, fy - 24, 5, 2);
            const sp = Math.round((this.t * 14) % 8);
            ctx.fillStyle = 'rgba(248,250,252,0.55)';
            ctx.fillRect(fx - 5 - sp, fy - 26 - Math.round(sp * 0.4), 4, 2);
            if (lit) this.drawGlow(ctx, fx, fy - 10, 18, '#ffd97d', pal);
        }

        // 3. Lake Kawaguchi (si === 4): Charming Swan Pedal Boats + Jumping Silver Fish
        if (si === 4) {
            [[0.26, 5.2, 0], [0.71, -4.1, 2.4]].forEach(([rx, spd, ph]) => {
                const bx = Math.round(((rx * this.w + this.t * spd) % (this.w + 120) + this.w + 120) % (this.w + 120) - 60);
                const bob = Math.round(Math.sin(this.t * 2.2 + ph));
                const d = spd >= 0 ? 1 : -1;
                ctx.fillStyle = 'rgba(248,250,252,0.45)'; ctx.fillRect(bx - 8, waterY + 2, 16, 1);
                ctx.fillStyle = '#f8fafc'; ctx.fillRect(bx - 6, waterY - 3 + bob, 12, 5);
                ctx.fillRect(bx + d * 4, waterY - 8 + bob, 2, 6);
                ctx.fillRect(bx + d * 4, waterY - 9 + bob, 3, 2);
                ctx.fillStyle = '#f97316'; ctx.fillRect(bx + d * 7, waterY - 8 + bob, 2, 1);
                ctx.fillStyle = '#cbd5e1'; ctx.fillRect(bx - 3, waterY - 4 + bob, 5, 2);
            });
            // Periodic jumping silver fish with expanding splash rings
            const fishCycle = this.t % 4.5;
            if (fishCycle < 0.72) {
                const u = fishCycle / 0.72;
                const fx = Math.round(this.w * 0.48 + (u - 0.5) * 18);
                const fy = waterY - Math.round(Math.sin(u * Math.PI) * 15);
                ctx.fillStyle = '#e2e8f0'; ctx.fillRect(fx - 2, fy - 1, 5, 2);
                ctx.fillStyle = '#94a3b8'; ctx.fillRect(fx - 3, fy - 1, 1, 3);
            }
            if (fishCycle > 0.65 && fishCycle < 1.65) {
                const r = Math.round((fishCycle - 0.65) * 14);
                ctx.save();
                ctx.globalAlpha = Math.max(0, 1 - (fishCycle - 0.65));
                ctx.strokeStyle = '#e0f2fe'; ctx.lineWidth = 1;
                ctx.beginPath(); ctx.ellipse(Math.round(this.w * 0.48 + 9), waterY + 1, r, Math.max(1, Math.round(r * 0.28)), 0, 0, Math.PI * 2); ctx.stroke();
                ctx.restore();
            }
        }

        // 4. Tōrō Nagashi: drifting paper river lanterns at dusk/night
        if (pal.litStrength > 0.22 && (si === 3 || si === 4)) {
            for (let k = 0; k < 5; k++) {
                const lx = Math.round(((this.t * (3.2 + k * 0.35) + k * 175 + si * 90) % (this.w + 80)) - 40);
                const ly = waterY + 3 + (k % 2) * 5;
                this.drawGlow(ctx, lx, ly - 1, 9, '#ff9f43', pal);
                ctx.fillStyle = '#78350f'; ctx.fillRect(lx - 3, ly, 6, 1);
                ctx.fillStyle = '#fde68a'; ctx.fillRect(lx - 2, ly - 3, 4, 3);
                ctx.fillStyle = 'rgba(255,180,80,0.45)'; ctx.fillRect(lx - 2, ly + 2, 4, 3);
            }
        }
    },

    // ======================= DEDICATED 2ND TRACK: DISTANT ELEVATED VIADUCT =======================
    farViaductLayer(ctx, pal, si) {
        const L = this.lay, w = this.w, y = L.farRail;
        const camOff = this.camX * 0.30 + 210 * si;
        const deckCol = pal.st.viaduct === 'concrete'
            ? kwMix('#9aa4b2', pal.haze, 0.35)
            : (pal.st.viaduct === 'stone' ? kwMix('#857f7a', pal.haze, 0.32) : kwMix('#6e553e', pal.haze, 0.28));
        const deckShd = kwMix(deckCol, pal.groundTint, 0.45);

        // Rhythmic viaduct piers reaching neatly down into nearLayer horizon
        this.cells(camOff, 58, (i, px) => {
            ctx.fillStyle = deckShd;
            ctx.fillRect(px + 20, y + 6, 7, Math.max(8, L.nearBase - y + 6));
            ctx.fillStyle = deckCol;
            ctx.fillRect(px + 20, y + 6, 3, Math.max(8, L.nearBase - y + 6));
            // Distant thin catenary pole
            ctx.fillStyle = kwMix(pal.ink, pal.haze, 0.50);
            ctx.fillRect(px + 23, y - 16, 1, 16);
            ctx.fillRect(px + 18, y - 14, 10, 1);
        });
        // Elevated bridge deck & parapet
        ctx.fillStyle = deckShd;
        ctx.fillRect(0, y + 3, w, 4);
        ctx.fillStyle = deckCol;
        ctx.fillRect(0, y, w, 4);
        ctx.fillStyle = kwMix(deckCol, '#ffffff', 0.22);
        ctx.fillRect(0, y, w, 1);
        // Subtle distant catenary wire (never cuts harshly across treeline!)
        ctx.save();
        ctx.globalAlpha = 0.24;
        ctx.fillStyle = kwMix(pal.ink, pal.haze, 0.55);
        ctx.fillRect(0, y - 11, w, 1);
        ctx.restore();
    },

    // Passing trains run EXCLUSIVELY on elevated farRail (zero collision possible!)
    passingTrainLayer(ctx, pal) {
        const pt = this.passTrain;
        if (!pt) return;
        const yRail = this.lay.farRail;
        const px = Math.round(pt.x);
        const lit = pal.litStrength > 0.16;

        if (pt.kind === 'shinkansen' || pt.kind === 'doctorYellow') {
            const isDoc = pt.kind === 'doctorYellow';
            const body = kwMix(isDoc ? '#facc15' : '#f1f5f9', pal.haze, 0.18);
            const stripe = isDoc ? '#1e3a8a' : '#1d72db';
            const carW = 28, carH = 9, gap = 2, nose = 13, cars = 4;
            const y = yRail - carH - 1;
            // Lead nose (left)
            for (let r = 0; r < carH; r++) {
                const nl = Math.round(nose * Math.pow(Math.min(1, (r + 1.2) / 7), 0.55));
                ctx.fillStyle = body; ctx.fillRect(px - nl, y + r, nl, 1);
                if (r === 6) { ctx.fillStyle = stripe; ctx.fillRect(px - nl, y + r, nl, 1); }
            }
            if (lit) {
                ctx.fillStyle = 'rgba(255,244,190,0.22)';
                const tx = px + cars * (carW + gap) - gap;
                if ((pt.dir || -1) < 0) ctx.fillRect(px - nose - 26, y + 4, 26, 5);
                else ctx.fillRect(tx + nose, y + 4, 26, 5);
            }
            ctx.fillStyle = (pt.dir || -1) < 0 ? '#fffbe0' : '#ff4d6d'; ctx.fillRect(px - nose + 1, y + 6, 2, 2);
            for (let c = 0; c < cars; c++) {
                const cx = px + c * (carW + gap);
                ctx.fillStyle = body; ctx.fillRect(cx, y, carW, carH);
                ctx.fillStyle = stripe; ctx.fillRect(cx, y + 6, carW, 1);
                for (let wx = cx + 2; wx < cx + carW - 3; wx += 5) {
                    ctx.fillStyle = lit ? '#ffe6a3' : '#7cc4fa'; ctx.fillRect(wx, y + 2, 3, 2);
                }
                if (c < cars - 1) { ctx.fillStyle = '#334155'; ctx.fillRect(cx + carW, y + 2, gap, carH - 2); }
            }
            const tx = px + cars * (carW + gap) - gap;
            for (let r = 0; r < carH; r++) {
                const nl = Math.round(nose * Math.pow(Math.min(1, (r + 1.2) / 7), 0.55));
                ctx.fillStyle = body; ctx.fillRect(tx, y + r, nl, 1);
            }
            ctx.fillStyle = (pt.dir || -1) < 0 ? '#ff4d6d' : '#fffbe0'; ctx.fillRect(tx + nose - 3, y + 6, 2, 2);
        } else if (pt.kind === 'freight') {
            const y = yRail - 10;
            // Blue EF210 electric locomotive
            ctx.fillStyle = kwMix('#1e40af', pal.haze, 0.22); ctx.fillRect(px, y, 22, 9);
            ctx.fillStyle = '#fef08a'; ctx.fillRect(px, y + 6, 2, 2);
            ctx.fillStyle = '#e0f2fe'; ctx.fillRect(px + 2, y + 2, 4, 2);
            // 4 container flatbed cars
            const cols = ['#b91c1c', '#15803d', '#0284c7', '#d97706'];
            for (let c = 0; c < 4; c++) {
                const cx = px + 24 + c * 28;
                ctx.fillStyle = '#334155'; ctx.fillRect(cx, y + 7, 26, 2);
                ctx.fillStyle = kwMix(cols[c], pal.haze, 0.22); ctx.fillRect(cx + 1, y + 1, 24, 6);
                ctx.fillStyle = 'rgba(255,255,255,0.22)'; ctx.fillRect(cx + 1, y + 1, 24, 1);
            }
        } else {
            // Distant Shonan local commuter
            const y = yRail - 10;
            for (let c = 0; c < 3; c++) {
                const cx = px + c * 30;
                ctx.fillStyle = kwMix('#15803d', pal.haze, 0.22); ctx.fillRect(cx, y, 28, 9);
                ctx.fillStyle = kwMix('#ea580c', pal.haze, 0.22); ctx.fillRect(cx, y + 5, 28, 2);
                for (let wx = cx + 3; wx < cx + 25; wx += 5) {
                    ctx.fillStyle = lit ? '#ffe6a3' : '#93c5fd'; ctx.fillRect(wx, y + 2, 3, 2);
                }
            }
            ctx.fillStyle = '#fffbe0'; ctx.fillRect(px, y + 6, 2, 2);
        }
    },

    // ======================= NEAR LAYER (parallax 0.48) =======================
    isNearPocket(i, si) {
        return Math.sin(i * 0.72 + si * 1.7) > -0.05;
    },

    nearLayer(ctx, pal, si) {
        const st = pal.st, L = this.lay, camOff = this.camX * 0.48 + 777 * si;
        const base = L.nearBase;
        const sway = Math.sin(this.t * 0.9) * (1.2 + this.windBoost);
        const wallCols = ['#d4cab5', '#c3c6cf', '#dfd5c2', '#b3c2c0'];
        const roofCols = ['#4d5466', '#5b4f58', '#3f5a60', '#6a5b52'];

        if (st.near === 'seaside') {
            ctx.fillStyle = kwMix('#75808a', pal.groundTint, pal.dark * 0.65); ctx.fillRect(0, base - 10, this.w, 14);
            ctx.fillStyle = kwMix('#9aa5b0', pal.groundTint, pal.dark * 0.55); ctx.fillRect(0, base - 10, this.w, 2);
        }

        this.cells(camOff, 108, (i, x) => {
            if (!this.isNearPocket(i, si)) return;
            const r = kwHash(i * 5.31 + si * 91);
            const r2 = kwHash(i * 2.77 + si * 13);
            const dx = Math.floor(r2 * 26);
            const sv = 0.92 + r * 0.22;
            const ci = Math.floor(r2 * 4);
            const px = x + dx;
            switch (st.near) {
                case 'cityLow':
                    if (r < 0.36) this.apartment(ctx, px, base, 34 + Math.floor(r2 * 10), 34 + Math.floor(r * 28), wallCols[ci], pal, i * 3, r2 > 0.45, si);
                    else if (r < 0.64) this.house(ctx, px + 8, base, sv, wallCols[ci], roofCols[ci], pal, i + 1);
                    else this.tree(ctx, px + 32, base, 1.05 + r * 0.18, pal, sway);
                    break;
                case 'shops':
                    if (r < 0.62) this.apartment(ctx, px + 4, base, 40, 32 + Math.floor(r * 26), wallCols[ci], pal, i * 3, true, si);
                    else this.tree(ctx, px + 32, base, 1.1, pal, sway);
                    break;
                case 'machiya':
                    if (r < 0.64) this.machiya(ctx, px + 4, base, sv, pal, i);
                    else this.tree(ctx, px + 32, base, 1.14, pal, sway, SEASON_DEFS.autumn.leaf);
                    break;
                case 'seaside':
                    if (r < 0.45) this.kuromatsu(ctx, px + 28, base - 8, 0.94 + r2 * 0.14, pal);
                    else if (r < 0.72) this.stoneLantern(ctx, px + 28, base - 8, 0.9, pal);
                    else this.house(ctx, px + 8, base - 8, 0.94, '#dfd3b8', '#4f5566', pal, i + 1);
                    break;
                case 'pampas':
                    if (r < 0.56) {
                        for (let g = 0; g < 9; g++) {
                            const gh = 13 + Math.floor(kwHash(i * 7 + g) * 12);
                            const gs = Math.round(Math.sin(this.t * 1.5 + g + i) * 1.5);
                            this.pxLine(ctx, px + g * 6, base, px + g * 6 + gs, base - gh, '#a87d28', 1);
                            ctx.fillStyle = '#f4e3a1'; ctx.fillRect(px + g * 6 + gs - 1, base - gh - 3, 2, 4);
                        }
                    } else this.tree(ctx, px + 28, base, 1.14, pal, sway, SEASON_DEFS.autumn.leaf);
                    break;
                case 'gassho':
                    if (r < 0.56) this.gassho(ctx, px + 34, base, 0.78 + (r2 > 0.6 ? 0.12 : 0), pal, true);
                    else this.pine(ctx, px + 32, base, 1.12 + r2 * 0.14, pal);
                    break;
                case 'lavender':
                    if (r < 0.52) this.birch(ctx, px + 30, base, 0.9 + r2 * 0.15, sway * 0.5, pal);
                    break;
            }
        });
    },

    // ======================= LIVING TRACKSIDE VIGNETTES (1.0x WORLD SPACE, ZERO POP-IN!) =======================
    vignetteLayer(ctx, pal, si) {
        const L = this.lay, sea = pal.sea;
        const base = L.nearBase + 22;
        const pools = {
            0: ['buffaloKite', 'cyclistsDog', 'yataiFestival', 'koinobori', 'hanamiPicnic', 'trainspotters', 'trackSafetyCrew'],
            1: ['yataiFestival', 'cyclistsDog', 'fisherHeron', 'koinobori', 'windmillSunflowers', 'trainspotters', 'trackSafetyCrew'],
            2: ['miyajimaDeer', 'yataiFestival', 'paddyKakashi', 'inariShrine', 'trainspotters', 'trackSafetyCrew'],
            3: ['miyajimaDeer', 'fisherHeron', 'hanamiPicnic', 'trainspotters'],
            4: ['buffaloKite', 'paddyKakashi', 'cyclistsDog', 'inariShrine', 'trainspotters', 'trackSafetyCrew'],
            5: ['yukidarumaOnsen', 'kamakuraHut', 'cyclistsDog', 'trackSafetyCrew'],
            6: ['buffaloKite', 'hokkaidoFarm', 'windmillSunflowers', 'koinobori', 'trainspotters']
        };
        const pool = pools[si] || pools[0];
        const cellW = 420;

        this.cells(this.camX, cellW, (vi, x) => {
            const worldX = vi * cellW + 210;
            if (this.isBridgeWorldX(worldX, 210)) return;
            if (this.isTunnelWorldX(worldX, 140)) return;
            if (this.activeStation && Math.abs(worldX - this.activeStation.wx) < (this.activeStation.width / 2 + 130)) return;
            if (this.activeCrossing && Math.abs(worldX - this.activeCrossing.wx) < 160) return;
            if (this.episode === 'breakdown' && Math.abs(worldX - this.trainWorldX) < 180) return;
            const r = kwHash(vi * 9.17 + si * 37);
            const vx = Math.round(worldX - this.camX);
            const kind = pool[Math.abs(Math.floor(r * pool.length + vi)) % pool.length];

            switch (kind) {
                case 'buffaloKite': {
                    this.pxBuffalo(ctx, vx - 28, base, 1, this.t + vi, true);
                    const runX = vx + Math.round(Math.sin(this.t * 0.8 + vi) * 14);
                    this.pxKid(ctx, runX - 2, base + 4, '#ef4444', 'conical', this.t * 6 + vi, true);
                    this.pxKite(ctx, runX + 2, base - 9, runX - 36, base - 72, '#f43f5e', '#fde047', vi);
                    break;
                }
                case 'cyclistsDog': {
                    ctx.fillStyle = sea.snow ? '#cbd5e1' : kwMix('#b89f72', pal.groundTint, pal.dark * 0.65);
                    ctx.fillRect(vx - 54, base + 2, 108, 4);
                    const cx = vx + Math.round(((this.t * 14 + vi * 37) % 80) - 40);
                    [[0, '#0ea5e9'], [-26, '#f43f5e']].forEach(([off, col]) => {
                        const bx = cx + off;
                        this.pxCircle(ctx, bx - 5, base - 2, 3, '#1e293b');
                        this.pxCircle(ctx, bx + 5, base - 2, 3, '#1e293b');
                        this.pxLine(ctx, bx - 5, base - 2, bx, base - 7, col, 1);
                        this.pxLine(ctx, bx + 5, base - 2, bx, base - 7, col, 1);
                        ctx.fillStyle = col; ctx.fillRect(bx - 2, base - 13, 5, 6);
                        ctx.fillStyle = '#fcd5b5'; ctx.fillRect(bx - 1, base - 17, 4, 4);
                    });
                    const dx = cx - 40, hop = Math.abs(Math.round(Math.sin(this.t * 9 + vi)));
                    ctx.fillStyle = '#d97706'; ctx.fillRect(dx - 4, base - 5 - hop, 8, 4);
                    ctx.fillRect(dx + 3, base - 7 - hop, 4, 4);
                    break;
                }
                case 'yataiFestival': {
                    const yx = vx - 18;
                    ctx.fillStyle = '#5c3824'; ctx.fillRect(yx, base - 18, 36, 16);
                    ctx.fillStyle = '#ffe39a'; ctx.fillRect(yx + 4, base - 15, 28, 7);
                    for (let ax = yx - 3; ax < yx + 39; ax += 4) {
                        ctx.fillStyle = ((ax - yx) & 4) ? '#dc2626' : '#fef2f2';
                        ctx.fillRect(ax, base - 23, 4, 5);
                    }
                    [yx + 2, yx + 34].forEach(lx => {
                        if (pal.litStrength > 0.1) this.drawGlow(ctx, lx, base - 14, 10, '#ff9a3d', pal);
                        ctx.fillStyle = '#ef4444'; ctx.fillRect(lx - 2, base - 16, 4, 5);
                    });
                    this.pxPerson(ctx, yx - 10, base + 2, { shirt: '#ec4899' });
                    this.pxPerson(ctx, yx + 44, base + 2, { shirt: '#6366f1', wave: true });
                    break;
                }
                case 'koinobori': {
                    ctx.fillStyle = '#78502e'; ctx.fillRect(vx - 1, base - 48, 2, 50);
                    [[base - 43, 20, '#1e293b'], [base - 34, 16, '#ef4444'], [base - 26, 12, '#0ea5e9']].forEach(([cy, len, col], idx) => {
                        for (let k = 0; k < len; k++) {
                            const wy = Math.round(Math.sin(this.t * 4.5 + vi + idx + k * 0.45) * 1.4);
                            ctx.fillStyle = col; ctx.fillRect(vx + 5 + k, cy + wy, 1, 5);
                        }
                    });
                    this.pxKid(ctx, vx - 14, base + 2, '#ef4444', '#2b1e19', this.t * 4 + vi, true);
                    break;
                }
                case 'miyajimaDeer': {
                    this.stoneLantern(ctx, vx - 2, base + 2, 0.78, pal);
                    [vx - 24, vx + 22].forEach((dx, idx) => {
                        ctx.fillStyle = '#b47440'; ctx.fillRect(dx - 6, base - 11, 12, 6);
                        ctx.fillRect(dx + 4, base - 16, 5, 6);
                        ctx.fillStyle = '#8a5228'; ctx.fillRect(dx - 5, base - 5, 2, 5); ctx.fillRect(dx + 3, base - 5, 2, 5);
                        if (idx === 0) this.pxLine(ctx, dx + 5, base - 16, dx + 8, base - 22, '#e5d3b3', 1);
                    });
                    break;
                }
                case 'paddyKakashi': {
                    ctx.fillStyle = '#8b6f47'; ctx.fillRect(vx - 46, base - 8, 92, 18);
                    ctx.fillStyle = pal.sky[4]; ctx.fillRect(vx - 43, base - 6, 86, 14);
                    const kx = vx + 22;
                    ctx.fillStyle = '#78350f'; ctx.fillRect(kx, base - 22, 2, 22); ctx.fillRect(kx - 8, base - 16, 18, 2);
                    ctx.fillStyle = '#2563eb'; ctx.fillRect(kx - 4, base - 16, 10, 9);
                    ctx.fillStyle = '#e5c16c'; ctx.fillRect(kx - 5, base - 22, 12, 2);
                    this.pxPerson(ctx, vx - 18, base + 1, { shirt: '#3b82f6', hat: 'conical' });
                    break;
                }
                case 'fisherHeron': {
                    ctx.fillStyle = kwMix('#3b82b6', pal.groundTint, pal.dark * 0.55); ctx.fillRect(vx - 44, base - 4, 88, 12);
                    ctx.fillStyle = '#78350f'; ctx.fillRect(vx - 42, base - 7, 30, 3);
                    this.pxPerson(ctx, vx - 20, base - 7, { shirt: '#15803d', hat: 'conical' });
                    this.pxLine(ctx, vx - 16, base - 14, vx + 4, base - 22, '#a16207', 1);
                    this.pxLine(ctx, vx + 4, base - 22, vx + 4, base + 1, 'rgba(255,255,255,0.7)', 1);
                    break;
                }
                case 'hanamiPicnic': {
                    ctx.fillStyle = '#2563eb'; ctx.fillRect(vx - 18, base - 1, 36, 6);
                    const greet = Math.abs(worldX - this.trainWorldX) < 120;
                    this.pxPerson(ctx, vx - 11, base + 1, { shirt: '#ec4899', wave: true, emote: greet ? 'heart' : '' });
                    this.pxPerson(ctx, vx + 11, base + 1, { shirt: '#0ea5e9', wave: true, emote: greet ? 'note' : '' });
                    break;
                }
                case 'inariShrine': {
                    ctx.fillStyle = kwMix('#78716c', pal.groundTint, 0.28 + pal.dark * 0.45);
                    ctx.fillRect(vx - 28, base - 2, 56, 4);
                    ctx.fillStyle = kwMix('#a8a29e', pal.groundTint, 0.35 + pal.dark * 0.45);
                    ctx.fillRect(vx - 28, base - 2, 56, 1);
                    ctx.fillStyle = '#5c3824'; ctx.fillRect(vx - 8, base - 18, 16, 16);
                    ctx.fillStyle = pal.lit ? '#ffe39a' : '#d6cab0'; ctx.fillRect(vx - 3, base - 12, 6, 6);
                    this.roof(ctx, vx, base - 18, 20, 7, 3, pal.roof, pal.roofHi, sea.snow, pal);
                    ctx.fillStyle = pal.torii; ctx.fillRect(vx - 24, base - 22, 2, 20); ctx.fillRect(vx - 12, base - 22, 2, 20);
                    ctx.fillRect(vx - 27, base - 22, 20, 2);
                    break;
                }
                case 'windmillSunflowers': {
                    const wx = vx - 26;
                    for (let r = 0; r < 34; r++) {
                        const hw = Math.round(9 - r * 0.16);
                        ctx.fillStyle = r > 26 ? '#dc2626' : '#f8fafc';
                        ctx.fillRect(wx - hw, base - r, hw * 2, 1);
                    }
                    const hubY = base - 28;
                    for (let s = 0; s < 4; s++) {
                        const a = (s * Math.PI) / 2 + this.t * 0.75;
                        this.pxLine(ctx, wx, hubY, wx + Math.cos(a) * 18, hubY + Math.sin(a) * 18, '#78350f', 2);
                    }
                    for (let f = 0; f < 8; f++) {
                        const sx = vx - 2 + f * 7;
                        ctx.fillStyle = '#15803d'; ctx.fillRect(sx, base - 10, 1, 10);
                        ctx.fillStyle = '#facc15'; ctx.fillRect(sx - 2, base - 12, 5, 5);
                    }
                    break;
                }
                case 'hokkaidoFarm': {
                    ctx.fillStyle = '#f8fafc'; ctx.fillRect(vx - 54, base - 8, 108, 2); ctx.fillRect(vx - 54, base - 3, 108, 2);
                    [4, 24, 42].forEach(ox => {
                        const cx = vx + ox;
                        ctx.fillStyle = '#f8fafc'; ctx.fillRect(cx - 7, base - 10, 14, 7);
                        ctx.fillStyle = '#0f172a'; ctx.fillRect(cx - 4, base - 10, 5, 4);
                        ctx.fillRect(cx - 6, base - 3, 2, 4); ctx.fillRect(cx + 4, base - 3, 2, 4);
                    });
                    break;
                }
                case 'yukidarumaOnsen': {
                    this.pxCircle(ctx, vx, base - 4, 8, pal.snowLit);
                    this.pxCircle(ctx, vx, base - 15, 5, pal.snowLit);
                    ctx.fillStyle = '#dc2626'; ctx.fillRect(vx - 4, base - 23, 8, 5);
                    this.pxKid(ctx, vx - 18, base + 2, '#ef4444', '#1d4ed8', this.t * 3, true);
                    break;
                }
                case 'kamakuraHut': {
                    if (pal.litStrength > 0.1) this.drawGlow(ctx, vx, base - 7, 19, '#ffb347', pal);
                    this.pxEllipse(ctx, vx, base - 1, 17, 14, pal.snowShd);
                    this.pxEllipse(ctx, vx, base - 1, 16, 13, pal.snowLit);
                    ctx.fillStyle = '#ff9f43'; ctx.fillRect(vx - 5, base - 10, 10, 10);
                    ctx.fillStyle = '#fde68a'; ctx.fillRect(vx - 3, base - 8, 6, 7);
                    break;
                }
                case 'trainspotters': {
                    // Tori-tetsu photographers with tripod cameras snapping flashes when the train nears!
                    this.pxPerson(ctx, vx - 12, base + 2, { shirt: '#0284c7', hair: '#1e293b' });
                    this.pxPerson(ctx, vx + 16, base + 2, { shirt: '#ea580c', hair: '#47303c', wave: Math.abs(worldX - this.trainWorldX) > 220, emote: Math.abs(worldX - this.trainWorldX) < 120 ? 'note' : '' });
                    // Tripod + DSLR telephoto lens
                    [vx - 4, vx + 8].forEach((tx, idx) => {
                        this.pxLine(ctx, tx, base - 9, tx - 4, base + 2, '#334155', 1);
                        this.pxLine(ctx, tx, base - 9, tx + 4, base + 2, '#334155', 1);
                        ctx.fillStyle = '#0f172a'; ctx.fillRect(tx - 2, base - 12, 5, 3);
                        ctx.fillStyle = '#94a3b8'; ctx.fillRect(tx + 3, base - 11, 2, 2);
                        // Camera shutter flash sparkle when hero train passes nearby!
                        if (Math.abs(worldX - this.trainWorldX) < 160 && Math.floor(this.t * 4 + idx * 1.7) % 5 === 0) {
                            this.pxDitherCircle(ctx, tx + 4, base - 10, 8, '#ffffff', 0.65);
                            ctx.fillStyle = '#ffffff';
                            ctx.fillRect(tx + 3, base - 14, 2, 8);
                            ctx.fillRect(tx, base - 11, 8, 2);
                        }
                    });
                    break;
                }
                case 'trackSafetyCrew': {
                    // JR trackside safety crew in hardhats & high-vis vests by a steel relay cabinet
                    this.litBox(ctx, vx - 22, base - 16, 12, 16, '#94a3b8', pal);
                    ctx.fillStyle = '#475569'; ctx.fillRect(vx - 20, base - 12, 8, 1);
                    this.pxPerson(ctx, vx + 2, base + 2, { shirt: '#334155', highVis: true, hat: 'hardhat', flag: true });
                    this.pxPerson(ctx, vx + 16, base + 2, { shirt: '#334155', highVis: true, hat: 'hardhat', wave: this.trainVel > 10, emote: Math.abs(worldX - this.trainWorldX) < 120 ? 'ok' : '' });
                    break;
                }
            }
        });

        // Cozy Shirakawa-go nighttime snow lanterns (yukidōrō) along embankment
        if (si === 5 && pal.litStrength > 0.18) {
            this.cells(this.camX, 240, (li, lx) => {
                const wx = li * 240 + 120;
                if (this.isBridgeWorldX(wx, 60) || this.isTunnelWorldX(wx, 60)) return;
                if (this.activeStation && Math.abs(wx - this.activeStation.wx) < this.activeStation.width * 0.5 + 40) return;
                const y = L.nearBase + 20;
                const flicker = 0.85 + 0.15 * Math.sin(this.t * 8 + li * 2.1);
                this.drawGlow(ctx, lx, y - 5, Math.round(12 * flicker), '#ffb347', pal);
                this.pxEllipse(ctx, lx, y - 3, 7, 5, pal.snowShd);
                this.pxEllipse(ctx, lx, y - 4, 6, 4, pal.snowLit);
                ctx.fillStyle = '#ff9f43'; ctx.fillRect(lx - 2, y - 5, 4, 4);
                ctx.fillStyle = '#fef08a'; ctx.fillRect(lx - 1, y - 4, 2, 2);
            });
        }
    },

    // ======================= MAIN TRACK, POLES & DYNAMIC 3-ASPECT SIGNALS =======================
    trackGroundLayer(ctx, pal) {
        const L = this.lay, w = this.w, sea = pal.sea, st = pal.st;
        const strip = st.ground === 'water'
            ? [kwMix('#c7b78e', pal.groundTint, pal.dark * 0.72), kwMix('#b09f76', pal.groundTint, pal.dark * 0.72)]
            : (sea.snow ? [pal.snowShd, kwMix(pal.snowShd, '#738da8', 0.25)] : [kwMix(pal.grass[1], '#000000', 0.16), kwMix(pal.grass[0], '#000000', 0.08)]);
        ctx.fillStyle = strip[0]; ctx.fillRect(0, L.nearBase, w, L.rail - L.nearBase);
        ctx.fillStyle = strip[1]; ctx.fillRect(0, L.nearBase + Math.round((L.rail - L.nearBase) * 0.52), w, L.rail - L.nearBase);
        this.cells(this.camX, 32, (i, x) => {
            ctx.fillStyle = pal.woodDk; ctx.fillRect(x, L.nearBase - 2, 2, 7);
            if (sea.snow) { ctx.fillStyle = pal.snowLit; ctx.fillRect(x - 1, L.nearBase - 3, 4, 1); }
        });
        ctx.fillStyle = pal.wood; ctx.fillRect(0, L.nearBase + 1, w, 1);
    },

    trackRailLayer(ctx, pal) {
        const L = this.lay, w = this.w, h = this.h, sea = pal.sea;
        const wireY = L.rail - 37;
        // Overhead catenary poles behind train (skip inside hillside tunnels!)
        this.cells(this.camX, 148, (i, x) => {
            if (this.isTunnelWorldX(i * 148, 22)) return;
            ctx.fillStyle = pal.ink;
            ctx.fillRect(x, wireY - 9, 3, L.rail - (wireY - 9));
            ctx.fillRect(x - 10, wireY - 5, 23, 1);
            ctx.fillRect(x, wireY - 2, 10, 1);
            // Warm small trackside lamp at night
            if (pal.litStrength > 0.25 && i % 3 === 0) {
                this.drawGlow(ctx, x + 7, wireY - 1, 13, '#ffe08a', pal);
                ctx.fillStyle = '#fff5c2'; ctx.fillRect(x + 6, wireY - 2, 3, 2);
            }
        });
        ctx.fillStyle = kwMix(pal.ink, pal.haze, 0.35);
        ctx.fillRect(0, wireY, w, 1);

        // Dynamic 3-Aspect Railway Block Signal
        const drawSignalAt = (sx) => {
            if (sx < -20 || sx > w + 20) return;
            ctx.fillStyle = '#334155'; ctx.fillRect(sx, L.rail - 44, 3, 44);
            ctx.fillStyle = '#0f172a'; ctx.fillRect(sx - 3, L.rail - 54, 9, 17);
            const asp = this.signalAspect;
            const redOn = asp === 'red' || (asp === 'redBlink' && Math.floor(this.t * 4.5) % 2 === 0);
            const yelOn = asp === 'yellow';
            const grnOn = asp === 'green';
            if (redOn) this.pxDitherCircle(ctx, sx + 1, L.rail - 50, 9, '#ff2a4d', 0.52);
            if (yelOn) this.pxDitherCircle(ctx, sx + 1, L.rail - 46, 8, '#facc15', 0.46);
            if (grnOn && pal.litStrength > 0.15) this.pxDitherCircle(ctx, sx + 1, L.rail - 42, 7, '#22c55e', 0.34);
            ctx.fillStyle = redOn ? '#ff3b5c' : '#3d151c'; ctx.fillRect(sx, L.rail - 51, 3, 3);
            ctx.fillStyle = yelOn ? '#fde047' : '#3d2d0a'; ctx.fillRect(sx, L.rail - 47, 3, 3);
            ctx.fillStyle = grnOn ? '#4ade80' : '#0f361d'; ctx.fillRect(sx, L.rail - 43, 3, 3);
        };
        // Permanent world-grid 3-aspect railway block signals (skipping bridges, tunnels & station interiors)
        this.cells(this.camX, 520, (i, sx) => {
            const worldX = i * 520;
            if (this.isBridgeWorldX(worldX, 90)) return;
            if (this.isTunnelWorldX(worldX, 40)) return;
            if (this.activeStation && Math.abs(worldX - this.activeStation.wx) < (this.activeStation.width / 2 + 40)) return;
            drawSignalAt(sx);
        });
        if (this.activeStation) {
            drawSignalAt(Math.round(this.activeStation.wx + Math.round(this.activeStation.width * 0.30) - this.camX));
        }
        if (this.activeBreakdown && this.epPhase !== 'sputter') {
            drawSignalAt(Math.round(this.trainWorldX + 168 - this.camX));
        }

        // Ballast bed + sleepers + gleaming twin-tone steel rail top precisely at L.rail - 2
        ctx.fillStyle = kwMix('#5a606b', pal.groundTint, pal.dark * 0.65); ctx.fillRect(0, L.rail - 2, w, 6);
        const so = ((Math.floor(this.camX) % 9) + 9) % 9;
        for (let x = -so; x < w; x += 9) { ctx.fillStyle = '#3d332f'; ctx.fillRect(Math.round(x), L.rail + 1, 5, 2); }
        ctx.fillStyle = '#d4dce6'; ctx.fillRect(0, L.rail - 2, w, 1);
        ctx.fillStyle = '#8b93a0'; ctx.fillRect(0, L.rail - 1, w, 1);

        // Embankment foreground turf
        const eb = sea.snow ? [pal.snowShd, pal.snowLit] : [pal.grass[0], kwMix(pal.grass[1], '#000000', 0.1)];
        ctx.fillStyle = eb[0]; ctx.fillRect(0, L.rail + 5, w, h - L.rail);
        ctx.fillStyle = kwMix(eb[0], '#000000', 0.18); ctx.fillRect(0, L.rail + Math.round((h - L.rail) * 0.54), w, h);
        ctx.fillStyle = eb[1]; ctx.fillRect(0, L.rail + 5, w, 2);
        const go = ((Math.floor(this.camX) % 16) + 16) % 16;
        for (let x = -go; x < w; x += 16) {
            const gh = 3 + Math.floor(kwHash(Math.floor((x + this.camX) / 16)) * 4);
            ctx.fillStyle = sea.snow ? pal.snowLit : pal.grass[2];
            ctx.fillRect(Math.round(x), L.rail + 9 + (Math.abs(Math.floor(x)) % 6), 2, gh);
        }
    },

    // ======================= PERMANENT STEEL TRUSS BRIDGES (NEVER POP IN/OUT!) =======================
    railwayBackLayer(ctx, pal, si) {
        const L = this.lay, h = this.h, period = this.WORLD_CELL;
        this.cells(this.camX, period, (ri, cellX) => {
            const bx = cellX + 180, wB = 280;
            if (bx + wB < -20 || bx > this.w + 20) return;
            ctx.fillStyle = kwMix('#2b6cb0', pal.groundTint, pal.dark * 0.55); ctx.fillRect(bx, L.nearBase + 6, wB, h - L.nearBase);
            ctx.fillStyle = kwMix('#1e4e8c', pal.groundTint, pal.dark * 0.55); ctx.fillRect(bx, L.rail + 18, wB, h - L.rail);
            for (let ry = L.nearBase + 12; ry < h; ry += 10) {
                ctx.fillStyle = '#93c5fd';
                const rx = bx + 12 + Math.round((this.t * 14 + ry * 7) % (wB - 40));
                ctx.fillRect(rx, ry, 18, 1);
            }
            // Dynamic shimmering train window & headlight reflections on bridge river at dusk/night!
            if (pal.litStrength > 0.10) {
                const halfLen = Math.round(this.getTrainTotalLen(this.getTrainSpec()) / 2);
                const trainSX = Math.round(this.trainWorldX - this.camX);
                const ovL = Math.max(bx + 2, trainSX - halfLen);
                const ovR = Math.min(bx + wB - 2, trainSX + halfLen);
                if (ovR > ovL) {
                    ctx.save();
                    const ra = kwClamp(pal.litStrength * 0.48, 0.08, 0.44);
                    ctx.globalAlpha = ra;
                    for (let ry = L.rail + 18; ry < h - 2; ry += 4) {
                        const waveOff = Math.round(Math.sin(this.t * 6 + ry * 0.45) * 3);
                        for (let wx = ovL + 4; wx < ovR - 6; wx += 14) {
                            ctx.fillStyle = '#ffd97d';
                            ctx.fillRect(wx + waveOff, ry, 8, 2);
                        }
                    }
                    // Headlight cone shimmering reflection ahead of nose
                    const hlL = Math.max(bx + 2, trainSX + halfLen);
                    const hlR = Math.min(bx + wB - 2, trainSX + halfLen + 48);
                    if (hlR > hlL) {
                        ctx.globalAlpha = ra * 0.85;
                        for (let ry = L.rail + 18; ry < h - 2; ry += 5) {
                            const waveOff = Math.round(Math.sin(this.t * 7 + ry * 0.6) * 2);
                            ctx.fillStyle = '#fef9c3';
                            ctx.fillRect(hlL + waveOff, ry, hlR - hlL, 2);
                        }
                    }
                    ctx.restore();
                }
            }
            [bx - 14, bx + wB - 2].forEach(ax => {
                ctx.fillStyle = '#94a3b8'; ctx.fillRect(ax, L.nearBase + 2, 16, h - L.nearBase);
            });
            [bx + 86, bx + 184].forEach(px => {
                ctx.fillStyle = '#94a3b8'; ctx.fillRect(px, L.rail + 4, 12, h - L.rail);
            });
            const topY = L.rail - 40;
            ctx.fillStyle = '#7f1d1d';
            ctx.fillRect(bx, topY, wB, 3);
            ctx.fillRect(bx, topY, 3, L.rail - topY);
            ctx.fillRect(bx + wB - 3, topY, 3, L.rail - topY);
            for (let k = 0; k < 6; k++) {
                const x0 = bx + k * (wB / 6), x1 = x0 + wB / 12, x2 = x0 + wB / 6;
                this.pxLine(ctx, x0, L.rail - 2, x1, topY + 2, '#7f1d1d', 2);
                this.pxLine(ctx, x1, topY + 2, x2, L.rail - 2, '#7f1d1d', 2);
            }
            ctx.fillStyle = '#991b1b'; ctx.fillRect(bx, L.rail, wB, 8);
            ctx.fillStyle = '#cbd5e1'; ctx.fillRect(bx, L.rail - 2, wB, 1);
        });
    },

    railwayFrontLayer(ctx, pal, si) {
        const L = this.lay, period = this.WORLD_CELL;
        this.cells(this.camX, period, (ri, cellX) => {
            const bx = cellX + 180, wB = 280;
            if (bx + wB < -20 || bx > this.w + 20) return;
            const topY = L.rail - 42;
            ctx.fillStyle = '#dc2626';
            ctx.fillRect(bx, topY, wB, 3);
            ctx.fillRect(bx, L.rail - 1, wB, 2);
            for (let k = 0; k < 6; k++) {
                const x0 = bx + k * (wB / 6), x1 = x0 + wB / 12, x2 = x0 + wB / 6;
                this.pxLine(ctx, x0, L.rail - 1, x1, topY + 2, '#dc2626', 2);
                this.pxLine(ctx, x1, topY + 2, x2, L.rail - 1, '#dc2626', 2);
            }
        });
    },

    // ======================= PERMANENT WINDOWED HILLSIDE TUNNELS (ODD CELLS ONLY) =======================
    tunnelBackLayer(ctx, pal, si) {
        const L = this.lay, period = this.WORLD_CELL;
        this.cells(this.camX, period, (ri, cellX) => {
            if (Math.abs(ri) % 2 !== 1) return;
            const tx = cellX + 1480, wT = 320;
            if (tx + wT < -40 || tx > this.w + 40) return;
            const topY = L.rail - 56;
            // Deep recessed rock cavern behind train
            ctx.fillStyle = '#090d18';
            ctx.fillRect(tx, topY, wT, L.rail - topY + 2);
            ctx.fillStyle = '#141c2f';
            ctx.fillRect(tx + 12, topY + 6, wT - 24, 6);
            // 5 warm recessed tunnel safety bulkhead lamps
            for (let k = 0; k < 5; k++) {
                const lx = tx + 44 + k * 58;
                this.drawGlow(ctx, lx, L.rail - 36, 13, '#fde68a', { litStrength: Math.max(0.45, pal.litStrength) });
                ctx.fillStyle = '#fde68a';
                ctx.fillRect(lx - 3, L.rail - 37, 6, 3);
            }
        });
    },

    getTunnelFrontCanvas(si, pal, hasTorii) {
        const key = `${si}_${Math.floor(this.dayTime * 3)}_${pal.sea.snow ? 1 : 0}_${hasTorii ? 1 : 0}`;
        if (this.tunnelFrontCache[key]) return this.tunnelFrontCache[key];

        const wT = 320, leftPad = 24, topOff = 165;
        const off = document.createElement('canvas');
        off.width = wT + leftPad * 2;
        off.height = topOff + 4;
        const c = off.getContext('2d');
        if (c) {
            c.imageSmoothingEnabled = false;
            const names = ['桜トンネル', '都会トンネル', '京都トンネル', '宮島トンネル', '富士トンネル', '雪トンネル', '富良野トンネル'];
            const tName = names[si % names.length];
            const stoneCol = kwMix('#6b7280', pal.groundTint, pal.dark * 0.55);
            const stoneDk = kwMix('#334155', pal.groundTint, pal.dark * 0.6);
            const hillCol = pal.sea.snow ? pal.snowShd : kwMix(pal.midHill || '#466a4b', pal.groundTint, pal.dark * 0.5);
            const tx = leftPad;
            const railY = topOff;

            // 1. Lush grounded forested hillside mound capping the tunnel gallery
            this.litMound(c, tx + Math.floor(wT / 2), railY - 54, Math.floor(wT * 0.56), 54, hillCol, pal);
            for (let k = 0; k < 7; k++) {
                const trX = tx + 38 + k * 40;
                const d = Math.abs(trX - (tx + wT / 2)) / (wT * 0.56);
                const trY = railY - 54 - Math.round(Math.max(0, 1 - d * d) * 44);
                if (pal.sea.snow) this.pine(c, trX, trY + 4, 0.72 + (k % 2) * 0.14, pal);
                else this.tree(c, trX, trY + 4, 0.72 + (k % 2) * 0.12, pal, 0, si === 2 ? SEASON_DEFS.autumn.leaf : null);
            }
            if (hasTorii) {
                const mx = tx + Math.floor(wT * 0.5);
                const my = railY - 96;
                c.fillStyle = pal.torii;
                c.fillRect(mx - 6, my - 12, 2, 13);
                c.fillRect(mx + 4, my - 12, 2, 13);
                c.fillRect(mx - 9, my - 13, 18, 2);
                c.fillRect(mx - 7, my - 9, 14, 1);
            }
            // 2. Top concrete/stone gallery lintel
            this.litBox(c, tx, railY - 60, wT, 16, stoneCol, pal);
            c.fillStyle = stoneDk;
            c.fillRect(tx, railY - 46, wT, 2);
            // 3. Left & Right solid portal pillars (24px wide) with hazard stripes
            [tx, tx + wT - 24].forEach(px => {
                this.litBox(c, px, railY - 60, 24, 62, stoneCol, pal);
                for (let sy = railY - 32; sy < railY; sy += 6) {
                    c.fillStyle = ((sy / 6) & 1) ? '#facc15' : '#0f172a';
                    c.fillRect(px + (px === tx ? 2 : 18), sy, 4, 4);
                }
            });
            // 4. 4 interior stone arch piers (14px wide) leaving 5 wide arched viewing windows (~42px each)
            for (let p = 0; p < 4; p++) {
                const px = tx + 24 + 44 + p * 56;
                this.litBox(c, px, railY - 44, 14, 46, stoneDk, pal);
                c.fillStyle = stoneCol;
                c.fillRect(px, railY - 44, 4, 46);
            }
            c.fillStyle = stoneCol;
            for (let wIdx = 0; wIdx < 5; wIdx++) {
                const wx = tx + 24 + wIdx * 56;
                c.fillRect(wx, railY - 44, 7, 3);
                c.fillRect(wx, railY - 41, 3, 3);
                c.fillRect(wx + 37, railY - 44, 7, 3);
                c.fillRect(wx + 41, railY - 41, 3, 3);
            }
            // 5. Regional Japanese Tunnel Nameplate above the left entrance portal
            const npX = tx + 2, npY = railY - 58;
            c.fillStyle = '#0f172a'; c.fillRect(npX, npY, 54, 11);
            c.fillStyle = '#cbd5e1'; c.fillRect(npX + 1, npY + 1, 52, 9);
            c.font = 'bold 7px "DotGothic16", "Noto Sans JP", sans-serif';
            c.textAlign = 'center';
            c.fillStyle = '#0f172a';
            c.fillText(tName, npX + 27, npY + 8);
        }
        this.tunnelFrontCache[key] = off;
        this.tunnelFrontOrder.push(key);
        if (this.tunnelFrontOrder.length > 10) {
            const oldKey = this.tunnelFrontOrder.shift();
            delete this.tunnelFrontCache[oldKey];
        }
        return off;
    },

    tunnelFrontLayer(ctx, pal, si) {
        const L = this.lay, period = this.WORLD_CELL;
        this.cells(this.camX, period, (ri, cellX) => {
            if (Math.abs(ri) % 2 !== 1) return;
            const tx = cellX + 1480, wT = 320;
            if (tx + wT < -40 || tx > this.w + 40) return;
            const hasTorii = si === 2 || si === 3 || si === 4 || Math.abs(ri) % 4 === 1;
            const sprite = this.getTunnelFrontCanvas(si, pal, hasTorii);
            ctx.drawImage(sprite, tx - 24, L.rail - 165);
        });
    },

    // ======================= OFFSCREEN CACHED STATION ARCHITECTURAL FACADE =======================
    getStationFacadeCanvas(stn, pal) {
        const key = `${stn.archStyle}_${stn.stopJp}_${Math.floor(this.dayTime * 3)}_${pal.sea.snow ? 1 : 0}`;
        if (this.stationFacadeCache[key]) return this.stationFacadeCache[key];

        const fw = 760, fh = 180;
        const off = document.createElement('canvas');
        off.width = fw; off.height = fh;
        const ctx = off.getContext('2d');
        if (ctx) ctx.imageSmoothingEnabled = false;
        const cx = Math.floor(fw / 2);
        const pBase = fh - 4;
        const lit = pal.litStrength > 0.15;

        if (stn.archStyle === 'brickDome') {
            const bW = 680, bX = cx - Math.floor(bW / 2), bH = 112, bTop = pBase - bH;
            this.litBox(ctx, bX, bTop, bW, bH, '#9b4a3c', pal);
            ctx.fillStyle = kwMix('#e8e2d5', pal.groundTint, pal.dark * 0.4);
            ctx.fillRect(bX - 2, bTop, bW + 4, 4);
            ctx.fillRect(bX, bTop + 34, bW, 3);
            ctx.fillRect(bX, bTop + 68, bW, 3);
            this.litBox(ctx, cx - 96, bTop - 20, 192, 22, '#a85140', pal);
            ctx.fillStyle = '#2d6a5c'; ctx.fillRect(cx - 102, bTop - 25, 204, 6);
            ctx.fillStyle = '#f8fafc'; ctx.fillRect(cx - 48, bTop - 16, 96, 12);
            ctx.fillStyle = '#1e293b'; ctx.font = 'bold 9px "DotGothic16", "Noto Sans JP", sans-serif'; ctx.textAlign = 'center';
            ctx.fillText(`${stn.stopJp}駅 · ${stn.stopName}`, cx, bTop - 7);
            [bX + 54, bX + bW - 54].forEach(dx => {
                this.litBox(ctx, dx - 38, bTop - 28, 76, 30, '#a85140', pal);
                for (let ry = 0; ry < 26; ry++) {
                    const hw = Math.round(38 * Math.cos((ry / 28) * Math.PI * 0.48));
                    ctx.fillStyle = ry % 4 === 0 ? '#2b6154' : '#3d8573';
                    ctx.fillRect(dx - hw, bTop - 28 - ry, hw * 2, 1);
                }
                ctx.fillStyle = '#f7c948'; ctx.fillRect(dx - 2, bTop - 60, 4, 7);
                this.pxCircle(ctx, dx, bTop - 14, 7, '#f8fafc');
            });
            for (let row = 0; row < 2; row++) {
                const wy = bTop + 10 + row * 34;
                for (let wx = bX + 18; wx < bX + bW - 18; wx += 24) {
                    const hv = kwHash(wx * 0.13 + row * 7.1);
                    ctx.fillStyle = lit ? (hv > 0.2 ? '#ffe39a' : '#2d2638') : '#93c5fd';
                    ctx.fillRect(wx, wy, 10, 18);
                    ctx.fillStyle = '#e8e2d5'; ctx.fillRect(wx - 1, wy - 1, 12, 2);
                }
            }
        } else if (stn.archStyle === 'modernAtrium') {
            const bW = 700, bX = cx - Math.floor(bW / 2), bH = 122, bTop = pBase - bH;
            this.litBox(ctx, bX, bTop, bW, bH, kwMix('#64748b', pal.groundTint, pal.dark * 0.45), pal);
            ctx.fillStyle = lit ? '#334155' : '#93c5fd';
            ctx.fillRect(bX + 8, bTop + 12, bW - 16, bH - 16);
            [bTop + 38, bTop + 68].forEach(my => {
                ctx.fillStyle = lit ? '#ffe6a3' : '#e0f2fe';
                ctx.fillRect(bX + 10, my, bW - 20, 8);
                ctx.fillStyle = '#334155'; ctx.fillRect(bX + 10, my + 8, bW - 20, 3);
            });
            ctx.fillStyle = '#cbd5e1';
            for (let bx = bX + 16; bx < bX + bW - 40; bx += 64) {
                this.pxLine(ctx, bx, bTop + 12, bx + 56, bTop + 70, '#94a3b8', 2);
                this.pxLine(ctx, bx + 56, bTop + 12, bx, bTop + 70, '#94a3b8', 2);
                ctx.fillRect(bx - 1, bTop, 3, bH);
            }
            ctx.fillStyle = '#cbd5e1'; ctx.fillRect(bX - 10, bTop - 4, bW + 20, 10);
            ctx.fillStyle = '#f8fafc'; ctx.fillRect(bX - 10, bTop - 4, bW + 20, 2);
            ctx.fillStyle = '#0f172a'; ctx.fillRect(cx - 88, bTop - 24, 176, 20);
            ctx.fillStyle = '#38bdf8'; ctx.fillRect(cx - 88, bTop - 24, 176, 3);
            ctx.fillStyle = '#f8fafc'; ctx.font = 'bold 11px "DotGothic16", "Noto Sans JP", sans-serif'; ctx.textAlign = 'center';
            ctx.fillText(`JR ${stn.stopJp}駅 · ${stn.stopName}`, cx, bTop - 9);
            ctx.fillStyle = '#16a34a'; ctx.fillRect(bX + 36, bTop - 18, 42, 12);
            ctx.fillStyle = '#e11d48'; ctx.fillRect(bX + bW - 78, bTop - 18, 42, 12);
            ctx.fillStyle = '#ffffff'; ctx.font = 'bold 7px sans-serif';
            ctx.fillText('CAFE', bX + 57, bTop - 9);
            ctx.fillText('BOOKS', bX + bW - 57, bTop - 9);
            // Glass overpass corridor shell
            const brY = pBase - 88;
            ctx.fillStyle = '#1e293b'; ctx.fillRect(40, brY - 14, fw - 80, 18);
            ctx.fillStyle = lit ? '#fef08a' : '#bae6fd'; ctx.fillRect(44, brY - 10, fw - 88, 10);
        } else {
            const bW = 660, bX = cx - Math.floor(bW / 2), bH = 108, bTop = pBase - bH;
            this.litBox(ctx, bX, bTop + 18, bW, bH - 18, '#f0e7d8', pal);
            ctx.fillStyle = '#3b2419';
            for (let px = bX; px <= bX + bW; px += 36) ctx.fillRect(px, bTop + 18, 4, bH - 18);
            ctx.fillRect(bX, bTop + 56, bW, 4);
            for (let wx = bX + 12; wx < bX + bW - 18; wx += 36) {
                ctx.fillStyle = lit ? '#ffe39a' : '#d6cbb8';
                ctx.fillRect(wx, bTop + 26, 20, 22);
                ctx.fillStyle = '#472c1e'; ctx.fillRect(wx + 10, bTop + 26, 1, 22); ctx.fillRect(wx, bTop + 37, 20, 1);
            }
            this.roof(ctx, cx, bTop + 18, bW + 16, 24, 14, pal.roof, pal.roofHi, pal.sea.snow, pal);
            this.litBox(ctx, cx - 72, bTop - 8, 144, 24, '#472a1c', pal);
            this.roof(ctx, cx, bTop - 8, 160, 16, 10, pal.roof, pal.roofHi, pal.sea.snow, pal);
            ctx.fillStyle = '#1e1b26'; ctx.fillRect(cx - 46, bTop - 2, 92, 16);
            ctx.fillStyle = '#f7c948'; ctx.font = 'bold 10px "DotGothic16", "Noto Sans JP", sans-serif'; ctx.textAlign = 'center';
            ctx.fillText(`${stn.stopJp}駅`, cx, bTop + 10);
            for (let lx = bX + 26; lx <= bX + bW - 26; lx += 56) {
                ctx.fillStyle = '#dc2626'; ctx.fillRect(lx - 3, bTop + 50, 6, 8);
                ctx.fillStyle = '#fff3b8'; ctx.fillRect(lx - 2, bTop + 52, 4, 4);
            }
            // Covered timber overpass corridor shell
            const brY = pBase - 78;
            ctx.fillStyle = '#3b2419'; ctx.fillRect(40, brY - 13, fw - 80, 17);
            ctx.fillStyle = lit ? '#ffe6a3' : '#d6cbb8'; ctx.fillRect(44, brY - 10, fw - 88, 10);
            ctx.fillStyle = '#5c3824'; ctx.fillRect(40, brY, fw - 80, 4);
        }

        this.stationFacadeCache[key] = off;
        this.stationFacadeOrder.push(key);
        if (this.stationFacadeOrder.length > 10) {
            delete this.stationFacadeCache[this.stationFacadeOrder.shift()];
        }
        return off;
    },

    // ======================= CINEMA SETPIECE 1: MONUMENTAL MEGA GRAND STATION (760px WIDE!) =======================
    drawActiveStation(ctx, pal) {
        const stn = this.activeStation;
        if (!stn) return;
        const L = this.lay;
        const sx = Math.round(stn.wx - stn.width / 2 - this.camX);
        const wS = stn.width;
        const cx = Math.round(stn.wx - this.camX);
        if (sx + wS < -60 || sx > this.w + 60) return;

        const pBase = L.rail - 14;
        const lit = pal.litStrength > 0.15;

        // ---- 1. CACHED GRAND TERMINAL FACADE (offscreen drawImage = silky 60fps!) ----
        const facade = this.getStationFacadeCanvas(stn, pal);
        ctx.drawImage(facade, cx - Math.floor(facade.width / 2), pBase - (facade.height - 4));

        // Dynamic live dome clock hands (brickDome) & glowing chōchin lanterns (grandTimber)
        if (stn.archStyle === 'brickDome') {
            const hAng = ((this.dayTime % 12) / 12) * Math.PI * 2 - Math.PI / 2;
            const mAng = ((this.dayTime % 1) * Math.PI * 2) - Math.PI / 2;
            const bTop = pBase - 112, bX = cx - 340;
            [bX + 54, bX + 626].forEach(dx => {
                this.pxLine(ctx, dx, bTop - 14, dx + Math.cos(hAng) * 3, bTop - 14 + Math.sin(hAng) * 3, '#0f172a', 1);
                this.pxLine(ctx, dx, bTop - 14, dx + Math.cos(mAng) * 5, bTop - 14 + Math.sin(mAng) * 5, '#0f172a', 1);
            });
        } else if (stn.archStyle === 'modernAtrium') {
            const brY = L.rail - 102;
            stn.bridgeWalkers.forEach(w => {
                this.pxPerson(ctx, Math.round(stn.wx + w.ox - this.camX), brY, { shirt: w.col, hair: w.hair, walk: true, phase: this.t * 5, kid: true, indoor: true });
            });
        } else {
            const bTop = pBase - 108, bX = cx - 330;
            if (lit) {
                for (let lx = bX + 26; lx <= bX + 634; lx += 56) {
                    this.drawGlow(ctx, lx, bTop + 56, 12, '#ff9a3d', pal);
                }
            }
            const brY = L.rail - 92;
            stn.bridgeWalkers.forEach(w => {
                this.pxPerson(ctx, Math.round(stn.wx + w.ox - this.camX), brY, { shirt: w.col, hair: w.hair, walk: true, phase: this.t * 5, kid: true, indoor: true });
            });
        }

        // ---- 2. GRAND PLATFORM DECK, CANOPY SHED & FACILITIES (in front of main building, behind train!) ----
        ctx.fillStyle = kwMix('#64748b', pal.groundTint, pal.dark * 0.55);
        ctx.fillRect(sx, pBase, wS, 12);
        ctx.fillStyle = '#cbd5e1'; ctx.fillRect(sx, pBase, wS, 2);
        ctx.fillStyle = '#facc15'; ctx.fillRect(sx + 6, pBase + 2, wS - 12, 2);
        // White car-door boarding zone markers along edge
        ctx.fillStyle = '#f8fafc';
        for (let mx = sx + 48; mx < sx + wS - 48; mx += 52) ctx.fillRect(mx, pBase, 14, 1);

        // High steel-truss platform canopy shed
        const canTop = L.rail - 70;
        for (let px = sx + 28; px <= sx + wS - 28; px += 76) {
            this.litBox(ctx, px, canTop + 8, 5, pBase - (canTop + 8), '#475569', pal);
        }
        this.litBox(ctx, sx + 10, canTop, wS - 20, 8, kwMix('#334155', pal.groundTint, pal.dark * 0.42), pal);
        ctx.fillStyle = '#1e293b'; ctx.fillRect(sx + 14, canTop + 8, wS - 28, 2);
        if (pal.sea.snow) { ctx.fillStyle = pal.snowLit; ctx.fillRect(sx + 10, canTop - 2, wS - 20, 2); }

        // 8 Ceiling pendant/fluorescent lamps (halos ONLY at dusk/night!)
        for (let lx = sx + 54; lx <= sx + wS - 54; lx += 92) {
            this.drawGlow(ctx, lx, canTop + 16, 26, '#ffe08a', pal);
            ctx.fillStyle = '#1e293b'; ctx.fillRect(lx, canTop + 8, 1, 5);
            ctx.fillStyle = lit ? '#fff5c2' : '#e2e8f0'; ctx.fillRect(lx - 4, canTop + 13, 9, 3);
        }

        // Ekiben / NewDays Platform Kiosk (left-center)
        const kx = cx - 235;
        this.litBox(ctx, kx, pBase - 32, 58, 32, '#f8fafc', pal);
        ctx.fillStyle = lit ? '#ffe39a' : '#bae6fd'; ctx.fillRect(kx + 4, pBase - 22, 50, 14);
        for (let ax = kx - 2; ax < kx + 60; ax += 6) {
            ctx.fillStyle = ((ax - kx) % 12 === 0) ? '#16a34a' : '#ffffff';
            ctx.fillRect(ax, pBase - 30, 6, 6);
        }
        this.pxPerson(ctx, kx + 28, pBase - 8, { shirt: '#15803d', hat: 'cap', kid: true });

        // Glass Waiting Room (right-center)
        const wrX = cx + 195;
        this.litBox(ctx, wrX, pBase - 30, 64, 30, '#475569', pal);
        ctx.fillStyle = lit ? '#fef08a' : '#bae6fd'; ctx.fillRect(wrX + 4, pBase - 24, 56, 18);
        ctx.fillStyle = '#334155'; ctx.fillRect(wrX + 31, pBase - 24, 2, 18);

        // 3 Glowing Drink Vending Machines (blue, red, green)
        [[cx - 150, '#2563eb'], [cx - 134, '#dc2626'], [cx - 118, '#16a34a']].forEach(([vx, vc]) => {
            this.drawGlow(ctx, vx + 6, pBase - 10, 12, '#7dd3fc', pal);
            ctx.fillStyle = vc; ctx.fillRect(vx, pBase - 18, 12, 18);
            ctx.fillStyle = '#e0f2fe'; ctx.fillRect(vx + 2, pBase - 15, 8, 7);
            ctx.fillStyle = '#f8fafc'; ctx.fillRect(vx + 3, pBase - 5, 6, 2);
        });

        // Wet platform light reflections when raining!
        if (this.rainAmount > 0.25) {
            const ra = kwClamp(this.rainAmount * (lit ? 0.34 : 0.16), 0, 0.36);
            ctx.save();
            ctx.globalAlpha = ra;
            for (let lx = sx + 54; lx <= sx + wS - 54; lx += 92) {
                ctx.fillStyle = '#ffe08a';
                ctx.fillRect(lx - 5, pBase + 1, 10, 9);
            }
            ctx.fillStyle = '#7dd3fc';
            ctx.fillRect(cx - 150, pBase + 1, 44, 8);
            ctx.fillStyle = '#fef08a';
            ctx.fillRect(cx + 199, pBase + 1, 56, 7);
            ctx.restore();
        }

        // Wide 3-Line Shinkansen LED Departure Board + Analog Station Clock
        const ledX = cx + 66;
        ctx.fillStyle = '#0f172a'; ctx.fillRect(ledX, pBase - 46, 68, 18);
        ctx.fillStyle = '#4ade80'; ctx.fillRect(ledX + 4, pBase - 42, 28, 2); ctx.fillRect(ledX + 4, pBase - 37, 42, 2);
        ctx.fillStyle = '#fbbf24'; ctx.fillRect(ledX + 4, pBase - 32, 34, 2);
        ctx.fillStyle = '#ef4444'; ctx.fillRect(ledX + 54, pBase - 42, 10, 2);

        const clkX = cx - 72, clkY = pBase - 38;
        this.pxCircle(ctx, clkX, clkY, 7, '#f8fafc');
        this.pxCircle(ctx, clkX, clkY, 6, '#e2e8f0');
        const hAng = ((this.dayTime % 12) / 12) * Math.PI * 2 - Math.PI / 2;
        const mAng = ((this.dayTime % 1) * Math.PI * 2) - Math.PI / 2;
        this.pxLine(ctx, clkX, clkY, clkX + Math.cos(hAng) * 3, clkY + Math.sin(hAng) * 3, '#0f172a', 1);
        this.pxLine(ctx, clkX, clkY, clkX + Math.cos(mAng) * 5, clkY + Math.sin(mAng) * 5, '#0f172a', 1);

        // Two JR-style green station signboards along the grand platform
        [cx - 32, cx + 140].forEach(bx => {
            ctx.fillStyle = '#0f172a'; ctx.fillRect(bx - 42, pBase - 44, 84, 17);
            ctx.fillStyle = '#f8fafc'; ctx.fillRect(bx - 41, pBase - 43, 82, 15);
            ctx.fillStyle = '#16a34a'; ctx.fillRect(bx - 41, pBase - 32, 82, 4);
            ctx.font = 'bold 8px "DotGothic16", "Noto Sans JP", sans-serif'; ctx.textAlign = 'center';
            ctx.fillStyle = '#0f172a'; ctx.fillText(`${stn.stopJp} · ${stn.stopName}`, bx, pBase - 34);
        });

        // Escalator/Staircase entrance leading up to mezzanine
        const stX = cx - 20;
        this.litBox(ctx, stX, pBase - 26, 34, 26, '#334155', pal);
        for (let r = 0; r < 6; r++) {
            ctx.fillStyle = '#94a3b8';
            ctx.fillRect(stX + 4 + r * 4, pBase - 4 - r * 3, 6, 2);
        }

        // ---- 3. BUSTLING PASSENGERS, RESIDENT CAT, LATE RUNNER & STATION STAFF ----
        // Resident station cat sitting calmly on a platform bench (clear of stopped train!)
        const catBx = cx - 288;
        ctx.fillStyle = '#78350f'; ctx.fillRect(catBx - 12, pBase - 5, 24, 2);
        ctx.fillStyle = '#334155'; ctx.fillRect(catBx - 10, pBase - 3, 2, 3); ctx.fillRect(catBx + 8, pBase - 3, 2, 3);
        this.pxCat(ctx, catBx + 2, pBase - 5, 'calico', pal);

        stn.passengers.forEach((p, idx) => {
            if (p.state === 'boarded') return;
            this.pxPerson(ctx, Math.round(stn.wx + p.ox - this.camX), pBase, {
                shirt: p.col, hair: p.hair, bag: p.bag, kid: p.kid,
                walk: p.state === 'board', phase: this.t * 5 + idx,
                wave: this.epPhase === 'depart' && idx % 2 === 0
            });
        });
        stn.alighting.forEach((p, idx) => {
            if (p.state === 'hidden') return;
            this.pxPerson(ctx, Math.round(stn.wx + p.ox - this.camX), pBase, {
                shirt: p.col, hair: p.hair, bag: p.bag,
                walk: p.state === 'walk_out', phase: this.t * 5 + idx
            });
        });
        // Sprinting late commuter rushing onto train as departure melody plays!
        if (stn.lateRunner && stn.lateRunner.state === 'sprint') {
            this.pxPerson(ctx, Math.round(stn.wx + stn.lateRunner.ox - this.camX), pBase, {
                shirt: stn.lateRunner.col, hair: stn.lateRunner.hair, bag: 'briefcase',
                walk: true, phase: this.t * 14, emote: 'sweat'
            });
        }
        // Stationmaster & Safety Attendant
        this.pxPerson(ctx, Math.round(stn.wx + stn.masterOx - this.camX), pBase, {
            shirt: '#1e3a8a', hat: 'master',
            flag: stn.masterFlag && this.epPhase === 'doors_open',
            wave: stn.masterWave,
            emote: stn.whistleEmote > 0 && this.epPhase === 'doors_open' ? 'whistle' : ''
        });
        this.pxPerson(ctx, Math.round(stn.wx + stn.attendantOx - this.camX), pBase, {
            shirt: '#1e3a8a', hat: 'master', wave: this.epPhase === 'depart'
        });
    },

    // ======================= LIVING TOWN STREET TRAFFIC & SKY ACTIVITY =======================
    seedStreetActors() {
        this.streetActors = [];
        const types = ['cityBus', 'postVan', 'keiTruck', 'scooter', 'cyclist', 'dogWalker', 'stroller', 'schoolGroup'];
        for (let i = 0; i < 12; i++) {
            const dir = Math.random() < 0.5 ? 1 : -1;
            const kind = types[i % types.length];
            const spd = (kind === 'cityBus' ? 30 : (kind === 'postVan' || kind === 'keiTruck' ? 38 : (kind === 'scooter' ? 46 : (kind === 'cyclist' ? 24 : (kind === 'schoolGroup' ? 14 : 15)))));
            this.streetActors.push({
                wx: this.camX - 180 + Math.random() * (this.w + 360),
                vel: dir * spd,
                kind,
                col: ['#0284c7', '#16a34a', '#e11d48', '#f59e0b', '#6366f1'][i % 5],
                phase: Math.random() * 6.28
            });
        }
    },

    updateStreetActors(dt) {
        if (!this.streetActors || !this.streetActors.length) return;
        const minX = this.camX - 240, maxX = this.camX + this.w + 240;
        const types = ['cityBus', 'postVan', 'keiTruck', 'scooter', 'cyclist', 'dogWalker', 'stroller', 'schoolGroup'];
        this.streetActors.forEach(a => {
            a.wx += a.vel * dt;
            if (a.wx < minX || a.wx > maxX) {
                const dir = Math.random() < 0.5 ? 1 : -1;
                a.kind = types[Math.floor(Math.random() * types.length)];
                const spd = (a.kind === 'cityBus' ? 30 : (a.kind === 'postVan' || a.kind === 'keiTruck' ? 38 : (a.kind === 'scooter' ? 46 : (a.kind === 'cyclist' ? 24 : (a.kind === 'schoolGroup' ? 14 : 15)))));
                a.vel = dir * spd;
                a.wx = dir > 0 ? this.camX - 80 - Math.random() * 110 : this.camX + this.w + 80 + Math.random() * 110;
            }
        });
    },

    drawStreetActors(ctx, pal, si) {
        if (!this.streetActors) return;
        const L = this.lay, y = L.nearBase + 2;
        const lit = pal.litStrength > 0.16;
        const isWaterStop = si === 3; // Itsukushima coastal promenade: walkers & cyclists only
        const stStop = JOURNEY_STOPS[si];
        const maxActors = Math.max(3, Math.round(this.streetActors.length * ((stStop && stStop.density) ? stStop.density : 0.6)));

        this.streetActors.slice(0, maxActors).forEach(a => {
            const sx = Math.round(a.wx - this.camX);
            if (sx < -60 || sx > this.w + 60) return;
            if (this.isTunnelWorldX(a.wx, 22)) return;
            if (this.activeStation && Math.abs(a.wx - this.activeStation.wx) < this.activeStation.width * 0.5 + 30) return;
            if (isWaterStop && (a.kind === 'cityBus' || a.kind === 'postVan' || a.kind === 'keiTruck')) return;

            const d = a.vel >= 0 ? 1 : -1;
            if (a.kind === 'cityBus') {
                // Detailed Japanese 2-tone city bus
                ctx.fillStyle = 'rgba(10,16,28,0.24)'; ctx.fillRect(sx - 18, y - 1, 38, 2);
                ctx.fillStyle = a.col; ctx.fillRect(sx - 19, y - 15, 38, 13);
                ctx.fillStyle = '#f8fafc'; ctx.fillRect(sx - 19, y - 15, 38, 6);
                for (let wx = sx - 15; wx <= sx + 12; wx += 7) {
                    ctx.fillStyle = lit ? '#ffe6a3' : '#bae6fd'; ctx.fillRect(wx, y - 13, 5, 5);
                }
                ctx.fillStyle = '#1e293b'; ctx.fillRect(sx - 14, y - 2, 5, 3); ctx.fillRect(sx + 10, y - 2, 5, 3);
                ctx.fillStyle = '#fef08a'; ctx.fillRect(d > 0 ? sx + 17 : sx - 19, y - 6, 2, 2);
                if (lit) this.drawGlow(ctx, d > 0 ? sx + 22 : sx - 22, y - 5, 10, '#fef08a', pal);
            } else if (a.kind === 'postVan' || a.kind === 'keiTruck') {
                const isPost = a.kind === 'postVan';
                ctx.fillStyle = isPost ? '#dc2626' : '#f8fafc';
                ctx.fillRect(sx - 14, y - 11, 28, 9);
                ctx.fillStyle = '#bae6fd'; ctx.fillRect(d > 0 ? sx + 4 : sx - 12, y - 9, 8, 4);
                ctx.fillStyle = '#1e293b'; ctx.fillRect(sx - 10, y - 2, 4, 3); ctx.fillRect(sx + 6, y - 2, 4, 3);
                ctx.fillStyle = '#fef08a'; ctx.fillRect(d > 0 ? sx + 12 : sx - 14, y - 5, 2, 2);
            } else if (a.kind === 'scooter') {
                ctx.fillStyle = '#0ea5e9'; ctx.fillRect(sx - 6, y - 5, 12, 3);
                ctx.fillStyle = '#78350f'; ctx.fillRect(d > 0 ? sx - 7 : sx + 3, y - 9, 5, 4); // delivery box
                ctx.fillStyle = '#1e293b'; ctx.fillRect(sx - 5, y - 2, 3, 2); ctx.fillRect(sx + 3, y - 2, 3, 2);
                this.pxPerson(ctx, sx, y - 4, { shirt: '#f59e0b', hat: 'hardhat', kid: true });
            } else if (a.kind === 'cyclist') {
                this.pxCircle(ctx, sx - 5, y - 2, 3, '#1e293b');
                this.pxCircle(ctx, sx + 5, y - 2, 3, '#1e293b');
                this.pxLine(ctx, sx - 5, y - 2, sx, y - 7, a.col, 1);
                this.pxLine(ctx, sx + 5, y - 2, sx, y - 7, a.col, 1);
                this.pxPerson(ctx, sx, y - 5, { shirt: a.col, kid: true });
            } else if (a.kind === 'dogWalker') {
                this.pxPerson(ctx, sx, y, { shirt: a.col, walk: true, phase: this.t * 5 + a.phase });
                const dx = sx + d * 12, hop = Math.abs(Math.round(Math.sin(this.t * 8 + a.phase)));
                ctx.fillStyle = '#d97706'; ctx.fillRect(dx - 3, y - 4 - hop, 6, 3); ctx.fillRect(dx + d * 2, y - 6 - hop, 3, 3);
                this.pxLine(ctx, sx, y - 7, dx, y - 4 - hop, '#cbd5e1', 1);
            } else if (a.kind === 'schoolGroup') {
                // Japanese school-walking group (登校班): crossing guard w/ yellow flag + 3 randoseru kids
                if (pal.night >= 0.38) return;
                this.pxPerson(ctx, sx + d * 12, y, { shirt: '#facc15', highVis: true, hat: 'cap', walk: true, phase: this.t * 4.5 + a.phase });
                ctx.fillStyle = '#78350f'; ctx.fillRect(sx + d * 16, y - 14, 1, 9);
                ctx.fillStyle = '#facc15'; ctx.fillRect(sx + d * 17, y - 14, 5, 4);
                [0, -9, -18].forEach((off, ki) => {
                    this.pxPerson(ctx, sx + d * off, y, {
                        shirt: ['#1e3a8a', '#e11d48', '#15803d'][ki],
                        walk: true, phase: this.t * 5 + a.phase + ki * 0.9,
                        bag: 'randoseru', kid: true, hat: 'cap'
                    });
                });
            } else {
                this.pxPerson(ctx, sx, y, { shirt: a.col, walk: true, phase: this.t * 4.5 + a.phase, bag: 'randoseru', kid: true });
                this.pxPerson(ctx, sx + 9, y, { shirt: '#ec4899', walk: true, phase: this.t * 4.5 + a.phase + 1.2, bag: 'randoseru', kid: true });
            }
        });
    },

    // ======================= WILDLIFE: STARTLING WIRE BIRDS & BUTTERFLIES/DRAGONFLIES =======================
    findClearWireX(minWX) {
        let wx = Math.round(minWX);
        for (let guard = 0; guard < 20; guard++) {
            if (!this.isBridgeWorldX(wx, 60) && !this.isTunnelWorldX(wx, 60)) return wx;
            wx += 160;
        }
        return wx;
    },

    makeWireFlock(wx) {
        const birds = [];
        for (let b = 0; b < 4; b++) {
            birds.push({
                dx: b * 9 - 14 + Math.round((Math.random() - 0.5) * 3),
                dy: 0,
                vx: 0,
                vy: 0,
                wingPhase: Math.random() * 6.28
            });
        }
        return { wx, flushed: false, birds };
    },

    seedWireBirds() {
        this.wireBirds = [];
        for (let i = 0; i < 3; i++) {
            const wx = this.findClearWireX(this.camX + 200 + i * 310);
            this.wireBirds.push(this.makeWireFlock(wx));
        }
    },

    updateWireBirds(dt) {
        if (!this.wireBirds || !this.wireBirds.length) return;
        this.wireBirds.forEach(flock => {
            if (!flock.flushed && this.trainVel > 12) {
                const dist = flock.wx - this.trainWorldX;
                if (dist < 175 && dist > -40) {
                    flock.flushed = true;
                    flock.birds.forEach(b => {
                        b.vx = 28 + Math.random() * 37;
                        b.vy = -(42 + Math.random() * 36);
                    });
                }
            }
            let offTop = true;
            flock.birds.forEach(b => {
                if (flock.flushed) {
                    b.dx += b.vx * dt;
                    b.dy += b.vy * dt;
                    b.wingPhase += dt * 16;
                }
                if (b.dy > -160) offTop = false;
            });
            if (flock.wx < this.camX - 120 || (flock.flushed && offTop)) {
                const newWX = this.findClearWireX(this.camX + this.w + 180 + Math.random() * 440);
                flock.wx = newWX;
                flock.flushed = false;
                flock.birds.forEach((b, idx) => {
                    b.dx = idx * 9 - 14;
                    b.dy = 0;
                    b.vx = 0;
                    b.vy = 0;
                });
            }
        });
    },

    drawWireBirds(ctx, pal) {
        if (!this.wireBirds || this.rainAmount >= 0.35 || pal.night >= 0.55) return;
        const wireY = this.lay.rail - 37;
        this.wireBirds.forEach(flock => {
            if (this.isTunnelWorldX(flock.wx, 30)) return;
            flock.birds.forEach(b => {
                const sx = Math.round(flock.wx + b.dx - this.camX);
                const sy = Math.round(wireY + b.dy);
                if (sx < -20 || sx > this.w + 20 || sy < -20) return;
                if (!flock.flushed) {
                    // Perched crisp sparrow
                    ctx.fillStyle = '#5c4033'; ctx.fillRect(sx - 1, sy - 3, 3, 3);
                    ctx.fillStyle = '#f8fafc'; ctx.fillRect(sx - 1, sy - 1, 2, 1);
                    ctx.fillStyle = '#1e293b'; ctx.fillRect(sx - 3, sy - 2, 2, 1);
                } else {
                    const fl = Math.round(Math.sin(b.wingPhase) * 2.5);
                    this.pxLine(ctx, sx - 4, sy + fl, sx, sy, '#2c1e16', 1);
                    this.pxLine(ctx, sx, sy, sx + 4, sy + fl, '#2c1e16', 1);
                }
            });
        });
    },

    seedCritters() {
        this.critters = [];
        const cols = ['#fef08a', '#f8fafc', '#bae6fd', '#fbcfe8'];
        for (let i = 0; i < 7; i++) {
            this.critters.push({
                rx: Math.random(),
                ry: 0.90 + Math.random() * 0.08,
                phase: Math.random() * 6.28,
                spd: 0.012 + Math.random() * 0.018,
                col: cols[i % cols.length]
            });
        }
    },

    updateCritters(dt) {
        if (!this.critters) return;
        this.critters.forEach(c => {
            c.rx -= c.spd * dt * (this.trainVel > 20 ? 1.8 : 0.7);
            if (c.rx < -0.04) c.rx = 1.04;
        });
    },

    drawCritters(ctx, pal, si) {
        if (!this.critters || !this.lay) return;
        if (this.rainAmount >= 0.2 || pal.night >= 0.22 || pal.sea.snow) return;
        const w = this.w, h = this.h;
        const isAutumn = si === 2;
        this.critters.forEach(c => {
            const x = Math.round(c.rx * w);
            const y = Math.round(this.lay.rail + 4 + (c.ry - 0.90) * 260 + Math.sin(this.t * 3.8 + c.phase) * 4);
            if (y > h - 4) return;
            if (isAutumn) {
                // Autumn red dragonfly (akatombo)
                ctx.fillStyle = '#dc2626'; ctx.fillRect(x - 3, y, 6, 1);
                ctx.fillStyle = 'rgba(255,255,255,0.75)';
                const wingY = Math.floor(this.t * 18 + c.phase) % 2 === 0 ? y - 2 : y + 1;
                ctx.fillRect(x - 1, wingY, 2, 1);
            } else {
                // Pastel fluttering butterfly
                const open = Math.floor(this.t * 9 + c.phase) % 2 === 0;
                ctx.fillStyle = c.col;
                if (open) {
                    ctx.fillRect(x - 2, y - 1, 2, 2);
                    ctx.fillRect(x + 1, y - 1, 2, 2);
                } else {
                    ctx.fillRect(x, y - 2, 1, 3);
                }
            }
        });
    },

    drawSkyLife(ctx, pal, si) {
        const w = this.w, h = this.h;
        // High-altitude jet airliner w/ fading contrail & night strobes
        const jx = Math.round(((this.t * 14 + si * 280) % (w + 320)) - 160);
        const jy = Math.round(h * 0.13);
        if (pal.night < 0.45) {
            for (let k = 1; k <= 22; k++) {
                ctx.fillStyle = `rgba(255,255,255,${Math.max(0.05, 0.5 - k * 0.02).toFixed(2)})`;
                ctx.fillRect(jx - k * 3, jy, 3, k < 10 ? 1 : 2);
            }
        }
        ctx.fillStyle = '#f8fafc'; ctx.fillRect(jx, jy - 1, 9, 2);
        ctx.fillStyle = '#cbd5e1'; ctx.fillRect(jx + 2, jy + 1, 3, 2); ctx.fillRect(jx, jy - 3, 2, 2);
        if (pal.litStrength > 0.2 && Math.floor(this.t * 5) % 2 === 0) {
            ctx.fillStyle = '#ff4d6d'; ctx.fillRect(jx + 1, jy - 2, 1, 1);
            ctx.fillStyle = '#ffffff'; ctx.fillRect(jx + 8, jy - 1, 1, 1);
        }
        // Hot-air balloons in Furano & Fuji
        if (si === 4 || si === 6) {
            const balloons = si === 6 ? [[0.34, 0.22, '#f43f5e', '#fde047', 1], [0.72, 0.18, '#f97316', '#fef08a', 0.85]] : [[0.20, 0.22, '#e11d48', '#fef08a', 0.9]];
            balloons.forEach(([rx, ry, c1, c2, sc], idx) => {
                const bx = Math.round(((rx * w - this.t * (2.4 + idx * 0.7)) % (w + 80) + w + 80) % (w + 80) - 40);
                const by = Math.round(ry * h + Math.sin(this.t * 0.9 + idx * 2) * 5);
                const r = Math.round(10 * sc);
                this.pxCircle(ctx, bx, by, r, c1);
                ctx.fillStyle = c2; ctx.fillRect(bx - Math.round(r * 0.35), by - r + 2, Math.round(r * 0.7), r * 2 - 4);
                ctx.fillStyle = '#78350f'; ctx.fillRect(bx - 3, by + r + 3, 6, 4);
            });
        }
        // Distant city helicopter in Tokyo & Osaka
        if (si === 0 || si === 1) {
            const hx = Math.round(w + 60 - ((this.t * 19 + si * 180) % (w + 140)));
            const hy = Math.round(h * 0.22 + Math.sin(this.t * 1.4) * 3);
            ctx.fillStyle = '#334155'; ctx.fillRect(hx - 4, hy, 8, 4); ctx.fillRect(hx + 4, hy + 1, 5, 1);
            ctx.fillStyle = '#cbd5e1'; ctx.fillRect(hx - 6 + (Math.floor(this.t * 24) % 3), hy - 2, 12, 1);
            if (pal.litStrength > 0.18 && Math.floor(this.t * 6) % 2 === 0) {
                ctx.fillStyle = '#ff2a4d'; ctx.fillRect(hx - 4, hy + 2, 2, 2);
            }
        }
    },

    // ======================= CINEMA SETPIECE 2: FUMIKIRI LEVEL CROSSING (TRAIN SWAP) =======================
    drawActiveCrossing(ctx, pal, layer = 'back') {
        const cr = this.activeCrossing;
        if (!cr) return;
        const L = this.lay;
        const cx = Math.round(cr.wx - this.camX);
        if (cx < -140 || cx > this.w + 140) return;

        if (layer === 'back') {
            // Full asphalt road crossing cleanly through tracks to bottom foreground
            const roadCol = kwMix('#475569', pal.groundTint, pal.dark * 0.52);
            const roadShd = kwMix('#334155', pal.groundTint, pal.dark * 0.52);
            ctx.fillStyle = roadCol;
            ctx.fillRect(cx - 32, L.nearBase - 4, 64, this.h - L.nearBase + 8);
            ctx.fillStyle = roadShd;
            ctx.fillRect(cx - 32, L.nearBase - 4, 2, this.h - L.nearBase + 8);
            ctx.fillRect(cx + 30, L.nearBase - 4, 2, this.h - L.nearBase + 8);
            ctx.fillStyle = '#cbd5e1';
            for (let ly = L.nearBase; ly < this.h; ly += 16) {
                ctx.fillRect(cx - 1, ly, 2, 8);
            }
            // Wooden crossing deck planks across track zone
            ctx.fillStyle = '#5c4b3c';
            ctx.fillRect(cx - 30, L.rail - 3, 60, 5);

            // Crossing road traffic staying strictly inside the road corridor!
            const drawKeiTruck = (tx, ty) => {
                ctx.fillStyle = 'rgba(10,16,28,0.28)'; ctx.fillRect(tx + 1, ty, 30, 2);
                ctx.fillStyle = '#f8fafc'; ctx.fillRect(tx, ty - 11, 17, 10); ctx.fillRect(tx + 17, ty - 7, 13, 6);
                ctx.fillStyle = '#bae6fd'; ctx.fillRect(tx + 9, ty - 9, 7, 5);
                ctx.fillStyle = '#1e293b'; ctx.fillRect(tx + 3, ty - 2, 4, 3); ctx.fillRect(tx + 22, ty - 2, 4, 3);
                ctx.fillStyle = '#fde047'; ctx.fillRect(tx + 15, ty - 5, 2, 2);
                if (pal.litStrength > 0.15) this.pxDitherCircle(ctx, tx + 29, ty - 5, 9, '#fef08a', pal.litStrength * 0.34);
            };
            if (this.epPhase === 'interlude' && cr.truckProgress > 0 && cr.truckProgress < 1.25) {
                // Drives straight down the left lane across the open tracks
                const ty = Math.round(L.nearBase + 2 + cr.truckProgress * 78);
                drawKeiTruck(cx - 28, ty);
            } else {
                // Waits neatly on the left lane behind the closed barrier
                drawKeiTruck(cx - 28, L.nearBase + 14);
            }
            if (this.epPhase === 'interlude' && cr.walkerProgress > 0 && cr.walkerProgress < 1.15) {
                const wy = Math.round(L.nearBase + 4 + cr.walkerProgress * 64);
                this.pxPerson(ctx, cx + 16, wy, { shirt: '#ec4899', walk: true, phase: this.t * 5 });
            } else {
                // Schoolkids wait safely on the right roadside edge behind the gate
                this.pxPerson(ctx, cx + 40, L.nearBase + 18, { shirt: '#e11d48', kid: true, bag: 'randoseru' });
                this.pxPerson(ctx, cx + 50, L.nearBase + 18, { shirt: '#1e3a8a', kid: true, bag: 'randoseru' });
            }
            return;
        }

        // Front layer: dual crossbuck posts, alternating red flashers & pivoting barrier arms
        const angleRad = cr.gateAngle * (Math.PI * 0.45); // 0 = horizontal closed, ~81deg open
        [cx - 32, cx + 29].forEach((px, idx) => {
            ctx.fillStyle = '#1e293b'; ctx.fillRect(px, L.rail - 34, 4, 36);
            ctx.fillStyle = '#facc15';
            ctx.fillRect(px, L.rail - 26, 4, 4); ctx.fillRect(px, L.rail - 14, 4, 4);
            // Crossbuck X
            this.pxLine(ctx, px - 5, L.rail - 40, px + 8, L.rail - 30, '#f8fafc', 2);
            this.pxLine(ctx, px + 8, L.rail - 40, px - 5, L.rail - 30, '#f8fafc', 2);
            // Alternating red warning lights
            const blink = cr.flashOn && (Math.floor(this.t * 5) % 2 === idx);
            if (blink) this.pxDitherCircle(ctx, px + 2, L.rail - 22, 11, '#ff2a4d', 0.56);
            this.pxCircle(ctx, px + 2, L.rail - 22, 2, blink ? '#ff2a4d' : '#4a1c24');

            // Articulated pivoting yellow/black striped barrier arm
            const dir = idx === 0 ? 1 : -1;
            const len = 30;
            for (let k = 0; k < len; k += 4) {
                const x1 = px + 2 + Math.cos(angleRad) * k * dir;
                const y1 = L.rail - 14 - Math.sin(angleRad) * k;
                const x2 = px + 2 + Math.cos(angleRad) * Math.min(len, k + 4) * dir;
                const y2 = L.rail - 14 - Math.sin(angleRad) * Math.min(len, k + 4);
                this.pxLine(ctx, x1, y1, x2, y2, (k & 4) ? '#facc15' : '#0f172a', 2);
            }
        });
    },

    // ======================= CINEMA SETPIECE 3: MAINTENANCE TROLLEY & REPAIR CREW =======================
    drawMaintenanceCrew(ctx, pal) {
        const bd = this.activeBreakdown;
        if (!bd) return;
        const L = this.lay;
        const pBase = L.rail - 2;

        // Yellow JR Maintenance Trolley (Hosen-sha) with flashing rotating amber beacon
        if (bd.trolleyVisible) {
            const tx = Math.round(bd.trolleyWX - this.camX);
            if (tx > -100 && tx < this.w + 100) {
                const y = L.rail - 17;
                ctx.fillStyle = '#0f172a'; ctx.fillRect(tx + 4, y + 13, 6, 3); ctx.fillRect(tx + 34, y + 13, 6, 3);
                // Flatbed deck + tool chest
                ctx.fillStyle = '#eab308'; ctx.fillRect(tx, y + 7, 46, 6);
                ctx.fillStyle = '#1e293b'; ctx.fillRect(tx, y + 11, 46, 2);
                ctx.fillStyle = '#dc2626'; ctx.fillRect(tx + 26, y + 2, 14, 5); // red toolbox
                // Crew cab
                ctx.fillStyle = '#facc15'; ctx.fillRect(tx + 3, y - 4, 18, 11);
                ctx.fillStyle = '#bae6fd'; ctx.fillRect(tx + 5, y - 2, 7, 5);
                ctx.fillStyle = '#1e3a8a'; ctx.fillRect(tx, y + 8, 46, 2);
                // Headlight (left side facing broken train)
                ctx.fillStyle = '#fffbe0'; ctx.fillRect(tx, y + 5, 2, 2);
                if (pal.litStrength > 0.15) this.pxDitherCircle(ctx, tx - 6, y + 6, 12, '#fef08a', pal.litStrength * 0.34);
                // Rotating amber roof strobe beacon
                const strobe = Math.sin(this.t * 9) > 0;
                this.pxDitherCircle(ctx, tx + 11, y - 6, strobe ? 18 : 11, '#f59e0b', strobe ? 0.52 : 0.25);
                ctx.fillStyle = strobe ? '#fef08a' : '#f59e0b';
                ctx.fillRect(tx + 9, y - 7, 4, 3);
            }
        }

        // Driver
        if (bd.driver.visible) {
            this.pxPerson(ctx, Math.round(this.trainWorldX + bd.driver.ox - this.camX), pBase, {
                shirt: '#1e3a8a', hat: 'master', emote: bd.driver.emote
            });
        }
        // 2 Mechanics in yellow hardhats & neon high-vis vests
        if (bd.mech1.visible) {
            this.pxPerson(ctx, Math.round(this.trainWorldX + bd.mech1.ox - this.camX), pBase, {
                shirt: '#334155', highVis: true, hat: 'hardhat',
                crouch: bd.mech1.crouch, weld: bd.mech1.weld, emote: bd.mech1.emote,
                walk: !bd.mech1.crouch && this.epPhase !== 'tested_resume' ? true : (this.epPhase === 'tested_resume'),
                phase: this.t * 6
            });
        }
        if (bd.mech2.visible) {
            this.pxPerson(ctx, Math.round(this.trainWorldX + bd.mech2.ox - this.camX), pBase, {
                shirt: '#334155', highVis: true, hat: 'hardhat',
                crouch: bd.mech2.crouch, wrench: bd.mech2.wrench, emote: bd.mech2.emote,
                walk: !bd.mech2.crouch, phase: this.t * 6 + 1.5
            });
        }
    },

    // ======================= 5 DETAILED HERO TRAINS (+15% SCALE, DOORS, RODS & LIGHT CONES) =======================
    drawTrain(ctx, pal) {
        const g = this.trainGeom();
        const spec = g.spec;
        const bob = this.trainVel > 2 ? Math.round(Math.sin(this.t * 6.5) * 0.4) : 0;
        const y = g.y + bob;
        const lit = pal.litStrength > 0.14;
        const hazardBlink = this.hazardOn && (Math.floor(this.t * 4) % 2 === 0);

        // Soft contact shadow along rail
        ctx.fillStyle = 'rgba(10,16,28,0.34)';
        ctx.fillRect(g.leftSX + 3, g.wheelBottom - 1, g.total - 6, 3);

        const drawDoors = (dx, dy, h, col) => {
            const openAmt = Math.round(this.doorOpen * 5);
            if (openAmt > 0) {
                ctx.fillStyle = '#0f172a';
                ctx.fillRect(dx, dy, 10, h);
                ctx.fillStyle = lit ? '#ffe6a3' : '#94a3b8';
                ctx.fillRect(dx + 1, dy + 1, 8, h - 2);
                ctx.fillStyle = col;
                ctx.fillRect(dx, dy, Math.max(0, 5 - openAmt), h);
                ctx.fillRect(dx + 5 + openAmt, dy, Math.max(0, 5 - openAmt), h);
            }
        };

        const drawHeadlightCone = (hx, hy) => {
            const strength = this.headlightFlicker;
            if (strength < 0.2) return;
            ctx.fillStyle = '#fffbe0'; ctx.fillRect(hx - 2, hy, 4, 2);
            if (lit || pal.dusk > 0.25 || this.hazardOn) {
                const alpha = (0.10 + pal.litStrength * 0.24) * strength;
                ctx.save();
                ctx.fillStyle = `rgba(255,244,190,${alpha.toFixed(2)})`;
                for (let d = 0; d < 78; d += 3) {
                    const sp = Math.floor(d * 0.24);
                    ctx.fillRect(hx + d, hy - sp, 3, 2 + sp * 2);
                }
                ctx.restore();
            }
        };

        if (spec.key === 'steamSL') {
            // === SL C62 HERITAGE STEAM LOCOMOTIVE ===
            const locoX = g.rightSX - spec.locoLen;
            const tendX = locoX - spec.tenderLen - 2;

            // 3 Vintage mahogany & cream passenger coaches (left side)
            for (let c = 0; c < spec.cars; c++) {
                const cx = g.leftSX + c * (spec.carW + spec.gap);
                const cy = g.wheelBottom - spec.carH - 3 + bob;
                ctx.fillStyle = '#5c3422'; ctx.fillRect(cx, cy, spec.carW, spec.carH);
                ctx.fillStyle = '#d4a359'; ctx.fillRect(cx, cy + 12, spec.carW, 1); // gold trim stripe
                ctx.fillStyle = '#2d3340'; ctx.fillRect(cx - 1, cy - 2, spec.carW + 2, 3); // clerestory roof
                ctx.fillStyle = '#475569'; ctx.fillRect(cx + 4, cy - 4, spec.carW - 8, 2);
                for (let wx = cx + 4; wx < cx + spec.carW - 5; wx += 8) {
                    ctx.fillStyle = lit ? '#ffe6a3' : '#93c5fd';
                    ctx.fillRect(wx, cy + 4, 5, 6);
                }
                drawDoors(cx + 19, cy + 3, spec.carH - 4, '#472518');
                // Bogies
                [cx + 6, cx + spec.carW - 14].forEach(bx => {
                    ctx.fillStyle = '#1e293b'; ctx.fillRect(bx, g.wheelBottom - 3, 10, 3);
                });
                if (c < spec.cars - 1) { ctx.fillStyle = '#1e293b'; ctx.fillRect(cx + spec.carW, cy + 3, spec.gap, spec.carH - 5); }
            }
            // Tail lamp on last coach
            ctx.fillStyle = '#ff4d6d'; ctx.fillRect(g.leftSX - 1, y + 13, 2, 2);

            // Coal tender
            const ty = g.wheelBottom - 18 + bob;
            ctx.fillStyle = '#1e293b'; ctx.fillRect(tendX, ty + 2, spec.tenderLen, 13);
            ctx.fillStyle = '#0f172a'; ctx.fillRect(tendX + 2, ty - 1, spec.tenderLen - 4, 3); // coal heap
            ctx.fillStyle = '#dc2626'; ctx.fillRect(tendX, ty + 13, spec.tenderLen, 2);
            ctx.fillStyle = '#0f172a'; ctx.fillRect(tendX + 3, g.wheelBottom - 3, 6, 3); ctx.fillRect(tendX + 15, g.wheelBottom - 3, 6, 3);

            // Locomotive body (boiler, cab with glowing firebox, brass steam dome, chimney & red cowcatcher)
            const ly = g.wheelBottom - 24 + bob;
            ctx.fillStyle = '#1f2937'; ctx.fillRect(locoX + 12, ly + 5, 30, 13); // boiler
            ctx.fillStyle = '#334155'; ctx.fillRect(locoX + 12, ly + 5, 30, 2);  // boiler highlight
            ctx.fillStyle = '#111827'; ctx.fillRect(locoX, ly - 1, 15, 19);      // cab
            ctx.fillStyle = '#475569'; ctx.fillRect(locoX - 2, ly - 2, 18, 2);   // cab roof
            // Glowing warm orange firebox window inside cab
            ctx.fillStyle = '#ff9f43'; ctx.fillRect(locoX + 4, ly + 3, 7, 5);
            ctx.fillStyle = '#fef08a'; ctx.fillRect(locoX + 5, ly + 4, 4, 3);
            // Brass dome & bands
            ctx.fillStyle = '#facc15';
            ctx.fillRect(locoX + 22, ly + 1, 7, 4);
            ctx.fillRect(locoX + 19, ly + 5, 1, 13); ctx.fillRect(locoX + 31, ly + 5, 1, 13);
            // Tall smoke chimney
            ctx.fillStyle = '#0f172a'; ctx.fillRect(locoX + 35, ly - 3, 5, 8);
            ctx.fillStyle = '#475569'; ctx.fillRect(locoX + 34, ly - 4, 7, 2);
            // Red chassis frame & cowcatcher
            ctx.fillStyle = '#dc2626'; ctx.fillRect(locoX + 2, ly + 17, 41, 3);
            ctx.fillStyle = '#b91c1c'; ctx.fillRect(locoX + 42, ly + 15, 5, 7);

            // 3 LARGE SPOKED DRIVING WHEELS + ANIMATED RECIPROCATING SIDE ROD!
            const dwX = [locoX + 16, locoX + 25, locoX + 34];
            const dwY = g.wheelBottom - 4;
            const rodDX = Math.round(Math.cos(this.wheelPhase) * 2.5);
            const rodDY = Math.round(Math.sin(this.wheelPhase) * 2.0);
            dwX.forEach(wx => {
                this.pxCircle(ctx, wx, dwY, 4, '#dc2626');
                this.pxCircle(ctx, wx, dwY, 2, '#0f172a');
                ctx.fillStyle = '#e2e8f0';
                ctx.fillRect(wx + Math.round(rodDX * 0.5), dwY + Math.round(rodDY * 0.5), 1, 1);
            });
            // Front & rear guide wheels
            this.pxCircle(ctx, locoX + 6, g.wheelBottom - 2, 2, '#475569');
            this.pxCircle(ctx, locoX + 42, g.wheelBottom - 2, 2, '#475569');
            // Connecting steel side rod linking all 3 driving wheels
            this.pxLine(ctx, dwX[0] + rodDX, dwY + rodDY, dwX[2] + rodDX, dwY + rodDY, '#cbd5e1', 2);
            this.pxLine(ctx, dwX[2] + rodDX, dwY + rodDY, locoX + 42, dwY - 1, '#94a3b8', 1);

            drawHeadlightCone(locoX + 44, ly + 7);
        } else {
            // === MODERN ELECTRIC FLEET (Shinkansen, Shonan Local, Sunrise Express, Doctor Yellow) ===
            const themes = {
                shinkansen:   { body: '#f6f8fb', low: '#dce3ed', s1: '#1d72db', s2: '#f7c948', win: '#5fb4ed', roof: '#ffffff', door: '#e2e8f0' },
                doctorYellow: { body: '#facc15', low: '#eab308', s1: '#1e3a8a', s2: '#1e3a8a', win: '#93c5fd', roof: '#fef08a', door: '#eab308' },
                localJR:      { body: '#15803d', low: '#166534', s1: '#ea580c', s2: '#fde68a', win: '#bae6fd', roof: '#cbd5e1', door: '#15803d' },
                sunriseExp:   { body: '#f5efe6', low: '#9f1239', s1: '#b91c1c', s2: '#d97706', win: '#cbd5e1', roof: '#7f1d1d', door: '#9f1239' }
            };
            const th = themes[spec.key] || themes.shinkansen;

            // Left aerodynamic tail nose
            if (g.noseLen > 0) {
                for (let r = 0; r < g.carH; r++) {
                    const nl = Math.round(g.noseLen * Math.pow(Math.min(1, (r + 1.5) / 15), 0.55) * (r > 16 ? 1 - (r - 16) * 0.14 : 1));
                    ctx.fillStyle = r < 13 ? th.body : th.low;
                    ctx.fillRect(g.x0 - nl, y + r, nl, 1);
                    if (r === 12 || r === 13) { ctx.fillStyle = th.s1; ctx.fillRect(g.x0 - nl, y + r, nl, 1); }
                    if (r === 14) { ctx.fillStyle = th.s2; ctx.fillRect(g.x0 - nl, y + r, nl, 1); }
                }
                ctx.fillStyle = '#0f172a';
                for (let r = 2; r < 8; r++) ctx.fillRect(g.x0 - Math.round(5 + r * 1.6), y + r, Math.round(5 + r * 0.8), 1);
                ctx.fillStyle = '#ff4d6d'; ctx.fillRect(g.x0 - g.noseLen + 3, y + 15, 3, 2);
            } else {
                ctx.fillStyle = '#ff4d6d'; ctx.fillRect(g.x0 - 1, y + 15, 2, 3);
            }

            // Cars
            for (let car = 0; car < g.cars; car++) {
                const cx = g.x0 + car * (g.carW + g.gap);
                ctx.fillStyle = th.body; ctx.fillRect(cx, y, g.carW, 14);
                ctx.fillStyle = th.low; ctx.fillRect(cx, y + 14, g.carW, g.carH - 14);
                ctx.fillStyle = th.roof; ctx.fillRect(cx + 1, y, g.carW - 2, 2);
                ctx.fillStyle = th.s1; ctx.fillRect(cx, y + 12, g.carW, 2);
                ctx.fillStyle = th.s2; ctx.fillRect(cx, y + 14, g.carW, 1);
                // Roof AC units on commuter & express trains
                if (spec.key === 'localJR' || spec.key === 'sunriseExp') {
                    ctx.fillStyle = '#94a3b8';
                    ctx.fillRect(cx + 10, y - 2, 12, 2);
                    ctx.fillRect(cx + g.carW - 22, y - 2, 12, 2);
                }
                // Windows (double-deck on Sunrise Express!) with subtle seated passenger silhouettes
                if (spec.key === 'sunriseExp') {
                    for (let wx = cx + 4; wx < cx + g.carW - 6; wx += 8) {
                        ctx.fillStyle = lit ? '#ffe6a3' : '#93c5fd';
                        ctx.fillRect(wx, y + 3, 6, 4);
                        ctx.fillRect(wx, y + 15, 6, 4);
                    }
                } else {
                    for (let wx = cx + 4, wi = 0; wx < cx + g.carW - 6; wx += 8, wi++) {
                        ctx.fillStyle = lit ? '#ffe6a3' : th.win;
                        ctx.fillRect(wx, y + 4, 6, 6);
                        ctx.fillStyle = lit ? '#fff8d9' : '#e0f2fe';
                        ctx.fillRect(wx, y + 4, 6, 1);
                        if (lit && kwHash(car * 11 + wi * 3.7) > 0.42) {
                            ctx.fillStyle = 'rgba(40,32,48,0.52)';
                            ctx.fillRect(wx + 2, y + 6, 2, 4);
                        }
                    }
                }
                // Animated sliding passenger doors
                drawDoors(cx + Math.round(g.carW * 0.5) - 5, y + 4, g.carH - 5, th.door);

                // Bogies & wheels resting precisely on L.rail - 2
                [cx + 6, cx + g.carW - 16].forEach(bx => {
                    ctx.fillStyle = '#1e293b'; ctx.fillRect(bx, y + g.carH, 10, 3);
                    ctx.fillStyle = '#0f172a';
                    ctx.fillRect(bx + 1, g.wheelBottom - 2, 3, 2);
                    ctx.fillRect(bx + 6, g.wheelBottom - 2, 3, 2);
                });
                if (car < g.cars - 1) { ctx.fillStyle = '#1e293b'; ctx.fillRect(cx + g.carW, y + 3, g.gap, g.carH - 5); }
                // Pantographs touching catenary wire
                if (car === 1 || (g.cars > 4 && car === 3)) {
                    const px = cx + Math.round(g.carW * 0.5);
                    this.pxLine(ctx, px - 6, y, px, g.wireY + 1, '#2b2f3a', 1);
                    this.pxLine(ctx, px + 6, y, px, g.wireY + 1, '#2b2f3a', 1);
                    ctx.fillStyle = '#12151c'; ctx.fillRect(px - 5, g.wireY, 10, 1);
                    // Doctor Yellow roof inspection strobe
                    if (spec.key === 'doctorYellow' && lit) {
                        this.pxDitherCircle(ctx, px, y - 3, 10, '#38bdf8', 0.42);
                    }
                }
            }

            // Right lead nose
            const nx = g.x0 + g.cars * (g.carW + g.gap) - g.gap;
            if (g.noseLen > 0) {
                for (let r = 0; r < g.carH; r++) {
                    const nl = Math.round(g.noseLen * Math.pow(Math.min(1, (r + 1.5) / 15), 0.55) * (r > 16 ? 1 - (r - 16) * 0.14 : 1));
                    ctx.fillStyle = r < 13 ? th.body : th.low;
                    ctx.fillRect(nx, y + r, nl, 1);
                    if (r === 12 || r === 13) { ctx.fillStyle = th.s1; ctx.fillRect(nx, y + r, nl, 1); }
                    if (r === 14) { ctx.fillStyle = th.s2; ctx.fillRect(nx, y + r, nl, 1); }
                }
                ctx.fillStyle = '#0f172a';
                for (let r = 2; r < 8; r++) ctx.fillRect(nx + 2, y + r, Math.round(5 + r * 0.8), 1);
                drawHeadlightCone(nx + g.noseLen - 4, y + 15);
            } else {
                drawHeadlightCone(nx - 2, y + 15);
            }
        }

        // Hazard amber blinking roof lights during breakdown
        if (hazardBlink) {
            [g.leftSX + 18, g.rightSX - 22].forEach(hx => {
                this.pxDitherCircle(ctx, hx, y - 2, 12, '#f59e0b', 0.56);
                ctx.fillStyle = '#fef08a'; ctx.fillRect(hx - 2, y - 4, 4, 3);
            });
        }

        this.pantSparks.forEach(s => {
            ctx.fillStyle = s.life > 0.5 ? '#ffffff' : '#38bdf8';
            ctx.fillRect(Math.round(s.x), Math.round(s.y), 2, 1);
        });
    },

    drawSmokeAndSparks(ctx) {
        this.smokePuffs.forEach(s => {
            const sx = Math.round(s.wx - this.camX);
            const sy = Math.round(s.wy);
            if (sx < -30 || sx > this.w + 30) return;
            const ir = Math.max(1, Math.round(s.r));
            const outerCol = s.dark ? '#374151' : '#cbd5e1';
            const coreCol = s.dark ? '#1f2937' : '#f8fafc';
            // Crisp pixel-art Bayer-dithered puff cluster (zero blurry anti-aliased alpha wash!)
            if (s.life > 0.55) {
                this.pxCircle(ctx, sx, sy + 1, ir, outerCol);
                this.pxCircle(ctx, sx, sy, Math.max(1, ir - 1), coreCol);
            } else {
                const density = kwClamp(s.life * 1.45, 0.18, 0.85);
                this.pxDitherCircle(ctx, sx, sy, ir, outerCol, density);
                if (s.life > 0.32) this.pxDitherCircle(ctx, sx, sy - 1, Math.max(1, ir - 1), coreCol, density * 0.9);
            }
        });
        this.weldSparks.forEach(sp => {
            const sx = Math.round(sp.wx - this.camX);
            const sy = Math.round(sp.wy);
            ctx.fillStyle = sp.color;
            ctx.fillRect(sx, sy, 2, 2);
        });
    },

    // ======================= FOREGROUND OCCLUDERS & PARTICLES =======================
    fgLayer(ctx, pal, si) {
        const st = pal.st, L = this.lay, h = this.h, camOff = this.camX * 1.45 + 313 * si;
        const sway = Math.sin(this.t * 0.9) * (1.6 + this.windBoost);
        this.cells(camOff, 860, (i, x) => {
            const r = kwHash(i * 4.13 + si * 31), r2 = kwHash(i * 8.7 + si * 5);
            if (r2 > 0.45 && this.isWorldClearForProps(this.camX + x + 120, 220)) {
                this.pole(ctx, x + 80 + Math.floor(r * 220), h + 4, L.rail - 165, pal);
            }
            if (st.fg === 'maple' && r > 0.3) {
                const bx = x + 180 + Math.floor(r * 180);
                this.pxLine(ctx, bx, -6, bx + 38, 18, pal.sea.trunk, 4);
                [[0, 18, 25, 13], [31, 21, 21, 10]].forEach(c => {
                    this.pxEllipse(ctx, bx + c[0] + sway, c[1] + 2, c[2], c[3], kwMix(pal.sea.leaf[2], pal.groundTint, pal.dark * 0.7));
                    this.pxEllipse(ctx, bx + c[0] + sway - 4, c[1] - 3, c[2] * 0.55, c[3] * 0.5, kwMix(pal.sea.leaf[3], pal.groundTint, pal.dark * 0.6));
                });
            } else if (st.fg === 'grass') {
                for (let g = 0; g < 24; g++) {
                    const gx = x + g * 24 + Math.floor(kwHash(i * 11 + g) * 10);
                    const gh = 8 + Math.floor(kwHash(i * 3 + g) * 9);
                    const gs = Math.round(Math.sin(this.t * 1.7 + g) * 2);
                    this.pxLine(ctx, gx, h + 2, gx + gs, h - gh, g % 3 ? pal.grass[0] : pal.grass[2], 2);
                }
            }
        });
    },

    particlesLayer(ctx, pal) {
        const sea = pal.sea, w = this.w, h = this.h;
        this.particles.forEach((p, idx) => {
            const x = Math.round(p.rx * w), y = Math.round(p.ry * h);
            const c = sea.fall[idx % sea.fall.length];
            if (sea.snow) { ctx.fillStyle = c; ctx.fillRect(x, y, p.near ? 2 : 1, p.near ? 2 : 1); return; }
            if (sea === SEASON_DEFS.summer) {
                if (idx % 3 === 0) { ctx.fillStyle = 'rgba(254, 240, 138, 0.5)'; ctx.fillRect(x, y, 1, 1); }
                return;
            }
            ctx.fillStyle = c;
            ctx.fillRect(x, y, p.near ? 3 : 2, 2);
        });
        if (pal.litStrength > 0.25 && !sea.snow) {
            this.fireflies.forEach(f => {
                const g = 0.35 + 0.65 * Math.sin(this.t * 2.2 + f.phase);
                if (g < 0.42) return;
                const fx = Math.round(f.rx * w + Math.sin(this.t + f.phase) * 8);
                const fy = Math.round(f.ry * h + Math.cos(this.t * 0.8 + f.phase) * 5);
                this.pxDitherCircle(ctx, fx, fy, 5, '#fef08a', 0.48 * pal.litStrength);
                ctx.fillStyle = '#ffffff'; ctx.fillRect(fx, fy, 1, 1);
            });
        }
    },

    getMilkyWayCanvas() {
        if (this.milkyWayCanvas) return this.milkyWayCanvas;
        const off = document.createElement('canvas');
        off.width = this.w; off.height = Math.round(this.h * 0.45);
        const oc = off.getContext('2d');
        if (oc) {
            oc.imageSmoothingEnabled = false;
            for (let k = 0; k < 28; k++) {
                const mx = Math.round(this.w * (0.1 + k * 0.03));
                const my = Math.round(this.h * (0.38 - k * 0.011 + Math.sin(k * 0.6) * 0.02));
                this.pxDitherCircle(oc, mx, my, 16, '#dbeafe', 0.32);
            }
        }
        this.milkyWayCanvas = off;
        return off;
    },

    getVignetteCanvas(nightBucket) {
        if (this.vignetteCache[nightBucket]) return this.vignetteCache[nightBucket];
        const off = document.createElement('canvas');
        off.width = this.w; off.height = this.h;
        const oc = off.getContext('2d');
        if (oc) {
            const nightVal = nightBucket / 8;
            const vig = oc.createRadialGradient(this.w / 2, this.h / 2, this.h * 0.35, this.w / 2, this.h / 2, this.w * 0.72);
            vig.addColorStop(0, 'rgba(0,0,0,0)');
            vig.addColorStop(1, `rgba(6,10,24,${(0.14 + nightVal * 0.14).toFixed(2)})`);
            oc.fillStyle = vig;
            oc.fillRect(0, 0, this.w, this.h);
        }
        this.vignetteCache[nightBucket] = off;
        return off;
    },

    // ======================= CELESTIAL ARC (SUN, MOON, GOD RAYS, MILKY WAY, STARS) =======================
    drawCelestial(ctx, pal) {
        const w = this.w, h = this.h;
        const hNorm = ((this.dayTime % 24) + 24) % 24;
        const pxSky = Math.round(-this.smoothMX * 2), pySky = Math.round(-this.smoothMY * 2);

        // Stars + subtle cached Milky Way band at deep night
        if (pal.starAlpha > 0.04) {
            if (pal.starAlpha > 0.5) {
                const prevA = ctx.globalAlpha;
                ctx.globalAlpha = prevA * (pal.starAlpha - 0.5) * 0.22;
                ctx.drawImage(this.getMilkyWayCanvas(), pxSky, pySky);
                ctx.globalAlpha = prevA;
            }
            ctx.save();
            this.stars.forEach(s => {
                const tw = 0.35 + 0.65 * Math.sin(this.t * 1.5 + s.phase);
                if (tw < 0.25) return;
                ctx.globalAlpha = kwClamp(pal.starAlpha * tw, 0, 1);
                ctx.fillStyle = s.sz === 2 ? '#fff7c2' : '#e0f2fe';
                const sx = Math.round(s.rx * w), sy = Math.round(s.ry * h);
                if (s.sz === 2) { ctx.fillRect(sx - 1, sy, 3, 1); ctx.fillRect(sx, sy - 1, 1, 3); }
                else ctx.fillRect(sx, sy, 1, 1);
            });
            ctx.restore();
            this.shootingStars.forEach(s => {
                for (let k = 0; k < 10; k++) {
                    ctx.fillStyle = k < 3 ? '#fffde7' : '#fbbf24';
                    ctx.fillRect(Math.round(s.x - k * 3), Math.round(s.y - k * 1.3), k < 3 ? 2 : 1, 1);
                }
            });
        }

        // Sun parabolic arc (05:15 -> 18:45)
        if (hNorm >= 5.2 && hNorm <= 18.8) {
            const u = (hNorm - 5.2) / (18.8 - 5.2);
            const sx = Math.round(w * (0.12 + u * 0.76) + pxSky);
            const sy = Math.round(h * (0.48 - Math.sin(u * Math.PI) * 0.34) + pySky);
            const sr = Math.round(20 + pal.dusk * 9);
            this.pxDitherCircle(ctx, sx, sy, sr + 32, pal.sun[2], 0.26);
            this.pxDitherCircle(ctx, sx, sy, sr + 16, pal.sun[2], 0.52);
            this.pxCircle(ctx, sx, sy, sr, pal.sun[1]);
            this.pxCircle(ctx, sx, sy, Math.floor(sr * 0.76), pal.sun[0]);
            // Subtle warm diagonal god rays during golden hour / morning
            if (pal.dusk > 0.25) {
                ctx.save();
                ctx.globalAlpha = pal.dusk * 0.14;
                ctx.fillStyle = '#ffdca8';
                for (let r = 0; r < 3; r++) {
                    const rx = sx + (r - 1) * 42;
                    for (let dy = 0; dy < this.lay.horizon - sy; dy += 6) {
                        ctx.fillRect(Math.round(rx + dy * 0.28), sy + dy, 16 + Math.floor(dy * 0.08), 5);
                    }
                }
                ctx.restore();
            }
            // Water reflection shimmer column on sea/lake stops
            if (pal.st.ground === 'water') {
                for (let ry = this.lay.horizon + 4; ry < this.lay.farRail - 4; ry += 3) {
                    const spread = 8 + Math.round((ry - this.lay.horizon) * 0.45);
                    const jit = Math.round(Math.sin(this.t * 2.5 + ry * 0.4) * 3);
                    ctx.fillStyle = 'rgba(255,235,170,0.28)';
                    ctx.fillRect(sx - spread + jit, ry, spread * 2, 1);
                }
            }
        }

        // Moon crescent arc (18:20 -> 05:50)
        if (hNorm >= 18.3 || hNorm <= 5.8) {
            const mNorm = hNorm >= 18.3 ? (hNorm - 18.3) / 11.5 : (hNorm + 5.7) / 11.5;
            const mx = Math.round(w * (0.16 + mNorm * 0.68) + pxSky);
            const my = Math.round(h * (0.44 - Math.sin(mNorm * Math.PI) * 0.30) + pySky);
            const mr = 17;
            this.pxDitherCircle(ctx, mx, my, mr + 24, '#7d8fd4', 0.24 * pal.starAlpha);
            this.pxCircle(ctx, mx, my, mr, pal.sun[1]);
            this.pxCircle(ctx, mx, my, Math.floor(mr * 0.8), pal.sun[0]);
            this.pxCircle(ctx, mx - 6, my - 3, mr, pal.sky[2]);
            if (pal.st.ground === 'water') {
                for (let ry = this.lay.horizon + 4; ry < this.lay.farRail - 4; ry += 3) {
                    const spread = 6 + Math.round((ry - this.lay.horizon) * 0.32);
                    const jit = Math.round(Math.sin(this.t * 2.0 + ry * 0.5) * 3);
                    ctx.fillStyle = 'rgba(220,235,255,0.24)';
                    ctx.fillRect(mx - spread + jit, ry, spread * 2, 1);
                }
            }
        }
    },

    drawWeatherLayer(ctx, pal) {
        const w = this.w, h = this.h;
        if (this.rainAmount > 0.03) {
            // Cool atmospheric overcast rain veil
            ctx.save();
            ctx.fillStyle = pal.night > 0.4 ? '#0a1228' : '#334155';
            ctx.globalAlpha = kwClamp(this.rainAmount * 0.16, 0, 0.18);
            ctx.fillRect(0, 0, w, h);
            ctx.restore();

            // Slanted crisp pixel rain streaks (2 batched stroke passes instead of 100+ pxLine calls!)
            ctx.save();
            ctx.globalAlpha = kwClamp(this.rainAmount * 0.62, 0, 0.65);
            ctx.lineWidth = 1;
            const dx = -2 - Math.round(this.trainVel * 0.025);
            const maxIdx = Math.ceil(this.rainDrops.length * (this.rainAmount + 0.1));
            ctx.strokeStyle = '#94a3b8';
            ctx.beginPath();
            for (let idx = 0; idx < this.rainDrops.length && idx <= maxIdx; idx++) {
                const d = this.rainDrops[idx];
                if (d.near) continue;
                const x0 = Math.round(d.rx * w), y0 = Math.round(d.ry * h);
                ctx.moveTo(x0, y0); ctx.lineTo(x0 + dx, y0 + d.len);
            }
            ctx.stroke();
            ctx.strokeStyle = '#e2e8f0';
            ctx.beginPath();
            for (let idx = 0; idx < this.rainDrops.length && idx <= maxIdx; idx++) {
                const d = this.rainDrops[idx];
                if (!d.near) continue;
                const x0 = Math.round(d.rx * w), y0 = Math.round(d.ry * h);
                ctx.moveTo(x0, y0); ctx.lineTo(x0 + dx, y0 + d.len);
            }
            ctx.stroke();
            // Subtle splash ripples along main rail & road surface
            const L = this.lay;
            for (let s = 0; s < 14; s++) {
                const spX = Math.round(((s * 73 + this.t * 40) % w));
                const spY = s % 2 === 0 ? (L.rail - 2) : (L.nearBase + 2);
                ctx.fillStyle = '#e0f2fe';
                ctx.fillRect(spX, spY, 3, 1);
            }
            ctx.restore();
        }
        // Enhanced falling snow when snow mode is active on non-winter stops
        if (this.snowAmount > 0.1 && !pal.sea.snow) {
            ctx.save();
            ctx.globalAlpha = kwClamp(this.snowAmount * 0.9, 0, 0.92);
            this.particles.forEach((p, idx) => {
                ctx.fillStyle = idx % 2 === 0 ? '#ffffff' : '#dbeafe';
                ctx.fillRect(Math.round(p.rx * w), Math.round(p.ry * h), p.near ? 2 : 1, p.near ? 2 : 1);
            });
            ctx.restore();
        }
    },

    // ======================= MAIN RENDER PIPELINE =======================
    renderBack(ctx, si, u) {
        const pal = this.getPal(si), st = pal.st, w = this.w;
        this.drawSkyBackground(ctx, si);
        this.drawCelestial(ctx, pal);

        const pxSky = Math.round(-this.smoothMX * 2), pySky = Math.round(-this.smoothMY * 2);
        this.clouds.forEach(c => this.cloud(ctx, c.rx * w + pxSky * 2, c.ry * this.h + pySky, c.cw, c.ch, pal));
        this.drawSkyLife(ctx, pal, si);
        this.fireworks.forEach(f => {
            if (f.life <= 0.08) return;
            this.pxLine(ctx, f.px, f.py, f.x, f.y, f.color, f.life > 0.6 ? 2 : 1);
            ctx.fillStyle = f.life > 0.55 ? '#ffffff' : f.color; ctx.fillRect(Math.round(f.x), Math.round(f.y), 2, 2);
        });
        if (!pal.sea.snow && pal.night < 0.35) {
            this.birds.forEach(b => {
                const fl = Math.round(Math.sin(this.t * 4.4 + b.phase) * 2);
                const bx = Math.round(b.rx * w), by = Math.round(b.ry * this.h);
                this.pxLine(ctx, bx - 5, by + fl, bx, by, pal.ink, 1);
                this.pxLine(ctx, bx, by, bx + 5, by + fl, pal.ink, 1);
            });
        }

        // L1: Far mountain silhouette range (parallax 0.04, heavily hazed)
        if (st.ground !== 'water') this.farRangeLayer(ctx, pal, si);

        // L2 & L3: Landmarks + mid hills/city (with base mist separators)
        const midFirst = st.mid === 'snowMountains' || st.mid === 'farmland' || st.mid === 'sea' || st.mid === 'city' || st.mid === 'cityMid';
        if (midFirst) this.midLayer(ctx, pal, si);
        this.landmark(ctx, pal, si, u);
        if (!midFirst) this.midLayer(ctx, pal, si);

        // L4: Continuous mid treeline canopy + tiny rooftops grounding landmarks (parallax 0.22)
        this.midTreeLineLayer(ctx, pal, si);

        // L5: Dedicated 2nd elevated viaduct & opposite-direction passing trains (ZERO COLLISION!)
        this.farViaductLayer(ctx, pal, si);
        this.passingTrainLayer(ctx, pal);

        // L6: Near layer buildings & living town street traffic (parallax 0.48 + 1.0x street actors)
        this.nearLayer(ctx, pal, si);
        this.trackGroundLayer(ctx, pal);
        this.drawStreetActors(ctx, pal, si);

        // L7: Trackside vignettes, crossing, rail, permanent bridges, tunnels & Monumental Mega Grand Station
        this.vignetteLayer(ctx, pal, si);
        this.drawActiveCrossing(ctx, pal, 'back');
        this.trackRailLayer(ctx, pal);
        this.drawWireBirds(ctx, pal);
        this.railwayBackLayer(ctx, pal, si);
        this.tunnelBackLayer(ctx, pal, si);
        this.drawActiveStation(ctx, pal);
    },

    renderFront(ctx, si) {
        const pal = this.getPal(si);
        this.railwayFrontLayer(ctx, pal, si);
        this.tunnelFrontLayer(ctx, pal, si);
        this.drawActiveCrossing(ctx, pal, 'front');
        this.fgLayer(ctx, pal, si);
        this.drawCritters(ctx, pal, si);
        this.particlesLayer(ctx, pal);
    },

    draw() {
        const ctx = this.ctx;
        if (!ctx || !this.lay) return;
        ctx.imageSmoothingEnabled = false;
        this._palFrameCache = {};
        const st = this.getState();
        const activePal = this.getPal(st.blend < 0.5 ? st.i : st.next);

        this.renderBack(ctx, st.i, st.u);
        if (st.blend > 0) {
            this.renderBack(this.lctx, st.next, st.uNext);
            const prevA = ctx.globalAlpha;
            ctx.globalAlpha = st.blend;
            ctx.drawImage(this.layer, 0, 0);
            ctx.globalAlpha = prevA;
        }

        // Cohesive dusk/night ambient tint unifying background depth before emissive lights & hero train
        if (activePal.dark > 0.04) {
            const prevA = ctx.globalAlpha;
            ctx.fillStyle = activePal.groundTint;
            ctx.globalAlpha = kwClamp(activePal.dark * 0.28, 0, 0.20);
            ctx.fillRect(0, 0, this.w, this.h);
            ctx.globalAlpha = prevA;
        }

        // Foreground Hero Line (train + smoke/sparks + repair crew)
        this.drawTrain(ctx, activePal);
        this.drawMaintenanceCrew(ctx, activePal);
        this.drawSmokeAndSparks(ctx);

        if (st.blend > 0) {
            const prevA = ctx.globalAlpha;
            ctx.globalAlpha = 1 - st.blend * 0.999;
            this.renderFront(ctx, st.i);
            this.lctx.clearRect(0, 0, this.w, this.h);
            this.renderFront(this.lctx, st.next);
            ctx.globalAlpha = st.blend;
            ctx.drawImage(this.layer, 0, 0);
            ctx.globalAlpha = prevA;
        } else {
            this.renderFront(ctx, st.i);
        }

        // Subtle cached warm/cool cinema edge vignette
        const vigBucket = Math.round(activePal.night * 8);
        ctx.drawImage(this.getVignetteCanvas(vigBucket), 0, 0);

        // Dynamic Rain / Snow Weather Layer (drawn over scene, behind opaque HUD!)
        this.drawWeatherLayer(ctx, activePal);

        // Floating spirit lanterns on typing word completion
        this.spiritLanterns.forEach(l => {
            const lx = Math.round(l.x), ly = Math.round(l.y);
            ctx.save();
            ctx.globalAlpha = Math.max(0, Math.min(1, l.life * 1.45));
            this.pxDitherCircle(ctx, lx, ly, 12, activePal.gold, 0.45);
            ctx.fillStyle = '#78350f'; ctx.fillRect(lx - 4, ly - 7, 8, 2); ctx.fillRect(lx - 3, ly + 6, 6, 1);
            ctx.fillStyle = '#ff9f43'; ctx.fillRect(lx - 5, ly - 5, 10, 11);
            ctx.fillStyle = '#fde68a'; ctx.fillRect(lx - 3, ly - 3, 6, 7);
            ctx.fillStyle = '#ffffff'; ctx.fillRect(lx - 1, ly - 1, 2, 3);
            if (l.text) { ctx.font = 'bold 12px "Noto Sans JP", sans-serif'; ctx.textAlign = 'center'; ctx.fillStyle = '#fff9d6'; ctx.fillText(l.text, lx, ly - 11); }
            ctx.restore();
        });

        // Sleek Opaque Cinema Status Badge (strictly on top — zero pole bleed-through!)
        const cap = JOURNEY_STOPS[st.i];
        const spec = this.getTrainSpec();
        ctx.save();
        ctx.globalAlpha = 0.98;
        const by = this.h - 48;
        ctx.fillStyle = 'rgba(11,16,34,0.94)'; ctx.fillRect(12, by, 260, 38);
        ctx.strokeStyle = 'rgba(255,255,255,0.22)'; ctx.lineWidth = 1; ctx.strokeRect(12.5, by + 0.5, 259, 37);
        ctx.fillStyle = this.episode === 'breakdown' ? '#f59e0b' : (this.episode === 'station' ? '#4ade80' : '#f7c948');
        ctx.fillRect(12, by, 4, 38);
        ctx.font = 'bold 11px "DotGothic16", "Noto Sans JP", sans-serif'; ctx.textAlign = 'left';
        ctx.fillStyle = '#fff4c2';
        ctx.fillText(`${cap.jp} ${cap.name} · ${formatSimClock(this.dayTime)} ${getDayPhaseLabel(this.dayTime)}`, 22, by + 15);
        ctx.font = '9px "DotGothic16", "Noto Sans JP", sans-serif';
        ctx.fillStyle = '#cfe7ff';
        ctx.fillText(`${spec.short} | ${this.epCaption}`, 22, by + 29);
        ctx.restore();

        // Clickable 7-stop progress dots (bottom-right)
        for (let i = 0; i < JOURNEY_STOPS.length; i++) {
            const dx = this.w - 16 - (JOURNEY_STOPS.length - i) * 11;
            const dy = this.h - 16;
            ctx.fillStyle = i === st.i ? '#ffe48a' : 'rgba(255,255,255,0.38)';
            ctx.fillRect(dx, dy, i === st.i ? 6 : 4, i === st.i ? 6 : 4);
        }

        if (this.snapAlpha > 0 && this.snap) {
            ctx.save(); ctx.globalAlpha = this.snapAlpha * this.snapAlpha; ctx.drawImage(this.snap, 0, 0); ctx.restore();
        }
        this.hasDrawn = true;
    }
};

// ======================= GLOBAL UI CONTROLS =======================
function applyWorldScene(key) {
    KanaWorldEngine.setScene(key);
}

function cycleWorldScene() {
    const next = (KanaWorldEngine.stopIndex + 1) % JOURNEY_STOPS.length;
    applyWorldScene(JOURNEY_STOPS[next].key);
}

function setSkyMode(mode) {
    KanaWorldEngine.setSkyMode(mode);
}

function cycleSkyMode() {
    const cur = SKY_MODE_ORDER.indexOf(KanaWorldEngine.skyMode);
    const next = SKY_MODE_ORDER[(cur + 1) % SKY_MODE_ORDER.length];
    setSkyMode(next);
}

function setSkyHour(hour) {
    KanaWorldEngine.setSkyHour(hour);
}

function triggerRailEvent(kind) {
    KanaWorldEngine.triggerEvent(kind);
}

function syncSkyControlsUI(soft = false) {
    const mode = KanaWorldEngine.skyMode || 'auto';
    const meta = SKY_MODE_META[mode] || SKY_MODE_META.auto;
    const h = KanaWorldEngine.dayTime;
    const clockStr = formatSimClock(h);
    const phaseStr = getDayPhaseLabel(h);

    const hdrBtn = document.getElementById('btn-sky-mode');
    if (hdrBtn) hdrBtn.textContent = `${meta.icon} ${meta.label}`;

    const sbBtn = document.getElementById('standby-sky-btn');
    if (sbBtn) {
        sbBtn.textContent = meta.icon;
        sbBtn.title = `Trời: ${meta.label} (${clockStr})`;
    }

    const slider = document.getElementById('sky-hour-slider');
    if (slider && (!soft || document.activeElement !== slider)) {
        slider.value = String((Math.round(h * 4) / 4).toFixed(2));
    }

    const label = document.getElementById('sky-hour-label');
    if (label) label.textContent = `${clockStr} · ${phaseStr}`;

    if (!soft) {
        document.querySelectorAll('.sky-mode-pill[data-sky-mode]').forEach(el => {
            el.classList.toggle('active', el.dataset.skyMode === mode);
        });
    }
}

function setWeatherMode(mode) {
    KanaWorldEngine.setWeatherMode(mode);
}

function cycleWeatherMode() {
    const cur = WEATHER_MODE_ORDER.indexOf(KanaWorldEngine.weatherMode);
    const next = WEATHER_MODE_ORDER[(cur + 1) % WEATHER_MODE_ORDER.length];
    setWeatherMode(next);
}

function syncWeatherControlsUI() {
    const mode = KanaWorldEngine.weatherMode || 'auto';
    const meta = WEATHER_MODE_META[mode] || WEATHER_MODE_META.auto;
    const sbBtn = document.getElementById('standby-weather-btn');
    if (sbBtn) {
        sbBtn.textContent = meta.icon;
        sbBtn.title = `Thời tiết: ${meta.label}`;
    }
    document.querySelectorAll('[data-weather-mode]').forEach(el => {
        el.classList.toggle('active', el.dataset.weatherMode === mode);
    });
}
