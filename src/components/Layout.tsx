import React from "react";
import { Link, useLocation } from "react-router-dom";
import { 
  History, 
  LayoutDashboard, 
  Settings, 
  Users, 
  Briefcase, 
  BrainCircuit, 
  LogOut,
  Sparkles
} from "lucide-react";
import { useAuth } from "../contexts/AuthContext";
import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";

function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export default function Layout({ children }: { children: React.ReactNode }) {
  const { logout, user } = useAuth();
  const location = useLocation();

  const navItems = [
    { name: "Dashboard", path: "/", icon: LayoutDashboard },
    { name: "Agents", path: "/agents", icon: Users },
    { name: "Projects", path: "/projects", icon: Briefcase },
    { name: "Prompts", path: "/prompts", icon: Sparkles },
    { name: "Memory", path: "/memory", icon: BrainCircuit },
  ];

  return (
    <div className="flex h-screen bg-[#E4E3E0] text-[#141414] font-sans antialiased overflow-hidden">
      {/* Sidebar */}
      <aside className="w-64 border-r border-[#141414] flex flex-col">
        <div className="p-6 border-bottom border-[#141414] flex items-center gap-3">
          <div className="w-8 h-8 bg-[#141414] rounded-sm flex items-center justify-center">
            <BrainCircuit className="text-[#E4E3E0] w-5 h-5" />
          </div>
          <h1 className="font-bold text-xl tracking-tight uppercase">AgentMind</h1>
        </div>

        <nav className="flex-1 p-4 space-y-2">
          {navItems.map((item) => (
            <Link
              key={item.path}
              to={item.path}
              className={cn(
                "flex items-center gap-3 p-3 rounded-sm transition-all duration-200 group",
                location.pathname === item.path 
                  ? "bg-[#141414] text-[#E4E3E0]" 
                  : "hover:bg-[#141414] hover:text-[#E4E3E0]"
              )}
            >
              <item.icon className="w-5 h-5" />
              <span className="font-medium">{item.name}</span>
            </Link>
          ))}
        </nav>

        <div className="p-4 border-t border-[#141414]">
          <div className="flex items-center gap-3 p-3 mb-4">
            <div className="w-10 h-10 bg-[#141414] text-[#E4E3E0] rounded-full flex items-center justify-center font-bold">
              {user?.name?.[0].toUpperCase()}
            </div>
            <div className="flex-1 overflow-hidden">
              <p className="font-bold truncate">{user?.name}</p>
              <p className="text-xs opacity-50 truncate">{user?.email}</p>
            </div>
          </div>
          <button
            onClick={logout}
            className="flex items-center gap-3 p-3 w-full rounded-sm hover:bg-red-500 hover:text-white transition-all duration-200"
          >
            <LogOut className="w-5 h-5" />
            <span className="font-medium">Logout</span>
          </button>
        </div>
      </aside>

      {/* Main Content */}
      <main className="flex-1 overflow-auto bg-white/30 backdrop-blur-sm">
        {children}
      </main>
    </div>
  );
}
