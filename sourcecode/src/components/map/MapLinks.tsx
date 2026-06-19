import { isLinkActive } from './regionVisuals';
import type { RegionState, RegionType } from '@/models/types';

interface MapLinkDefinition {
  id: string;
  from: RegionType;
  to: RegionType;
  className: string;
  d: string;
}

const MAP_LINKS: MapLinkDefinition[] = [
  {
    id: 'opinion-1',
    from: 'media',
    to: 'finance',
    className: 'map-link map-link--opinion',
    d: 'M200,60 Q120,120 80,160',
  },
  {
    id: 'opinion-2',
    from: 'media',
    to: 'gov',
    className: 'map-link map-link--opinion',
    d: 'M200,60 Q200,140 120,300',
  },
  {
    id: 'finance-1',
    from: 'finance',
    to: 'gov',
    className: 'map-link map-link--finance',
    d: 'M80,160 Q100,230 120,300',
  },
  {
    id: 'finance-2',
    from: 'finance',
    to: 'research',
    className: 'map-link map-link--finance',
    d: 'M80,160 Q140,160 320,160',
  },
  {
    id: 'regulate-1',
    from: 'gov',
    to: 'data',
    className: 'map-link map-link--regulate',
    d: 'M120,300 Q200,320 280,300',
  },
  {
    id: 'evolve-1',
    from: 'research',
    to: 'data',
    className: 'map-link map-link--evolve',
    d: 'M320,160 Q260,200 200,200',
  },
  {
    id: 'compute-1',
    from: 'data',
    to: 'media',
    className: 'map-link map-link--compute',
    d: 'M280,300 Q240,250 200,200',
  },
];

interface MapLinksProps {
  regions: Record<RegionType, RegionState>;
}

export default function MapLinks({ regions }: MapLinksProps) {
  return (
    <svg
      className="game-map__links"
      viewBox="0 0 400 400"
      preserveAspectRatio="xMidYMid meet"
      aria-hidden="true"
    >
      {MAP_LINKS.map((link) => {
        const active = isLinkActive(regions[link.from], regions[link.to]);

        return (
          <path
            key={link.id}
            id={link.id}
            className={[link.className, active ? 'map-link--active' : '']
              .filter(Boolean)
              .join(' ')}
            d={link.d}
          />
        );
      })}
    </svg>
  );
}
