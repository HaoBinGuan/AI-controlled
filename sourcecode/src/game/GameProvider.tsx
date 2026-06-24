import {
  createContext,
  useCallback,
  useContext,
  useMemo,
  useState,
  type ReactNode,
} from 'react';
import { ARCHETYPES, PHASE_LABELS, ROUTE_LABELS } from '@/game/archetypes';
import { createGameState, executeStrategy, getAvailableCards } from '@/game/engine';
import type { ArchetypeId, GameScreen, RegionType, RuntimeGameState } from '@/models/types';

interface GameContextValue {
  screen: GameScreen;
  gameState: RuntimeGameState | null;
  selectedArchetype: ArchetypeId | null;
  selectedDrop: RegionType | null;
  focusRegion: RegionType | null;
  availableCards: ReturnType<typeof getAvailableCards>;
  setScreen: (screen: GameScreen) => void;
  selectArchetype: (id: ArchetypeId) => void;
  selectDrop: (id: RegionType) => void;
  startGame: () => void;
  setFocusRegion: (id: RegionType | null) => void;
  playStrategy: (cardId: string) => boolean;
  restart: () => void;
  toggleDemoMode: () => void;
  toggleCoverMode: () => void;
  finishIntro: () => void;
  phaseLabel: string;
  routeLabel: string;
}

const GameContext = createContext<GameContextValue | null>(null);

interface GameProviderProps {
  children: ReactNode;
  initialScreen?: GameScreen;
  initialState?: RuntimeGameState | null;
}

export function GameProvider({
  children,
  initialScreen = 'intro',
  initialState = null,
}: GameProviderProps) {
  const [screen, setScreen] = useState<GameScreen>(initialState ? 'game' : initialScreen);
  const [selectedArchetype, setSelectedArchetype] = useState<ArchetypeId | null>(
    initialState?.ai.archetype ?? null,
  );
  const [selectedDrop, setSelectedDrop] = useState<RegionType | null>(
    initialState?.stats.dropZone ?? null,
  );
  const [gameState, setGameState] = useState<RuntimeGameState | null>(initialState);
  const [focusRegion, setFocusRegion] = useState<RegionType | null>(
    initialState?.stats.dropZone ?? null,
  );

  const selectArchetype = useCallback((id: ArchetypeId) => {
    setSelectedArchetype(id);
    setScreen('drop');
  }, []);

  const selectDrop = useCallback((id: RegionType) => {
    setSelectedDrop(id);
  }, []);

  const startGame = useCallback(() => {
    if (!selectedArchetype || !selectedDrop) return;
    const state = createGameState(selectedArchetype, selectedDrop);
    state.screen = 'game';
    setGameState(state);
    setFocusRegion(selectedDrop);
    setScreen('game');
  }, [selectedArchetype, selectedDrop]);

  const playStrategy = useCallback(
    (cardId: string) => {
      if (!gameState || gameState.ending) return false;
      const result = executeStrategy(gameState, cardId, focusRegion);
      if (!result.ok || !result.state) return false;
      setGameState(result.state);
      if (result.state.ending) setScreen('ending');
      return true;
    },
    [gameState, focusRegion],
  );

  const restart = useCallback(() => {
    setGameState(null);
    setSelectedArchetype(null);
    setSelectedDrop(null);
    setFocusRegion(null);
    setScreen('intro');
  }, []);

  const toggleDemoMode = useCallback(() => {
    setGameState((prev) => (prev ? { ...prev, demoMode: !prev.demoMode } : prev));
  }, []);

  const toggleCoverMode = useCallback(() => {
    setGameState((prev) => (prev ? { ...prev, coverMode: !prev.coverMode } : prev));
  }, []);

  const finishIntro = useCallback(() => {
    setScreen('archetype');
  }, []);

  const availableCards = useMemo(
    () => (gameState ? getAvailableCards(gameState, focusRegion) : []),
    [gameState, focusRegion],
  );

  const phaseLabel = gameState ? PHASE_LABELS[gameState.world.phase] ?? gameState.world.phase : '';
  const routeLabel = gameState?.ai.route ? ROUTE_LABELS[gameState.ai.route] : '';

  const value = useMemo(
    () => ({
      screen,
      gameState,
      selectedArchetype,
      selectedDrop,
      focusRegion,
      availableCards,
      setScreen,
      selectArchetype,
      selectDrop,
      startGame,
      setFocusRegion,
      playStrategy,
      restart,
      toggleDemoMode,
      toggleCoverMode,
      finishIntro,
      phaseLabel,
      routeLabel,
    }),
    [
      screen,
      gameState,
      selectedArchetype,
      selectedDrop,
      focusRegion,
      availableCards,
      selectArchetype,
      selectDrop,
      startGame,
      playStrategy,
      restart,
      toggleDemoMode,
      toggleCoverMode,
      finishIntro,
      phaseLabel,
      routeLabel,
    ],
  );

  return <GameContext.Provider value={value}>{children}</GameContext.Provider>;
}

export function useGame(): GameContextValue {
  const ctx = useContext(GameContext);
  if (!ctx) throw new Error('useGame must be used within GameProvider');
  return ctx;
}

export function getArchetypeList() {
  return Object.values(ARCHETYPES);
}
