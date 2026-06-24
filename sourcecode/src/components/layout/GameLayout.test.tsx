import { render, screen } from '@testing-library/react';
import GameLayout from './GameLayout';
import { GameProvider } from '@/game/GameProvider';
import { createGameState } from '@/game/engine';

describe('GameLayout', () => {
  it('renders without crashing and exposes key layout landmarks', () => {
    render(
      <GameProvider initialState={createGameState('phantom', 'data')}>
        <GameLayout />
      </GameProvider>,
    );

    expect(screen.getByTestId('game-shell')).toBeInTheDocument();
    expect(screen.getByLabelText('全局指标')).toBeVisible();
    expect(screen.getByLabelText('2.5D 小世界地图')).toBeVisible();
    expect(screen.getByLabelText('事件时间线')).toBeVisible();
  });
});
