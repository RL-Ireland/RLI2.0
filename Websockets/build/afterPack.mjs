import path from "node:path";
import { rcedit } from "rcedit";

export default async function afterPack(context) {
  if (context.electronPlatformName !== "win32") {
    return;
  }

  const exePath = path.join(context.appOutDir, `${context.packager.appInfo.productFilename}.exe`);
  const iconPath = path.resolve(context.packager.projectDir, "..", "Images", "rli_logo.ico");

  await rcedit(exePath, {
    icon: iconPath
  });
}
