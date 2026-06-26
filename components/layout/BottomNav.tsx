"use client";
import { clsx } from "clsx";
import { MapIcon, SearchIcon, PlusIcon, BellIcon, UserIcon } from "@/components/ui/Icons";

interface Tab {
  id: string;
  icon: React.ComponentType<{ size?: number; className?: string }>;
  label: string;
  special?: boolean;
}

const TABS: Tab[] = [
  { id: "map", icon: MapIcon, label: "Map" },
  { id: "explore", icon: SearchIcon, label: "Explore" },
  { id: "create", icon: PlusIcon, label: "Create", special: true },
  { id: "alerts", icon: BellIcon, label: "Alerts" },
  { id: "profile", icon: UserIcon, label: "Profile" },
];

type TabId = "map" | "explore" | "create" | "alerts" | "profile";

export default function BottomNav({ active, onChange }: { active: string; onChange: (id: TabId) => void }) {
  return (
    <nav className="fixed bottom-0 inset-x-0 z-40 glass-dark border-t border-bg-border" style={{ paddingBottom: "env(safe-area-inset-bottom, 0px)" }}>
      <div className="flex items-center h-16 max-w-lg mx-auto px-4">
        {TABS.map(({ id, icon: Icon, label, special }) => (
          <button
            key={id}
            onClick={() => onChange(id as TabId)}
            className={clsx(
              "flex-1 flex flex-col items-center justify-center gap-0.5 transition-all py-2 relative"
            )}
          >
            {special ? (
              <div className={clsx(
                "w-12 h-12 rounded-2xl flex items-center justify-center shadow-glow transition-all",
                active === id
                  ? "bg-primary scale-110"
                  : "bg-gradient-layer hover:scale-105"
              )}>
                <Icon size={22} className="text-white" />
              </div>
            ) : (
              <>
                <Icon
                  size={22}
                  className={clsx(
                    "transition-colors",
                    active === id ? "text-primary" : "text-text-subtle"
                  )}
                />
                <span className={clsx(
                  "text-[10px] font-medium transition-colors",
                  active === id ? "text-primary" : "text-text-subtle"
                )}>
                  {label}
                </span>
                {active === id && (
                  <div className="absolute bottom-1 w-1 h-1 rounded-full bg-primary" />
                )}
              </>
            )}
          </button>
        ))}
      </div>
    </nav>
  );
}
