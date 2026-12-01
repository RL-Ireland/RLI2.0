import assert from "assert/strict";
import fs from "fs/promises";
import os from "os";
import path from "path";
import WebSocket from "ws";
import { OverlayRelay } from "../src/main/overlayRelay";

async function waitForOpen(socket: WebSocket): Promise<void> {
  await new Promise<void>((resolve, reject) => {
    socket.once("open", resolve);
    socket.once("error", reject);
  });
}

async function receiveMessage(socket: WebSocket): Promise<{ event: string; data: unknown }> {
  const rawMessage = await new Promise<string>((resolve, reject) => {
    socket.once("message", (data) => resolve(data.toString()));
    socket.once("error", reject);
  });
  return JSON.parse(rawMessage) as { event: string; data: unknown };
}

async function run(): Promise<void> {
  const userDataPath = await fs.mkdtemp(path.join(os.tmpdir(), "overlay-relay-test-"));
  const logoDirectory = path.join(userDataPath, "Images", "teams");
  const relay = new OverlayRelay("127.0.0.1", 0, logoDirectory);
  const clients: WebSocket[] = [];

  try {
    await relay.start();
    const first = new WebSocket(`ws://127.0.0.1:${relay.listeningPort}`);
    const second = new WebSocket(`ws://127.0.0.1:${relay.listeningPort}`);
    clients.push(first, second);
    const firstWelcome = receiveMessage(first);
    const secondWelcome = receiveMessage(second);
    await Promise.all([waitForOpen(first), waitForOpen(second)]);
    assert.equal((await firstWelcome).event, "wsRelay:info");
    assert.equal((await secondWelcome).event, "wsRelay:info");

    second.send(JSON.stringify({ event: "wsRelay:register", data: "sample:update" }));
    await new Promise((resolve) => setTimeout(resolve, 25));
    const updateMessage = receiveMessage(second);
    first.send(JSON.stringify({ event: "sample:update", data: { value: 42 } }));
    assert.deepEqual(await updateMessage, {
      event: "sample:update",
      data: { value: 42 }
    });

    const imageData = Buffer.from("sample-image").toString("base64");
    const savedMessagePromise = receiveMessage(first);
    first.send(JSON.stringify({
      event: "logo:save",
      data: { teamId: "sponsor-test", fileName: "logo.png", fileData: imageData }
    }));
    const savedMessage = await savedMessagePromise;
    assert.equal(savedMessage.event, "logo:saved");
    const savedPath = (savedMessage.data as { savedPath: string }).savedPath;
    assert.match(savedPath, /^file:/);
    assert.deepEqual(await fs.readFile(path.join(logoDirectory, "sponsor-test.png")), Buffer.from("sample-image"));

    console.log("Overlay relay routing and persistent logo upload passed.");
  } finally {
    for (const client of clients) {
      client.terminate();
    }
    relay.stop();
    await fs.rm(userDataPath, { recursive: true, force: true });
  }
}

void run().catch((error: unknown) => {
  console.error(error);
  process.exitCode = 1;
});
