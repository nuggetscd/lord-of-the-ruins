/**
 * 废墟之主 - 游戏逻辑
 */

const DEEPSEEK_API_KEY = 'sk-c97eb60430b84a40b99efaa503930001';

const BALANCE = {
    foodPerPop: 0.5,
    popGrowthRate: 0.05,
    stabilityRegen: 2,
    soldierAttack: 1.5,
    loyaltyTrustBonus: 3,
    loyaltyDistrust: -5,
    betrayalThreshold: 20,
    plagueChance: 0.15,
    fireChance: 0.10,
    traderChance: 0.15,
    unificationPop: 1000,
    unificationPrestige: 80
};

const SEASONS = ['春季', '夏季', '秋季', '冬季'];
const MAP_ROWS = 14;
const MAP_COLS = 12;
const DECOR_TEXTS = ['🏚️', '🪨', '🌿', '🌵', '🕳️', '', '', ''];
const CENTER_X = 5;
const CENTER_Y = 7;

// 地形定义
const TERRAINS = {
    empty: { id: 'empty', name: '荒地', buildable: true, color: null },
    mountain: { id: 'mountain', name: '山脉', buildable: false, color: '#3a3a3a', desc: '不可建造', production: { stone: 0.5 }, label: '▲山脉', image: 'assets/山脉.jpg' },
    lake: { id: 'lake', name: '湖泊', buildable: false, color: '#1a4050', desc: '不可建造', production: {}, label: '💧湖泊', image: 'assets/湖泊.jpg' },
    forest: { id: 'forest', name: '森林', buildable: false, color: '#1a3020', desc: '可砍伐', production: { wood: 0.5 }, label: '🌲森林', image: 'assets/森林.jpg' },
    river: { id: 'river', name: '湖泊', buildable: false, color: '#1a4050', desc: '不可建造', production: {}, label: '～湖泊' }
};

// 地图拖拽状态
let mapDragState = { isDragging: false, startX: 0, startY: 0, scrollLeft: 0, scrollTop: 0 };
let buildingPanelCloseHandler = null; // 建筑面板外部点击关闭处理器
let buildMenuCloseHandler = null; // 建造菜单外部点击关闭处理器

// AI请求状态
let isAdvisorRequesting = false;
let isLogRequesting = false;

// 建筑定义
const BUILDINGS = {
    farm: { id: 'farm', name: '农场', desc: '产出食物', faction: 'civil', baseCost: { wood: 10, stone: 0, gold: 0 }, production: { food: 8 }, unlock: 0, image: 'assets/farm.jpg', output: '食物+8/回合' },
    residence: { id: 'residence', name: '住宅', desc: '增加人口上限和增长', faction: 'civil', baseCost: { wood: 15, stone: 5, gold: 0 }, production: { population: 2 }, unlock: 10, image: 'assets/camp.jpg', output: '人口+2/回合,上限+10' },
    lumbermill: { id: 'lumbermill', name: '伐木场', desc: '产出木材', faction: 'civil', baseCost: { wood: 5, stone: 0, gold: 0 }, production: { wood: 6 }, unlock: 0, image: 'assets/lumber.jpg', output: '木材+6/回合' },
    quarry: { id: 'quarry', name: '采石场', desc: '产出石料', faction: 'civil', baseCost: { wood: 15, stone: 0, gold: 0 }, production: { stone: 4 }, unlock: 20, image: 'assets/quarry.jpg', output: '石料+4/回合' },
    market: { id: 'market', name: '市场', desc: '产出金币', faction: 'trade', baseCost: { wood: 20, stone: 10, gold: 0 }, production: { gold: 10 }, unlock: 30, image: 'assets/market.jpg', output: '金币+10/回合' },
    barracks: { id: 'barracks', name: '兵营', desc: '训练士兵', faction: 'military', baseCost: { wood: 25, stone: 15, gold: 0 }, production: { soldiers: 5 }, unlock: 40, image: 'assets/barracks.jpg', output: '可训练士兵' },
    wall: { id: 'wall', name: '城墙', desc: '提升防御', faction: 'military', baseCost: { wood: 0, stone: 30, gold: 0 }, production: { defense: 30 }, unlock: 0, image: 'assets/wall.jpg', output: '防御+30', requires: 'barracks' },
    hall: { id: 'hall', name: '议事厅', desc: '解锁大臣', faction: 'default', baseCost: { wood: 30, stone: 20, gold: 20 }, production: {}, unlock: 20, image: 'assets/council.jpg', output: '解锁大臣功能' },
    clinic: { id: 'clinic', name: '医馆', desc: '降低瘟疫', faction: 'civil', baseCost: { wood: 20, stone: 15, gold: 30 }, production: {}, unlock: 80, image: 'assets/hospital.jpg', output: '降低瘟疫几率' },
    spy: { id: 'spy', name: '间谍网', desc: '刺探情报', faction: 'civil', baseCost: { wood: 15, stone: 10, gold: 40 }, production: {}, unlock: 20, image: 'assets/market.jpg', output: '可查看大臣忠诚度' },
    library: { id: 'library', name: '图书馆', desc: '解锁科技', faction: 'default', baseCost: { wood: 0, stone: 30, gold: 40 }, production: {}, unlock: 100, image: 'assets/library.jpg', output: '解锁科技' },
    temple: { id: 'temple', name: '神殿', desc: '提升民心', faction: 'religion', baseCost: { wood: 0, stone: 40, gold: 50 }, production: { morale: 5 }, unlock: 150, image: 'assets/temple.jpg', output: '民心+5/回合' }
};

// 大臣模板
const MINISTER_TEMPLATES = [
    { name: "张铁柱", personality: "刚猛直率", faction: "军事派", loyalty: 75, desc: "崇尚武力，说话简短有力", avatar: "张铁柱.jpg", avatar_color: "#b84a3c" },
    { name: "李秋水", personality: "温和细腻", faction: "民生派", loyalty: 85, desc: "关心民众疾苦", avatar: "李秋水.jpg", avatar_color: "#5a8a4a" },
    { name: "王富贵", personality: "精明算计", faction: "商业派", loyalty: 50, desc: "一切以利益为导向", avatar: "王富贵.jpg", avatar_color: "#c9a84c" },
    { name: "陈守正", personality: "固执保守", faction: "保守派", loyalty: 60, desc: "墨守成规", avatar: "陈守正.jpg", avatar_color: "#4a6a8a" },
    { name: "赵明月", personality: "聪明机敏", faction: "无派系", loyalty: 40, desc: "善于察言观色", avatar: "赵明月.jpg", avatar_color: "#8a4a8a" }
];

// 敌方城邦
const ENEMY_CITIES = [
    { name: "铁锤部落", leader: "铁牛", personality: "好战", strength: "medium", attitude: "hostile", history: [] },
    { name: "绿洲商会", leader: "沈万金", personality: "唯利", strength: "weak", attitude: "neutral", history: [] },
    { name: "灰烬教团", leader: "灰衣圣女", personality: "神秘", strength: "strong", attitude: "neutral", history: [] }
];

// 游戏状态
let gameState = {
    round: 1,
    population: 10,
    resources: { food: 50, wood: 30, stone: 0, gold: 20 },
    metrics: { morale: 50, prestige: 10, stability: 80 },
    buildings: [],
    mapBuildings: {},
    explored: {},  // 已探索的格子
    ministers: [],
    enemies: [],
    soldiers: 0,
    defense: 0,
    history: [],
    hasClinic: false,
    hasSpy: false,
    hasHall: false,
    promotedFactions: {}, // { "军事派": true, ... }
    ministerClues: {}, // { "张铁柱": ["线索1", "线索2", "线索3"], ... }
    gameOver: false,
    // 外交系统
    cities: [
        {
            id: 'ironhammer',
            name: '铁锤部落',
            leader: '铁牛',
            personality: '好战暴躁',
            strength: '中等',
            attitude: -30, // -100到100，负数敌对
            strengthLevel: 2, // 1弱 2中 3强
            color: '#e74c3c',
            attitudeText: '敌对'
        },
        {
            id: 'oasis',
            name: '绿洲商会',
            leader: '沈万金',
            personality: '唯利是图',
            strength: '弱',
            attitude: 0,
            strengthLevel: 1,
            color: '#f39c12',
            attitudeText: '中立'
        },
        {
            id: 'ashcult',
            name: '灰烬教团',
            leader: '灰衣圣女',
            personality: '神秘狂热',
            strength: '强',
            attitude: 0,
            strengthLevel: 3,
            color: '#f39c12',
            attitudeText: '中立'
        }
    ],
    diplomacyCooldown: {} // { cityId: turnsRemaining }
};

let selectedBuilding = null;
let settlementData = {};

// ==================== 音效 ====================
function playSound(type) {
    try {
        const ctx = new (window.AudioContext || window.webkitAudioContext)();
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.connect(gain);
        gain.connect(ctx.destination);
        switch(type) {
            case 'build':
                osc.frequency.value = 440;
                gain.gain.setValueAtTime(0.3, ctx.currentTime);
                gain.gain.exponentialRampToValueAtTime(0.01, ctx.currentTime + 0.3);
                osc.start(); osc.stop(ctx.currentTime + 0.3);
                break;
            case 'click':
                osc.frequency.value = 600;
                gain.gain.setValueAtTime(0.2, ctx.currentTime);
                gain.gain.exponentialRampToValueAtTime(0.01, ctx.currentTime + 0.1);
                osc.start(); osc.stop(ctx.currentTime + 0.1);
                break;
            case 'danger':
                osc.frequency.value = 200;
                osc.type = 'sawtooth';
                gain.gain.setValueAtTime(0.4, ctx.currentTime);
                gain.gain.exponentialRampToValueAtTime(0.01, ctx.currentTime + 0.5);
                osc.start(); osc.stop(ctx.currentTime + 0.5);
                break;
            case 'victory':
                osc.frequency.value = 523;
                gain.gain.setValueAtTime(0.3, ctx.currentTime);
                setTimeout(() => {
                    const o2 = ctx.createOscillator();
                    const g2 = ctx.createGain();
                    o2.connect(g2); g2.connect(ctx.destination);
                    o2.frequency.value = 659;
                    g2.gain.setValueAtTime(0.3, ctx.currentTime);
                    g2.gain.exponentialRampToValueAtTime(0.01, ctx.currentTime + 0.4);
                    o2.start(); o2.stop(ctx.currentTime + 0.4);
                }, 200);
                osc.start(); osc.stop(ctx.currentTime + 0.2);
                break;
            case 'newRound':
                osc.frequency.value = 330;
                osc.type = 'sine';
                gain.gain.setValueAtTime(0.15, ctx.currentTime);
                gain.gain.exponentialRampToValueAtTime(0.01, ctx.currentTime + 1.5);
                osc.start(); osc.stop(ctx.currentTime + 1.5);
                break;
        }
    } catch(e) {}
}

// ==================== 初始化 ====================
function init() {
    createDustParticles();
    bindEvents();
    checkSave();
}

function createDustParticles() {
    for (let i = 0; i < 6; i++) {
        const particle = document.createElement('div');
        particle.className = 'dust-particle';
        particle.style.left = Math.random() * 100 + '%';
        particle.style.animationDelay = Math.random() * 20 + 's';
        particle.style.animationDuration = (15 + Math.random() * 10) + 's';
        document.body.appendChild(particle);
    }
}

function bindEvents() {
    document.getElementById('new-game-btn').addEventListener('click', startNewGame);
    document.getElementById('continue-btn').addEventListener('click', continueGame);
    document.getElementById('intro-start-btn').addEventListener('click', beginGame);
    document.getElementById('end-turn-btn').addEventListener('click', endTurn);
    document.getElementById('save-btn').addEventListener('click', saveGame);
    document.getElementById('load-btn').addEventListener('click', loadGame);
    document.getElementById('test-btn').addEventListener('click', enableTestMode);
    document.getElementById('close-build').addEventListener('click', closeBuildPanel);

    // 地图拖拽平移
    const mapContainer = document.querySelector('.map-container');
    if (mapContainer) {
        mapContainer.addEventListener('mousedown', (e) => {
            if (e.target.classList.contains('hex')) return;
            mapDragState.isDragging = true;
            mapDragState.startX = e.pageX - mapContainer.offsetLeft;
            mapDragState.startY = e.pageY - mapContainer.offsetTop;
            mapDragState.scrollLeft = mapContainer.scrollLeft;
            mapDragState.scrollTop = mapContainer.scrollTop;
            mapContainer.style.cursor = 'grabbing';
        });
        mapContainer.addEventListener('mouseleave', () => {
            mapDragState.isDragging = false;
            mapContainer.style.cursor = 'grab';
        });
        mapContainer.addEventListener('mouseup', () => {
            mapDragState.isDragging = false;
            mapContainer.style.cursor = 'grab';
        });
        mapContainer.addEventListener('mousemove', (e) => {
            if (!mapDragState.isDragging) return;
            e.preventDefault();
            const x = e.pageX - mapContainer.offsetLeft;
            const y = e.pageY - mapContainer.offsetTop;
            const walkX = (x - mapDragState.startX) * 1.5;
            const walkY = (y - mapDragState.startY) * 1.5;
            mapContainer.scrollLeft = mapDragState.scrollLeft - walkX;
            mapContainer.scrollTop = mapDragState.scrollTop - walkY;
        });
    }

    // AI顾问对话框
    const advisorInput = document.getElementById('ai-advisor-input');
    const advisorSend = document.getElementById('ai-advisor-send');
    if (advisorInput && advisorSend) {
        advisorSend.addEventListener('click', () => askAdvisor());
        advisorInput.addEventListener('keypress', (e) => {
            if (e.key === 'Enter') askAdvisor();
        });
    }

    // Tab切换
    document.querySelectorAll('.tab-btn').forEach(btn => {
        btn.addEventListener('click', () => switchTab(btn.dataset.tab));
    });
}

