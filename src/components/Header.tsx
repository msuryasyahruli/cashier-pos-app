import React, { useEffect, useState } from "react";
import { useDateTime } from "../hooks/useDateTime";
import { Clock, Calendar, Wifi, WifiOff, Menu } from "lucide-react";
import { StoreSelector } from "./store/StoreSelector";
import { ThemeToggle } from "./ThemeToggle";
import { ThemePaletteMenu } from "./ThemeAppearance";

export interface HeaderProps {
  onToggleSidebar?: () => void;
}

export const Header: React.FC<HeaderProps> = ({ onToggleSidebar }) => {
  const { time, date } = useDateTime();
  const [isOnline, setIsOnline] = useState<boolean>(() =>
    typeof navigator !== "undefined" ? navigator.onLine : true,
  );

  useEffect(() => {
    const handleOnline = () => setIsOnline(true);
    const handleOffline = () => setIsOnline(false);
    window.addEventListener("online", handleOnline);
    window.addEventListener("offline", handleOffline);
    return () => {
      window.removeEventListener("online", handleOnline);
      window.removeEventListener("offline", handleOffline);
    };
  }, []);

  return (
    <header className="h-16 bg-surface border-b border-divider px-4 md:px-6 flex items-center justify-between space-x-4 shrink-0 shadow-sm z-30 sticky top-0">
      {/* Left: branch title & mobile toggle */}
      <div className="flex items-center gap-3 md:gap-4">
        {/* Menu Toggle Button: visible below md breakpoint */}
        <button
          type="button"
          onClick={onToggleSidebar}
          title="Toggle Navigation Menu"
          className="p-2 text-ink-secondary hover:text-ink-primary hover:bg-surface-hover rounded-sm transition-colors md:hidden focus:outline-none focus:ring-2 focus:ring-brand-ring"
        >
          <Menu size={22} />
        </button>

        <div className="flex items-center gap-2">
          {/* Interactive store switcher & current store badge */}
          <StoreSelector />
        </div>
      </div>

      {/* Right: Live time & network status */}
      <div className="flex items-center gap-3 sm:gap-4">
        <div className="hidden lg:flex items-center gap-4 text-xs text-ink-secondary bg-canvas px-3.5 py-1.5 rounded-sm border border-divider">
          <div className="flex items-center gap-1.5 font-medium">
            <Calendar size={14} className="text-ink-secondary" />
            <span>{date}</span>
          </div>
          <div className="w-px h-3.5 bg-divider" />
          <div className="flex items-center gap-1.5 font-mono font-semibold text-ink-primary">
            <Clock size={14} className="text-brand" />
            <span>{time}</span>
          </div>
        </div>

        <div className="flex items-center gap-2 sm:gap-4">
          <ThemePaletteMenu />
          <ThemeToggle />
          <div
            title={
              isOnline
                ? "Online — connected to network"
                : "Offline — no network"
            }
            className={`p-2 rounded-sm border ${
              isOnline
                ? "text-status-successText bg-status-successBg border-status-successText/20"
                : "text-status-dangerText bg-status-dangerBg border-status-dangerText/20"
            }`}
          >
            {isOnline ? <Wifi size={16} /> : <WifiOff size={16} />}
          </div>
        </div>
      </div>
    </header>
  );
};
