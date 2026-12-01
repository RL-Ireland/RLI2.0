import { contextBridge, ipcRenderer } from "electron";
import { BridgeStatus } from "./bridge";

contextBridge.exposeInMainWorld("bridgeApi", {
  getLegacyAssetUrl(assetPath: string): Promise<string> {
    return ipcRenderer.invoke("legacy-asset-url", assetPath);
  },
  openOverlayPagesFolder(): Promise<void> {
    return ipcRenderer.invoke("open-overlay-pages-folder");
  },
  onStatus(callback: (status: BridgeStatus) => void): void {
    ipcRenderer.on("bridge-status", (_event, status: BridgeStatus) => callback(status));
  }
});
