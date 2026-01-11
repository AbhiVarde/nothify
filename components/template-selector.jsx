"use client";

import { useState, useEffect } from "react";
import {
  FileText,
  Sparkles,
  Layout,
  Zap,
  Palette,
  ExternalLink,
  Sun,
  Moon,
  Search,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { templates } from "@/templates/404";
import {
  Command,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
  CommandSeparator,
} from "@/components/ui/command";
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group";
import { Button } from "@/components/ui/button";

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

  const filteredTemplates = templates.filter(
    (template) =>
      template.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      template.description.toLowerCase().includes(searchQuery.toLowerCase())
  );

  useEffect(() => {
    const handleKeyDown = (e) => {
      if (e.key === "Escape" && onClose) {
        e.preventDefault();
        onClose();
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [onClose]);

  const handlePreview = (e, templateId, theme) => {
    e.stopPropagation();
    window.open(
      `/preview/404/${templateId}?theme=${theme || "light"}`,
      "_blank"
    );
  };

  const handleThemeChange = (value) => {
    if (value && onThemeChange) {
      onThemeChange(value);
      if (selectedTemplate) {
        onSelect(selectedTemplate, value);
      }
    }
  };

  return (
    <div className="w-full rounded-lg border border-neutral-200 bg-white shadow-sm overflow-hidden">
      <Command className="rounded-none border-none">
        <div className="border-b border-neutral-200">
          <CommandInput
            placeholder="Type to search templates..."
            value={searchQuery}
            onValueChange={setSearchQuery}
            className="h-10 border-none focus:ring-0"
          />
        </div>

        <CommandSeparator className="my-0" />

        <div className="border-b border-neutral-200 px-4 py-3">
          <div className="flex items-center justify-between gap-4">
            <span className="text-xs font-medium text-neutral-500 uppercase tracking-wide">
              Theme
            </span>
            <ToggleGroup
              type="single"
              value={selectedTheme || "light"}
              onValueChange={handleThemeChange}
              className="gap-1"
            >
              <ToggleGroupItem
                value="light"
                aria-label="Light theme"
                className="h-8 px-3 data-[state=on]:bg-neutral-100 data-[state=on]:text-neutral-900"
              >
                <Sun className="w-3.5 h-3.5 mr-1.5" />
                <span className="text-xs">Light</span>
              </ToggleGroupItem>
              <ToggleGroupItem
                value="dark"
                aria-label="Dark theme"
                className="h-8 px-3 data-[state=on]:bg-neutral-100 data-[state=on]:text-neutral-900"
              >
                <Moon className="w-3.5 h-3.5 mr-1.5" />
                <span className="text-xs">Dark</span>
              </ToggleGroupItem>
            </ToggleGroup>
          </div>
        </div>

        <CommandList className="max-h-90">
          <CommandEmpty className="py-12 text-center">
            <div className="flex flex-col items-center gap-2">
              <Search className="w-8 h-8 text-neutral-300" />
              <p className="text-sm text-neutral-500">No templates found</p>
              <p className="text-xs text-neutral-400">
                Try a different search term
              </p>
            </div>
          </CommandEmpty>

          <CommandGroup heading="TEMPLATES" className="py-2">
            {filteredTemplates.map((template) => {
              const Icon = templateIcons[template.id] || FileText;
              const isActive = selectedTemplate === template.id;

              return (
                <CommandItem
                  key={template.id}
                  value={template.name}
                  onSelect={() =>
                    onSelect(template.id, selectedTheme || "light")
                  }
                  className={cn(
                    "group flex items-center gap-3 px-4 py-2.5 cursor-pointer",
                    isActive && "bg-neutral-200"
                  )}
                >
                  <Icon className="w-4 h-4 text-neutral-700 shrink-0" />
                  <div className="flex-1 min-w-0">
                    <div className="text-sm font-medium text-neutral-900">
                      {template.name}
                    </div>
                    <div className="text-xs text-neutral-600 mt-0.5">
                      {template.description}
                    </div>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    {isActive && (
                      <div className="w-1.5 h-1.5 rounded-full bg-neutral-900" />
                    )}
                    <Button
                      size="icon"
                      variant="ghost"
                      onClick={(e) =>
                        handlePreview(e, template.id, selectedTheme || "light")
                      }
                      className="h-7 w-7 opacity-0 group-hover:opacity-100 transition-opacity"
                    >
                      <ExternalLink className="w-3.5 h-3.5" />
                    </Button>
                  </div>
                </CommandItem>
              );
            })}
          </CommandGroup>
        </CommandList>
      </Command>

      {onClose && (
        <div className="border-t border-neutral-200 px-4 py-2 bg-neutral-50">
          <p className="text-xs text-neutral-500 text-center">
            Press{" "}
            <kbd className="px-1.5 py-0.5 bg-white border border-neutral-200 rounded text-neutral-600">
              Esc
            </kbd>{" "}
            to close
          </p>
        </div>
      )}
    </div>
  );
}