function checkSave() {
    const save = localStorage.getItem('wasteland_save');
    if (!save) {
        document.getElementById('continue-btn').style.opacity = '0.4';
        document.getElementById('continue-btn').style.cursor = 'not-allowed';
    }
}

// ==================== 游戏流程 ====================
function startNewGame() {
    // 清除存档，确保全新开始
    localStorage.removeItem('wasteland_save');
    playSound('click');
    document.getElementById('start-screen').classList.add('hidden');
    document.getElementById('intro-screen').classList.add('visible');
    showIntro();
}

function continueGame() {
    playSound('click');
    if (loadGame()) {
        document.getElementById('start-screen').classList.add('hidden');
        document.getElementById('game-container').classList.add('visible');
    }
}

function showIntro() {
    const text = "公元2257年。灰暮之后的第一百年。你带领十名幸存者，在废墟中建立营地。活下去。";
    const lines = text.split('。').filter(s => s.trim());
    const container = document.getElementById('intro-text');
    container.innerHTML = '';
    lines.forEach((line, i) => {
        const p = document.createElement('p');
        p.textContent = line + (i < lines.length - 1 ? '。' : '');
        p.style.animationDelay = (i * 1.2) + 's';
        container.appendChild(p);
    });
}

function beginGame() {
    playSound('click');
    document.getElementById('intro-screen').classList.remove('visible');
    document.getElementById('game-container').classList.add('visible');
    initGame();

    // 添加初始日志
    setTimeout(() => {
        const introLog = "黎明时分，第一缕阳光穿透厚厚的辐射云层，照耀在这片满目疮痍的废土上。你站在新建立的营地中央，环顾四周——十名幸存者正在忙碌地整理物资。这是新的起点，是废墟中崛起的第一个火种。";
        addEventWithTypewriter(introLog, 0);
    }, 500);
}

// 生成随机地形
function generateTerrain() {
    const terrain = {};
    const totalCells = MAP_ROWS * MAP_COLS;

    // 确保中心2圈范围内是空地
    const centerSafe = getNearbyTiles(CENTER_X, CENTER_Y, 1.5);

    // 计算各类型数量（按百分比）
    const mountainCount = Math.floor(totalCells * 0.10); // 10%
    const lakeCount = Math.floor(totalCells * 0.08);    // 8%
    const forestCount = Math.floor(totalCells * 0.12);  // 12%

    // 随机生成山脉
    let mountains = [];
    for (let i = 0; i < mountainCount; i++) {
        let x, y, key;
        let attempts = 0;
        do {
            x = Math.floor(Math.random() * MAP_COLS);
            y = Math.floor(Math.random() * MAP_ROWS);
            key = x + ',' + y;
            attempts++;
        } while ((centerSafe[key] || mountains.includes(key)) && attempts < 50);
        if (!centerSafe[key]) mountains.push(key);
    }
    mountains.forEach(k => terrain[k] = 'mountain');

    // 随机生成湖泊
    let lakes = [];
    for (let i = 0; i < lakeCount; i++) {
        let x, y, key;
        let attempts = 0;
        do {
            x = Math.floor(Math.random() * MAP_COLS);
            y = Math.floor(Math.random() * MAP_ROWS);
            key = x + ',' + y;
            attempts++;
        } while ((centerSafe[key] || terrain[key] || lakes.includes(key)) && attempts < 50);
        if (!terrain[key]) lakes.push(key);
    }
    lakes.forEach(k => terrain[k] = 'lake');

    // 随机生成森林
    let forests = [];
    for (let i = 0; i < forestCount; i++) {
        let x, y, key;
        let attempts = 0;
        do {
            x = Math.floor(Math.random() * MAP_COLS);
            y = Math.floor(Math.random() * MAP_ROWS);
            key = x + ',' + y;
            attempts++;
        } while ((centerSafe[key] || terrain[key] || forests.includes(key)) && attempts < 50);
        if (!terrain[key]) forests.push(key);
    }
    forests.forEach(k => terrain[k] = 'forest');

    return terrain;
}

// 获取地形加成
function getTerrainBonus(x, y, buildingId) {
    const terrain = gameState.terrain;
    const neighbors = [
        [x-1,y], [x+1,y], [x,y-1], [x,y+1],
        [x-1,y-1], [x-1,y+1], [x+1,y-1], [x+1,y+1]
    ];

    for (const [nx, ny] of neighbors) {
        if (nx >= 0 && nx < MAP_COLS && ny >= 0 && ny < MAP_ROWS) {
            const t = terrain[nx + ',' + ny];
            if (buildingId === 'quarry' && t === 'mountain') return 0.5;
            if (buildingId === 'farm' && t === 'lake') return 0.5;
            if (buildingId === 'lumbermill' && t === 'forest') return 0.5;
        }
    }
    return 0;
}

function initGame() {
    // 背景音乐
    const bgm = new Audio('assets/background_music.mp3');
    bgm.loop = true;
    bgm.volume = 0.3;
    let isMusicPlaying = false;

    // 用户第一次点击页面时开始播放
    document.addEventListener('click', () => {
        if (!isMusicPlaying) {
            bgm.play().catch(e => console.log('BGM play failed:', e));
            isMusicPlaying = true;
        }
    }, { once: true });

    // 音乐开关按钮
    document.getElementById('music-btn').addEventListener('click', () => {
        if (isMusicPlaying) {
            bgm.pause();
            document.getElementById('music-btn').textContent = '🔇';
            isMusicPlaying = false;
        } else {
            bgm.play().catch(e => console.log('BGM play failed:', e));
            document.getElementById('music-btn').textContent = '🔊';
            isMusicPlaying = true;
        }
    });

    // 初始化六边形地图
    const initialExplored = getNearbyTiles(CENTER_X, CENTER_Y, 1.5);

    gameState = {
        round: 1,
        population: 10,
        resources: { food: 50, wood: 30, stone: 0, gold: 20 },
        metrics: { morale: 50, prestige: 10, stability: 80 },
        buildings: [],
        mapBuildings: { [CENTER_X + ',' + CENTER_Y]: { id: 'camp', level: 1 } },
        explored: initialExplored,
        terrain: generateTerrain(),
        ministers: [],
        enemies: JSON.parse(JSON.stringify(ENEMY_CITIES)),
        soldiers: 0,
        defense: 0,
        history: [],
        hasClinic: false,
        hasSpy: false,
        hasHall: false,
        promotedFactions: {},
        ministerClues: {},
        gameOver: false,
        // 外交系统
        cities: [
            {
                id: 'ironhammer',
                name: '铁锤部落',
                leader: '铁牛',
                personality: '好战暴躁',
                strength: '中等',
                attitude: -30,
                strengthLevel: 2,
                color: '#e74c3c'
            },
            {
                id: 'oasis',
                name: '绿洲商会',
                leader: '沈万金',
                personality: '唯利是图',
                strength: '弱',
                attitude: 0,
                strengthLevel: 1,
                color: '#f39c12'
            },
            {
                id: 'ashcult',
                name: '灰烬教团',
                leader: '灰衣圣女',
                personality: '神秘狂热',
                strength: '强',
                attitude: 0,
                strengthLevel: 3,
                color: '#9b59b6'
            }
        ],
        diplomacyCooldown: {}
    };
    selectedBuilding = null;

    renderMap();

    // 地图滚动到中心（营地位置）
    setTimeout(() => {
        const mapContainer = document.querySelector('.map-container');
        if (mapContainer) {
            const campHex = document.querySelector('.hex.building');
            if (campHex) {
                const containerRect = mapContainer.getBoundingClientRect();
                const hexRect = campHex.getBoundingClientRect();
                const scrollLeft = hexRect.left - containerRect.left + hexRect.width / 2 - containerRect.width / 2;
                const scrollTop = hexRect.top - containerRect.top + hexRect.height / 2 - containerRect.height / 2;
                mapContainer.scrollLeft = Math.max(0, scrollLeft);
                mapContainer.scrollTop = Math.max(0, scrollTop);
            }
        }
    }, 100);

    updateUI();
    switchTab('events');
    addEvent("欢迎来到废土。你从十名幸存者起步，在废墟中建立城邦。");
}

// 获取周围格子的函数（六边形坐标）
function getNearbyTiles(cx, cy, radius) {
    const nearby = {};
    for (let y = 0; y < MAP_ROWS; y++) {
        for (let x = 0; x < MAP_COLS; x++) {
            const dx = x - cx;
            const dy = y - cy;
            const distance = Math.sqrt(dx * dx + dy * dy);
            if (distance <= radius) {
                nearby[x + ',' + y] = true;
            }
        }
    }
    return nearby;
}

// 检查迷雾是否边缘（紧邻已探索区域）
function isEdgeFog(x, y) {
    const neighbors = [
        [x-1,y], [x+1,y], [x,y-1], [x,y+1],
        [x-1,y-1], [x-1,y+1], [x+1,y-1], [x+1,y+1]
    ];
    for (const [nx, ny] of neighbors) {
        if (nx >= 0 && nx < MAP_COLS && ny >= 0 && ny < MAP_ROWS) {
            if (gameState.explored[nx + ',' + ny]) return true;
        }
    }
    return false;
}

// ==================== 地图渲染 ====================
function renderMap() {
    const map = document.getElementById('game-map');
    map.innerHTML = '';

    // 使用六边形蜂窝布局
    for (let y = 0; y < MAP_ROWS; y++) {
        const row = document.createElement('div');
        row.className = 'hex-row';

        for (let x = 0; x < MAP_COLS; x++) {
            const key = `${x},${y}`;
            const hex = document.createElement('div');
            hex.className = 'hex';
            hex.dataset.x = x;
            hex.dataset.y = y;

            const isExplored = gameState.explored[key];
            const building = gameState.mapBuildings[key];

            if (!isExplored) {
                // 未探索区域 - 全黑，无边界
                hex.style.backgroundColor = '#000';
                hex.style.backgroundImage = 'none';
            } else if (building) {
                // 建筑格子
                const def = BUILDINGS[building.id];
                if (!def) continue;

                hex.classList.add('building', 'explored');
                hex.dataset.faction = def.faction;
                // 使用建筑图片作为背景
                hex.style.backgroundImage = `url(${def.image})`;
                hex.style.backgroundSize = 'cover';
                hex.style.backgroundPosition = 'center';
                hex.innerHTML = `
                    <div class="building-overlay">
                        <span class="building-name">${def.name}</span>
                        <span class="building-level">Lv.${building.level}</span>
                        <span class="building-output">${getBuildingOutput(def, building.level, x, y)}</span>
                    </div>
                `;
                // 营地加强发光
                if (building.id === 'camp') {
                    hex.classList.add('camp-glow');
                }
            } else {
                // 已探索的空地 - 显示地形
                hex.classList.add('explored');
                const terrainType = gameState.terrain[key];

                if (terrainType) {
                    // 地形格子
                    hex.dataset.terrain = terrainType;
                    const t = TERRAINS[terrainType];

                    // 使用地形图片（稍微放大以覆盖边缘）
                    if (t.image) {
                        hex.style.backgroundColor = 'transparent';
                        hex.style.backgroundImage = `url('${t.image}')`;
                        hex.style.backgroundSize = '130%';
                        hex.style.backgroundPosition = 'center';
                    }

                    // 地形名称提示
                    hex.title = t.name;

                    if (terrainType === 'mountain' || terrainType === 'lake' || terrainType === 'river') {
                        hex.classList.add('terrain-blocked');
                    } else if (terrainType === 'forest') {
                        // 森林：显示砍伐提示
                        hex.innerHTML = `<span class="terrain-label" style="color:#8c6">${t.label}</span><span class="terrain-action">砍伐</span>`;
                        hex.classList.add('terrain-choppable');
                    }
                } else {
                    // 普通空地 - 纯深灰色背景
                    hex.style.backgroundColor = '#2a2a2a';
                    hex.style.backgroundImage = 'none';

                    if (selectedBuilding) {
                        hex.classList.add('can-build');
                    }
                }
            }

            // 点击事件
            if (isExplored) {
                hex.addEventListener('click', () => handleTileClick(x, y));
            }

            row.appendChild(hex);
        }

        map.appendChild(row);
    }
}

