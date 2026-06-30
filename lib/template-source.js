import fs from "fs";
import path from "path";

const TEMPLATE_DIR = path.join(process.cwd(), "templates", "404");

export function getTemplateSource(templateId) {
  const filePath = path.join(TEMPLATE_DIR, `${templateId}.jsx`);
  return fs.readFileSync(filePath, "utf-8");
}
