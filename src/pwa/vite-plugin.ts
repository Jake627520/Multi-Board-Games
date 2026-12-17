import type { Plugin } from "vite";
import { WEB_MANIFEST, boardIconPng } from "./png";
import { buildServiceWorker } from "./sw-script";

export function pwaBuildPlugin(): Plugin {
  return {
    name: "mbg-pwa",
    apply: "build",
    generateBundle(_options, bundle) {
      const assets = Object.keys(bundle)
        .filter((file) => !file.endsWith(".map") && file !== "sw.js")
        .map((file) => file);
      const precache = ["./", "./index.html", "./manifest.webmanifest", "./icon-192.png", "./icon-512.png", ...assets.map((file) => file)];
      this.emitFile({ type: "asset", fileName: "manifest.webmanifest", source: JSON.stringify(WEB_MANIFEST) });
      this.emitFile({ type: "asset", fileName: "icon-192.png", source: boardIconPng(192) });
      this.emitFile({ type: "asset", fileName: "icon-512.png", source: boardIconPng(512) });
      this.emitFile({ type: "asset", fileName: "sw.js", source: buildServiceWorker(precache) });
    },
  };
}
