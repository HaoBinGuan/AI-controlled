import { fireEvent, render, screen, within } from '@testing-library/react';
import App from './App';
import { GameProvider } from '@/game/GameProvider';
import { APP_NAME } from './constants';

function renderApp() {
  return render(
    <GameProvider>
      <App />
    </GameProvider>,
  );
}

async function startGame(archetypePattern: RegExp, zoneName: string) {
  fireEvent.click(screen.getByRole('button', { name: '跳过开场' }));
  fireEvent.click(screen.getByRole('button', { name: archetypePattern }));
  fireEvent.click(screen.getByRole('button', { name: zoneName }));
  fireEvent.click(screen.getByRole('button', { name: '启动模拟' }));
}

describe('App bootstrap', () => {
  it('renders intro screen by default', () => {
    renderApp();
    expect(screen.getByTestId('app-shell')).toBeInTheDocument();
    expect(screen.getByTestId('intro-screen')).toBeInTheDocument();
  });

  it('can skip intro to archetype selection', () => {
    renderApp();
    fireEvent.click(screen.getByRole('button', { name: '跳过开场' }));
    expect(screen.getByTestId('archetype-screen')).toBeInTheDocument();
  });
});

describe('Game flow', () => {
  it('reaches game shell after archetype and drop selection', async () => {
    renderApp();
    await startGame(/操控型/, '媒体区');

    expect(screen.getByTestId('game-shell')).toBeInTheDocument();
    expect(screen.getByRole('heading', { level: 1, name: APP_NAME })).toBeInTheDocument();
  });

  it('renders all five main interface regions in game', async () => {
    renderApp();
    await startGame(/潜伏型/, '数据区');

    expect(screen.getByLabelText('全局指标')).toBeInTheDocument();
    expect(screen.getByLabelText('AI 状态')).toBeInTheDocument();
    expect(screen.getByLabelText('2.5D 小世界地图')).toBeInTheDocument();
    expect(screen.getByLabelText('策略卡')).toBeInTheDocument();
    expect(screen.getByLabelText('事件时间线')).toBeInTheDocument();
  });

  it('executes strategy and updates metrics', async () => {
    renderApp();
    await startGame(/操控型/, '媒体区');

    const hud = screen.getByLabelText('全局指标');
    expect(within(hud).getByText('T+00:00')).toBeInTheDocument();

    const executeButtons = screen.getAllByText('执行');
    fireEvent.click(executeButtons[0]!.closest('button')!);

    expect(within(hud).getByText('T+00:15')).toBeInTheDocument();
  });
});
