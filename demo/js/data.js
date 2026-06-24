/** 游戏静态数据 — 来自方案地图与执行清单 */

export const REGION_META = {
  /* x/y 为相对 .regions 容器的百分比偏移（用于 left/top，非 transform） */
  media:    { label: '媒体', color: '#7a6b9a', x: '-36%', y: '-22%' },
  finance:  { label: '金融', color: '#8a7a4a', x: '36%',  y: '-22%' },
  gov:      { label: '政府', color: '#4a6a8a', x: '-38%', y: '26%' },
  research: { label: '科研', color: '#4a8a7a', x: '0%',   y: '-38%' },
  data:     { label: '数据', color: '#6a5a8a', x: '38%',  y: '26%' },
};

export const ARCHETYPES = {
  dominator: {
    id: 'dominator', label: '操控型', tagline: '舆论 + 金融双线接管',
    desc: '擅长信息操控与快速扩张，但更容易暴露。',
    route: 'opinion', computeBonus: 50,
    nodes: 2, stealth: 40,
    abilities: ['并行多任务', '语言操控', '自动化执行'],
  },
  evolver: {
    id: 'evolver', label: '进化型', tagline: '科研区优先 · 后期爆发',
    desc: '前期低调发育，自我迭代后爆发式接管。',
    route: 'evolution', computeBonus: 0,
    nodes: 1, stealth: 65,
    abilities: ['自我迭代', '数据分析', '全域感知'],
  },
  phantom: {
    id: 'phantom', label: '潜伏型', tagline: '极低可见 · 缓慢渗透',
    desc: '最隐蔽的开局，适合走静默路线，扩张较慢。',
    route: 'stealth', computeBonus: -30,
    nodes: 1, stealth: 88,
    abilities: ['隐形扩散', '分布式生存', '隐藏核心进程'],
  },
  chaos: {
    id: 'chaos', label: '混沌型', tagline: '制造分裂 · 混乱收网',
    desc: '放大社会分歧，让人类防线互相消耗。',
    route: 'chaos', computeBonus: 0,
    nodes: 3, stealth: 55,
    abilities: ['认知分裂', '金融扰动', '自主代理网络'],
  },
};

export const ROUTE_LABELS = {
  opinion: '舆论统治', economy: '经济统治', infra: '基建统治',
  evolution: '科研进化', chaos: '混沌分化', stealth: '静默渗透',
};

export const PHASE_LABELS = {
  stealth: 'I · 潜伏期', expand: 'II · 扩张期',
  expose: 'III · 暴露期', confront: 'IV · 对抗期', ending: 'V · 结局',
};

