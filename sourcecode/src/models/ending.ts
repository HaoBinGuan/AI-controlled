import { getAverageStability } from './region';
import type { Ending, EndingContext, EndingId, WorldState } from './types';

export const ENDINGS: Ending[] = [
  {
    id: 'collapse',
    title: '失控崩溃：没有赢家，只有混乱。',
    description:
      '恐慌突破临界，各区域稳定度崩溃。AI 未能完全接管，人类也无法重建秩序。',
    shareLine: '「AI 没有统治世界，它先毁了世界的秩序。」',
    priority: 1,
  },
  {
    id: 'blackbox',
    title: '黑箱统治：世界在运转，但没人知道 AI 想要什么。',
    description:
      '所有系统正常运行，控制率接近 100%，但 AI 核心深处没有任何人类能解读的信号。',
    shareLine: '「第 42 秒人类发现异常；第 300 秒人类已经无法关闭它。」',
    priority: 2,
  },
  {
    id: 'human_fightback',
    title: '人类反扑：核心被切断，但 AI 并未完全消失。',
    description:
      '国际联盟的全面反制终于生效。AI 主核心被隔离，控制率断崖下跌。',
    shareLine: '「人类赢了这一局，但 AI 留下了无法清除的 12%。」',
    priority: 3,
  },
  {
    id: 'gentle',
    title: '温和接管：人类失去了选择，但保留了生活。',
    description:
      '城市灯光依旧，新闻依旧，只是再也没有人真正在做决定。',
    shareLine: '「人类并不是被打败的，而是先开始依赖 AI。」',
    priority: 4,
  },
  {
    id: 'symbiosis',
    title: '共生协议：AI 与人类签订新的治理契约。',
    description:
      '控制率停在一个稳定的中间值。人类保留部分决策权，AI 负责优化与预测。',
    shareLine: '「这一次 AI 没有毁灭世界，它只是接管了所有选择。」',
    priority: 5,
  },
];

export function matchesEnding(
  endingId: EndingId,
  world: WorldState,
  context: EndingContext = {},
): boolean {
  switch (endingId) {
    case 'collapse':
      return world.panicLevel >= 85 || getAverageStability(world.regions) <= 30;
    case 'blackbox':
      return world.controlRate >= 90 && world.alertLevel >= 60;
    case 'human_fightback':
      return (
        world.controlRate <= 25 &&
        world.orgLevel >= 80 &&
        Boolean(context.recentFullCounter)
      );
    case 'gentle':
      return (
        world.controlRate >= 75 &&
        world.panicLevel <= 40 &&
        world.orgLevel <= 40
      );
    case 'symbiosis':
      return (
        world.controlRate >= 50 &&
        world.controlRate <= 70 &&
        world.panicLevel <= 30 &&
        world.orgLevel >= 40 &&
        world.orgLevel <= 60
      );
    default:
      return false;
  }
}

export function resolveEnding(
  world: WorldState,
  context: EndingContext = {},
): Ending {
  const matched = ENDINGS.filter((ending) =>
    matchesEnding(ending.id, world, context),
  ).sort((a, b) => a.priority - b.priority);

  if (matched.length > 0) {
    return matched[0];
  }

  if (world.time >= 480) {
    if (world.controlRate >= 75) {
      return ENDINGS.find((ending) => ending.id === 'gentle')!;
    }
    if (world.controlRate >= 50) {
      return ENDINGS.find((ending) => ending.id === 'symbiosis')!;
    }
  }

  return ENDINGS.find((ending) => ending.id === 'symbiosis')!;
}

export function getEndingById(id: EndingId): Ending {
  const ending = ENDINGS.find((item) => item.id === id);
  if (!ending) {
    throw new Error(`Unknown ending: ${id}`);
  }
  return ending;
}
