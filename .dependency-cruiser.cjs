/**
 * Layer boundaries (see README "Arsitektur"):
 *   domain  <-  application  <-  infrastructure  <-  composition  <-  app (routes)
 * components/ and editor/ are UI and may only use domain types.
 */
const TEST_FILE = "\\.test\\.tsx?$";
// Framework-free libraries the inner layers may use (validation only).
const PURE_LIBRARIES = "node_modules/zod/";

/** @type {import('dependency-cruiser').IConfiguration} */
module.exports = {
  forbidden: [
    {
      name: "no-circular",
      severity: "error",
      from: {},
      to: { circular: true },
    },
    {
      name: "domain-is-pure",
      comment:
        "Domain must not depend on frameworks, Supabase, or other layers.",
      severity: "error",
      from: { path: "^src/domain/", pathNot: TEST_FILE },
      to: { pathNot: ["^src/domain/", PURE_LIBRARIES] },
    },
    {
      name: "application-depends-only-on-domain",
      severity: "error",
      from: { path: "^src/application/", pathNot: TEST_FILE },
      to: { pathNot: ["^src/(domain|application)/", PURE_LIBRARIES] },
    },
    {
      name: "infrastructure-not-ui",
      severity: "error",
      from: { path: "^src/infrastructure/" },
      to: { path: "^src/(app|components|editor|composition)/" },
    },
    {
      name: "ui-no-direct-data-access",
      comment:
        "UI must go through use cases (src/composition), never Supabase directly.",
      severity: "error",
      from: { path: "^src/(app|components|editor)/" },
      to: { path: ["^src/infrastructure/", "@supabase/"] },
    },
    {
      name: "client-ui-no-composition",
      comment:
        "Shared components and the editor ship to the browser; keep server wiring out.",
      severity: "error",
      from: { path: "^src/(components|editor)/" },
      to: { path: "^src/composition/" },
    },
  ],
  options: {
    doNotFollow: { path: "node_modules" },
    tsPreCompilationDeps: true,
    tsConfig: { fileName: "tsconfig.json" },
    enhancedResolveOptions: {
      exportsFields: ["exports"],
      conditionNames: ["import", "require", "node", "default", "types"],
    },
  },
};
