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
            className
          )}
          data-testid={testId}
        >
          <div className="flex flex-wrap gap-1 flex-1 text-left">
            {selected.length === 0 ? (
              <span>{placeholder}</span>
            ) : selected.length === (allOptions || options).length && (allOptions || options).length > 0 && (allOptions || options).every(v => selected.includes(v)) ? (
              <Badge 
                variant="outline" 
                className="text-xs px-1.5 py-0 bg-muted/50 border-muted-foreground/20 text-muted-foreground font-normal"
              >
                Todas seleccionadas
              </Badge>
            ) : selected.length <= 2 ? (
              selected.map((item) => (
                <Badge
                  key={item}
                  variant="outline"
                  className="text-xs px-1.5 py-0 bg-muted/50 border-muted-foreground/20 text-muted-foreground font-normal"
                >
                  {item}
                </Badge>
              ))
            ) : (
              <Badge 
                variant="outline" 
                className="text-xs px-1.5 py-0 bg-muted/50 border-muted-foreground/20 text-muted-foreground font-normal"
              >
                {selected.length} seleccionados
              </Badge>
            )}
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
          <div className="flex items-center justify-between px-2 py-1.5 border-b">
            <button
              onClick={() => onChange([...(allOptions || options)])}
              className="text-xs text-muted-foreground hover:text-foreground transition-colors"
              data-testid={testId ? `${testId}-select-all` : undefined}
            >
              Seleccionar todas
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
                      "mr-2 flex h-4 w-4 items-center justify-center rounded-sm border border-muted-foreground/50",
                      selected.includes(option)
                        ? "bg-foreground text-background"
                        : "opacity-50 [&_svg]:invisible"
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