function getBuildingOutput(def, level, x, y) {
    const mult = 1 + (level - 1) * 0.2;
    // 地形加成
    let terrainBonus = 0;
    if (x !== undefined && y !== undefined) {
        terrainBonus = getTerrainBonus(x, y, def.id);
    }
    const totalMult = mult * (1 + terrainBonus);

    const outputs = [];
    if (def.production) {
        for (let [res, val] of Object.entries(def.production)) {
            if (res === 'housing') outputs.push(`+${Math.floor(val * totalMult)}住房`);
            else if (res === 'defense') outputs.push(`+${Math.floor(val * totalMult)}防御`);
            else if (res === 'morale') outputs.push(`+${Math.floor(val * totalMult)}民心`);
        }
    }
    // 显示地形加成
    if (terrainBonus > 0) {
        outputs.push(`(自然+${Math.floor(terrainBonus*100)}%)`);
    }
    return outputs.join(' ') || '无';
}

// 向AI顾问提问
async function askAdvisor() {
    const input = document.getElementById('ai-advisor-input');
    const question = input.value.trim();
    if (!question) return;

    const messagesEl = document.getElementById('ai-advisor-messages');

    // 防止重复请求
    if (isAdvisorRequesting) {
        const advisorMsg = document.createElement('div');
        advisorMsg.className = 'ai-advisor-message advisor';
        advisorMsg.textContent = '老朽正在思考，稍等片刻……';
        messagesEl.appendChild(advisorMsg);
        messagesEl.scrollTop = messagesEl.scrollHeight;
        return;
    }

    // 标记正在请求
    isAdvisorRequesting = true;

    // 显示玩家问题
    const playerMsg = document.createElement('div');
    playerMsg.className = 'ai-advisor-message player';
    playerMsg.textContent = question;
    messagesEl.appendChild(playerMsg);

    input.value = '';
    messagesEl.scrollTop = messagesEl.scrollHeight;

    // 获取游戏状态
    const buildingList = gameState.buildings.map(b => BUILDINGS[b.id]?.name || b.id).join('、') || '无';
    const maxPop = 10 + gameState.buildings.filter(b => b.id === 'camp').length * 20;

    const prompt = `你是废土城建游戏《废墟之主》的AI智者顾问。玩家向你提问，你要根据当前游戏状态给出实用的策略建议。语气像一个经验丰富的废土老人，偶尔幽默。

当前状态：回合${gameState.round}，人口${gameState.population}/${maxPop}，食物${Math.floor(gameState.resources.food)}，木材${gameState.resources.wood}，石料${gameState.resources.stone}，金币${gameState.resources.gold}，民心${gameState.metrics.morale}，稳定${gameState.metrics.stability}，声望${gameState.metrics.prestige}
已建造：${buildingList}

玩家问：${question}

用100字以内回答，给出具体可操作的建议。只输出回答。`;

    try {
        console.log('Calling DeepSeek API for advisor...');
        const url = 'https://api.deepseek.com/chat/completions';
        const options = {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${DEEPSEEK_API_KEY}`
            },
            body: JSON.stringify({
                model: 'deepseek-chat',
                messages: [{ role: 'user', content: prompt }],
                temperature: 0.7,
                max_tokens: 200
            })
        };

        const response = await fetch(url, options);
        console.log('DeepSeek response status:', response.status);

        if (!response.ok) {
            const errorText = await response.text();
            console.log('DeepSeek API error response:', errorText);
            // 429错误需要特殊处理
            if (response.status === 429) {
                throw new Error('Rate limit exceeded - 429');
            }
            throw new Error(`API error: ${response.status}`);
        }

        const data = await response.json();
        console.log('DeepSeek response data:', data);

        const answer = data.choices?.[0]?.message?.content || '老朽年迈，一时想不起来了……';

        // 显示AI回答（打字机效果）
        const advisorMsg = document.createElement('div');
        advisorMsg.className = 'ai-advisor-message advisor';
        advisorMsg.textContent = '';
        messagesEl.appendChild(advisorMsg);

        let i = 0;
        const typeInterval = setInterval(() => {
            if (i < answer.length) {
                advisorMsg.textContent += answer.charAt(i);
                i++;
                messagesEl.scrollTop = messagesEl.scrollHeight;
            } else {
                clearInterval(typeInterval);
                isAdvisorRequesting = false;
            }
        }, 30);
    } catch (error) {
        console.error('Advisor API failed:', error);
        isAdvisorRequesting = false;

        const advisorMsg = document.createElement('div');
        advisorMsg.className = 'ai-advisor-message advisor';

        // 429错误 - 速率限制
        if (error.message && error.message.includes('429')) {
            advisorMsg.textContent = '近日朝政繁忙，暂无消息……请稍后再试。';
        } else {
            advisorMsg.textContent = '老朽年迈，一时想不起来了……';
        }

        messagesEl.appendChild(advisorMsg);
        messagesEl.scrollTop = messagesEl.scrollHeight;
    }
}

function handleTileClick(x, y) {
    const key = `${x},${y}`;
    const terrain = gameState.terrain[key];
    const building = gameState.mapBuildings[key];
    const isExplored = gameState.explored[key];

    // 如果有建筑，显示详情面板
    if (building) {
        showBuildingDetail(x, y);
        return;
    }

    // 检查地形 - 森林可以砍伐
    if (terrain === 'forest') {
        delete gameState.terrain[key];
        gameState.resources.wood += 30;
        playSound('build');
        addEvent(`【开拓】砍伐了一片森林，获得木材+30`, 'player');
        renderMap();
        updateUI();
        return;
    }

    // 山脉、湖泊不可建造
    if (terrain && terrain !== 'empty') {
        addEvent(`${TERRAINS[terrain].name}无法建造！`);
        return;
    }

    // 已探索的空地 - 显示建造菜单
    if (isExplored) {
        showBuildMenu(x, y);
        return;
    }

    // 迷雾格子 - 检查是否是相邻已探索区域
    const adjacentExplored = isAdjacentToExplored(x, y);
    if (adjacentExplored) {
        // 探索这个格子
        gameState.explored[key] = true;
        addEvent("你发现了新区域！");
        playSound('click');
        renderMap();
    }
}

// 检查是否与已探索区域相邻
function isAdjacentToExplored(x, y) {
    const directions = [
        [-1, -1], [-1, 0], [-1, 1],
        [0, -1], [0, 1],
        [1, -1], [1, 0], [1, 1]
    ];

    for (let [dx, dy] of directions) {
        const nx = x + dx;
        const ny = y + dy;
        if (gameState.explored[nx + ',' + ny]) return true;
    }
    return false;
}

function canBuild(building) {
    return gameState.resources.wood >= building.baseCost.wood &&
           gameState.resources.stone >= building.baseCost.stone &&
           gameState.resources.gold >= building.baseCost.gold;
}

// ==================== 建造面板 ====================
function openBuildPanel() {
    playSound('click');
    selectedBuilding = null;
    renderMap();

    const panel = document.getElementById('build-panel');
    const list = document.getElementById('build-list');
    list.innerHTML = '';

    Object.values(BUILDINGS).forEach(b => {
        if (b.unlock > gameState.population) return;

        const canAfford = canBuild(b);
        const output = getBuildingOutput(b, 1);

        const div = document.createElement('div');
        div.className = 'build-option' + (canAfford ? '' : ' disabled');
        div.innerHTML = `
            <div class="build-option-thumb" style="background-image: url(${b.image})"></div>
            <div class="build-option-info">
                <div class="build-option-name">${b.name}</div>
                <div class="build-option-desc">${b.desc}</div>
                <div class="build-option-cost">木材${b.baseCost.wood} 石料${b.baseCost.stone} 金币${b.baseCost.gold}</div>
                <div class="build-option-output">${output}</div>
            </div>
        `;

        if (canAfford) {
            div.addEventListener('click', () => {
                selectedBuilding = b.id;
                closeBuildPanel();
                renderMap();
                addEvent(`点击空地建造 ${b.name}`);
            });
        }

        list.appendChild(div);
    });

    panel.classList.add('visible');
}

// 显示建造菜单（浮层）
let buildMenuTarget = null;

function showBuildMenu(x, y) {
    buildMenuTarget = { x, y };

    let menuEl = document.getElementById('tile-build-menu');
    if (!menuEl) {
        // 创建菜单元素
        menuEl = document.createElement('div');
        menuEl.id = 'tile-build-menu';
        menuEl.className = 'tile-build-menu';
        document.body.appendChild(menuEl);
    }

    const list = menuEl;
    list.innerHTML = '';

    // 标题
    const title = document.createElement('div');
    title.className = 'tile-build-title';
    title.textContent = '选择建筑';
    list.appendChild(title);

    // 建筑列表 - 显示到议事厅为止
    const buildingKeys = ['farm', 'residence', 'lumbermill', 'quarry', 'market', 'barracks', 'hall', 'spy'];
    buildingKeys.forEach(key => {
        const b = BUILDINGS[key];
        if (!b) return;
        // 检查是否有前置建筑
        let prereqMet = true;
        let prereqName = '';
        if (b.requires) {
            const hasPrereq = gameState.buildings.some(bl => bl.id === b.requires);
            if (!hasPrereq) {
                prereqMet = false;
                const prereqBuilding = BUILDINGS[b.requires];
                prereqName = prereqBuilding ? prereqBuilding.name : b.requires;
            }
        }

        // 检查人口解锁
        const popLocked = b.unlock > gameState.population;

        // 检查资源是否足够
        const woodLack = Math.max(0, b.baseCost.wood - gameState.resources.wood);
        const stoneLack = Math.max(0, b.baseCost.stone - gameState.resources.stone);
        const goldLack = Math.max(0, b.baseCost.gold - gameState.resources.gold);
        const canAfford = !popLocked && prereqMet && woodLack === 0 && stoneLack === 0 && goldLack === 0;

        // 生成缺少资源的消息
        let lackingMsg = '';
        if (!canAfford) {
            const lacking = [];
            if (woodLack > 0) lacking.push(`还需木材${woodLack}`);
            if (stoneLack > 0) lacking.push(`石料${stoneLack}`);
            if (goldLack > 0) lacking.push(`金币${goldLack}`);
            lackingMsg = lacking.join(' ');
        }

        const div = document.createElement('div');
        div.className = 'tile-build-option' + (canAfford ? '' : ' disabled');

        let statusText = '';
        if (popLocked) {
            statusText = `需要人口${b.unlock}`;
        } else if (!prereqMet) {
            statusText = `需要先建${prereqName}`;
        } else if (lackingMsg) {
            statusText = lackingMsg;
        }

        div.innerHTML = `
            <div class="tile-build-thumb" style="background-image: url(${b.image})"></div>
            <div class="tile-build-info">
                <div class="tile-build-name">${b.name}</div>
                <div class="tile-build-cost">木材${b.baseCost.wood} 石料${b.baseCost.stone} 金币${b.baseCost.gold}</div>
                <div class="tile-build-output">${b.output || '无'}</div>
                ${statusText ? `<div class="tile-build-insufficient">${statusText}</div>` : ''}
            </div>
        `;

        if (canAfford) {
            div.addEventListener('click', () => {
                buildBuilding(x, y, b.id);
                hideBuildMenu();
            });
        }

        list.appendChild(div);
    });

    // 取消按钮
    const cancelBtn = document.createElement('div');
    cancelBtn.className = 'tile-build-cancel';
    cancelBtn.textContent = '取消';
    cancelBtn.addEventListener('click', (e) => {
        e.stopPropagation();
        hideBuildMenu();
    });
    list.appendChild(cancelBtn);

    // 点击菜单外部关闭
    // 先移除之前的处理器
    if (buildMenuCloseHandler) {
        document.removeEventListener('click', buildMenuCloseHandler);
    }
    setTimeout(() => {
        buildMenuCloseHandler = (e) => {
            if (!menuEl.contains(e.target)) {
                hideBuildMenu();
            }
        };
        document.addEventListener('click', buildMenuCloseHandler);
    }, 100);

    // 显示菜单
    menuEl.classList.add('visible');

    // 高亮选中的格子
    highlightSelectedTile(x, y);
}

function hideBuildMenu() {
    // 移除外部点击关闭处理器
    if (buildMenuCloseHandler) {
        document.removeEventListener('click', buildMenuCloseHandler);
        buildMenuCloseHandler = null;
    }
    const menu = document.getElementById('tile-build-menu');
    if (menu) {
        menu.classList.remove('visible');
    }
    // 移除格子高亮
    document.querySelectorAll('.hex.selected-tile').forEach(h => h.classList.remove('selected-tile'));
    buildMenuTarget = null;
}

function highlightSelectedTile(x, y) {
    // 移除之前的选中
    document.querySelectorAll('.hex.selected-tile').forEach(h => h.classList.remove('selected-tile'));
    // 高亮当前格子
    const hexes = document.querySelectorAll('.hex');
    const index = y * MAP_COLS + x;
    if (hexes[index]) {
        hexes[index].classList.add('selected-tile');
    }
}

// 显示建筑详情面板
function showBuildingDetail(x, y) {
    // 每次都从gameState获取最新数据
    const key = `${x},${y}`;
    const freshBuilding = gameState.mapBuildings[key];
    if (!freshBuilding) return;

    const building = freshBuilding;
    const b = BUILDINGS[building.id];

    // 计算产出
    const terrainBonus = getTerrainBonus(x, y, freshBuilding.id);
    const mult = 1 + (freshBuilding.level - 1) * 0.2;
    const totalMult = mult * (1 + terrainBonus);

    let productionHtml = '';
    if (b.production) {
        for (let [res, val] of Object.entries(b.production)) {
            const val2 = Math.floor(val * totalMult);
            if (res === 'food') productionHtml += `<div>食物: +${val2}/回合</div>`;
            else if (res === 'wood') productionHtml += `<div>木材: +${val2}/回合</div>`;
            else if (res === 'stone') productionHtml += `<div>石料: +${val2}/回合</div>`;
            else if (res === 'gold') productionHtml += `<div>金币: +${val2}/回合</div>`;
            else if (res === 'housing') productionHtml += `<div>住房: +${val2}</div>`;
            else if (res === 'defense') productionHtml += `<div>防御: +${val2}</div>`;
            else if (res === 'morale') productionHtml += `<div>民心: +${val2}/回合</div>`;
        }
    }
    if (!productionHtml) productionHtml = '<div>无产出</div>';

    // 地形加成
    let terrainHtml = '';
    if (terrainBonus > 0) {
        terrainHtml = `<div class="building-detail-terrain">地形加成: +${Math.floor(terrainBonus*100)}%</div>`;
    }

    // 升级成本和产出
    const nextLevel = freshBuilding.level + 1;
    const nextMult = 1 + (nextLevel - 1) * 0.2;
    const nextTotalMult = nextMult * (1 + terrainBonus);
    const upgradeWood = Math.floor(b.baseCost.wood * 1.5 * nextLevel);
    const upgradeStone = Math.floor(b.baseCost.stone * 1.5 * nextLevel);
    const upgradeGold = Math.floor(b.baseCost.gold * 1.5 * nextLevel);

    let nextProductionHtml = '';
    if (b.production) {
        for (let [res, val] of Object.entries(b.production)) {
            const val2 = Math.floor(val * nextTotalMult);
            if (res === 'food') nextProductionHtml += `食物+${val2} `;
            else if (res === 'wood') nextProductionHtml += `木材+${val2} `;
            else if (res === 'stone') nextProductionHtml += `石料+${val2} `;
            else if (res === 'gold') nextProductionHtml += `金币+${val2} `;
        }
    }

    const canUpgrade = gameState.resources.wood >= upgradeWood &&
                       gameState.resources.stone >= upgradeStone &&
                       gameState.resources.gold >= upgradeGold;

    // 创建面板
    let panel = document.getElementById('building-detail-panel');
    if (!panel) {
        panel = document.createElement('div');
        panel.id = 'building-detail-panel';
        panel.className = 'building-detail-panel';
        document.body.appendChild(panel);
    }

    panel.innerHTML = `
        <div class="building-detail-content">
            <div class="building-detail-image" style="background-image: url(${b.image})"></div>
            <div class="building-detail-name">${b.name}</div>
            <div class="building-detail-level">等级 ${freshBuilding.level}</div>
            <div class="building-detail-production">
                <div class="building-detail-section-title">产出</div>
                ${productionHtml}
                ${terrainHtml}
            </div>
            <div class="building-detail-upgrade">
                <div class="building-detail-section-title">升级 (Lv.${nextLevel})</div>
                <div class="building-detail-cost">木材${upgradeWood} 石料${upgradeStone} 金币${upgradeGold}</div>
                <div class="building-detail-next">升级后: ${nextProductionHtml || '无'}</div>
                <button class="building-detail-upgrade-btn ${canUpgrade ? '' : 'disabled'}" ${canUpgrade ? '' : 'disabled'}>
                    升级
                </button>
            </div>
            <div class="building-detail-demolish">
                <div class="building-detail-section-title">拆除</div>
                <div class="building-detail-recover">回收: 木材${Math.floor(b.baseCost.wood*0.5)} 石料${Math.floor(b.baseCost.stone*0.5)} 金币${Math.floor(b.baseCost.gold*0.5)}</div>
                <button class="building-detail-demolish-btn">拆除</button>
            </div>
            <div class="building-detail-close">关闭</div>
        </div>
    `;

    panel.querySelector('.building-detail-upgrade-btn').addEventListener('click', () => {
        // 重新检查资源是否足够
        const upgradeWood = Math.floor(b.baseCost.wood * 1.5 * nextLevel);
        const upgradeStone = Math.floor(b.baseCost.stone * 1.5 * nextLevel);
        const upgradeGold = Math.floor(b.baseCost.gold * 1.5 * nextLevel);
        const canAfford = gameState.resources.wood >= upgradeWood &&
                         gameState.resources.stone >= upgradeStone &&
                         gameState.resources.gold >= upgradeGold;

        // 调试信息
        console.log('Upgrade check:', {
            wood: gameState.resources.wood,
            stone: gameState.resources.stone,
            gold: gameState.resources.gold,
            needWood: upgradeWood,
            needStone: upgradeStone,
            needGold: upgradeGold,
            canAfford: canAfford
        });

        if (canAfford) {
            upgradeBuilding(x, y, freshBuilding.id);
            panel.classList.remove('visible');
            document.removeEventListener('click', buildingPanelCloseHandler);
            buildingPanelCloseHandler = null;
        } else {
            addEvent(`资源不足！需要木材${upgradeWood}石料${upgradeStone}金币${upgradeGold}，当前有木材${gameState.resources.wood}石料${gameState.resources.stone}金币${gameState.resources.gold}`, true);
        }
    });

    panel.querySelector('.building-detail-demolish-btn').addEventListener('click', () => {
        demolishBuilding(x, y);
        panel.classList.remove('visible');
        document.removeEventListener('click', buildingPanelCloseHandler);
        buildingPanelCloseHandler = null;
    });

    // 点击外部关闭 - 使用全局变量以便正确移除
    buildingPanelCloseHandler = (e) => {
        if (!panel.classList.contains('visible')) return;
        if (!panel.querySelector('.building-detail-content').contains(e.target)) {
            panel.classList.remove('visible');
            document.removeEventListener('click', buildingPanelCloseHandler);
            buildingPanelCloseHandler = null;
        }
    };

    // 关闭按钮也移除监听器
    panel.querySelector('.building-detail-close').addEventListener('click', () => {
        panel.classList.remove('visible');
        document.removeEventListener('click', buildingPanelCloseHandler);
        buildingPanelCloseHandler = null;
    });

    setTimeout(() => {
        document.addEventListener('click', buildingPanelCloseHandler);
    }, 100);

    panel.classList.add('visible');
}

function upgradeBuilding(x, y, buildingId) {
    const b = BUILDINGS[buildingId];
    const key = `${x},${y}`;

    const building = gameState.mapBuildings[key];
    if (!building) return;

    const nextLevel = building.level + 1;

    const upgradeWood = Math.floor(b.baseCost.wood * 1.5 * nextLevel);
    const upgradeStone = Math.floor(b.baseCost.stone * 1.5 * nextLevel);
    const upgradeGold = Math.floor(b.baseCost.gold * 1.5 * nextLevel);

    gameState.resources.wood -= upgradeWood;
    gameState.resources.stone -= upgradeStone;
    gameState.resources.gold -= upgradeGold;

    // 直接替换整个建筑对象，确保更新
    gameState.mapBuildings[key] = { id: buildingId, level: nextLevel };

    // 清理 buildings 数组中同一位置的重复建筑
    gameState.buildings = gameState.buildings.filter(bld => !(String(bld.x) === String(x) && String(bld.y) === String(y)));

    // 添加更新后的建筑
    gameState.buildings.push({ id: buildingId, level: nextLevel, x, y });

    playSound('build');
    addEvent(`【升级】${b.name}升级到Lv.${nextLevel}`, 'player');

    // 关闭面板并重新渲染
    const panel = document.getElementById('building-detail-panel');
    if (panel) {
        panel.classList.remove('visible');
    }
    // 移除外部点击监听器
    document.removeEventListener('click', buildingPanelCloseHandler);
    buildingPanelCloseHandler = null;

    renderMap();
    updateUI();
}

function demolishBuilding(x, y) {
    const key = `${x},${y}`;
    const building = gameState.mapBuildings[key];
    const b = BUILDINGS[building.id];

    // 回收50%资源
    gameState.resources.wood += Math.floor(b.baseCost.wood * 0.5);
    gameState.resources.stone += Math.floor(b.baseCost.stone * 0.5);
    gameState.resources.gold += Math.floor(b.baseCost.gold * 0.5);

    // 移除建筑
    delete gameState.mapBuildings[key];
    gameState.buildings = gameState.buildings.filter(b => !(b.x === x && b.y === y));

    playSound('build');
    addEvent(`拆除${b.name}，回收50%材料。`, 'player');
    renderMap();
    updateUI();
}

function buildBuilding(x, y, buildingId) {
    const b = BUILDINGS[buildingId];

    // 扣除资源
    gameState.resources.wood -= b.baseCost.wood;
    gameState.resources.stone -= b.baseCost.stone;
    gameState.resources.gold -= b.baseCost.gold;

    // 添加建筑
    const key = `${x},${y}`;
    gameState.mapBuildings[key] = { id: buildingId, level: 1 };
    gameState.buildings.push({ id: buildingId, level: 1, x, y });

    if (buildingId === 'clinic') gameState.hasClinic = true;
    if (buildingId === 'spy') gameState.hasSpy = true;
    if (buildingId === 'hall') gameState.hasHall = true;

    // 消散周围1圈迷雾
    const nearbyKeys = getNearbyTiles(x, y, 1);
    for (let k in nearbyKeys) {
        if (!gameState.explored[k]) {
            gameState.explored[k] = true;
        }
    }

    playSound('build');
    addEvent(`【建造】在坐标(${x},${y})建造了${b.name}`, 'player');

    renderMap();

    // 给新建筑和周围新揭示的格子添加动画
    setTimeout(() => {
        const hexes = document.querySelectorAll('.hex');
        // 新建筑动画
        const index = y * MAP_COLS + x;
        if (hexes[index]) hexes[index].classList.add('just-built');

        // 周围新揭示的格子动画
        const nearbyKeys = getNearbyTiles(x, y, 1);
        for (let ky in nearbyKeys) {
            const [nx, ny] = ky.split(',').map(Number);
            const ni = ny * MAP_COLS + nx;
            if (hexes[ni] && !gameState.mapBuildings[ky]) {
                hexes[ni].classList.add('just-revealed');
            }
        }
    }, 50);

    updateUI();
}

function closeBuildPanel() {
    document.getElementById('build-panel').classList.remove('visible');
}

// ==================== Tab切换 ====================
function switchTab(tabName) {
    // 关闭建筑详情面板
    const panel = document.getElementById('building-detail-panel');
    if (panel) panel.classList.remove('visible');
    document.removeEventListener('click', buildingPanelCloseHandler);
    buildingPanelCloseHandler = null;

    document.querySelectorAll('.tab-btn').forEach(btn => {
        btn.classList.toggle('active', btn.dataset.tab === tabName);
    });
    document.querySelectorAll('.tab-content').forEach(content => {
        content.classList.toggle('active', content.id === tabName + '-tab');
    });

    // 渲染对应内容
    if (tabName === 'buildings') renderBuildingTab();
    else if (tabName === 'ministers') renderMinisterTab();
    else if (tabName === 'diplomacy') renderDiplomacyTab();
}

function renderBuildingTab() {
    const content = document.getElementById('building-tab-content');
    content.innerHTML = '';

    // 统计建筑数量
    const buildingCounts = {};
    gameState.buildings.forEach(b => {
        buildingCounts[b.id] = (buildingCounts[b.id] || 0) + 1;
    });

    // 按类型显示简略列表
    const html = Object.entries(buildingCounts).map(([id, count]) => {
        const def = BUILDINGS[id];
        return `
            <div class="building-overview-item">
                <div class="building-overview-icon" style="background-image: url(${def.image})"></div>
                <div class="building-overview-info">
                    <div class="building-overview-name">${def.name}</div>
                    <div class="building-overview-count">${count}座</div>
                </div>
            </div>
        `;
    }).join('');

    content.innerHTML = html || '<div class="ambience-text">尚未建造任何建筑</div>';
}

function getUpgradeCost(def, currentLevel) {
    const mult = currentLevel;
    return {
        wood: Math.floor(def.baseCost.wood * 0.7 * mult),
        stone: Math.floor(def.baseCost.stone * 0.7 * mult),
        gold: Math.floor(def.baseCost.gold * 0.7 * mult)
    };
}

function canAfford(cost) {
    return gameState.resources.wood >= cost.wood &&
           gameState.resources.stone >= cost.stone &&
           gameState.resources.gold >= cost.gold;
}

function upgradeBuildingFromList(idx) {
    const building = gameState.buildings[idx];
    const def = BUILDINGS[building.id];
    const cost = getUpgradeCost(def, building.level);

    if (!canAfford(cost)) return;

    gameState.resources.wood -= cost.wood;
    gameState.resources.stone -= cost.stone;
    gameState.resources.gold -= cost.gold;

    building.level++;

    // 同步更新 mapBuildings
    const key = `${building.x},${building.y}`;
    if (gameState.mapBuildings[key]) {
        gameState.mapBuildings[key].level = building.level;
    }

    playSound('build');
    addEvent(`【升级】${def.name}升级到Lv.${building.level}`, 'player');
    renderMap();
    renderBuildingTab();
    updateUI();
}

function renderMinisterTab() {
    const content = document.getElementById('minister-tab-content');

    if (!gameState.hasHall) {
        content.innerHTML = '<div class="ambience-text">建造议事厅后可任命大臣</div>';
        return;
    }

    if (gameState.ministers.length === 0) {
        gameState.ministers = MINISTER_TEMPLATES.map(t => ({ ...t }));
        addEvent("【任命】你任命了五位大臣！", 'player');
    }

    content.innerHTML = '';
    gameState.ministers.forEach(m => {
        const card = document.createElement('div');
        card.className = 'minister-card';

        // 获取该大臣的线索
        const clues = gameState.ministerClues?.[m.name] || [];
        let cluesHtml = '';
        if (clues.length > 0) {
            cluesHtml = '<div class="minister-clues">' + clues.map(c => `<div class="clue-item">🕵️ <span class="clue-text">${c}</span></div>`).join('') + '</div>';
        }

        card.innerHTML = `
            <div class="minister-avatar" style="background-image: url('assets/characters/${m.avatar}')"></div>
            <div class="minister-info">
                <div class="minister-header">
                    <span class="minister-name">${m.name}</span>
                    <span class="minister-faction" style="background:${m.avatar_color}">${m.faction}</span>
                </div>
                <div class="minister-desc">${m.desc}</div>
                ${cluesHtml}
            </div>
        `;
        card.addEventListener('click', () => showMinisterDialogue(m));
        content.appendChild(card);
    });
}

async function showMinisterDialogue(minister) {
    const content = document.getElementById('minister-tab-content');
    content.innerHTML = `
        <div class="dialogue-panel">
            <div class="dialogue-header">
                <div class="dialogue-avatar" style="background-image: url('assets/characters/${minister.avatar}')"></div>
                <div>
                    <div class="dialogue-name">大臣 ${minister.name}</div>
                    <div class="dialogue-faction">${minister.faction}</div>
                    <div class="dialogue-loyalty">忠诚度: ???</div>
                </div>
            </div>
            <div class="dialogue-text" id="dialogue-text">点击下方按钮开始对话，或在上方输入框直接提问</div>
            <div class="dialogue-history" id="dialogue-history"></div>
            <div class="minister-question-box">
                <input type="text" id="minister-question" placeholder="向大臣提问...">
                <button id="minister-ask-btn">提问</button>
            </div>
            <div class="dialogue-actions">
                <button class="dialogue-btn" id="talk-btn">对话</button>
                <button class="dialogue-btn" id="interrogate-btn">审问</button>
            </div>
            <div class="minister-actions">
                <button class="minister-action-btn promote-btn" id="promote-btn">提拔</button>
                <button class="minister-action-btn investigate-btn" id="investigate-btn">调查</button>
            </div>
            <div class="dialogue-actions">
                <button class="dialogue-btn back-btn" id="back-btn">返回</button>
            </div>
        </div>
    `;

    // 提问按钮
    document.getElementById('minister-ask-btn').addEventListener('click', async () => {
        const input = document.getElementById('minister-question');
        const question = input.value.trim();
        if (!question) return;
        input.value = '';
        await askMinisterQuestion(minister, question);
    });

    // 回车提问
    document.getElementById('minister-question').addEventListener('keypress', async (e) => {
        if (e.key === 'Enter') {
            const input = e.target;
            const question = input.value.trim();
            if (!question) return;
            input.value = '';
            await askMinisterQuestion(minister, question);
        }
    });

    // 对话按钮
    document.getElementById('talk-btn').addEventListener('click', async () => {
        await startMinisterConversation(minister, false);
    });

    // 审问按钮
    document.getElementById('interrogate-btn').addEventListener('click', async () => {
        await startMinisterConversation(minister, true);
    });

    // 提拔按钮
    document.getElementById('promote-btn').addEventListener('click', () => {
        promoteMinister(minister);
    });

    // 调查按钮 - 消耗20金币获取新线索
    document.getElementById('investigate-btn').addEventListener('click', async () => {
        if (gameState.resources.gold < 20) {
            addEvent('金币不足！调查需要20金币。', 'system');
            return;
        }
        gameState.resources.gold -= 20;
        updateUI();

        // 立即生成该大臣的线索
        const clue = await generateSingleClue(minister);

        // 添加到线索数组
        if (!gameState.ministerClues) gameState.ministerClues = {};
        if (!gameState.ministerClues[minister.name]) {
            gameState.ministerClues[minister.name] = [];
        }
        gameState.ministerClues[minister.name].unshift(clue);
        if (gameState.ministerClues[minister.name].length > 3) {
            gameState.ministerClues[minister.name].pop();
        }

        addEvent(`🕵️【${minister.name}】${clue}`, 'system');
        renderMinisterTab();
        showMinisterDialogue(minister);
    });

    // 返回按钮
    document.getElementById('back-btn').addEventListener('click', () => {
        renderMinisterTab();
    });
}

// 向大臣提问
async function askMinisterQuestion(minister, playerQuestion) {
    const historyDiv = document.getElementById('dialogue-history');
    const dialogueText = document.getElementById('dialogue-text');

    // 显示玩家的问题
    const questionDiv = document.createElement('div');
    questionDiv.className = 'dialogue-history-item player-q';
    questionDiv.textContent = '【你】' + playerQuestion;
    historyDiv.appendChild(questionDiv);

    dialogueText.textContent = '大臣正在思考...';

    const prompt = `你是废土城建游戏中的大臣${minister.name}，性格${minister.personality}，忠诚度${minister.loyalty}/100。当前城邦状况：人口${gameState.population}，食物${Math.floor(gameState.resources.food)}，木材${gameState.resources.wood}。玩家问你：${playerQuestion}。用80字以内以${minister.name}的口吻回答。忠诚度高就诚实回答，忠诚度低就含糊或误导。只输出对话。`;

    let response = '';
    try {
        const res = await fetch('https://api.deepseek.com/chat/completions', {
            method: 'POST',
            headers: {'Content-Type': 'application/json','Authorization':'Bearer sk-c97eb60430b84a40b99efaa503930001'},
            body: JSON.stringify({
                model: 'deepseek-chat',
                messages: [{role:'user',content:prompt}],
                max_tokens: 150,
                temperature: 0.8
            })
        });
        const data = await res.json();
        response = data.choices[0].message.content;
    } catch(e) {
        response = '这个...微臣不敢妄言。';
    }

    // 显示大臣回复
    dialogueText.textContent = response;
    const replyDiv = document.createElement('div');
    replyDiv.className = 'dialogue-history-item minister-a';
    replyDiv.textContent = '【' + minister.name + '】' + response;
    historyDiv.appendChild(replyDiv);

    // 滚动到底部
    historyDiv.scrollTop = historyDiv.scrollHeight;
}

async function startMinisterConversation(minister, isInterrogation) {
    const dialogueText = document.getElementById('dialogue-text');
    dialogueText.textContent = "大臣正在思考...";

    let text = "";
    try {
        if (isInterrogation) {
            text = await generateInterrogationDialogue(minister);
        } else {
            text = await generateMinisterDialogue(minister);
        }
    } catch(e) {
        text = getFallbackDialogue(minister);
    }

    dialogueText.textContent = text;

    // 更新按钮区域
    const actionsDiv = document.querySelector('.dialogue-actions');
    actionsDiv.innerHTML = `
        <button class="dialogue-btn adopt-btn" id="adopt-btn">采纳</button>
        <button class="dialogue-btn back-btn" id="back-btn">返回</button>
    `;

    document.getElementById('adopt-btn').addEventListener('click', () => {
        adoptSuggestion(minister, text);
        renderMinisterTab();
    });

    document.getElementById('back-btn').addEventListener('click', () => {
        showMinisterDialogue(minister);
    });
}

async function generateInterrogationDialogue(minister) {
    const prompt = `你是${minister.name}，${minister.faction}派系的谋士。忠诚度${minister.loyalty}（满分100）。

现在主公在审问你，语气严厉地逼问你的真实意图。低忠诚度的大臣(低于60)会露出更多马脚，说的话会有明显矛盾或恐慌。高忠诚度的大臣则镇定自若。

请用80字以内模拟审问场景中的心理挣扎。只输出大臣说的话。`;

    try {
        const response = await fetch('https://api.deepseek.com/chat/completions', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${DEEPSEEK_API_KEY}`
            },
            body: JSON.stringify({
                model: 'deepseek-chat',
                messages: [{ role: 'user', content: prompt }],
                temperature: 0.8,
                max_tokens: 150
            })
        });
        const data = await response.json();
        return data.choices[0].message.content || getFallbackDialogue(minister);
    } catch(e) {
        return getFallbackDialogue(minister);
    }
}

