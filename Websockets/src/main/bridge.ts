import { BrowserWindow } from "electron";
import path from "path";
import { mapRlEventToSosMessages } from "../shared/mapping/eventMapper";
import { config } from "./config";
import { OverlayRelay } from "./overlayRelay";
import { RlTcpClient } from "./rlTcpClient";
import { SosWebSocketServer } from "./sosWebSocketServer";

export interface BridgeStatus {
  rlStatus: string;
  wsStatus: string;
  relayStatus: string;
  clientCount: number;
  logs: string[];
}

export class Bridge {
  private readonly rlClient = new RlTcpClient({
    host: config.rlHost,
    port: config.rlPort,
    reconnectDelayMs: config.reconnectDelayMs
  });

  private readonly wsServer = new SosWebSocketServer(config.sosWebSocketHost, config.sosWebSocketPort);
  private readonly overlayRelay: OverlayRelay;
  private window?: BrowserWindow;
  private status: BridgeStatus = {
    rlStatus: "idle",
    wsStatus: "idle",
    relayStatus: "connecting",
    clientCount: 0,
    logs: []
  };

  constructor(userDataPath: string) {
    this.overlayRelay = new OverlayRelay(
      config.overlayRelayHost,
      config.overlayRelayPort,
      path.join(userDataPath, "Images", "teams")
    );
  }

  attachWindow(window: BrowserWindow): void {
    this.window = window;
    window.on("closed", () => {
      if (this.window === window) {
        this.window = undefined;
      }
    });
    window.webContents.once("did-finish-load", () => this.pushStatus());
    this.pushStatus();
  }

  async start(): Promise<void> {
    this.wsServer.on("status", (status) => {
      this.status.wsStatus = status;
      this.log(`SOS WebSocket server ${status} on ${config.sosWebSocketHost}:${config.sosWebSocketPort}`);
    });

    this.wsServer.on("clientCount", (count) => {
      this.status.clientCount = count;
      this.pushStatus();
    });

    this.wsServer.on("error", (error) => this.log(`SOS WebSocket error: ${error.message}`));

    this.overlayRelay.on("status", (status) => {
      this.status.relayStatus = status;
      this.pushStatus();
    });
    this.overlayRelay.on("clientCount", (count) => {
      this.log(`Overlay relay clients: ${count}`);
    });
    this.overlayRelay.on("log", (message) => this.log(message));
    this.overlayRelay.on("error", (error) => this.log(`Overlay relay error: ${error.message}`));

    this.rlClient.on("status", (status) => {
      this.status.rlStatus = status;
      this.log(`Rocket League API ${status} at ${config.rlHost}:${config.rlPort}`);
    });

    this.rlClient.on("error", (error) => this.log(`Rocket League API error: ${error.message}`));

    this.rlClient.on("message", (message) => {
      const outgoing = mapRlEventToSosMessages(message);
      for (const sosMessage of outgoing) {
        this.wsServer.broadcast(sosMessage);
      }
      this.pushStatus();
    });

    await this.overlayRelay.start();
    this.wsServer.start();
    this.rlClient.start();
  }

  stop(): void {
    this.rlClient.stop();
    this.wsServer.stop();
    this.overlayRelay.stop();
    this.pushStatus();
  }

  private log(message: string): void {
    const timestamp = new Date().toLocaleTimeString();
    this.status.logs = [`${timestamp} ${message}`, ...this.status.logs].slice(0, 100);
    this.pushStatus();
  }

  private pushStatus(): void {
    if (!this.window || this.window.isDestroyed() || this.window.webContents.isDestroyed()) {
      return;
    }

    this.window.webContents.send("bridge-status", this.status);
  }
}
