import type { GameEvent, GameEventKind } from './types';

let eventCounter = 0;

export function createGameEvent(input: {
  time: number;
  text: string;
  kind?: GameEventKind;
  highlight?: boolean;
}): GameEvent {
  eventCounter += 1;

  return {
    id: `event-${eventCounter}`,
    time: input.time,
    text: input.text,
    kind: input.kind ?? 'system',
    highlight: input.highlight ?? false,
  };
}

export function resetGameEventCounter(): void {
  eventCounter = 0;
}

export function formatGameTime(seconds: number): string {
  const minutes = Math.floor(seconds / 60)
    .toString()
    .padStart(2, '0');
  const secs = (seconds % 60).toString().padStart(2, '0');
  return `${minutes}:${secs}`;
}