function promoteMinister(minister) {
    // 提拔：忠诚度+10
    minister.loyalty = Math.min(100, minister.loyalty + 10);
    minister.promoted = true;

    // 记录提拔的派系
    gameState.promotedFactions[minister.faction] = true;

    addEvent(`【提拔】你提拔了${minister.name}！忠诚度+10，该派系建筑产出+20%`, 'player');
    playSound('click');
    renderMinisterTab();
    updateUI();
}

function executeMinister(minister) {
    const isTraitor = minister.loyalty < 50;

    if (isTraitor) {
        // 处决叛徒
        gameState.metrics.stability += 10;
        gameState.metrics.morale += 5;
        addEvent(`【处决】你处决了叛臣${minister.name}！稳定+10，民心+5`, 'player');
    } else {
        // 处决忠臣
        gameState.metrics.stability -= 15;
        gameState.metrics.morale -= 20;
        // 其他大臣忠诚度-10
        gameState.ministers.forEach(m => {
            if (m.name !== minister.name) {
                m.loyalty = Math.max(0, m.loyalty - 10);
            }
        });
        addEvent(`你处决了忠臣${minister.name}！稳定-15，民心-20，其他大臣忠诚度下降`, true);
    }

    // 移除大臣
    gameState.ministers = gameState.ministers.filter(m => m.name !== minister.name);

    playSound('click');
    renderMinisterTab();
    updateUI();
}

