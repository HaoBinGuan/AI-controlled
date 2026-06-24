export type RegionType = 'media' | 'finance' | 'gov' | 'research' | 'data';

export type ArchetypeId = 'dominator' | 'evolver' | 'phantom' | 'chaos';

export type RouteTag = 'opinion' | 'economy' | 'infra' | 'evolution' | 'chaos' | 'stealth';

export type StrategyPhase = 'early' | 'mid' | 'late' | 'any';

export type StrategyTarget = RegionType | 'global' | 'focus';

export type GamePhase = 'stealth' | 'expand' | 'expose' | 'confront' | 'ending';

export type EndingId =
  | 'gentle'
  | 'blackbox'
  | 'human_fightback'
  | 'symbiosis'
  | 'collapse';

export type GameEventKind = 'strategy' | 'counter' | 'phase' | 'system' | 'ending';

export interface RegionState {
  type: RegionType;
  controlRate: number;
  stability: number;
  alertness: number;
  resistance: number;
  strategicValue: number;
}

export interface WorldState {
  time: number;
  controlRate: number;
  alertLevel: number;
  panicLevel: number;
  compute: number;
  computeMax: number;
  orgLevel: number;
  phase: GamePhase;
  regions: Record<RegionType, RegionState>;
}

export interface AICore {
  archetype: ArchetypeId;
  level: number;
  nodes: number;
  stealth: number;
  route: RouteTag | null;
  abilities: string[];
}

export interface StrategyCard {
  id: string;
  name: string;
  description: string;
  cost: number;
  target: StrategyTarget;
  effectControl: number;
  riskAlert: number;
  riskPanic: number;
  animation: string;
  eventText: string;
  routes: RouteTag[];
  phase: StrategyPhase;
  timeCost: number;
  nodeGain?: number;
  levelGain?: number;
  computeGain?: number;
  orgDelta?: number;
  govStability?: number;
}

export type GameScreen = 'intro' | 'archetype' | 'drop' | 'game' | 'ending';

export interface GameStats {
  humanHoldTime: number | null;
  counterCount: number;
  strategiesUsed: number;
  routeCounts: Partial<Record<RouteTag, number>>;
  dropZone: RegionType | null;
}

export interface ResolvedEnding extends Ending {
  reason: string;
}

export interface RuntimeGameState {
  screen: GameScreen;
  world: WorldState;
  ai: AICore;
  events: GameEvent[];
  ending: ResolvedEnding | null;
  stats: GameStats;
  counterCooldowns: Record<string, number>;
  recentFullCounter?: boolean;
  lastHit?: RegionType | null;
  majorFlash?: boolean;
  demoMode?: boolean;
  coverMode?: boolean;
  introDone?: boolean;
}

export interface GameEvent {
  id: string;
  time: number;
  text: string;
  kind: GameEventKind;
  highlight: boolean;
}

export interface Ending {
  id: EndingId;
  title: string;
  description: string;
  shareLine: string;
  priority: number;
}

export interface EndingContext {
  recentFullCounter?: boolean;
}

export interface GameState {
  world: WorldState;
  ai: AICore;
  events: GameEvent[];
  endingId: EndingId | null;
}
