export function detectPackageManager(tree, subAppPath = null) {
  const prefix = subAppPath ? `${subAppPath}/` : "";
  const has = (name) => tree.some((file) => file.path === `${prefix}${name}`);

  if (has("pnpm-lock.yaml")) return "pnpm";
  if (has("yarn.lock")) return "yarn";
  return "npm";
}

export function getInstallCommand(packageManager) {
  if (packageManager === "pnpm") return { cmd: "pnpm", args: ["install"] };
  if (packageManager === "yarn") return { cmd: "yarn", args: ["install"] };
  return { cmd: "npm", args: ["install"] };
}

export function getDevCommand(packageManager) {
  if (packageManager === "pnpm") return { cmd: "pnpm", args: ["run", "dev"] };
  if (packageManager === "yarn") return { cmd: "yarn", args: ["dev"] };
  return { cmd: "npm", args: ["run", "dev"] };
}