async function triggerBetrayalEvent(minister) {
    const enemy = gameState.enemies[0] || { name: "敌对势力", leader: "首领" };
    const soldierLoss = 100 + Math.floor(Math.random() * 100);

    // 生成AI叛变叙事
    let narrative = `${minister.name}（${minister.faction}）趁夜带走了${soldierLoss}名士兵，投奔了${enemy.name}...`;

    try {
        const prompt = `你是废土城建游戏的叙事者。描述大臣${minister.name}（${minister.faction}，忠诚度${minister.loyalty}）背叛主公，投奔${enemy.name}的情节。要求：
1. 50字以内
2. 紧张氛围
3. 体现背叛者的性格特点
只输出叙事内容，不要其他。`;

        const response = await fetch('https://api.deepseek.com/chat/completions', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${DEEPSEEK_API_KEY}`
            },
            body: JSON.stringify({
                model: 'deepseek-chat',
                messages: [{ role: 'user', content: prompt }],
                temperature: 0.8,
                max_tokens: 100
            })
        });
        const data = await response.json();
        if (data.choices && data.choices[0]) {
            narrative = data.choices[0].message.content;
        }
    } catch(e) {
        // 使用默认叙事
    }

    // 显示叛变事件面板
    const content = document.getElementById('minister-tab-content');
    content.innerHTML = `
        <div class="betrayal-panel">
            <div class="betrayal-header">【紧急】大臣叛变！</div>
            <div class="betrayal-narrative">${narrative}</div>
            <div class="betrayal-info">损失士兵: ${soldierLoss}</div>
            <div class="betrayal-actions">
                <button class="betrayal-btn" id="pursue-btn">追击叛军${gameState.soldiers > 0 ? '' : '(无士兵)'}</button>
                <button class="betrayal-btn" id="stabilize-btn">稳定内部</button>
                <button class="betrayal-btn" id="bounty-btn">悬赏通缉${gameState.resources.gold >= 50 ? '' : '(金币不足)'}</button>
            </div>
        </div>
    `;

    // 追击叛军
    document.getElementById('pursue-btn').addEventListener('click', () => {
        if (gameState.soldiers <= 0) {
            addEvent("没有士兵可用！", true);
            return;
        }
        // 有机会挽回部分损失
        const recovered = Math.floor(soldierLoss * 0.3);
        gameState.soldiers = Math.max(0, gameState.soldiers - Math.floor(soldierLoss * 0.5));
        gameState.metrics.prestige += 5;
        addEvent(`追击叛军！收复${recovered}名士兵，声望+5`, 'system');
        completeBetrayal(minister);
    });

    // 稳定内部
    document.getElementById('stabilize-btn').addEventListener('click', () => {
        gameState.metrics.morale += 10;
        addEvent("你选择稳定内部，民心+10", 'system');
        completeBetrayal(minister);
    });

    // 悬赏通缉
    document.getElementById('bounty-btn').addEventListener('click', () => {
        if (gameState.resources.gold < 50) {
            addEvent("金币不足！", true);
            return;
        }
        gameState.resources.gold -= 50;
        minister.bountied = true;
        addEvent(`你发布了${minister.name}的通缉令，花费金币50`, 'player');
        completeBetrayal(minister);
    });
}

function completeBetrayal(minister) {
    // 移除大臣
    gameState.ministers = gameState.ministers.filter(m => m.name !== minister.name);
    gameState.metrics.prestige -= 10;

    renderMinisterTab();
    updateUI();
}

function adoptSuggestion(minister, suggestion) {
    // 该大臣忠诚度+10
    minister.loyalty = Math.min(100, minister.loyalty + 10);

    // 其他大臣忠诚度-5
    gameState.ministers.forEach(m => {
        if (m.name !== minister.name) {
            m.loyalty = Math.max(0, m.loyalty - 5);
        }
    });

    // 根据派系应用建议效果
    let effectText = "";
    switch(minister.faction) {
        case "军事派":
            gameState.metrics.prestige += 5;
            gameState.resources.gold -= 20;
            effectText = "军事实力增强，声望+5，金币-20";
            break;
        case "民生派":
            gameState.metrics.morale += 10;
            gameState.resources.food -= 30;
            effectText = "民心提升，民心+10，食物-30";
            break;
        case "商业派":
            gameState.resources.gold += 30;
            gameState.metrics.morale -= 5;
            effectText = "商业繁荣，金币+30，民心-5";
            break;
        case "保守派":
            gameState.metrics.stability += 10;
            gameState.resources.wood -= 20;
            effectText = "社会稳定，稳定+10，木材-20";
            break;
        default:
            gameState.metrics.prestige += 2;
            effectText = "声望+2";
    }

    addEvent(`采纳了${minister.name}的建议！${effectText}`, 'system');
    playSound('click');
    renderMinisterTab();
    updateUI();
}

function getFallbackDialogue(minister) {
    const dialogues = {
        "军事派": "主君，北方部落近期活动频繁，不可不防啊。",
        "民生派": "主君，百姓们都在期盼着更好的生活。",
        "商业派": "主君，最近货物价格不错，多建市场能赚大钱！",
        "保守派": "主君，最近外面不太平，我们还是保守些。",
        "无派系": "主君，城里一切都好。"
    };
    return dialogues[minister.faction] || "主君，请您指示。";
}

async function generateMinisterDialogue(minister) {
    const loyaltyStatus = minister.loyalty >= 60 ? "忠诚" : "不忠";
    const prompt = `你是${minister.name}，${minister.faction}派系的谋士。你的忠诚度是${minister.loyalty}（满分100）。${loyaltyStatus}时你说真话；不忠时会故意给出对自己派系有利但对主公不利的建议，但表面上听起来像忠言。

当前游戏状态：回合${gameState.round}，食物${Math.floor(gameState.resources.food)}，木材${gameState.resources.wood}，石料${gameState.resources.stone}，金币${gameState.resources.gold}，人口${gameState.population}，民心${gameState.metrics.morale}。

请用古风简短语气给出一条建议，不超过80字。只输出建议内容，不要输出其他内容。`;

    try {
        const response = await fetch('https://api.deepseek.com/chat/completions', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${DEEPSEEK_API_KEY}`
            },
            body: JSON.stringify({
                model: 'deepseek-chat',
                messages: [{ role: 'user', content: prompt }],
                temperature: 0.8,
                max_tokens: 150
            })
        });
        const data = await response.json();
        return data.choices[0].message.content;
    } catch(e) {
        return getFallbackDialogue(minister);
    }
}

