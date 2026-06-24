import { useGame } from '@/game/GameProvider';
import ArchetypeScreen from '@/screens/ArchetypeScreen';
import DropScreen from '@/screens/DropScreen';
import EndingScreen from '@/screens/EndingScreen';
import IntroScreen from '@/screens/IntroScreen';
import GameLayout from '@/components/layout/GameLayout';

export default function App() {
  const { screen } = useGame();

  return (
    <div className="app-shell" data-testid="app-shell" data-screen={screen}>
      {screen === 'intro' && <IntroScreen />}
      {screen === 'archetype' && <ArchetypeScreen />}
      {screen === 'drop' && <DropScreen />}
      {screen === 'game' && <GameLayout />}
      {screen === 'ending' && <EndingScreen />}
    </div>
  );
}
