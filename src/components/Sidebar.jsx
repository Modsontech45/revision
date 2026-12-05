import React, { useState } from "react";
import { NavLink, useNavigate } from "react-router-dom";
import {
  LayoutDashboard, BookOpen, Trophy, Settings, Moon, Sun,
  ChevronRight, X, Menu, GraduationCap, Shield, Network,
  Code2, Database, Eye, Brain, Globe
} from "lucide-react";
import { useApp } from "../context/AppContext";

const UE_ICONS = {
  CSC300: Code2,
  CSC381: Eye,
  CSC384: Brain,
  CSC397: GraduationCap,
  CSEC340: Shield,
  DSC423: Database,
  IT231: Globe,
  NET365: Network,
};

function NavItem({ to, icon: Icon, label, end = false, onClick }) {
  return (
    <NavLink
      to={to}
      end={end}
      onClick={onClick}
      className={({ isActive }) =>
        `flex items-center gap-3 px-3 py-2 rounded-lg text-sm font-medium transition-all ${
          isActive
            ? "bg-blue-50 dark:bg-blue-950/50 text-blue-600 dark:text-blue-400"
            : "text-gray-600 dark:text-gray-400 hover:bg-gray-100 dark:hover:bg-gray-800 hover:text-gray-900 dark:hover:text-gray-100"
        }`
      }
    >
      {Icon && <Icon size={16} />}
      <span>{label}</span>
    </NavLink>
  );
}

export default function Sidebar() {
  const { data, darkMode, setDarkMode } = useApp();
  const [open, setOpen] = useState(false);

  const ues = data?.ues || [];

  const SidebarContent = ({ onClose }) => (
    <div className="flex flex-col h-full">
      {/* Logo */}
      <div className="flex items-center justify-between p-4 border-b border-gray-200 dark:border-gray-800">
        <div className="flex items-center gap-2">
          <div className="w-8 h-8 bg-gradient-to-br from-blue-500 to-indigo-600 rounded-lg flex items-center justify-center">
            <GraduationCap size={16} className="text-white" />
          </div>
          <div>
            <div className="font-bold text-sm text-gray-900 dark:text-white">Revision IPNET</div>
            <div className="text-xs text-gray-500 dark:text-gray-400">Préparation examen</div>
          </div>
        </div>
        {onClose && (
          <button onClick={onClose} className="p-1 rounded hover:bg-gray-100 dark:hover:bg-gray-800 md:hidden">
            <X size={16} />
          </button>
        )}
      </div>

      {/* Nav */}
      <nav className="flex-1 overflow-y-auto scrollbar-thin p-3 space-y-1">
        <NavItem to="/" icon={LayoutDashboard} label="Tableau de bord" end onClick={onClose} />
        <NavItem to="/quiz" icon={Trophy} label="Lancer un QCM" onClick={onClose} />
        <NavItem to="/leaderboard" icon={Trophy} label="Classement" onClick={onClose} />
        <NavItem to="/revision" icon={BookOpen} label="Révision des erreurs" onClick={onClose} />
        <NavItem to="/admin" icon={Settings} label="Gestion QCM" onClick={onClose} />

        {ues.length > 0 && (
          <>
            <div className="pt-3 pb-1">
              <span className="text-xs font-semibold uppercase tracking-wider text-gray-400 dark:text-gray-500 px-3">
                Mes UEs
              </span>
            </div>
            {ues.map((ue) => {
              const Icon = UE_ICONS[ue.id] || BookOpen;
              return (
                <NavLink
                  key={ue.id}
                  to={`/ue/${ue.id}`}
                  onClick={onClose}
                  className={({ isActive }) =>
                    `flex items-center gap-3 px-3 py-2 rounded-lg text-sm transition-all ${
                      isActive
                        ? "bg-blue-50 dark:bg-blue-950/50 text-blue-600 dark:text-blue-400"
                        : "text-gray-600 dark:text-gray-400 hover:bg-gray-100 dark:hover:bg-gray-800"
                    }`
                  }
                >
                  <span
                    className="w-6 h-6 rounded flex items-center justify-center text-white text-xs flex-shrink-0"
                    style={{ background: ue.couleur }}
                  >
                    {ue.icone}
                  </span>
                  <span className="truncate font-medium">{ue.code}</span>
                  <ChevronRight size={12} className="ml-auto flex-shrink-0 opacity-40" />
                </NavLink>
              );
            })}
          </>
        )}
      </nav>

      {/* Footer */}
      <div className="p-3 border-t border-gray-200 dark:border-gray-800">
        <button
          onClick={() => setDarkMode(!darkMode)}
          className="flex items-center gap-3 w-full px-3 py-2 rounded-lg text-sm text-gray-600 dark:text-gray-400 hover:bg-gray-100 dark:hover:bg-gray-800 transition-all"
        >
          {darkMode ? <Sun size={16} /> : <Moon size={16} />}
          <span>{darkMode ? "Mode clair" : "Mode sombre"}</span>
        </button>
      </div>
    </div>
  );

  return (
    <>
      {/* Mobile toggle */}
      <button
        onClick={() => setOpen(true)}
        className="fixed top-4 left-4 z-50 p-2 bg-white dark:bg-gray-900 shadow-md rounded-lg md:hidden border border-gray-200 dark:border-gray-700"
      >
        <Menu size={18} />
      </button>

      {/* Mobile overlay */}
      {open && (
        <div
          className="fixed inset-0 z-40 bg-black/40 md:hidden"
          onClick={() => setOpen(false)}
        />
      )}

      {/* Mobile drawer */}
      <div
        className={`fixed top-0 left-0 h-full w-64 z-50 bg-white dark:bg-gray-900 shadow-xl transition-transform duration-300 md:hidden ${
          open ? "translate-x-0" : "-translate-x-full"
        }`}
      >
        <SidebarContent onClose={() => setOpen(false)} />
      </div>

      {/* Desktop sidebar */}
      <aside className="hidden md:flex flex-col w-60 h-screen sticky top-0 border-r border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900 flex-shrink-0">
        <SidebarContent />
      </aside>
    </>
  );
}