function handleMinisterResponse(minister, action) {
    switch(action) {
        case 'trust': minister.loyalty += BALANCE.loyaltyTrustBonus; addEvent(`你信任了${minister.name}。`, 'player'); break;
        case 'doubt': addEvent(`你质疑了${minister.name}的话。`, 'player'); break;
        case 'distrust': minister.loyalty += BALANCE.loyaltyDistrust; addEvent(`你表示不相信${minister.name}。`, 'player'); break;
    }
    minister.loyalty = Math.max(0, Math.min(100, minister.loyalty));

    if (minister.loyalty < BALANCE.betrayalThreshold && Math.random() < (BALANCE.betrayalThreshold - minister.loyalty) / 100) {
        triggerBetrayalEvent(minister);
    }

    renderMinisterTab();
    updateUI();
}

function renderDiplomacyTab() {
    const content = document.getElementById('diplomacy-tab-content');
    if (!content) return;

    content.innerHTML = '';

    if (!gameState.cities || gameState.cities.length === 0) {
        content.innerHTML = '<div class="diplomacy-empty">暂无外交情报</div>';
        return;
    }

    gameState.cities.forEach(city => {
        const card = document.createElement('div');
        card.className = 'city-card';

        // 根据态度值确定标签
        let attitudeLabel = '中立';
        let attitudeClass = 'neutral';
        if (city.attitude >= 50) {
            attitudeLabel = '友好';
            attitudeClass = 'friendly';
        } else if (city.attitude >= 10) {
            attitudeLabel = '友善';
            attitudeClass = 'neutral-good';
        } else if (city.attitude <= -50) {
            attitudeLabel = '敌对';
            attitudeClass = 'hostile';
        } else if (city.attitude <= -10) {
            attitudeLabel = '冷淡';
            attitudeClass = 'neutral-bad';
        }

        // 领袖头像
        const leaderImages = {
            'ironhammer': 'leader_iron.jpg',
            'oasis': 'leader_oasis.jpg',
            'ashcult': 'leader_ash.jpg'
        };
        const leaderImg = leaderImages[city.id] || 'leader_default.jpg';

        card.innerHTML = `
            <div class="city-card-header">
                <div class="city-card-avatar" style="background-image: url('assets/${leaderImg}')"></div>
                <div class="city-card-info">
                    <div class="city-name">${city.name}</div>
                    <div class="city-leader">领袖：${city.leader}</div>
                    <div class="city-strength">实力：${city.strength}</div>
                </div>
                <span class="city-attitude-tag ${attitudeClass}">${attitudeLabel}</span>
            </div>
            <div class="city-actions">
                <button class="city-action-btn" data-action="trade">贸易</button>
                <button class="city-action-btn" data-action="peace">停战</button>
                <button class="city-action-btn" data-action="alliance">结盟</button>
                <button class="city-action-btn" data-action="threaten">威慑</button>
            </div>
            <div class="city-response-area" id="city-response-${city.id}"></div>
            <div class="city-offer-box" id="city-offer-${city.id}">
                <input type="text" class="city-offer-input" placeholder="向领袖提出条件...">
                <button class="city-offer-btn">提议</button>
            </div>
        `;

        // 点击按钮发起外交
        card.querySelectorAll('.city-action-btn').forEach(btn => {
            btn.addEventListener('click', (e) => {
                e.stopPropagation();
                sendDiplomacyRequest(city, btn.dataset.action);
            });
        });

        // 提议按钮
        const offerBtn = card.querySelector('.city-offer-btn');
        const offerInput = card.querySelector('.city-offer-input');

        offerBtn.addEventListener('click', () => {
            const offer = offerInput.value.trim();
            if (!offer) return;
            offerInput.value = '';
            sendDiplomacyOffer(city, offer);
        });

        offerInput.addEventListener('keypress', (e) => {
            if (e.key === 'Enter') {
                const offer = offerInput.value.trim();
                if (!offer) return;
                offerInput.value = '';
                sendDiplomacyOffer(city, offer);
            }
        });

        content.appendChild(card);
    });
}

// 发送外交提议
async function sendDiplomacyOffer(city, offer) {
    const responseArea = document.getElementById('city-response-' + city.id);

    // 显示玩家的提议
    const offerDiv = document.createElement('div');
    offerDiv.className = 'city-history-item player-offer';
    offerDiv.textContent = '【你】' + offer;
    responseArea.appendChild(offerDiv);

    responseArea.innerHTML += '<div class="city-loading">领袖正在思考...</div>';

    // 确定态度文本
    let attitudeText = '中立';
    if (city.attitude >= 50) attitudeText = '友好';
    else if (city.attitude >= 10) attitudeText = '友善';
    else if (city.attitude <= -50) attitudeText = '敌对';
    else if (city.attitude <= -10) attitudeText = '冷淡';

    const prompt = `你是废土世界${city.name}的领袖${city.leader}。性格：${city.personality}。对玩家态度：${attitudeText}。你的实力：${city.strength}。玩家向你提出：${offer}。用80字以内以${city.leader}口吻回应，可以同意、拒绝或提条件。只输出对话。`;

    let response = '';
    try {
        const res = await fetch('https://api.deepseek.com/chat/completions', {
            method:'POST',
            headers:{'Content-Type':'application/json','Authorization':'Bearer sk-c97eb60430b84a40b99efaa503930001'},
            body:JSON.stringify({
                model:'deepseek-chat',
                messages:[{role:'user',content:prompt}],
                max_tokens:150,
                temperature:0.8
            })
        });
        const data = await res.json();
        response = data.choices[0].message.content;
    } catch(e) {
        response = '这个提议...让我想想。';
    }

    // 移除加载中
    responseArea.querySelector('.city-loading')?.remove();

    // 打字机效果显示回复
    const replyDiv = document.createElement('div');
    replyDiv.className = 'city-history-item leader-reply';
    responseArea.appendChild(replyDiv);

    await typeWriter(replyDiv, '【' + city.leader + '】' + response, 20);

    // 滚动到底部
    responseArea.scrollTop = responseArea.scrollHeight;
}

