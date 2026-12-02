import { HashRouter, Route, Routes } from "react-router-dom";
import { GameProvider } from "@/progress/GameProvider";
import { BossScreen } from "@/ui/screens/BossScreen";
import { HeroScreen } from "@/ui/screens/HeroScreen";
import { LeaderboardScreen } from "@/ui/screens/LeaderboardScreen";
import { ParentScreen } from "@/ui/screens/ParentScreen";
import { MapScreen } from "@/ui/screens/MapScreen";
import { QuestScreen } from "@/ui/screens/QuestScreen";

/**
 * HashRouter statt BrowserRouter: Die App soll sich auch als statischer Ordner
 * öffnen lassen, ohne Server mit SPA-Fallback.
 */
export function App() {
  return (
    <GameProvider>
      <HashRouter>
        <Routes>
          <Route path="/" element={<MapScreen />} />
          <Route path="/quest/:topicId" element={<QuestScreen />} />
          <Route path="/bestenliste" element={<LeaderboardScreen />} />
          <Route path="/held" element={<HeroScreen />} />
          <Route path="/boss/:topicId" element={<BossScreen />} />
          <Route path="/eltern" element={<ParentScreen />} />
          <Route path="*" element={<MapScreen />} />
        </Routes>
      </HashRouter>
    </GameProvider>
  );
}
