import { FlatCompat } from "@eslint/eslintrc";
import { fileURLToPath } from "node:url";
import path from "node:path";

const currentFile = fileURLToPath(import.meta.url);
const compat = new FlatCompat({
  baseDirectory: path.dirname(currentFile),
});

const config = [
  ...compat.extends("next/core-web-vitals", "next/typescript"),
  {
    ignores: [".next/**", ".next-dev/**", "test-results/**", "node_modules/**", "next-env.d.ts"],
  },
];

export default config;
