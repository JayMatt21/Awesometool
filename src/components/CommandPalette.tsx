import { useEffect, useState } from "react";
import { Command } from "cmdk";
import { useNavigate } from "react-router-dom";
import {
  Users,
  FileText,
  Receipt,
  Clock,
  FolderOpen,
  CheckSquare,
  BarChart3,
} from "lucide-react";

const items = [
  { label: "Clients", to: "/clients", icon: Users },
  { label: "Invoices", to: "/invoices", icon: FileText },
  { label: "Expenses", to: "/expenses", icon: Receipt },
  { label: "Time", to: "/time", icon: Clock },
  { label: "Documents", to: "/documents", icon: FolderOpen },
  { label: "Tasks", to: "/tasks", icon: CheckSquare },
  { label: "Reports", to: "/reports", icon: BarChart3 },
];

export function CommandPalette() {
  const [open, setOpen] = useState(false);
  const navigate = useNavigate();

  useEffect(() => {
    const down = (e: KeyboardEvent) => {
      if (e.key === "k" && (e.metaKey || e.ctrlKey)) {
        e.preventDefault();
        setOpen((o) => !o);
      }
    };
    document.addEventListener("keydown", down);
    return () => document.removeEventListener("keydown", down);
  }, []);

  return (
    <Command.Dialog
      open={open}
      onOpenChange={setOpen}
      label="Global command menu"
      className="fixed inset-0 z-50 bg-black/40"
      contentClassName="absolute left-1/2 top-24 w-[560px] -translate-x-1/2 rounded-xl border border-border-light bg-surface shadow-lg"
    >
      <Command.Input
        placeholder="Type a command or search..."
        className="w-full border-b border-border-light bg-transparent px-4 py-3 text-sm outline-none"
      />
      <Command.List className="max-h-75 overflow-auto p-2">
        <Command.Empty className="px-4 py-6 text-sm text-text-muted">
          No results found.
        </Command.Empty>
        {items.map((item) => (
          <Command.Item
            key={item.to}
            value={item.label}
            onSelect={() => {
              navigate(item.to);
              setOpen(false);
            }}
            className="flex cursor-pointer items-center gap-3 rounded-md px-3 py-2 text-sm data-[selected=true]:bg-bg-subtle"
          >
            <item.icon className="h-4 w-4 text-text-muted" />
            {item.label}
          </Command.Item>
        ))}
      </Command.List>
    </Command.Dialog>
  );
}