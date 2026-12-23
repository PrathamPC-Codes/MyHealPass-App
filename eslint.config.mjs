import { defineConfig, globalIgnores } from "eslint/config";
import nextVitals from "eslint-config-next/core-web-vitals";
import nextTs from "eslint-config-next/typescript";

const eslintConfig = defineConfig([
  ...nextVitals,
  ...nextTs,
  // Override default ignores of eslint-config-next.
  globalIgnores([
    // Default ignores of eslint-config-next:
    ".next/**",
    "out/**",
    "build/**",
    "next-env.d.ts",
    // The Cloudflare adapter's output. It is generated, it is enormous, and
    // linting it buries this repository's own problems under twelve thousand
    // warnings from somebody else's bundled code.
    ".open-next/**",
    ".wrangler/**",
  ]),
]);

export default eslintConfig;
