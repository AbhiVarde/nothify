"use client";

import { useState, useRef, useEffect } from "react";
import {
  FileText,
  Sparkles,
  Layout,
  Zap,
  Palette,
  ExternalLink,
  Sun,
  Moon,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { templates } from "@/templates/404";

const templateIcons = {
  minimal: FileText,
  centered: Layout,
  illustrated: Sparkles,
  simple: Zap,
  elegant: Palette,
};

export default function TemplateSelector({
  onSelect,
  selectedTemplate,
  selectedTheme,
  onThemeChange,
  onClose,
}) {
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedIndex, setSelectedIndex] = useState(-1);
  const containerRef = useRef(null);
  const itemRefs = useRef({});

  const filteredTemplates = templates.filter(
    (template) =>
      template.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      template.description.toLowerCase().includes(searchQuery.toLowerCase())
  );

  useEffect(() => {
    setSelectedIndex(-1);
  }, [searchQuery]);

  useEffect(() => {
    const handleKeyDown = (e) => {
      if (e.key === "Escape" && onClose) {
        e.preventDefault();
        onClose();
      } else if (e.key === "ArrowDown") {
        e.preventDefault();
        setSelectedIndex((prev) =>
          prev < filteredTemplates.length - 1 ? prev + 1 : 0
        );
      } else if (e.key === "ArrowUp") {
        e.preventDefault();
        setSelectedIndex((prev) =>
          prev > 0 ? prev - 1 : filteredTemplates.length - 1
        );
      } else if (e.key === "Enter" && filteredTemplates[selectedIndex]) {
        e.preventDefault();
        onSelect(filteredTemplates[selectedIndex].id, selectedTheme || "light");
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [selectedIndex, filteredTemplates, onSelect, onClose, selectedTheme]);

  useEffect(() => {
    const selectedElement = itemRefs.current[selectedIndex];
    if (selectedElement && containerRef.current) {
      selectedElement.scrollIntoView({
        behavior: "smooth",
        block: "nearest",
      });
    }
  }, [selectedIndex]);

  const handlePreview = (e, templateId, theme) => {
    e.stopPropagation();
    window.open(
      `/preview/404/${templateId}?theme=${theme || "light"}`,
      "_blank"
    );
  };

  return (
    <div className="w-full rounded-lg border border-neutral-200 bg-white shadow-sm overflow-hidden">
      <div className="border-b border-neutral-200 px-4 py-3">
        <div className="flex items-center gap-2">
          <input
            type="text"
            placeholder="Type to search templates..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="flex-1 outline-none text-sm text-neutral-900 placeholder:text-neutral-400 bg-transparent focus:ring-0"
            autoFocus
          />
          {onClose && (
            <button
              onClick={onClose}
              className="text-xs text-neutral-400 hover:text-neutral-600 transition-colors"
            >
              Esc
            </button>
          )}
        </div>
      </div>

      <div className="border-b border-neutral-200 px-4 py-2.5">
        <div className="flex items-center gap-2">
          <span className="text-xs font-medium text-neutral-500 uppercase tracking-wide">
            Theme
          </span>
          <div className="flex items-center gap-1 ml-auto">
            <button
              onClick={() => {
                if (onThemeChange) onThemeChange("light");
                if (selectedTemplate) onSelect(selectedTemplate, "light");
              }}
              className={cn(
                "p-1.5 rounded transition-colors",
                selectedTheme === "light"
                  ? "bg-neutral-100 text-neutral-900"
                  : "text-neutral-500 hover:text-neutral-700 hover:bg-neutral-50"
              )}
            >
              <Sun className="w-3.5 h-3.5" />
            </button>
            <button
              onClick={() => {
                if (onThemeChange) onThemeChange("dark");
                if (selectedTemplate) onSelect(selectedTemplate, "dark");
              }}
              className={cn(
                "p-1.5 rounded transition-colors",
                selectedTheme === "dark"
                  ? "bg-neutral-100 text-neutral-900"
                  : "text-neutral-500 hover:text-neutral-700 hover:bg-neutral-50"
              )}
            >
              <Moon className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      </div>

      <div
        ref={containerRef}
        className="overflow-y-auto transition-all duration-200"
        style={{ maxHeight: "360px" }}
      >
        <div className="py-2">
          <div className="px-3 py-1.5 text-xs font-medium text-neutral-500 uppercase tracking-wide">
            Templates
          </div>
          <div className="mt-1">
            {filteredTemplates.map((template, index) => {
              const Icon = templateIcons[template.id] || FileText;
              const isActive = selectedTemplate === template.id;

              return (
                <div
                  key={template.id}
                  className={cn(
                    "group flex items-center gap-2 px-4 py-2.5 transition-colors",
                    isActive ? "bg-neutral-200" : "hover:bg-neutral-100"
                  )}
                >
                  <button
                    ref={(el) => (itemRefs.current[index] = el)}
                    onClick={() =>
                      onSelect(template.id, selectedTheme || "light")
                    }
                    className="flex-1 flex items-center gap-3 text-left"
                  >
                    <Icon className="w-4 h-4 text-neutral-700" />
                    <div className="flex-1 min-w-0">
                      <div className="text-sm font-medium text-neutral-900">
                        {template.name}
                      </div>
                      <div className="text-xs text-neutral-600 mt-0.5">
                        {template.description}
                      </div>
                    </div>
                    {isActive && (
                      <div className="w-1.5 h-1.5 rounded-full bg-neutral-900" />
                    )}
                  </button>
                  <button
                    onClick={(e) =>
                      handlePreview(e, template.id, selectedTheme || "light")
                    }
                    className="shrink-0 p-1.5 rounded hover:bg-neutral-300 transition-opacity opacity-0 group-hover:opacity-100"
                  >
                    <ExternalLink className="w-3.5 h-3.5 text-neutral-600 hover:text-neutral-800" />
                  </button>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
}
