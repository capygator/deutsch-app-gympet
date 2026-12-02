import { HashRouter, Route, Routes } from "react-router-dom";
import { GameProvider } from "@/progress/GameProvider";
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
          <Route path="*" element={<MapScreen />} />
        </Routes>
      </HashRouter>
    </GameProvider>
  );
}
