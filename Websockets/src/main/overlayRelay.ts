import { EventEmitter } from "events";
import fs from "fs/promises";
import path from "path";
import { pathToFileURL } from "url";
import WebSocket, { RawData, WebSocketServer } from "ws";

type RelayMessage = {
  event?: unknown;
  data?: unknown;
};

type LogoSaveMessage = {
  teamId?: unknown;
  fileName?: unknown;
  fileData?: unknown;
};

export declare interface OverlayRelay {
  on(event: "clientCount", listener: (count: number) => void): this;
  on(event: "status", listener: (status: string) => void): this;
  on(event: "error", listener: (error: Error) => void): this;
  on(event: "log", listener: (message: string) => void): this;
}

export class OverlayRelay extends EventEmitter {
  private server?: WebSocketServer;
  private readonly subscriptions = new Map<WebSocket, Set<string>>();

  constructor(
    private readonly host: string,
    private readonly port: number,
    private readonly logoDirectory: string
  ) {
    super();
  }

  get listeningPort(): number {
    const address = this.server?.address();
    return address && typeof address === "object" ? address.port : this.port;
  }

  async start(): Promise<void> {
    await fs.mkdir(this.logoDirectory, { recursive: true });

    const server = new WebSocketServer({ host: this.host, port: this.port, maxPayload: 12 * 1024 * 1024 });
    this.server = server;

    await new Promise<void>((resolve, reject) => {
      const onError = (error: Error) => {
        server.off("listening", onListening);
        reject(error);
      };
      const onListening = () => {
        server.off("error", onError);
        resolve();
      };
      server.once("error", onError);
      server.once("listening", onListening);
    });

    server.on("connection", (client) => this.handleConnection(client));
    server.on("error", (error) => this.emit("error", error));
    this.emit("status", "listening");
    this.emit("log", `Overlay relay listening on ${this.host}:${this.port}`);
  }

  stop(): void {
    for (const client of this.server?.clients || []) {
      client.close();
    }
    this.server?.close();
    this.server = undefined;
    this.subscriptions.clear();
    this.emit("status", "stopped");
    this.emitClientCount();
  }

  private handleConnection(client: WebSocket): void {
    this.subscriptions.set(client, new Set());
    this.emitClientCount();
    client.send(JSON.stringify({ event: "wsRelay:info", data: "Connected!" }));

    client.on("message", (message) => {
      void this.handleMessage(client, message);
    });
    client.on("close", () => {
      this.subscriptions.delete(client);
      this.emitClientCount();
    });
    client.on("error", (error) => this.emit("error", error));
  }

  private async handleMessage(sender: WebSocket, rawMessage: RawData): Promise<void> {
    let message: RelayMessage;
    try {
      message = JSON.parse(rawMessage.toString()) as RelayMessage;
    } catch (error) {
      this.emit("log", `Ignored invalid relay message: ${error instanceof Error ? error.message : String(error)}`);
      return;
    }

    if (typeof message.event !== "string") {
      this.emit("log", "Ignored relay message without an event name.");
      return;
    }

    const [channel, action] = message.event.split(":");
    if (channel === "logo" && action === "save") {
      await this.saveLogo(sender, message.data);
      return;
    }

    if (channel === "wsRelay" && (action === "register" || action === "unregister")) {
      if (typeof message.data !== "string") {
        this.emit("log", `Ignored ${message.event} with a non-string event name.`);
        return;
      }

      const clientSubscriptions = this.subscriptions.get(sender);
      if (action === "register") {
        clientSubscriptions?.add(message.data);
      } else {
        clientSubscriptions?.delete(message.data);
      }
      return;
    }

    const serialized = rawMessage.toString();
    for (const [client, registeredEvents] of this.subscriptions) {
      if (client !== sender && client.readyState === WebSocket.OPEN && registeredEvents.has(message.event)) {
        client.send(serialized);
      }
    }
  }

  private async saveLogo(sender: WebSocket, data: unknown): Promise<void> {
    if (!data || typeof data !== "object") {
      this.emit("log", "Ignored logo upload with invalid data.");
      return;
    }

    const upload = data as LogoSaveMessage;
    if (typeof upload.teamId !== "string" ||
        !/^[a-zA-Z0-9_-]{1,80}$/.test(upload.teamId) ||
        typeof upload.fileName !== "string" ||
        typeof upload.fileData !== "string" ||
        upload.fileData.length > 12 * 1024 * 1024) {
      this.emit("log", "Ignored logo upload with invalid fields.");
      return;
    }

    const extension = path.extname(upload.fileName).toLowerCase();
    if (![".png", ".jpg", ".jpeg", ".gif", ".webp"].includes(extension)) {
      this.emit("log", `Ignored logo upload with unsupported format "${extension}".`);
      return;
    }

    const imageData = upload.fileData.replace(/^data:image\/[a-zA-Z0-9.+-]+;base64,/, "");
    if (!/^(?:[A-Za-z0-9+/]{4})*(?:[A-Za-z0-9+/]{2}==|[A-Za-z0-9+/]{3}=)?$/.test(imageData)) {
      this.emit("log", "Ignored logo upload with invalid base64 data.");
      return;
    }

    try {
      const fileName = `${upload.teamId}${extension}`;
      const filePath = path.join(this.logoDirectory, fileName);
      await fs.writeFile(filePath, Buffer.from(imageData, "base64"));
      sender.send(JSON.stringify({
        event: "logo:saved",
        data: {
          teamId: upload.teamId,
          savedPath: pathToFileURL(filePath).toString()
        }
      }));
      this.emit("log", `Saved logo "${upload.teamId}".`);
    } catch (error) {
      const message = error instanceof Error ? error.message : String(error);
      this.emit("error", new Error(`Unable to save logo: ${message}`));
    }
  }

  private emitClientCount(): void {
    this.emit("clientCount", this.server?.clients.size || 0);
  }
}
