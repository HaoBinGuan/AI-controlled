import { render, screen } from '@testing-library/react';
import GameLayout from './GameLayout';

describe('GameLayout', () => {
  it('renders without crashing and exposes key layout landmarks', () => {
    render(<GameLayout />);

    expect(screen.getByTestId('game-shell')).toBeInTheDocument();
    expect(screen.getByLabelText('全局指标')).toBeVisible();
    expect(screen.getByLabelText('2.5D 小世界地图')).toBeVisible();
    expect(screen.getByLabelText('事件时间线')).toBeVisible();
  });
});
