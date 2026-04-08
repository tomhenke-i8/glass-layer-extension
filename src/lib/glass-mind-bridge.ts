// Glass Mind — Tauri IPC bridge for local file operations
// Only works when running inside the Tauri desktop app

import { isDesktopApp } from "./desktop-bridge";

function getTauriInvoke() {
  if (!isDesktopApp()) return null;
  return (window as any).__TAURI__?.core?.invoke ?? null;
}

export interface GlassMindConfig {
  root_path: string;
  auto_process: boolean;
}

export interface BacklogItem {
  filename: string;
  title: string;
  date: string;
  tags: string[];
  status: string;
  source: string;
  priority: string;
  body: string;
}

export interface RawFile {
  name: string;
  path: string;
  size: number;
  modified: number;
}

export interface WikiFile {
  name: string;
  relative_path: string;
  title: string;
  modified: number;
}

export async function getGlassMindConfig(): Promise<GlassMindConfig | null> {
  const invoke = getTauriInvoke();
  if (!invoke) return null;
  try {
    return await invoke("glass_mind_get_config");
  } catch (e) {
    console.error("Failed to get glass-mind config:", e);
    return null;
  }
}

export async function setGlassMindConfig(config: GlassMindConfig): Promise<boolean> {
  const invoke = getTauriInvoke();
  if (!invoke) return false;
  try {
    await invoke("glass_mind_set_config", { config });
    return true;
  } catch (e) {
    console.error("Failed to set glass-mind config:", e);
    return false;
  }
}

export async function ensureGlassMindDirs(): Promise<string | null> {
  const invoke = getTauriInvoke();
  if (!invoke) return null;
  try {
    return await invoke("glass_mind_ensure_dirs");
  } catch (e) {
    console.error("Failed to ensure dirs:", e);
    return null;
  }
}

export async function listRawFiles(): Promise<RawFile[]> {
  const invoke = getTauriInvoke();
  if (!invoke) return [];
  try {
    return await invoke("glass_mind_list_raw");
  } catch (e) {
    console.error("Failed to list raw files:", e);
    return [];
  }
}

export async function readGlassMindFile(relativePath: string): Promise<string | null> {
  const invoke = getTauriInvoke();
  if (!invoke) return null;
  try {
    return await invoke("glass_mind_read_file", { relativePath });
  } catch (e) {
    console.error("Failed to read file:", e);
    return null;
  }
}

export async function writeGlassMindFile(relativePath: string, content: string): Promise<boolean> {
  const invoke = getTauriInvoke();
  if (!invoke) return false;
  try {
    await invoke("glass_mind_write_file", { relativePath, content });
    return true;
  } catch (e) {
    console.error("Failed to write file:", e);
    return false;
  }
}

export async function listBacklogItems(): Promise<BacklogItem[]> {
  const invoke = getTauriInvoke();
  if (!invoke) return [];
  try {
    return await invoke("glass_mind_list_backlog");
  } catch (e) {
    console.error("Failed to list backlog:", e);
    return [];
  }
}

export async function listWikiFiles(): Promise<WikiFile[]> {
  const invoke = getTauriInvoke();
  if (!invoke) return [];
  try {
    return await invoke("glass_mind_list_wiki");
  } catch (e) {
    console.error("Failed to list wiki:", e);
    return [];
  }
}

export async function openGlassMindFolder(): Promise<void> {
  const invoke = getTauriInvoke();
  if (!invoke) return;
  try {
    await invoke("glass_mind_open_folder");
  } catch (e) {
    console.error("Failed to open folder:", e);
  }
}

export async function ingestFromDownloads(): Promise<string[]> {
  const invoke = getTauriInvoke();
  if (!invoke) return [];
  try {
    return await invoke("glass_mind_ingest_from_downloads");
  } catch (e) {
    console.error("Failed to ingest from downloads:", e);
    return [];
  }
}

export async function deleteRawFile(filename: string): Promise<boolean> {
  const invoke = getTauriInvoke();
  if (!invoke) return false;
  try {
    await invoke("glass_mind_delete_raw_file", { filename });
    return true;
  } catch (e) {
    console.error("Failed to delete raw file:", e);
    return false;
  }
}

export async function writeIndex(indexData: any[]): Promise<boolean> {
  const invoke = getTauriInvoke();
  if (!invoke) return false;
  try {
    await invoke("glass_mind_write_index", { indexJson: JSON.stringify(indexData, null, 2) });
    return true;
  } catch (e) {
    console.error("Failed to write index:", e);
    return false;
  }
}

export async function readIndex(): Promise<any[]> {
  const invoke = getTauriInvoke();
  if (!invoke) return [];
  try {
    const raw = await invoke("glass_mind_read_index");
    return JSON.parse(raw);
  } catch {
    return [];
  }
}

export async function gatherContext(maxChars?: number): Promise<string> {
  const invoke = getTauriInvoke();
  if (!invoke) return "";
  try {
    return await invoke("glass_mind_gather_context", { maxChars: maxChars ?? 30000 });
  } catch (e) {
    console.error("Failed to gather context:", e);
    return "";
  }
}

export async function saveQuickThought(thought: string): Promise<string | null> {
  const invoke = getTauriInvoke();
  if (!invoke) return null;
  try {
    return await invoke("glass_mind_save_quick_thought", { thought });
  } catch (e) {
    console.error("Failed to save quick thought:", e);
    return null;
  }
}