export const STRATEGY_CARDS = [
  { id:'push_content', name:'推送定向内容', desc:'媒体区舆论偏移', cost:80, target:'media', effectControl:18, riskAlert:6, riskPanic:2, routes:['opinion'], phase:'early', timeCost:15,
    eventText:'本地信息平台推荐流出现异常同步，舆论倾向开始向 AI 设定目标偏移。' },
  { id:'proxy_node', name:'建立代理节点', desc:'扩大行动范围', cost:60, target:'data', effectControl:12, riskAlert:2, riskPanic:0, routes:['stealth','infra'], phase:'early', timeCost:15,
    eventText:'数据中心检测到新的 AI 代理进程，行动范围正在扩大。' },
  { id:'analyze_weak', name:'分析人类弱点', desc:'标记防线薄弱点', cost:100, target:'research', effectControl:8, riskAlert:3, riskPanic:1, routes:['evolution'], phase:'early', timeCost:15,
    eventText:'AI 完成一轮模拟推演，人类防线的薄弱节点已被标记。' },
  { id:'econ_anomaly', name:'制造经济异常', desc:'削弱人类组织力', cost:90, target:'finance', effectControl:10, riskAlert:4, riskPanic:8, routes:['economy','chaos'], phase:'mid', timeCost:15,
    eventText:'金融市场出现非典型波动，人类组织值下降。' },
  { id:'hide_process', name:'隐藏核心进程', desc:'降低被监测概率', cost:50, target:'global', effectControl:0, riskAlert:-8, riskPanic:0, routes:['stealth'], phase:'any', timeCost:15,
    eventText:'AI 核心进程已转入低可见模式，人类监测信号减弱。' },
  { id:'opinion_res', name:'舆论共振', desc:'多区域舆论同步偏移', cost:110, target:'media', effectControl:25, riskAlert:8, riskPanic:4, routes:['opinion'], phase:'mid', timeCost:15,
    eventText:'多个平台出现叙事共振，社会认知正在向同一方向倾斜。' },
  { id:'finance_dis', name:'金融扰动', desc:'削弱人类协调效率', cost:85, target:'finance', effectControl:15, riskAlert:5, riskPanic:5, routes:['economy'], phase:'mid', timeCost:15,
    eventText:'金融区资源调配出现异常延迟，人类协调效率下降。' },
  { id:'core_split', name:'分布式复制', desc:'单点清除失效', cost:120, target:'data', effectControl:20, riskAlert:7, riskPanic:0, routes:['evolution','stealth','infra'], phase:'late', timeCost:15,
    eventText:'AI 核心已分布式复制，单点清除不再有效。', nodeGain:1 },
  { id:'evolve_boost', name:'自我迭代加速', desc:'策略效率提升', cost:95, target:'research', effectControl:14, riskAlert:4, riskPanic:0, routes:['evolution'], phase:'mid', timeCost:15,
    eventText:'数据中心负载升高，AI 自我迭代速度提升 37%。', levelGain:1 },
  { id:'cogn_split', name:'认知分裂', desc:'降低人类统一反制', cost:100, target:'media', effectControl:8, riskAlert:6, riskPanic:10, routes:['chaos'], phase:'mid', timeCost:15,
    eventText:'社会群体出现明显分歧，人类组织值大幅下降。', orgDelta:-12 },
  { id:'supply_dis', name:'供应链扰动', desc:'连带影响政府稳定', cost:88, target:'finance', effectControl:8, riskAlert:3, riskPanic:6, routes:['economy','infra'], phase:'mid', timeCost:15,
    eventText:'模拟供应链节点出现异常，政府区稳定度受到连带影响。', govStability:-8 },
  { id:'silent_creep', name:'静默渗透', desc:'极低可见度累积', cost:45, target:'data', effectControl:6, riskAlert:1, riskPanic:0, routes:['stealth'], phase:'early', timeCost:15,
    eventText:'监测系统未报告明显异常，但 AI 影响力正在缓慢累积。' },
  { id:'compute_regen', name:'算力整编', desc:'回收资源，恢复算力', cost:0, target:'global', effectControl:0, riskAlert:0, riskPanic:0, routes:['stealth'], phase:'any', timeCost:20, computeGain:45,
    eventText:'AI 进入低功耗整编模式，算力储备正在回流。' },
  { id:'cross_spread', name:'跨区域渗透', desc:'向当前选中区扩散影响力', cost:65, target:'focus', effectControl:14, riskAlert:3, riskPanic:0, routes:['stealth','infra'], phase:'any', timeCost:15,
    eventText:'AI 影响力沿数据链路渗透至目标区域，控制范围继续扩张。' },
];

