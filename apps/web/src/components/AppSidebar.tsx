import { LogOut, BotMessageSquare, Boxes, ClipboardList, LayoutDashboard, Moon, ShieldAlert, Sun } from "lucide-react";
import { NavLink } from "@/components/NavLink";
import { Button } from "@/components/ui/button";

const items = [
  { title: "Resumen", url: "/user/dashboard", icon: LayoutDashboard, end: true },
  { title: "Productos", url: "/user/products", icon: Boxes },
  { title: "Conversaciones", url: "/user/simulator", icon: BotMessageSquare },
  { title: "Pedidos", url: "/user/orders", icon: ClipboardList },
  { title: "Reclamos", url: "/user/claims", icon: ShieldAlert },
];

type AppSidebarContentProps = {
  onNavigate?: () => void;
  isDarkMode?: boolean;
  onToggleTheme?: () => void;
  onLogout?: () => void;
  showLogout?: boolean;
};

function AppSidebarContent({ onNavigate, isDarkMode, onToggleTheme, onLogout, showLogout }: AppSidebarContentProps) {
  return (
    <>
      <div className="border-b border-white/10 px-6 py-6 dark:border-slate-800">
        <div className="inline-flex items-center gap-2 rounded-full border border-cyan-300/20 bg-cyan-400/10 px-3 py-1 text-[11px] font-semibold uppercase tracking-[0.24em] text-cyan-200">
          AI Phones Demo
        </div>
        <h1 className="mt-4 text-[28px] font-semibold tracking-tight">Centro de operaciones</h1>
        <p className="mt-1 text-sm text-white/60">Conversaciones, productos y seguimiento en un mismo lugar.</p>
      </div>

      <div className="px-4 py-5">
        <p className="mb-3 px-3 text-xs uppercase tracking-[0.22em] text-white/40">Secciones</p>
        <nav className="space-y-1.5">
          {items.map((item) => (
            <NavLink
              key={item.title}
              to={item.url}
              end={item.end}
              onClick={onNavigate}
              className="flex items-center gap-3 rounded-2xl px-4 py-3 text-sm text-white/70 transition-all duration-200 hover:bg-white/8 hover:text-white dark:hover:bg-white/10"
              activeClassName="bg-white/10 text-white shadow-sm shadow-black/10 ring-1 ring-white/10 dark:bg-slate-800"
            >
              <item.icon className="h-4 w-4" />
              <span>{item.title}</span>
            </NavLink>
          ))}
        </nav>
      </div>

      <div className="mt-auto px-4 pb-5">
        <div className="mb-3 rounded-[1.5rem] border border-white/10 bg-white/5 p-3 backdrop-blur-sm dark:border-slate-800 dark:bg-slate-800/60">
          <div className="flex items-center gap-2">
            <Button
              type="button"
              variant="outline"
              size="icon"
              onClick={onToggleTheme}
              aria-label={isDarkMode ? "Cambiar a modo claro" : "Cambiar a modo oscuro"}
              title={isDarkMode ? "Modo claro" : "Modo oscuro"}
              className="h-10 w-10 border-white/10 bg-white/5 text-white hover:bg-white/10 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
            >
              {isDarkMode ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
            </Button>
            {showLogout ? (
              <Button
                type="button"
                variant="outline"
                onClick={onLogout}
                className="h-10 flex-1 border-white/10 bg-white/5 text-white hover:bg-white/10 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
              >
                <LogOut className="h-4 w-4" />
                Salir
              </Button>
            ) : null}
          </div>
        </div>
        <div className="rounded-[1.5rem] border border-white/10 bg-white/5 p-4 backdrop-blur-sm dark:border-slate-800 dark:bg-slate-800/60">
          <p className="text-sm font-medium">Vista integrada</p>
          <p className="mt-2 text-sm leading-6 text-white/60">
            Recorre conversaciones y productos desde una misma experiencia, sin vueltas.
          </p>
        </div>
      </div>
    </>
  );
}

type AppSidebarProps = {
  isDarkMode?: boolean;
  onToggleTheme?: () => void;
  onLogout?: () => void;
  showLogout?: boolean;
};

export function AppSidebar({ isDarkMode, onToggleTheme, onLogout, showLogout }: AppSidebarProps) {
  return (
    <aside className="hidden w-[260px] shrink-0 border-r border-white/10 bg-[#141a28] text-white shadow-[0_0_40px_rgba(15,23,42,0.18)] dark:bg-slate-900 min-[900px]:sticky min-[900px]:top-0 min-[900px]:flex min-[900px]:h-svh min-[900px]:self-start min-[900px]:flex-col min-[900px]:overflow-y-auto">
      <AppSidebarContent
        isDarkMode={isDarkMode}
        onToggleTheme={onToggleTheme}
        onLogout={onLogout}
        showLogout={showLogout}
      />
    </aside>
  );
}

export { AppSidebarContent };
