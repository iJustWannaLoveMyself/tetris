import { Route, Routes } from "react-router";
import { Layout } from "./components/Layout";
import { GamePage } from "./pages/GamePage";
import { NotFoundPage } from "./pages/NotFoundPage";
import { PalettePage } from "./pages/PalettePage";
import { PalettesPage } from "./pages/PalettesPage";

export default function App() {
  return (
    <Routes>
      <Route element={<Layout />}>
        <Route index element={<GamePage />} />
        <Route path="palettes" element={<PalettesPage />} />
        <Route path="palettes/:query" element={<PalettePage />} />
        <Route path="*" element={<NotFoundPage />} />
      </Route>
    </Routes>
  );
}
