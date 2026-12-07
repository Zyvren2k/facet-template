import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { App } from "./App";
import { setHeatStops } from "./lib/heat";
import { applyTheme, loadThemeId } from "./lib/theme";
import { THEMES } from "./lib/themes";
import "./styles.css";

const themeId = loadThemeId();
applyTheme(themeId);
setHeatStops(THEMES[themeId].palette.stops);

const root = document.getElementById("root");
if (!root) throw new Error("Missing #root");

createRoot(root).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
