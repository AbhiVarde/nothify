"use client";

import { useParams, useSearchParams } from "next/navigation";
import { templates } from "@/templates/404";

export default function Preview404() {
  const params = useParams();
  const searchParams = useSearchParams();
  const templateId = params.template;
  const theme = searchParams.get("theme") || "light";
  const template = templates.find((t) => t.id === templateId);

  if (!template) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-neutral-50">
        <div className="text-center">
          <h1 className="text-2xl font-medium text-neutral-900 mb-2">
            Template not found
          </h1>
          <p className="text-neutral-600">
            The requested template does not exist.
          </p>
        </div>
      </div>
    );
  }

  const TemplateComponent = template.component;

  return (
    <div className="min-h-screen">
      <TemplateComponent theme={theme} />
    </div>
  );
}
