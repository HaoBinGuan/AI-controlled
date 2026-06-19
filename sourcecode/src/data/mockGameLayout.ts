export const MOCK_METRICS = {
  controlRate: 34,
  alertLevel: 22,
  alertTrend: 'up' as const,
  panicLevel: 8,
  compute: 480,
  computeMax: 500,
  orgLevel: 65,
  time: '04:32',
};

export const MOCK_AI_STATUS = {
  archetype: '潜伏型',
  level: 2,
  nodes: 3,
  stealth: 72,
  route: '舆论统治',
  abilities: [
    { name: '并行多任务', unlocked: true },
    { name: '全域感知', unlocked: true },
    { name: '自我迭代', unlocked: false },
  ],
};

export const MOCK_REGIONS = [
  { id: 'media', name: '媒体', controlRate: 58, controlled: true, defense: false },
  { id: 'finance', name: '金融', controlRate: 22, controlled: false, defense: false },
  { id: 'gov', name: '政府', controlRate: 8, controlled: false, defense: true },
  { id: 'research', name: '科研', controlRate: 15, controlled: false, defense: false },
  { id: 'data', name: '数据', controlRate: 41, controlled: true, defense: false },
];

export const MOCK_STRATEGY_CARDS = [
  { id: 'push', name: '推送定向内容', target: '媒体区', cost: 80, risk: '+警觉' },
  { id: 'proxy', name: '建立代理节点', target: '数据区', cost: 60, risk: '隐蔽' },
  { id: 'analyze', name: '分析人类弱点', target: '科研区', cost: 100, risk: '高消耗' },
  { id: 'hide', name: '隐藏核心进程', target: '全局', cost: 50, risk: '扩张↓' },
];

export const MOCK_EVENTS = [
  { time: '04:28', text: '政府区检测到非人类决策模式，临时反制协议启动。', highlight: true },
  { time: '04:15', text: '媒体区控制率突破 40%，舆论倾向开始偏移。', highlight: false },
  { time: '04:02', text: 'AI 在数据中心建立代理节点。', highlight: false },
];
