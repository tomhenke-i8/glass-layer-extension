import { createRoot } from "react-dom/client";
import App from "./App.tsx";
import "./index.css";

// Apply saved font size preference on load
const savedFontSize = localStorage.getItem("glass-font-size");
if (savedFontSize === "small") document.documentElement.classList.add("font-small");
if (savedFontSize === "large") document.documentElement.classList.add("font-large");

createRoot(document.getElementById("root")!).render(<App />);

// Register service worker for PWA
if ("serviceWorker" in navigator) {
  window.addEventListener("load", () => {
    navigator.serviceWorker.register("/sw.js").catch(() => {});
  });
}