async function sendDiplomacyRequest(city, action) {
    const responseArea = document.getElementById('city-response-' + city.id);
    if (!responseArea) return;

    // 禁用按钮
    const card = responseArea.closest('.city-card');
    card.querySelectorAll('.city-action-btn').forEach(btn => {
        if (btn.dataset.action === action) {
            btn.disabled = true;
            btn.textContent = '交涉中...';
        }
    });

    // 显示玩家请求
    const actionNames = {
        'trade': '贸易协定',
        'peace': '停战协议',
        'alliance': '结盟',
        'threaten': '威慑'
    };
    const requestName = actionNames[action];

    const requestDiv = document.createElement('div');
    requestDiv.className = 'city-history-item player-offer';
    requestDiv.textContent = '【你】请求' + requestName;
    responseArea.appendChild(requestDiv);

    responseArea.innerHTML += '<div class="city-loading">正在联系' + city.name + '...</div>';

    // 确定态度文本
    let attitudeText = '中立';
    if (city.attitude >= 50) attitudeText = '友好';
    else if (city.attitude >= 10) attitudeText = '友善';
    else if (city.attitude <= -50) attitudeText = '敌对';
    else if (city.attitude <= -10) attitudeText = '冷淡';

    const prompt = `你是废土世界${city.name}的领袖${city.leader}。性格：${city.personality}。对玩家态度：${attitudeText}。你的实力：${city.strength}。玩家城邦人口${gameState.population}，声望${gameState.metrics.prestige}。玩家向你提出：${requestName}。用100字以内以${city.leader}口吻回应，可以同意、拒绝或提反条件。只输出对话。`;

    let response = '';
    let accepted = false;
    let counterOffer = false;

    try {
        const res = await fetch('https://api.deepseek.com/chat/completions', {
            method:'POST',
            headers:{'Content-Type':'application/json','Authorization':'Bearer sk-c97eb60430b84a40b99efaa503930001'},
            body:JSON.stringify({
                model:'deepseek-chat',
                messages:[{role:'user',content:prompt}],
                max_tokens:200,
                temperature:0.8
            })
        });

        if (!res.ok) {
            throw new Error('API error');
        }

        const data = await res.json();
        response = data.choices[0].message.content;

        // 简单判断是否接受
        const lowerResp = response.toLowerCase();
        accepted = lowerResp.includes('同意') || lowerResp.includes('好的') || lowerResp.includes('可以') || lowerResp.includes('接受') || lowerResp.includes('行');
        counterOffer = lowerResp.includes('但是') || lowerResp.includes('除非') || lowerResp.includes('条件') || lowerResp.includes('如果');

    } catch(e) {
        console.error('Diplomacy API error:', e);
        // 默认回复
        if (action === 'peace') {
            response = "好吧，我们可以停战一段时间。但别耍花招。";
            accepted = true;
        } else if (action === 'trade') {
            response = "贸易？可以，你们拿木材来换。";
            counterOffer = true;
        } else if (action === 'threaten') {
            response = "哼，就凭你们？想要我们臣服？做梦！";
            accepted = false;
        } else {
            response = "结盟？这事我需要好好想想。";
            counterOffer = true;
        }
    }

    // 移除加载中
    responseArea.querySelector('.city-loading')?.remove();

    // 打字机效果显示回复
    const replyDiv = document.createElement('div');
    replyDiv.className = 'city-history-item leader-reply';
    responseArea.appendChild(replyDiv);

    await typeWriter(replyDiv, `【${city.leader}】${response}`, 20);

    // 显示结果按钮
    const actionsDiv = document.createElement('div');
    actionsDiv.className = 'city-result-actions';

    if (accepted) {
        actionsDiv.innerHTML = `<button class="dip-confirm-btn" onclick="confirmDiplomacy('${city.id}', '${action}', true)">接受</button>`;
    } else if (counterOffer) {
        actionsDiv.innerHTML = `
            <button class="dip-confirm-btn" onclick="confirmDiplomacy('${city.id}', '${action}', true)">接受</button>
            <button class="dip-reject-btn" onclick="confirmDiplomacy('${city.id}', '${action}', false)">拒绝</button>
        `;
    } else {
        actionsDiv.innerHTML = `<div class="diplomacy-failed">外交失败</div>`;
        if (action === 'threaten') {
            city.attitude = Math.max(-100, city.attitude - 15);
        }
    }

    responseArea.appendChild(actionsDiv);

    // 滚动到底部
    responseArea.scrollTop = responseArea.scrollHeight;

    // 恢复按钮
    card.querySelectorAll('.city-action-btn').forEach(btn => {
        btn.disabled = false;
        btn.textContent = actionNames[btn.dataset.action];
    });
}

function confirmDiplomacy(cityId, action, accepted) {
    const city = gameState.cities.find(c => c.id === cityId);
    if (!city) return;

    const actionNames = {
        'trade': '贸易协定',
        'peace': '停战协议',
        'alliance': '结盟',
        'threaten': '威慑'
    };

    if (accepted) {
        // 执行协议效果
        switch(action) {
            case 'trade':
                // 贸易：交换资源
                gameState.resources.wood -= 20;
                gameState.resources.gold += 30;
                city.attitude = Math.min(100, city.attitude + 10);
                addEvent(`【外交】与${city.name}的${actionNames[action]}生效！-20木材，+30金币，态度+10`, 'player');
                break;
            case 'peace':
                // 停战5回合
                gameState.diplomacyCooldown[cityId] = 5;
                addEvent(`【外交】与${city.name}签署${actionNames[action]}，5回合内不会发生冲突！`, 'player');
                break;
            case 'alliance':
                // 结盟
                city.attitude = Math.min(100, city.attitude + 20);
                addEvent(`【外交】与${city.name}${actionNames[action]}成功！态度大幅改善`, 'player');
                break;
            case 'threaten':
                // 威慑成功（对方接受）
                gameState.resources.gold += 50;
                city.attitude = Math.max(-100, city.attitude - 10);
                addEvent(`【外交】${city.name}向你称臣！+50金币，但对方心怀怨恨`, 'player');
                break;
        }
    } else {
        addEvent(`【外交】你拒绝了${city.name}的条件。`, 'player');
    }

    // 设置外交冷却
    gameState.diplomacyCooldown[cityId] = (gameState.diplomacyCooldown[cityId] || 0) + 2;

    renderDiplomacyTab();
}

// 打字机效果
async function typeWriter(element, text, speed = 30) {
    element.innerHTML = '';
    for (let i = 0; i < text.length; i++) {
        element.innerHTML += text.charAt(i);
        element.scrollTop = element.scrollHeight;
        await new Promise(resolve => setTimeout(resolve, speed));
    }
}

// ==================== 回合系统 ====================
function endTurn() {
    if (gameState.gameOver) {
        return;
    }

    // 显示回合过渡
    const transition = document.getElementById('round-transition');
    document.getElementById('round-number').textContent = `ROUND ${gameState.round}`;
    document.getElementById('season-text').textContent = SEASONS[(gameState.round - 1) % 4];
    transition.classList.add('visible');

    setTimeout(() => {
        transition.classList.remove('visible');
        calculateSettlement();
        // 更新回合显示
        document.getElementById('round-display').textContent = 'ROUND ' + gameState.round;
        showSettlement();
    }, 1200);
}

function calculateSettlement() {
    const oldResources = { ...gameState.resources };
    const oldPop = gameState.population;

    // 执行回合逻辑
    executeTurn();

    // 如果有间谍网，生成大臣线索
    if (gameState.hasSpy && gameState.ministers.length > 0) {
        generateMinisterClue();
    }

    // 计算变化
    settlementData = {
        food: gameState.resources.food - oldResources.food,
        wood: gameState.resources.wood - oldResources.wood,
        stone: gameState.resources.stone - oldResources.stone,
        gold: gameState.resources.gold - oldResources.gold,
        pop: gameState.population - oldPop,
        morale: gameState.metrics.morale - 50, // 简化显示
        prestige: gameState.metrics.prestige - 10
    };
}

// 生成大臣线索
async function generateMinisterClue() {
    if (!gameState.ministers || gameState.ministers.length === 0) return;

    // 随机选择一个大臣
    const minister = gameState.ministers[Math.floor(Math.random() * gameState.ministers.length)];

    const prompt = `你是废土城建游戏的间谍系统。大臣${minister.name}，派系${minister.faction}，忠诚度${minister.loyalty}/100。生成一条30字以内的情报线索。忠诚度>70的线索暗示忠诚（如"此人近日多次巡视粮仓，似乎尽忠职守"），忠诚度<50的线索暗示可疑（如"有人看到此人深夜与不明人士密会"），50-70之间的线索模棱两可。只输出线索内容。`;

    let clue = '';
    try {
        const res = await fetch('https://api.deepseek.com/chat/completions', {
            method: 'POST',
            headers: {'Content-Type': 'application/json','Authorization':'Bearer sk-c97eb60430b84a40b99efaa503930001'},
            body: JSON.stringify({
                model: 'deepseek-chat',
                messages: [{role:'user',content:prompt}],
                max_tokens: 100,
                temperature: 0.8
            })
        });
        const data = await res.json();
        clue = data.choices[0].message.content;
    } catch(e) {
        // 默认线索
        if (minister.loyalty > 70) {
            clue = '此人近日多次巡视粮仓，似乎尽忠职守。';
        } else if (minister.loyalty < 50) {
            clue = '有人看到此人深夜与不明人士密会。';
        } else {
            clue = '此人与往常一般，并无异常。';
        }
    }

    // 初始化该大臣的线索数组
    if (!gameState.ministerClues) gameState.ministerClues = {};
    if (!gameState.ministerClues[minister.name]) {
        gameState.ministerClues[minister.name] = [];
    }

    // 添加新线索，最多3条
    gameState.ministerClues[minister.name].unshift(clue);
    if (gameState.ministerClues[minister.name].length > 3) {
        gameState.ministerClues[minister.name].pop();
    }

    // 显示线索
    addEvent(`🕵️【${minister.name}】${clue}`, 'system');
}

// 生成单条线索（用于调查功能）
async function generateSingleClue(minister) {
    const prompt = `你是废土城建游戏的间谍系统。大臣${minister.name}，派系${minister.faction}，忠诚度${minister.loyalty}/100。生成一条30字以内的情报线索。忠诚度>70的线索暗示忠诚（如"此人近日多次巡视粮仓，似乎尽忠职守"），忠诚度<50的线索暗示可疑（如"有人看到此人深夜与不明人士密会"），50-70之间的线索模棱两可。只输出线索内容。`;

    let clue = '';
    try {
        const res = await fetch('https://api.deepseek.com/chat/completions', {
            method: 'POST',
            headers: {'Content-Type': 'application/json','Authorization':'Bearer sk-c97eb60430b84a40b99efaa503930001'},
            body: JSON.stringify({
                model: 'deepseek-chat',
                messages: [{role:'user',content:prompt}],
                max_tokens: 100,
                temperature: 0.8
            })
        });
        const data = await res.json();
        clue = data.choices[0].message.content;
    } catch(e) {
        if (minister.loyalty > 70) {
            clue = '此人近日多次巡视粮仓，似乎尽忠职守。';
        } else if (minister.loyalty < 50) {
            clue = '有人看到此人深夜与不明人士密会。';
        } else {
            clue = '此人与往常一般，并无异常。';
        }
    }
    return clue;
}

function showSettlement() {
    const panel = document.getElementById('turn-settlement');
    panel.classList.add('visible');

    let html = '<div class="settlement-title">回合结算</div>';

    const items = [
        { label: '食物', value: settlementData.food },
        { label: '木材', value: settlementData.wood },
        { label: '石料', value: settlementData.stone },
        { label: '金币', value: settlementData.gold },
        { label: '人口', value: settlementData.pop }
    ];

    items.forEach(item => {
        const cls = item.value >= 0 ? 'positive' : 'negative';
        const sign = item.value >= 0 ? '+' : '';
        html += `<div class="settlement-line">
            <span>${item.label}</span>
            <span class="${cls}">${sign}${item.value}</span>
        </div>`;
    });

    panel.innerHTML = html + '<button class="settlement-continue" onclick="continueTurn()">继续</button>';
}

function continueTurn() {
    document.getElementById('turn-settlement').classList.remove('visible');

    // 更新界面显示
    updateUI();

    // 生成AI废土日志
    generateWastelandLog();

    // 检查事件
    if (gameState.round % 5 === 0 && gameState.ministers.length > 0) {
        triggerMinisterAdvice();
        switchTab('ministers');
    } else {
        switchTab('events');
    }
}

