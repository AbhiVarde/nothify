"use client";

import { useState, useEffect } from "react";
import {
  LayoutTemplate,
  FileCode,
  Sparkles,
  Layers,
  Paintbrush,
  Sun,
  Moon,
  ExternalLink,
  Search,
  Terminal,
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
  retro: Terminal,
  illustrated: Sparkles,
  elegant: Paintbrush,
  centered: LayoutTemplate,
  minimal: FileCode,
  simple: Layers,
};

export default function TemplateSelector({
  onSelect,
  selectedTemplate,
  selectedTheme,
  onThemeChange,
  onClose,
}) {
  const [searchQuery, setSearchQuery] = useState("");

  const filteredTemplates = templates.filter((template) =>
    template.name.toLowerCase().includes(searchQuery.toLowerCase()),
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
      `/preview/404/${templateId}?theme=${theme || "dark"}`,
      "_blank",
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
    <div className="w-full overflow-hidden pb-2">
      <Command className="bg-neutral-50 dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800 rounded-md shadow-none">
        <CommandInput
          showBorder={false}
          placeholder="Type to search templates..."
          value={searchQuery}
          onValueChange={setSearchQuery}
          className="cursor-text"
        />

        <CommandSeparator className="my-0" />

        <CommandGroup className="px-2">
          <div className="flex items-center justify-between px-2 py-2">
            <span className="text-xs font-semibold uppercase tracking-wide text-neutral-500 dark:text-neutral-400">
              Theme
            </span>

            <ToggleGroup
              type="single"
              value={selectedTheme || "dark"}
              onValueChange={handleThemeChange}
              className="gap-1"
            >
              <ToggleGroupItem
                value="light"
                className="h-7 px-2 cursor-pointer data-[state=on]:bg-neutral-200 dark:data-[state=on]:bg-neutral-700"
              >
                <Sun className="w-3.5 h-3.5" />
              </ToggleGroupItem>

              <ToggleGroupItem
                value="dark"
                className="h-7 px-2 cursor-pointer data-[state=on]:bg-neutral-200 dark:data-[state=on]:bg-neutral-700"
              >
                <Moon className="w-3.5 h-3.5" />
              </ToggleGroupItem>
            </ToggleGroup>
          </div>
        </CommandGroup>

        <CommandSeparator className="my-0" />

        <CommandList className="no-scrollbar overflow-y-auto">
          <CommandEmpty className="py-10 text-center">
            <div className="flex flex-col items-center gap-2">
              <Search className="w-7 h-7 text-neutral-300 dark:text-neutral-600" />
              <p className="text-sm text-neutral-500 dark:text-neutral-400">
                No templates found
              </p>
            </div>
          </CommandEmpty>
          <CommandGroup
            heading="Templates"
            className="px-1 **:[[cmdk-group-heading]]:px-3 **:[[cmdk-group-heading]]:py-2 **:[[cmdk-group-heading]]:text-xs **:[[cmdk-group-heading]]:font-semibold **:[[cmdk-group-heading]]:uppercase **:[[cmdk-group-heading]]:tracking-wide **:[[cmdk-group-heading]]:text-neutral-500 dark:**:[[cmdk-group-heading]]:text-neutral-400"
          >
            {filteredTemplates.map((template) => {
              const Icon = templateIcons[template.id] || FileCode;
              const isActive = selectedTemplate === template.id;

              return (
                <CommandItem
                  key={template.id}
                  value={template.name}
                  onSelect={() =>
                    onSelect(template.id, selectedTheme || "light")
                  }
                  className={cn(
                    "group flex cursor-pointer items-center gap-3 rounded-md px-3 py-2",
                    "hover:bg-neutral-100 dark:hover:bg-neutral-800",
                    isActive && "bg-neutral-200 dark:bg-neutral-700",
                  )}
                >
                  <Icon className="w-4 h-4 text-neutral-700 dark:text-neutral-300" />

                  <span className="flex-1 text-sm text-neutral-900 dark:text-neutral-100">
                    {template.name}
                  </span>

                  <Button
                    size="icon"
                    variant="ghost"
                    onClick={(e) =>
                      handlePreview(e, template.id, selectedTheme || "light")
                    }
                    className="h-7 w-7 cursor-pointer opacity-0 transition-opacity group-hover:opacity-100"
                  >
                    <ExternalLink className="w-3.5 h-3.5 text-neutral-600 dark:text-neutral-400" />
                  </Button>
                </CommandItem>
              );
            })}
          </CommandGroup>
        </CommandList>
      </Command>
      {onClose && (
        <div className="pt-2 text-center">
          <p className="text-xs text-neutral-400 dark:text-neutral-500">
            Press{" "}
            <kbd className="px-1.5 py-0.5 bg-neutral-100 dark:bg-neutral-800 rounded border border-neutral-300 dark:border-neutral-700 text-neutral-600 dark:text-neutral-400">
              Esc
            </kbd>{" "}
            to close
          </p>
        </div>
      )}
    </div>
  );
}
