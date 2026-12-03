import { Outlet, NavLink } from "react-router-dom";
import { useState } from "react";
import {
  LayoutDashboard,
  Users,
  Camera,
  ChevronLeft,
  ChevronRight,
} from "lucide-react";

export default function Layout() {
  const [sidebarOpen, setSidebarOpen] = useState(true);
  const [mobileOpen, setMobileOpen] = useState(false);

  const navItems = [
    { to: "/", icon: LayoutDashboard, label: "Dashboard", end: true },
    { to: "/profiles", icon: Users, label: "Profiles" },
  ];

  return (
    <div className="h-screen flex overflow-hidden bg-[#f6f7f9]">
      {/* Mobile backdrop */}
      {mobileOpen && (
        <div
          className="fixed inset-0 bg-gray-900/40 backdrop-blur-sm z-40 lg:hidden transition-opacity"
          onClick={() => setMobileOpen(false)}
        />
      )}

      {/* Sidebar */}
      <aside
        className={`
          fixed lg:static inset-y-0 left-0 z-50 
          ${sidebarOpen ? "w-64" : "w-20"} 
          bg-[#0f172a] flex flex-col transition-all duration-300 ease-out
          h-screen shrink-0 overflow-hidden
          ${mobileOpen ? "translate-x-0" : "-translate-x-full lg:translate-x-0"}
        `}
      >
        {/* Logo */}
        <div className="h-16 flex items-center gap-3 px-5 border-b border-white/5 shrink-0">
          <div className="w-9 h-9 rounded-xl bg-[#006b2c] flex items-center justify-center shadow-sm shrink-0">
            <Camera className="w-5 h-5 text-white" strokeWidth={2} />
          </div>
          <h1
            className={`text-lg font-semibold text-white tracking-tight whitespace-nowrap transition-opacity duration-200 ${
              sidebarOpen ? "opacity-100" : "opacity-0 lg:hidden"
            }`}
          >
            Insta Monitor
          </h1>
          <button
            onClick={() => setSidebarOpen(!sidebarOpen)}
            className="hidden lg:flex ml-auto p-1.5 rounded-lg text-gray-500 hover:text-gray-300 hover:bg-white/5 transition-colors"
          >
            {sidebarOpen ? (
              <ChevronLeft className="w-4 h-4" />
            ) : (
              <ChevronRight className="w-4 h-4" />
            )}
          </button>
        </div>

        {/* Navigation */}
        <nav className="flex-1 px-3 py-6 space-y-1">
          {navItems.map(({ to, icon: Icon, label, end }) => (
            <NavLink
              key={to}
              to={to}
              end={end}
              onClick={() => setMobileOpen(false)}
              className={({ isActive }) =>
                `group flex items-center gap-3 px-3 py-3 rounded-xl text-sm font-semibold transition-all duration-200 relative ${
                  isActive
                    ? "bg-white/10 text-white"
                    : "text-gray-400 hover:bg-white/5 hover:text-gray-200"
                } ${sidebarOpen ? "" : "justify-center"}`
              }
            >
              {({ isActive }) => (
                <>
                  {/* Active indicator */}
                  {isActive && (
                    <span className="absolute left-0 top-1/2 -translate-y-1/2 w-[3px] h-6 bg-[#006b2c] rounded-r-full" />
                  )}
                  <Icon
                    className={`w-[18px] h-[18px] shrink-0 transition-colors ${
                      isActive
                        ? "text-[#006b2c]"
                        : "text-gray-500 group-hover:text-gray-300"
                    }`}
                    strokeWidth={2}
                  />
                  <span
                    className={`whitespace-nowrap transition-opacity duration-200 ${
                      sidebarOpen ? "opacity-100" : "opacity-0 lg:hidden"
                    }`}
                  >
                    {label}
                  </span>
                </>
              )}
            </NavLink>
          ))}
        </nav>
      </aside>

      {/* Main wrapper */}
      <div className="flex-1 flex flex-col min-w-0 min-h-0 h-screen overflow-hidden">
        {/* Main content — ONLY scrollable area */}
        <main className="flex-1 min-h-0 overflow-y-auto p-6 lg:p-8">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
