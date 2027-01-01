import cloudflare from "@cloudflare/oxlint-config";
import { defineConfig } from "oxlint";

export default defineConfig({
  extends: [cloudflare],
  env: cloudflare.env,
  ignorePatterns: [...cloudflare.ignorePatterns, "_motion/**", "_site/**", "_tests/**"],
  rules: {
    // Keep functions small enough to check at a glance.
    complexity: ["error", 8],
    "max-depth": ["error", 3],
    "max-params": ["error", 4],
    "typescript/no-unnecessary-condition": "error",
    // One-line guards stay on one line.
    curly: ["error", "multi-line"],
    "typescript/array-type": ["error", { default: "array" }],
    // The DOM's own classes are how an element gets a checked type here.
    "@nkzw/no-instanceof": "off",
  },
});
