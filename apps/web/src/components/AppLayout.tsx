import { useState, type ReactNode } from "react";
import { Menu, Search } from "lucide-react";
import { useNavigate } from "react-router-dom";
import { useTheme } from "@/components/ThemeProvider";
import { clearAccessToken, isAuthenticated } from "@/lib/auth";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Sheet, SheetContent } from "@/components/ui/sheet";
import { AppSidebar, AppSidebarContent } from "@/components/AppSidebar";

type AppLayoutProps = {
  title: string;
  description?: string;
  actions?: ReactNode;
  children: ReactNode;
};

export function AppLayout({ title, description, actions, children }: AppLayoutProps) {
  const { isDarkMode, toggleTheme } = useTheme();
  const navigate = useNavigate();
  const [mobileNavOpen, setMobileNavOpen] = useState(false);
  const showLogout = isAuthenticated();

  const handleLogout = () => {
    clearAccessToken();
    navigate("/login", { replace: true });
  };

  return (
    <div className="min-h-screen bg-[radial-gradient(circle_at_top_left,_rgba(14,165,233,0.08),_transparent_24%),linear-gradient(180deg,_#f7f8fb_0%,_#eef2f7_100%)] text-slate-900 dark:bg-[radial-gradient(circle_at_top_left,_rgba(14,165,233,0.12),_transparent_22%),linear-gradient(180deg,_#020617_0%,_#0f172a_100%)] dark:text-slate-100">
      <Sheet open={mobileNavOpen} onOpenChange={setMobileNavOpen}>
        <SheetContent side="left" className="w-[260px] border-0 bg-[#141a28] p-0 text-white dark:bg-slate-900">
          <div className="flex h-full flex-col">
            <AppSidebarContent
              onNavigate={() => setMobileNavOpen(false)}
              isDarkMode={isDarkMode}
              onToggleTheme={toggleTheme}
              onLogout={handleLogout}
              showLogout
            />
          </div>
        </SheetContent>
      </Sheet>

      <div className="flex min-h-screen">
        <AppSidebar isDarkMode={isDarkMode} onToggleTheme={toggleTheme} onLogout={handleLogout} showLogout={showLogout} />

        <div className="flex min-w-0 flex-1 flex-col">
          <header className="border-b border-slate-200/80 bg-white/85 px-6 py-4 backdrop-blur-sm dark:border-slate-800 dark:bg-slate-900/80">
            <div className="flex items-start justify-between gap-4">
              <div className="min-w-0 flex-1 space-y-1">
                <p className="text-xs uppercase tracking-[0.2em] text-slate-400 dark:text-slate-500">
                  Centro de control
                </p>
                <h1 className="text-3xl font-semibold tracking-tight text-slate-900 dark:text-slate-100">{title}</h1>
                {description ? (
                  <p className="max-w-2xl text-sm leading-6 text-slate-500 dark:text-slate-400">{description}</p>
                ) : null}
              </div>

              <Button
                type="button"
                variant="outline"
                size="icon"
                onClick={() => setMobileNavOpen(true)}
                aria-label="Abrir navegacion"
                className="mt-1 shrink-0 border-slate-200 bg-white min-[900px]:hidden dark:border-slate-700 dark:bg-slate-800"
              >
                <Menu className="h-4 w-4" />
              </Button>
            </div>

            <div className="mt-4 flex min-w-0 flex-1 items-center justify-end gap-3 lg:min-w-[280px]">
              <div className="flex flex-wrap items-center justify-end gap-2">{actions}</div>
            </div>
          </header>

          <main className="flex-1 overflow-auto p-6">{children}</main>
        </div>
      </div>
    </div>
  );
}
