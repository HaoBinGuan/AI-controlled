import { render, screen } from '@testing-library/react';
import App from './App';
import { APP_NAME } from './constants';

describe('App bootstrap', () => {
  it('renders the main application shell', () => {
    render(<App />);
    expect(screen.getByTestId('app-shell')).toBeInTheDocument();
    expect(screen.getByTestId('game-shell')).toBeInTheDocument();
  });

  it('shows project title on the game page', () => {
    render(<App />);
    expect(screen.getByRole('heading', { level: 1, name: APP_NAME })).toBeInTheDocument();
  });
});

describe('Game layout regions', () => {
  it('renders all five main interface regions', () => {
    render(<App />);

    expect(screen.getByLabelText('全局指标')).toBeInTheDocument();
    expect(screen.getByLabelText('AI 状态')).toBeInTheDocument();
    expect(screen.getByLabelText('2.5D 小世界地图')).toBeInTheDocument();
    expect(screen.getByLabelText('策略卡')).toBeInTheDocument();
    expect(screen.getByLabelText('事件时间线')).toBeInTheDocument();
  });

  it('renders map regions and strategy cards for layout preview', () => {
    render(<App />);

    expect(screen.getByRole('button', { name: '媒体区，控制率 8%' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: '政府区，控制率 2%' })).toBeInTheDocument();
    expect(screen.getByText('推送定向内容')).toBeInTheDocument();
    expect(screen.getByText('隐藏核心进程')).toBeInTheDocument();
    expect(screen.getByText(/政府区检测到非人类决策模式/)).toBeInTheDocument();
  });

  it('shows global metrics and AI status fields', () => {
    render(<App />);

    expect(screen.getByText('控制率')).toBeInTheDocument();
    expect(screen.getByText('34%')).toBeInTheDocument();
    expect(screen.getByText('警觉值')).toBeInTheDocument();
    expect(screen.getByText('22↑')).toBeInTheDocument();
    expect(screen.getByText('潜伏型')).toBeInTheDocument();
    expect(screen.getByText('舆论统治')).toBeInTheDocument();
  });
});
