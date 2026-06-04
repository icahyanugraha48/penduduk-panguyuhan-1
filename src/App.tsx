/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from 'react';
import { 
  getWargaList, 
  saveWargaList, 
  getSuratList, 
  saveSuratList, 
  getMutasiList, 
  saveMutasiList, 
  getUsersList, 
  saveUsersList, 
  initializeDatabase 
} from './utils/storage';
import { Warga, SuratPengantar, Mutasi, User } from './types';

// Importing beautiful modular pieces
import Login from './components/Login';
import DashboardView from './components/DashboardView';
import WargaView from './components/WargaView';
import MutasiView from './components/MutasiView';
import SuratView from './components/SuratView';
import UserView from './components/UserView';
import LaporanView from './components/LaporanView';

import { 
  LayoutDashboard, 
  Users, 
  UserPlus, 
  FileText, 
  Settings, 
  LogOut, 
  Menu, 
  X, 
  User as UserIcon,
  Shield,
  MapPin,
  ChevronRight,
  ChevronLeft,
  BarChart3
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';

export default function App() {
  const [currentUser, setCurrentUser] = useState<User | null>(null);
  const [isInitializing, setIsInitializing] = useState(true);

  // Core databases loaded into React state for real-time reactive dashboards!
  const [wargaList, setWargaList] = useState<Warga[]>([]);
  const [suratList, setSuratList] = useState<SuratPengantar[]>([]);
  const [mutasiList, setMutasiList] = useState<Mutasi[]>([]);
  const [usersList, setUsersList] = useState<User[]>([]);
  const [operatorAllowedMenus, setOperatorAllowedMenus] = useState<string[]>(['Dashboard', 'Warga', 'Mutasi', 'Surat Pengantar', 'Laporan']);

  // Navigation state management
  const [activeMenu, setActiveMenu] = useState<string>('Dashboard');
  const [activeSubmenu, setActiveSubmenu] = useState<string>(''); // Used to track submenus directly
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const [isSidebarCollapsed, setIsSidebarCollapsed] = useState(false);

  // Load and seed database on mount
  useEffect(() => {
    async function loadData() {
      await initializeDatabase();
      
      setWargaList(getWargaList());
      setSuratList(getSuratList());
      setMutasiList(getMutasiList());
      setUsersList(getUsersList());

      const storedMenus = localStorage.getItem('sip_operator_allowed_menus');
      if (storedMenus) {
        try {
          setOperatorAllowedMenus(JSON.parse(storedMenus));
        } catch (e) {
          console.error('Failed to parse sip_operator_allowed_menus', e);
        }
      }

      // Check for cached session
      const cachedSessionObj = localStorage.getItem('current_session');
      if (cachedSessionObj) {
        try {
          const sessionUser = JSON.parse(cachedSessionObj);
          // Refetch user from newest database to get real-time active permission states
          const newestUsers = getUsersList();
          const match = newestUsers.find(u => u.id === sessionUser.id);
          if (match && match.isActive) {
            setCurrentUser(match);
          } else {
            localStorage.removeItem('current_session');
          }
        } catch (e) {
          localStorage.removeItem('current_session');
        }
      }
      setIsInitializing(false);
    }
    loadData();
  }, []);

  // Sync state functions that update both React state AND localStorage immediately for real-time reactivity!
  const handleWargaUpdated = (newList: Warga[]) => {
    setWargaList(newList);
    saveWargaList(newList);
  };

  const handleSuratUpdated = (newList: SuratPengantar[]) => {
    setSuratList(newList);
    saveSuratList(newList);
  };

  const handleMutasiUpdated = (newList: Mutasi[], newWargaList: Warga[]) => {
    setMutasiList(newList);
    saveMutasiList(newList);
    setWargaList(newWargaList);
    saveWargaList(newWargaList);
  };

  const handleUsersUpdated = (newList: User[]) => {
    setUsersList(newList);
    saveUsersList(newList);
    
    // If Admin updated the current user's own details or permission restrictions, hot-reload them
    if (currentUser) {
      const match = newList.find(u => u.id === currentUser.id);
      if (match) {
        if (!match.isActive) {
          handleLogout(); // Deactivated!
        } else {
          setCurrentUser(match);
        }
      }
    }
  };

  const handleOperatorAllowedMenusUpdated = (newList: string[]) => {
    setOperatorAllowedMenus(newList);
    localStorage.setItem('sip_operator_allowed_menus', JSON.stringify(newList));
  };

  const handleLoginSuccess = (user: User) => {
    setCurrentUser(user);
    localStorage.setItem('current_session', JSON.stringify(user));
    // Reset to starting screen
    setActiveMenu('Dashboard');
    setActiveSubmenu('');
  };

  const handleLogout = () => {
    setCurrentUser(null);
    localStorage.removeItem('current_session');
  };

  const handleNavigateTo = (menu: string, submenu: string = '') => {
    setActiveMenu(menu);
    setActiveSubmenu(submenu);
    setIsMobileMenuOpen(false);
  };

  if (isInitializing) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-900 text-white font-sans">
        <div className="text-center space-y-4">
          <div className="w-10 h-10 border-4 border-indigo-500 border-t-transparent rounded-full animate-spin mx-auto"></div>
          <p className="text-sm font-semibold tracking-wider text-slate-400 uppercase font-mono">Memuat Basis Data Enkripsi...</p>
        </div>
      </div>
    );
  }

  // Intercept if logged out
  if (!currentUser) {
    return <Login onLoginSuccess={handleLoginSuccess} />;
  }

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 flex flex-col md:flex-row relative">
      
      {/* SIDEBAR FOR DESKTOP */}
      <aside className={`hidden md:flex flex-col ${isSidebarCollapsed ? 'w-20' : 'w-64'} bg-slate-900 text-slate-300 border-r border-slate-800 shrink-0 sticky top-0 h-screen overflow-y-auto transition-all duration-300 z-20`}>
        {/* Brand Header */}
        <div className={`p-4 border-b border-slate-800 flex items-center justify-between ${isSidebarCollapsed ? 'justify-center p-5' : 'p-6'}`}>
          <div className="flex items-center gap-2.5">
            <div className="p-2 bg-indigo-600 rounded-xl text-white shrink-0 shadow-sm">
              <Shield className="w-5 h-5" />
            </div>
            {!isSidebarCollapsed && (
              <div>
                <h2 className="font-extrabold text-white text-sm tracking-tight leading-tight">SIP-Kependudukan</h2>
                <p className="text-[10px] text-slate-400 font-mono mt-0.5 uppercase tracking-widest">{currentUser.peran} Panel</p>
              </div>
            )}
          </div>
          <button
            onClick={() => setIsSidebarCollapsed(!isSidebarCollapsed)}
            className="p-1 px-1.5 rounded-lg hover:bg-slate-800 border border-slate-800 hover:text-white text-slate-400 transition-colors cursor-pointer shrink-0"
            title={isSidebarCollapsed ? "Buka Sidebar" : "Sembunyikan Sidebar"}
          >
            {isSidebarCollapsed ? (
              <ChevronRight className="w-4 h-4" />
            ) : (
              <ChevronLeft className="w-4 h-4" />
            )}
          </button>
        </div>

        {/* User Card */}
        <div className={`p-4 border-b border-slate-800 bg-slate-950/40 flex ${isSidebarCollapsed ? 'justify-center' : 'items-center gap-3'}`}>
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 bg-indigo-500/10 border border-indigo-400/20 rounded-full flex items-center justify-center text-indigo-400 font-bold text-sm shrink-0">
              {currentUser.nama.substring(0, 2).toUpperCase()}
            </div>
            {!isSidebarCollapsed && (
              <div className="flex-1 min-w-0">
                <p className="text-xs font-bold text-white truncate leading-tight">{currentUser.nama}</p>
                <div className="flex items-center gap-1 text-[10px] text-slate-400 font-mono mt-1">
                  <MapPin className="w-3 h-3 text-indigo-400 shrink-0" />
                  <span className="truncate">
                    {currentUser.peran === 'Admin' ? 'Kelurahan Mekarjaya' : `RT ${currentUser.rt} / RW ${currentUser.rw}`}
                  </span>
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Main Nav Items */}
        <nav className="flex-1 p-4 space-y-1.5 overflow-y-auto">
          {/* Dashboard */}
          {(currentUser.peran === 'Admin' || operatorAllowedMenus.includes('Dashboard')) && (
            <button
              id="nav-dashboard"
              onClick={() => handleNavigateTo('Dashboard')}
              className={`w-full flex items-center ${isSidebarCollapsed ? 'justify-center p-3.5' : 'justify-between p-3'} rounded-xl text-xs font-bold transition-all cursor-pointer ${
                activeMenu === 'Dashboard' 
                  ? 'bg-indigo-600 text-white shadow-md' 
                  : 'hover:bg-slate-800/60 text-slate-400 hover:text-white'
              }`}
            >
              <div className="flex items-center gap-3">
                <LayoutDashboard className="w-4.5 h-4.5 shrink-0" />
                {!isSidebarCollapsed && <span>Dasbor Penduduk</span>}
              </div>
            </button>
          )}

          {/* Hapus & Edit - submenu Warga */}
          {(currentUser.peran === 'Admin' || (operatorAllowedMenus.includes('Warga') && currentUser.hakAkses.tambahEditWarga)) && (
            <div className="space-y-1">
              {isSidebarCollapsed ? (
                <hr className="border-slate-800/80 my-3.5" />
              ) : (
                <div className="flex items-center gap-3 p-3 text-xs font-bold text-slate-500 uppercase tracking-widest pt-5 font-mono mb-1">
                  <span>Kependudukan</span>
                </div>
              )}
              
              {/* Sub menus for Warga */}
              <button
                id="sub-data-warga"
                onClick={() => handleNavigateTo('Warga', 'Data Warga')}
                className={`w-full flex items-center ${isSidebarCollapsed ? 'justify-center pl-3 pr-3' : 'pl-6 pr-3'} py-2 rounded-xl text-xs font-semibold tracking-wide transition-all cursor-pointer ${
                  activeMenu === 'Warga' && activeSubmenu === 'Data Warga'
                    ? 'bg-indigo-500/15 text-indigo-400 border-l-2 border-indigo-500' 
                    : 'hover:bg-slate-800/40 text-slate-450 hover:text-white'
                }`}
              >
                <div className="flex items-center gap-2.5">
                  <Users className="w-4 h-4 shrink-0" />
                  {!isSidebarCollapsed && <span>Seluruh Data Warga</span>}
                </div>
              </button>

              <button
                id="sub-data-lansia"
                onClick={() => handleNavigateTo('Warga', 'Data Lansia')}
                className={`w-full flex items-center ${isSidebarCollapsed ? 'justify-center pl-3 pr-3' : 'pl-6 pr-3'} py-2 rounded-xl text-xs font-semibold tracking-wide transition-all cursor-pointer ${
                  activeMenu === 'Warga' && activeSubmenu === 'Data Lansia'
                    ? 'bg-indigo-500/15 text-indigo-400 border-l-2 border-indigo-500' 
                    : 'hover:bg-slate-800/40 text-slate-450 hover:text-white'
                }`}
              >
                <div className="flex items-center gap-2.5">
                  <Users className="w-4 h-4 text-amber-500 shrink-0" />
                  {!isSidebarCollapsed && <span>Pendataan Lansia</span>}
                </div>
              </button>

              <button
                id="sub-data-disabilitas"
                onClick={() => handleNavigateTo('Warga', 'Data Disabillitas')}
                className={`w-full flex items-center ${isSidebarCollapsed ? 'justify-center pl-3 pr-3' : 'pl-6 pr-3'} py-2 rounded-xl text-xs font-semibold tracking-wide transition-all cursor-pointer ${
                  activeMenu === 'Warga' && activeSubmenu === 'Data Disabillitas'
                    ? 'bg-indigo-500/15 text-indigo-400 border-l-2 border-indigo-500' 
                    : 'hover:bg-slate-800/40 text-slate-450 hover:text-white'
                }`}
              >
                <div className="flex items-center gap-2.5">
                  <Users className="w-4 h-4 text-rose-500 shrink-0" />
                  {!isSidebarCollapsed && <span>Data Disabilitas</span>}
                </div>
              </button>
            </div>
          )}

          {/* Mutasi */}
          {(currentUser.peran === 'Admin' || (operatorAllowedMenus.includes('Mutasi') && currentUser.hakAkses.kelolaMutasi)) && (
            <div className="space-y-1">
              {isSidebarCollapsed ? (
                <hr className="border-slate-800/80 my-3.5" />
              ) : (
                <div className="flex items-center gap-3 p-3 text-xs font-bold text-slate-500 uppercase tracking-widest pt-5 font-mono mb-1">
                  <span>Mutasi Kependudukan</span>
                </div>
              )}

              <button
                id="sub-mut-masuk"
                onClick={() => handleNavigateTo('Mutasi', 'Masuk & Pindah')}
                className={`w-full flex items-center ${isSidebarCollapsed ? 'justify-center pl-3 pr-3' : 'pl-6 pr-3'} py-2 rounded-xl text-xs font-semibold tracking-wide transition-all cursor-pointer ${
                  activeMenu === 'Mutasi' && activeSubmenu === 'Masuk & Pindah'
                    ? 'bg-indigo-500/15 text-indigo-400 border-l-2 border-indigo-500' 
                    : 'hover:bg-slate-800/40 text-slate-450 hover:text-white'
                }`}
              >
                <div className="flex items-center gap-2.5">
                  <UserPlus className="w-4 h-4 shrink-0" />
                  {!isSidebarCollapsed && <span>Masuk & Pindah</span>}
                </div>
              </button>

              <button
                id="sub-mut-lahir"
                onClick={() => handleNavigateTo('Mutasi', 'Kelahiran & Kematian')}
                className={`w-full flex items-center ${isSidebarCollapsed ? 'justify-center pl-3 pr-3' : 'pl-6 pr-3'} py-2 rounded-xl text-xs font-semibold tracking-wide transition-all cursor-pointer ${
                  activeMenu === 'Mutasi' && activeSubmenu === 'Kelahiran & Kematian'
                    ? 'bg-indigo-500/15 text-indigo-400 border-l-2 border-indigo-500' 
                    : 'hover:bg-slate-800/40 text-slate-450 hover:text-white'
                }`}
              >
                <div className="flex items-center gap-2.5">
                  <UserPlus className="w-4 h-4 text-emerald-500 shrink-0" />
                  {!isSidebarCollapsed && <span>Lahir & Wafat</span>}
                </div>
              </button>
            </div>
          )}

          {/* General Letters */}
          <div className="space-y-1">
            {isSidebarCollapsed ? (
              <hr className="border-slate-800/80 my-3.5" />
            ) : (
              <div className="flex items-center gap-3 p-3 text-xs font-bold text-slate-500 uppercase tracking-widest pt-5 font-mono mb-1">
                <span>Administrasi</span>
              </div>
            )}

            {/* Surat Pengantar */}
            {(currentUser.peran === 'Admin' || (operatorAllowedMenus.includes('Surat Pengantar') && currentUser.hakAkses.kelolaSurat)) && (
              <button
                id="nav-surat"
                onClick={() => handleNavigateTo('Surat Pengantar')}
                className={`w-full flex items-center ${isSidebarCollapsed ? 'justify-center p-3.5' : 'justify-between p-3'} rounded-xl text-xs font-bold transition-all cursor-pointer ${
                  activeMenu === 'Surat Pengantar' 
                    ? 'bg-indigo-600 text-white shadow-md' 
                    : 'hover:bg-slate-800/60 text-slate-400 hover:text-white'
                }`}
              >
                <div className="flex items-center gap-3">
                  <FileText className="w-4.5 h-4.5 shrink-0" />
                  {!isSidebarCollapsed && <span>Surat Pengantar RT/RW</span>}
                </div>
              </button>
            )}

            {/* Laporan Wilayah */}
            {(currentUser.peran === 'Admin' || operatorAllowedMenus.includes('Laporan')) && (
              <button
                id="nav-laporan"
                onClick={() => handleNavigateTo('Laporan')}
                className={`w-full flex items-center ${isSidebarCollapsed ? 'justify-center p-3.5' : 'justify-between p-3'} rounded-xl text-xs font-bold transition-all cursor-pointer ${
                  activeMenu === 'Laporan' 
                    ? 'bg-indigo-600 text-white shadow-md' 
                    : 'hover:bg-slate-800/60 text-slate-400 hover:text-white'
                }`}
              >
                <div className="flex items-center gap-3">
                  <BarChart3 className="w-4.5 h-4.5 shrink-0" />
                  {!isSidebarCollapsed && <span>Laporan Wilayah</span>}
                </div>
              </button>
            )}

            {/* Access Management */}
            <button
              id="nav-users"
              onClick={() => handleNavigateTo('User')}
              className={`w-full flex items-center ${isSidebarCollapsed ? 'justify-center p-3.5' : 'justify-between p-3'} rounded-xl text-xs font-bold transition-all cursor-pointer ${
                activeMenu === 'User' 
                  ? 'bg-indigo-600 text-white shadow-md' 
                  : 'hover:bg-slate-800/60 text-slate-400 hover:text-white'
              }`}
            >
              <div className="flex items-center gap-3">
                <Settings className="w-4.5 h-4.5 shrink-0" />
                {!isSidebarCollapsed && <span>Manajemen Hak Akses</span>}
              </div>
            </button>
          </div>
        </nav>

        {/* Footer actions */}
        <div className="p-4 border-t border-slate-800 bg-slate-950/20">
          <button
            id="btn-logout"
            onClick={handleLogout}
            className={`w-full py-3 ${isSidebarCollapsed ? 'px-2 justify-center' : 'px-4 justify-center'} bg-rose-500/10 hover:bg-rose-500/20 text-rose-450 rounded-xl font-bold text-xs flex items-center gap-2 transition-colors cursor-pointer border border-rose-500/20`}
            title="Keluar"
          >
            <LogOut className="w-4.5 h-4.5 shrink-0" />
            {!isSidebarCollapsed && <span>Keluar Akun Aman</span>}
          </button>
        </div>
      </aside>

      {/* MOBILE HEADER */}
      <header className="md:hidden bg-slate-900 text-white p-4 flex items-center justify-between relative z-30 shrink-0 border-b border-slate-800">
        <div className="flex items-center gap-2">
          <div className="p-1 px-2.5 bg-indigo-600 rounded-lg text-white font-mono font-black text-xs">
            SIP
          </div>
          <span className="font-extrabold text-xs sm:text-sm tracking-tight">Kependudukan</span>
        </div>
        <div className="flex items-center gap-2 text-[10px] text-indigo-400 bg-indigo-950/40 border border-indigo-900/30 px-2.5 py-1 rounded-full font-semibold">
          <MapPin className="w-3.5 h-3.5 shrink-0" />
          <span>{currentUser.peran === 'Admin' ? 'Kelurahan Mekarjaya' : `RT ${currentUser.rt} / RW ${currentUser.rw}`}</span>
        </div>
      </header>

      {/* MOBILE BOTTOM NAVIGATION BAR */}
      <div className="md:hidden fixed bottom-0 left-0 right-0 bg-slate-900 border-t border-slate-800/80 z-40 px-1 py-2 shadow-[0_-8px_24px_rgba(0,0,0,0.6)] flex items-center justify-around pb-[max(0.5rem,env(safe-area-inset-bottom))]">
        {/* Tab: Dashboard */}
        {(currentUser.peran === 'Admin' || operatorAllowedMenus.includes('Dashboard')) && (
          <button
            onClick={() => handleNavigateTo('Dashboard')}
            className={`flex flex-col items-center justify-center py-1 flex-1 transition-all cursor-pointer ${
              activeMenu === 'Dashboard' ? 'text-indigo-400 font-extrabold scale-105' : 'text-slate-450 hover:text-slate-200'
            }`}
          >
            <LayoutDashboard className="w-5 h-5" />
            <span className="text-[10px] mt-1 tracking-tight font-medium font-sans">Home</span>
          </button>
        )}

        {/* Tab: Warga */}
        {(currentUser.peran === 'Admin' || (operatorAllowedMenus.includes('Warga') && currentUser.hakAkses.tambahEditWarga)) && (
          <button
            onClick={() => handleNavigateTo('Warga', 'Data Warga')}
            className={`flex flex-col items-center justify-center py-1 flex-1 transition-all cursor-pointer ${
              activeMenu === 'Warga' ? 'text-indigo-400 font-extrabold scale-105' : 'text-slate-450 hover:text-slate-200'
            }`}
          >
            <Users className="w-5 h-5 shrink-0" />
            <span className="text-[10px] mt-1 tracking-tight font-medium font-sans">Warga</span>
          </button>
        )}

        {/* Tab: Mutasi */}
        {(currentUser.peran === 'Admin' || (operatorAllowedMenus.includes('Mutasi') && currentUser.hakAkses.kelolaMutasi)) && (
          <button
            onClick={() => handleNavigateTo('Mutasi', 'Masuk & Pindah')}
            className={`flex flex-col items-center justify-center py-1 flex-1 transition-all cursor-pointer ${
              activeMenu === 'Mutasi' ? 'text-indigo-400 font-extrabold scale-105' : 'text-slate-450 hover:text-slate-200'
            }`}
          >
            <UserPlus className="w-5 h-5 shrink-0" />
            <span className="text-[10px] mt-1 tracking-tight font-medium font-sans">Mutasi</span>
          </button>
        )}

        {/* Tab: Laporan */}
        {(currentUser.peran === 'Admin' || operatorAllowedMenus.includes('Laporan')) && (
          <button
            onClick={() => handleNavigateTo('Laporan')}
            className={`flex flex-col items-center justify-center py-1 flex-1 transition-all cursor-pointer ${
              activeMenu === 'Laporan' ? 'text-indigo-400 font-extrabold scale-105' : 'text-slate-450 hover:text-slate-200'
            }`}
          >
            <BarChart3 className="w-5 h-5 shrink-0" />
            <span className="text-[10px] mt-1 tracking-tight font-medium font-sans">Laporan</span>
          </button>
        )}

        {/* Tab: Hak Akses */}
        <button
          onClick={() => handleNavigateTo('User')}
          className={`flex flex-col items-center justify-center py-1 flex-1 transition-all cursor-pointer ${
            activeMenu === 'User' ? 'text-indigo-400 font-extrabold scale-105' : 'text-slate-450 hover:text-slate-200'
          }`}
        >
          <Settings className="w-5 h-5 shrink-0" />
          <span className="text-[10px] mt-1 tracking-tight font-medium font-sans">Akses</span>
        </button>

        {/* Tab: Logout */}
        <button
          onClick={handleLogout}
          className="flex flex-col items-center justify-center py-1 flex-1 text-rose-455 hover:text-rose-400 transition-all cursor-pointer"
        >
          <LogOut className="w-5 h-5 shrink-0" />
          <span className="text-[10px] mt-1 tracking-tight font-medium font-sans">Keluar</span>
        </button>
      </div>

      {/* MAIN VIEW CANVAS */}
      <main className="flex-1 p-4 md:p-8 overflow-y-auto pb-28 md:pb-8">
        
        {/* Subtle path indicator bar to enrich details */}
        <div className="hidden md:flex items-center gap-1.5 text-[10px] font-mono text-slate-400 capitalize mb-4 bg-slate-900 border border-slate-800 self-start w-fit shadow-md py-1.5 px-3 rounded-full">
          <span>SIP-Kependudukan</span>
          <ChevronRight className="w-3 h-3 pt-0.5 text-slate-600" />
          <span className="font-bold text-slate-200">{activeMenu}</span>
          {activeSubmenu && (
            <>
              <ChevronRight className="w-3 h-3 pt-0.5 text-slate-600" />
              <span className="font-bold text-indigo-400">{activeSubmenu}</span>
            </>
          )}
        </div>

        <section id="system-canvas">
          {activeMenu === 'Dashboard' && (
            <DashboardView 
              warga={wargaList} 
              surat={suratList} 
              mutasi={mutasiList} 
              onNavigateTo={handleNavigateTo} 
              currentUser={currentUser}
            />
          )}

          {activeMenu === 'Warga' && (
            <WargaView 
              warga={wargaList} 
              onWargaUpdated={handleWargaUpdated} 
              currentUser={currentUser} 
              activeSubmenu={activeSubmenu} 
              mutasi={mutasiList}
              onMutasiUpdated={handleMutasiUpdated}
              onNavigateTo={handleNavigateTo}
            />
          )}

          {activeMenu === 'Mutasi' && (
            <MutasiView 
              warga={wargaList} 
              mutasi={mutasiList} 
              onMutasiUpdated={handleMutasiUpdated} 
              currentUser={currentUser} 
              activeSubmenu={activeSubmenu} 
              onNavigateTo={handleNavigateTo}
            />
          )}

          {activeMenu === 'Surat Pengantar' && (
            <SuratView 
              warga={wargaList} 
              surat={suratList} 
              onSuratUpdated={handleSuratUpdated} 
              currentUser={currentUser} 
            />
          )}

          {activeMenu === 'Laporan' && (
            <LaporanView 
              warga={wargaList} 
              currentUser={currentUser} 
            />
          )}

          {activeMenu === 'User' && (
            <UserView 
              users={usersList} 
              onUsersUpdated={handleUsersUpdated} 
              currentUser={currentUser} 
              operatorAllowedMenus={operatorAllowedMenus}
              onOperatorAllowedMenusUpdated={handleOperatorAllowedMenusUpdated}
            />
          )}
        </section>
      </main>

    </div>
  );
}
