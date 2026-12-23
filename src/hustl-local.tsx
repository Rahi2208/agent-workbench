import { Moon, Sun } from "lucide-react";
import { useState, type CSSProperties } from "react";
import { createRoot } from "react-dom/client";
import { LocalProgress } from "./components/hustl/local-progress";
import { readLeadProfile, StudioLeadProfile } from "./components/hustl/studio-lead-profile";
import { StudioWallpaperPicker, useStudioWallpaper } from "./components/hustl/studio-wallpaper";
import "./styles.css";
import "./components/hustl/studio.css";

const root = document.getElementById("root");
if (!root) throw new Error("Hustl dashboard root is missing");
const demo = new URLSearchParams(window.location.search).get("demo") === "1";

function LocalStudio() {
  const [navigation, setNavigation] = useState<HTMLDivElement | null>(null);
  const [workspaceTools, setWorkspaceTools] = useState<HTMLDivElement | null>(null);
  const [lead, setLead] = useState(readLeadProfile);
  const wallpaper = useStudioWallpaper();
  const [theme, setTheme] = useState(() => {
    const saved = localStorage.getItem("hustl-studio-theme");
    if (saved === "light" || saved === "dark") return saved;
    return window.matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light";
  });

  function toggleTheme() {
    const next = theme === "dark" ? "light" : "dark";
    setTheme(next);
    localStorage.setItem("hustl-studio-theme", next);
  }

  const wordmark = (
    <>
      <img src="/design/logo.svg" alt="" width={62} height={44} />
      <strong>hustl</strong>
    </>
  );
  return (
    <div
      className="hs-app hs-studio"
      data-theme={theme}
      data-wallpaper={wallpaper.wallpaper}
      style={
        wallpaper.customURL
          ? ({ "--studio-custom-wallpaper": `url("${wallpaper.customURL}")` } as CSSProperties)
          : undefined
      }
    >
      <header className="hs-studio-header">
        {demo ? (
          <div className="hs-studio-wordmark">{wordmark}</div>
        ) : (
          <a href="/" className="hs-studio-wordmark" aria-label="My projects">
            {wordmark}
          </a>
        )}
        <div className="hs-studio-navigation" ref={setNavigation} />
        <div className="hs-studio-tools">
          <div className="hs-workspace-tools" ref={setWorkspaceTools} />
          <StudioWallpaperPicker {...wallpaper} />
          <button
            type="button"
            className="hs-studio-tool hs-studio-theme"
            aria-label={theme === "dark" ? "Use light theme" : "Use dark theme"}
            onClick={toggleTheme}
          >
            {theme === "dark" ? <Sun size={20} /> : <Moon size={20} />}
          </button>
          <StudioLeadProfile profile={lead} onSave={setLead} />
        </div>
      </header>
      <main className="hs-studio-content">
        <LocalProgress
          demo={demo}
          studio
          navigation={navigation}
          workspaceTools={workspaceTools}
          lead={lead}
        />
      </main>
    </div>
  );
}

createRoot(root).render(<LocalStudio />);
