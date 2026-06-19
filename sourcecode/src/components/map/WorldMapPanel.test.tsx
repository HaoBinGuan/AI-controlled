import { fireEvent, render, screen } from '@testing-library/react';
import WorldMapPanel from './WorldMapPanel';
import { createInitialRegions } from '@/models/region';
import type { RegionType } from '@/models/types';

describe('WorldMapPanel', () => {
  it('renders all five map regions with initial model values', () => {
    render(<WorldMapPanel />);

    expect(screen.getByRole('button', { name: '媒体区，控制率 8%' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: '金融区，控制率 5%' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: '政府区，控制率 2%' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: '科研区，控制率 6%' })).toBeInTheDocument();
    expect(
      screen.getByRole('button', { name: '数据中心，控制率 12%' }),
    ).toBeInTheDocument();
  });

  it('renders a looping background video behind the 3D model', () => {
    render(<WorldMapPanel />);

    const video = screen.getByTestId('map-background-video');
    expect(video).toHaveAttribute('src', '/video/world-map-bg.mp4');
    expect(video).toHaveProperty('loop', true);
    expect(video).toHaveProperty('muted', true);
  });

  it('mounts the Tripo GLB world model as the central scene layer', async () => {
    render(<WorldMapPanel />);

    const model = await screen.findByTestId('world-map-3d-model');
    expect(model).toHaveAttribute('data-model-src', '/models/world-map-original.glb');
    expect(model).toHaveAccessibleName('Tripo 3D 小世界模型');
  });

  it('shows region icons so each zone is visually identifiable', () => {
    render(<WorldMapPanel />);

    expect(screen.getByText('📡')).toBeInTheDocument();
    expect(screen.getByText('📈')).toBeInTheDocument();
    expect(screen.getByText('🛡️')).toBeInTheDocument();
    expect(screen.getByText('🔬')).toBeInTheDocument();
    expect(screen.getByText('💾')).toBeInTheDocument();
  });

  it('adds landmark and land-use details for a richer miniature city model', () => {
    render(<WorldMapPanel />);

    expect(screen.getByText('BROADCAST SPIRE')).toBeInTheDocument();
    expect(screen.getByText('EXCHANGE TWIN')).toBeInTheDocument();
    expect(screen.getByText('CONTROL HALL')).toBeInTheDocument();
    expect(screen.getByText('NEURAL DOME')).toBeInTheDocument();
    expect(screen.getByText('SERVER VAULT')).toBeInTheDocument();
    expect(screen.getByText(/屏幕塔群/)).toBeInTheDocument();
    expect(screen.getByText(/机柜阵列/)).toBeInTheDocument();
  });

  it('renders repeated building primitives for each region', () => {
    render(<WorldMapPanel />);

    expect(document.querySelectorAll('.map-region__building')).toHaveLength(30);
  });

  it('marks the government region as a defense zone at low control', () => {
    render(<WorldMapPanel />);

    const gov = screen.getByRole('button', { name: '政府区，控制率 2%' });
    expect(gov).toHaveClass('map-region--defense');
    expect(gov).toHaveAttribute('data-controlled', 'false');
    expect(screen.getByText('人类反制中枢')).toBeInTheDocument();
  });

  it('highlights a region on click and syncs glow/model selection state', async () => {
    render(<WorldMapPanel />);

    const media = screen.getByRole('button', { name: '媒体区，控制率 8%' });
    fireEvent.click(media);

    expect(media).toHaveClass('map-region--selected');
    expect(media).toHaveAttribute('aria-pressed', 'true');
    expect(document.querySelector('.map-region-glow--media.map-region-glow--selected')).toBeInTheDocument();

    const model = await screen.findByTestId('world-map-3d-model');
    expect(model).toHaveAttribute('data-selected-region', 'media');
  });

  it('reflects higher control rates in region visual state', () => {
    const regions = createInitialRegions();
    regions.media = { ...regions.media, controlRate: 62 };
    regions.data = { ...regions.data, controlRate: 48 };

    render(<WorldMapPanel regions={regions} />);

    const media = screen.getByRole('button', { name: '媒体区，控制率 62%' });
    const data = screen.getByRole('button', { name: '数据中心，控制率 48%' });

    expect(media).toHaveClass('map-region--controlled');
    expect(media).toHaveAttribute('data-intensity', '0.62');
    expect(data).toHaveClass('map-region--controlled');
    expect(data).toHaveAttribute('data-intensity', '0.48');
  });

  it('renders one button per region type', () => {
    render(<WorldMapPanel />);

    const types: RegionType[] = ['media', 'finance', 'gov', 'research', 'data'];
    for (const type of types) {
      expect(document.querySelector(`[data-region="${type}"]`)).toBeInTheDocument();
    }
  });
});