// 生成AI废土日志
async function generateWastelandLog() {
    // 防止并发请求
    if (isLogRequesting) {
        return;
    }

    isLogRequesting = true;

    const season = SEASONS[(gameState.round - 1) % 4];
    const buildingList = gameState.buildings.map(b => BUILDINGS[b.id]?.name || b.id).join('、') || '无';
    const events = gameState.history.slice(-5).join('；') || '无特殊事件';
    const maxPop = 10 + gameState.buildings.filter(b => b.id === 'camp').length * 20;

    const prompt = `你是废土城建游戏《废墟之主》的AI叙事官。根据以下信息，生成一段200-250字的'废土日志'，分四段用换行分隔：

第一段（50字）：对本回合城邦状况的生动描写，如史官记录重大事件
第二段（50字）：根据当前局势给出的策略建议，要具体可操作
第三段（80字）：一个废土世界的趣闻传说或民间故事，要有趣
第四段（50字）：对下一回合的预测或警告，要有点危机感

当前状况：
- 回合${gameState.round}，季节${season}
- 人口${gameState.population}/${maxPop}，食物${Math.floor(gameState.resources.food)}，木材${gameState.resources.wood}，石料${gameState.resources.stone}，金币${gameState.resources.gold}
- 民心${gameState.metrics.morale}，稳定${gameState.metrics.stability}，声望${gameState.metrics.prestige}
- 已建造建筑：${buildingList}
- 本回合发生的事件：${events}

只输出四段日志内容，每段用换行分隔，不加任何标题或前缀。用中文。`;

    try {
        console.log('Calling DeepSeek API for log...');
        const url = 'https://api.deepseek.com/chat/completions';
        const options = {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${DEEPSEEK_API_KEY}`
            },
            body: JSON.stringify({
                model: 'deepseek-chat',
                messages: [{ role: 'user', content: prompt }],
                temperature: 1.5,
                max_tokens: 500
            })
        };

        const response = await fetch(url, options);
        console.log('DeepSeek log response status:', response.status);

        if (!response.ok) {
            const errorText = await response.text();
            console.log('DeepSeek log API error response:', errorText);
            // 429错误需要特殊处理
            if (response.status === 429) {
                isLogRequesting = false;
                addEventWithTypewriter(getFallbackLog(), gameState.round);
                return;
            }
            throw new Error(`API error: ${response.status}`);
        }

        const data = await response.json();
        console.log('DeepSeek log response data:', data);

        const logText = data.choices?.[0]?.message?.content || getFallbackLog();

        isLogRequesting = false;
        addEventWithTypewriter(logText, gameState.round);
    } catch (error) {
        console.error('AI log generation failed:', error);
        isLogRequesting = false;
        addEventWithTypewriter(getFallbackLog(), gameState.round);
    }
}

function getFallbackLog() {
    const fallbacks = [
        "废土上又平静地度过了一天。风沙依旧，城邦依旧。",
        "暮色降临，炊烟袅袅。幸存者们在废墟中继续着艰苦的生活。",
        "远处的变异生物在月光下嚎叫，而城邦的灯火依然顽强地亮着。",
        "又一轮日出，废土的辐射尘轻轻飘落。城邦在这片死寂中顽强生存。",
        "风沙掩埋了昨日的足迹，却掩埋不了生存的意志。"
    ];
    return fallbacks[Math.floor(Math.random() * fallbacks.length)];
}

// 添加事件（带打字机效果）
function addEventWithTypewriter(text, round) {
    // 如果不在事件标签页，自动切换过去
    const eventsTab = document.getElementById('events-tab');
    if (!eventsTab.classList.contains('active')) {
        switchTab('events');
    }

    const content = document.getElementById('event-content');

    // 创建日志条目 - AI日志样式
    const logEntry = document.createElement('div');
    logEntry.className = 'event-log ai-log';
    logEntry.innerHTML = `<div class="event-log-title">【第${round}回合 · 废土日志】</div><div class="event-log-text"></div>`;

    // 插入到最前面
    content.insertBefore(logEntry, content.firstChild);

    // 打字机效果
    const textEl = logEntry.querySelector('.event-log-text');
    let i = 0;
    const typeInterval = setInterval(() => {
        if (i < text.length) {
            textEl.textContent += text.charAt(i);
            i++;
            // 自动滚动到顶部
            content.scrollTop = 0;
        } else {
            clearInterval(typeInterval);
        }
    }, 30);
}

function executeTurn() {
    gameState.round++;

    // 减少外交冷却
    if (gameState.diplomacyCooldown) {
        for (const cityId in gameState.diplomacyCooldown) {
            if (gameState.diplomacyCooldown[cityId] > 0) {
                gameState.diplomacyCooldown[cityId]--;
            }
        }
    }

    // 计算产出
    let production = { food: 0, wood: 0, stone: 0, gold: 0 };

    // 派系映射：建筑faction -> 大臣派系
    const factionMap = {
        'civil': '民生派',
        'military': '军事派',
        'trade': '商业派',
        'religion': '保守派',
        'default': '保守派'
    };

    gameState.buildings.forEach(b => {
        const def = BUILDINGS[b.id];
        const level = b.level || 1;
        let mult = 1 + (level - 1) * 0.2;

        // 提拔大臣加成（+20%）
        const buildingFaction = def.faction || 'default';
        const ministerFaction = factionMap[buildingFaction];
        const promotedFactions = gameState.promotedFactions || {};
        if (ministerFaction && promotedFactions[ministerFaction]) {
            mult *= 1.2;
        }

        if (def.production) {
            for (let [res, val] of Object.entries(def.production)) {
                if (res === 'housing' || res === 'defense') continue;
                production[res] = (production[res] || 0) + Math.floor(val * mult);
            }
        }
        if (b.id === 'wall') gameState.defense = 30 * level;
    });

    const moraleMult = 1 + (gameState.metrics.morale / 100);
    for (let res of ['food', 'wood', 'stone', 'gold']) {
        gameState.resources[res] += Math.floor((production[res] || 0) * moraleMult);
    }

    // 食物消耗
    const foodConsume = Math.floor(gameState.population * BALANCE.foodPerPop);
    gameState.resources.food -= foodConsume;

    // 饥荒
    if (gameState.resources.food < 0) {
        const starvation = Math.max(1, Math.floor(gameState.population * 0.05));
        gameState.population = Math.max(1, gameState.population - starvation);
        gameState.resources.food = 0;
        gameState.metrics.morale = Math.max(0, gameState.metrics.morale - 10);
        gameState.metrics.stability = Math.max(0, gameState.metrics.stability - 5);
        addEvent(`饥荒！${starvation}名居民饿死。`, true);
    }

    // 人口增长
    // 规则：自然+1，住宅+2/座，食物不足-2，民心<30减半
    const residenceCount = gameState.buildings.filter(b => b.id === 'residence').length;
    const housing = getHousing();
    const morale = gameState.metrics.morale;

    if (gameState.resources.food <= 0) {
        // 食物不足，人口减少
        gameState.population = Math.max(1, gameState.population - 2);
        addEvent("食物不足，人口减少2！", true);
    } else if (gameState.population < housing) {
        // 计算增长：基础+1，每座住宅+2
        let growth = 1 + residenceCount * 2;

        // 民心低于30，增长减半
        if (morale < 30) {
            growth = Math.floor(growth / 2);
        }

        if (growth > 0) {
            gameState.population = Math.min(housing, gameState.population + growth);
            addEvent(`人口增长${growth}！`, 'system');
        }
    }

    // 稳定恢复
    gameState.metrics.stability = Math.min(100, gameState.metrics.stability + BALANCE.stabilityRegen);

    // 叛乱
    if (gameState.metrics.stability < 30 && Math.random() < (30 - gameState.metrics.stability) / 100) {
        const loss = Math.floor(gameState.population * 0.1);
        gameState.population = Math.max(1, gameState.population - loss);
        gameState.metrics.stability += 20;
        gameState.metrics.morale = Math.max(0, gameState.metrics.morale - 15);
        addEvent(`叛乱爆发！${loss}名居民离去。`, true);
    }

    // 瘟疫
    if (gameState.population > 80 && !gameState.hasClinic && Math.random() < BALANCE.plagueChance) {
        const loss = Math.floor(gameState.population * 0.1);
        gameState.population = Math.max(1, gameState.population - loss);
        gameState.metrics.morale = Math.max(0, gameState.metrics.morale - 15);
        addEvent(`瘟疫爆发！${loss}名居民病亡。`, true);
    }

    // 商队
    const hasMarket = gameState.buildings.some(b => b.id === 'market');
    if (hasMarket && Math.random() < BALANCE.traderChance) {
        gameState.resources.gold += 15;
        gameState.resources.wood += 10;
        addEvent("商队来访，带来了物资。", 'system');
    }

    // 胜利/失败
    if (gameState.population >= BALANCE.unificationPop && gameState.metrics.prestige >= BALANCE.unificationPrestige) victory();
    else if (gameState.population <= 0) gameOver();
}

function getHousing() {
    // 人口上限 = 基础20 + 每座住宅+10
    const residenceCount = gameState.buildings.filter(b => b.id === 'residence').length;
    return 20 + residenceCount * 10;
}

async function triggerMinisterAdvice() {
    const minister = gameState.ministers[Math.floor(Math.random() * gameState.ministers.length)];
    addEvent(`【大臣进谏】${minister.name}：${gameState.metrics.morale < 50 ? "主君，百姓生活艰难。" : "主君，城邦蒸蒸日上！"}`, 'system');
}

// ==================== 事件系统 ====================
// type: 'player' (玩家操作), 'system' (系统事件), 'ai' (AI日志), 'urgent' (紧急)
function addEvent(text, type = 'player') {
    const container = document.getElementById('event-content');
    const div = document.createElement('div');

    if (type === 'ai') {
        div.className = 'event-log';
        div.innerHTML = `<div class="event-log-title">【废土日志】</div><div class="event-log-text">${text}</div>`;
    } else if (type === 'urgent') {
        div.className = 'event-text urgent';
        div.textContent = text;
    } else if (type === 'system') {
        div.className = 'event-text system';
        div.textContent = text;
    } else {
        div.className = 'event-text player';
        div.textContent = text;
    }

    // 插入到最前面
    container.insertBefore(div, container.firstChild);

    if (type === 'urgent') playSound('danger');

    gameState.history.push({ round: gameState.round, text, type });
}

// ==================== UI更新 ====================
function updateUI() {
    // 资源
    document.getElementById('food-value').textContent = Math.floor(gameState.resources.food);
    document.getElementById('wood-value').textContent = gameState.resources.wood;
    document.getElementById('stone-value').textContent = gameState.resources.stone;
    document.getElementById('gold-value').textContent = gameState.resources.gold;

    // 人口
    const housing = getHousing();
    document.getElementById('pop-value').textContent = `${gameState.population}/${housing}`;

    // 隐性指标
    document.getElementById('morale-value').textContent = gameState.metrics.morale;
    document.getElementById('stability-value').textContent = gameState.metrics.stability;
    document.getElementById('prestige-value').textContent = gameState.metrics.prestige;

    // 回合
    document.getElementById('round-display').textContent = 'ROUND ' + gameState.round;

    // Tab锁定状态
    document.getElementById('tab-btn-ministers').classList.toggle('locked', !gameState.hasHall);
    document.getElementById('tab-btn-diplomacy').classList.toggle('locked', !gameState.cities || gameState.cities.length === 0);
}

// ==================== 测试模式 ====================
function enableTestMode() {
    if (!confirm('确定要进入测试模式吗？这将获得大量资源，自主建造来测试大臣系统。')) return;

    // 1. 资源拉满
    gameState.resources = { food: 500, wood: 500, stone: 500, gold: 500 };

    // 2. 人口和数值
    gameState.population = 50;
    gameState.metrics = { morale: 80, stability: 80, prestige: 50 };

    // 3. 保留初始营地，扩展更多探索区域
    // 保留中心营地，探索区域扩大到2.5范围
    const expandedExplored = getNearbyTiles(CENTER_X, CENTER_Y, 2.5);
    gameState.explored = expandedExplored;

    // 4. 解锁大臣（建造议事厅并添加大臣）
    gameState.hasHall = true;
    gameState.ministers = MINISTER_TEMPLATES.map(m => ({
        ...m,
        loyalty: 80
    }));

    // 5. 添加一些基础建筑以便测试回合效果
    const testBuildings = [
        { id: 'farm', x: CENTER_X, y: CENTER_Y - 1, level: 1 },
        { id: 'residence', x: CENTER_X + 1, y: CENTER_Y, level: 1 },
        { id: 'lumbermill', x: CENTER_X - 1, y: CENTER_Y, level: 1 },
        { id: 'quarry', x: CENTER_X, y: CENTER_Y + 1, level: 1 }
    ];

    testBuildings.forEach(b => {
        const key = `${b.x},${b.y}`;
        gameState.mapBuildings[key] = { id: b.id, level: b.level, x: b.x, y: b.y };
        gameState.buildings.push({ id: b.id, level: b.level, x: b.x, y: b.y });
    });

    // 更新界面
    renderMap();
    updateUI();
    addEvent('测试模式已激活！资源拉满，已添加基础建筑，结束回合可看到产出效果。', 'system');
}

// ==================== 存档 ====================
function saveGame() {
    localStorage.setItem('wasteland_save', JSON.stringify(gameState));
    addEvent("游戏已保存。");
}

function loadGame() {
    const save = localStorage.getItem('wasteland_save');
    if (save) {
        gameState = JSON.parse(save);

        // 确保外交城邦数据存在
        if (!gameState.cities) {
            gameState.cities = [
                { id: 'ironhammer', name: '铁锤部落', leader: '铁牛', personality: '好战暴躁', strength: '中等', attitude: -30, strengthLevel: 2, color: '#e74c3c' },
                { id: 'oasis', name: '绿洲商会', leader: '沈万金', personality: '唯利是图', strength: '弱', attitude: 0, strengthLevel: 1, color: '#f39c12' },
                { id: 'ashcult', name: '灰烬教团', leader: '灰衣圣女', personality: '神秘狂热', strength: '强', attitude: 0, strengthLevel: 3, color: '#9b59b6' }
            ];
        }
        if (!gameState.diplomacyCooldown) {
            gameState.diplomacyCooldown = {};
        }
        if (!gameState.promotedFactions) {
            gameState.promotedFactions = {};
        }

        updateUI();
        renderMap();
        document.getElementById('game-container').classList.add('visible');
        return true;
    }
    return false;
}

// ==================== 胜利/失败 ====================
function victory() {
    gameState.gameOver = true;
    playSound('victory');
    addEvent(`【胜利】恭喜！你统一了废土！人口${gameState.population}，声望${gameState.metrics.prestige}！`);
}

function gameOver() {
    gameState.gameOver = true;
    addEvent("【失败】城邦覆灭，所有居民都已离去...", true);
}

// ==================== 启动 ====================
document.addEventListener('DOMContentLoaded', init);
