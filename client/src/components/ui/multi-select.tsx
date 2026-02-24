import * as React from "react";
import { Check, ChevronsUpDown, X } from "lucide-react";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  Command,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
} from "@/components/ui/command";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";

export type FilterMode = "include" | "exclude";

interface MultiSelectProps {
  options: string[];
  allOptions?: string[];
  selected: string[];
  onChange: (selected: string[]) => void;
  placeholder?: string;
  searchPlaceholder?: string;
  emptyText?: string;
  className?: string;
  popoverClassName?: string;
  "data-testid"?: string;
  filterMode?: FilterMode;
  onFilterModeChange?: (mode: FilterMode) => void;
}

export function MultiSelect({
  options,
  allOptions,
  selected,
  onChange,
  placeholder = "Seleccionar...",
  searchPlaceholder = "Buscar...",
  emptyText = "No se encontraron resultados.",
  className,
  popoverClassName,
  "data-testid": testId,
  filterMode = "include",
  onFilterModeChange,
}: MultiSelectProps) {
  const [open, setOpen] = React.useState(false);

  const handleSelect = (value: string) => {
    if (selected.includes(value)) {
      onChange(selected.filter((item) => item !== value));
    } else {
      onChange([...selected, value]);
    }
  };

  const handleRemove = (value: string, e: React.MouseEvent) => {
    e.stopPropagation();
    onChange(selected.filter((item) => item !== value));
  };

  const handleClearAll = (e: React.MouseEvent) => {
    e.stopPropagation();
    onChange([]);
  };

  const isExclude = filterMode === "exclude";

  const displayLabel = () => {
    if (selected.length === 0) {
      return <span>{placeholder}</span>;
    }
    const allOpts = allOptions || options;
    if (allOpts.length > 0 && allOpts.every(v => selected.includes(v))) {
      return <span>{isExclude ? "Excluyendo: Todas" : placeholder}</span>;
    }
    if (selected.length <= 2) {
      return selected.map((item) => (
        <Badge
          key={item}
          variant="outline"
          className={cn(
            "text-xs px-1.5 py-0 font-normal",
            isExclude
              ? "bg-red-50 border-red-300 text-red-700"
              : "bg-muted/50 border-muted-foreground/20 text-muted-foreground"
          )}
        >
          {isExclude && "- "}{item}
        </Badge>
      ));
    }
    return (
      <Badge
        variant="outline"
        className={cn(
          "text-xs px-1.5 py-0 font-normal",
          isExclude
            ? "bg-red-50 border-red-300 text-red-700"
            : "bg-muted/50 border-muted-foreground/20 text-muted-foreground"
        )}
      >
        {isExclude ? `Excluyendo ${selected.length}` : `${selected.length} seleccionados`}
      </Badge>
    );
  };

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <Button
          variant="outline"
          role="combobox"
          aria-expanded={open}
          className={cn(
            "w-full justify-between font-normal h-auto min-h-9",
            !selected.length && "text-muted-foreground",
            isExclude && selected.length > 0 && "!border-red-300 bg-red-50/30",
            className
          )}
          data-testid={testId}
        >
          <div className="flex flex-wrap gap-1 flex-1 text-left">
            {displayLabel()}
          </div>
          <ChevronsUpDown className="ml-2 h-4 w-4 shrink-0 opacity-50" />
        </Button>
      </PopoverTrigger>
      <PopoverContent className={cn("w-full min-w-[200px] p-0", popoverClassName)} align="start">
        <Command filter={(value, search) => {
          if (value.toLowerCase().includes(search.toLowerCase())) return 1;
          return 0;
        }}>
          <CommandInput placeholder={searchPlaceholder} />
          <div className="flex items-center justify-between px-2 py-1.5 border-b gap-1">
            {onFilterModeChange && (
              <div className="flex rounded-md overflow-hidden border border-gray-200 mr-1">
                <button
                  onClick={() => onFilterModeChange("include")}
                  className={cn(
                    "text-[10px] px-2 py-0.5 font-medium transition-colors",
                    !isExclude
                      ? "bg-[#013668] text-white"
                      : "bg-white text-gray-500 hover:bg-gray-50"
                  )}
                  data-testid={testId ? `${testId}-mode-include` : undefined}
                >
                  Incluir
                </button>
                <button
                  onClick={() => onFilterModeChange("exclude")}
                  className={cn(
                    "text-[10px] px-2 py-0.5 font-medium transition-colors",
                    isExclude
                      ? "bg-red-600 text-white"
                      : "bg-white text-gray-500 hover:bg-gray-50"
                  )}
                  data-testid={testId ? `${testId}-mode-exclude` : undefined}
                >
                  Excluir
                </button>
              </div>
            )}
            <button
              onClick={() => onChange([...(allOptions || options)])}
              className="text-xs text-muted-foreground hover:text-foreground transition-colors"
              data-testid={testId ? `${testId}-select-all` : undefined}
            >
              Todas
            </button>
            <button
              onClick={() => onChange([])}
              className="text-xs text-muted-foreground hover:text-foreground transition-colors"
              data-testid={testId ? `${testId}-clear-all` : undefined}
            >
              Limpiar
            </button>
          </div>
          <CommandList>
            <CommandEmpty>{emptyText}</CommandEmpty>
            <CommandGroup>
              {options.map((option) => (
                <CommandItem
                  key={option}
                  value={option}
                  onSelect={() => handleSelect(option)}
                  className="data-[selected=true]:bg-muted data-[selected=true]:text-foreground"
                >
                  <div
                    className={cn(
                      "mr-2 flex h-4 w-4 items-center justify-center rounded-sm border",
                      selected.includes(option)
                        ? isExclude
                          ? "bg-red-600 text-white border-red-600"
                          : "bg-foreground text-background border-foreground"
                        : "opacity-50 [&_svg]:invisible border-muted-foreground/50"
                    )}
                  >
                    <Check className="h-3 w-3" />
                  </div>
                  <span className="truncate">{option}</span>
                </CommandItem>
              ))}
            </CommandGroup>
          </CommandList>
        </Command>
      </PopoverContent>
    </Popover>
  );
}