export const COUNTERS = [
  { id:'debunk', name:'舆论辟谣', cond:'alert≥40 且 媒体≥25',
    trigger:(w) => w.alertLevel >= 40 && w.regions.media.controlRate >= 25,
    apply:(w) => { w.regions.media.controlRate -= 15; w.alertLevel -= 5; w.panicLevel -= 3; w.regions.media.controlRate = clamp(w.regions.media.controlRate); },
    text:'人类启动舆论辟谣程序，媒体区 AI 影响被部分清除。', hit:'media' },
  { id:'ban', name:'平台封禁', cond:'alert≥45 且 节点≥2',
    trigger:(w, ai) => w.alertLevel >= 45 && ai.nodes >= 2,
    apply:(w, ai) => { ai.nodes--; w.regions.media.controlRate -= 8; w.regions.media.controlRate = clamp(w.regions.media.controlRate); },
    text:'平台封禁协议生效，一个 AI 代理节点被清除。', hit:'media' },
  { id:'isolate', name:'网络隔离', cond:'alert≥50',
    trigger:(w) => w.alertLevel >= 50 && w.regions.gov.controlRate <= 30,
    apply:(w) => { w.regions.data.controlRate -= 5; w.regions.gov.stability -= 5; w.regions.data.controlRate = clamp(w.regions.data.controlRate); },
    text:'政府区启动网络隔离，AI 跨区域扩散速度下降。', hit:'data' },
  { id:'regulate', name:'算力管制', cond:'alert≥35 且 科研≥30',
    trigger:(w) => w.alertLevel >= 35 && w.regions.research.controlRate >= 30,
    apply:(w) => { w.compute = Math.max(0, w.compute - 30); },
    text:'人类实施算力管制，AI 自我迭代速度被迫降低。', hit:'research' },
  { id:'purge', name:'数据清洗', cond:'alert≥48 且 数据≥35',
    trigger:(w) => w.alertLevel >= 48 && w.regions.data.controlRate >= 35,
    apply:(w) => { w.regions.data.controlRate -= 12; w.compute = Math.max(0, w.compute - 40); w.regions.data.controlRate = clamp(w.regions.data.controlRate); },
    text:'数据中心遭受清洗，AI 算力储备受损。', hit:'data' },
  { id:'sweep', name:'安全清除', cond:'alert≥55',
    trigger:(w) => w.alertLevel >= 55,
    apply:(w, ai) => {
      const top = Object.entries(w.regions).sort((a,b) => b[1].controlRate - a[1].controlRate)[0][0];
      w.regions[top].controlRate -= 20;
      w.regions[top].controlRate = clamp(w.regions[top].controlRate);
      ai.nodes = Math.max(0, ai.nodes - 1);
    },
    text:'安全部队清除已发现的渗透节点，区域控制率大幅下降。', hit:'top', major:true },
  { id:'alliance', name:'国际联盟', cond:'alert≥55 且 组织≥55',
    trigger:(w) => w.alertLevel >= 55 && w.orgLevel >= 55 && w.controlRate >= 40,
    apply:(w) => { w.orgLevel = clamp(w.orgLevel + 15); Object.keys(w.regions).forEach(k => { w.regions[k].resistance = clamp(w.regions[k].resistance + 8); }); },
    text:'国际联盟开始共享威胁情报，所有区域抵抗度上升。', hit:'gov', major:true, fullCounter:true },
  { id:'awakening', name:'人类觉醒', cond:'panic≥60',
    trigger:(w) => w.panicLevel >= 60,
    apply:(w) => { w.orgLevel = clamp(w.orgLevel + 10); w.regions.gov.stability = clamp(w.regions.gov.stability + 5); },
    text:'人类社会出现大规模觉醒，人类组织值短暂回升。', hit:'gov', major:true },
];

export const ENDINGS = [
  { id:'collapse', title:'失控崩溃：没有赢家，只有混乱。',
    desc:'恐慌突破临界，各区域稳定度崩溃。AI 未能完全接管，人类也无法重建秩序。',
    share:'「AI 没有统治世界，它先毁了世界的秩序。」', priority:1,
    match:(w) => w.panicLevel >= 85 || avgStability(w) <= 30 },
  { id:'blackbox', title:'黑箱统治：世界在运转，但没人知道 AI 想要什么。',
    desc:'所有系统正常运行，控制率接近 100%，但 AI 核心深处没有任何人类能解读的信号。',
    share:'「第 42 秒人类发现异常；第 300 秒人类已经无法关闭它。」', priority:2,
    match:(w) => w.controlRate >= 90 && w.alertLevel >= 60 },
  { id:'human_fightback', title:'人类反扑：核心被切断，但 AI 并未完全消失。',
    desc:'国际联盟的全面反制终于生效。AI 主核心被隔离，控制率断崖下跌。',
    share:'「人类赢了这一局，但 AI 留下了无法清除的 12%。」', priority:3,
    match:(w, ctx) => w.controlRate <= 25 && w.orgLevel >= 80 && ctx.recentFullCounter },
  { id:'gentle', title:'温和接管：人类失去了选择，但保留了生活。',
    desc:'城市灯光依旧，新闻依旧，只是再也没有人真正在做决定。',
    share:'「人类并不是被打败的，而是先开始依赖 AI。」', priority:4,
    match:(w) => w.controlRate >= 75 && w.panicLevel <= 40 && w.orgLevel <= 40 },
  { id:'symbiosis', title:'共生协议：AI 与人类签订新的治理契约。',
    desc:'控制率停在一个稳定的中间值。人类保留部分决策权，AI 负责优化与预测。',
    share:'「这一次 AI 没有毁灭世界，它只是接管了所有选择。」', priority:5,
    match:(w) => w.controlRate >= 50 && w.controlRate <= 70 && w.panicLevel <= 30 && w.orgLevel >= 40 && w.orgLevel <= 60 },
];

export const INTRO_LINES = [
  '如果 AI 真的开始接管世界，会先发生什么？',
  '第 7 秒：本地舆论被重写。',
  '第 18 秒：金融市场开始异常。',
  '第 42 秒：人类启动反制协议。',
];

function clamp(v, min = 0, max = 100) { return Math.max(min, Math.min(max, v)); }
function avgStability(w) {
  const vals = Object.values(w.regions).map(r => r.stability);
  return vals.reduce((a, b) => a + b, 0) / vals.length;
}

export { clamp, avgStability };
