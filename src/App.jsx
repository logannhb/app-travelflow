import { useState, useEffect } from 'react';
import {
  BrowserRouter,
  Routes,
  Route,
  Navigate,
  useNavigate,
  useLocation,
  Outlet,
} from 'react-router-dom';
import { supabase } from './lib/supabase';
import { AuthProvider, useAuth } from './lib/auth';
import Trips from './Trips';
import TripView from './TripView';
import EntryPage from './EntryPage';
import {
  Home,
  List,
  FileText,
  Settings,
  Plus,
  Menu,
  X,
  LogIn,
} from 'lucide-react';

// ═══════════════════════════════════════════════════════════════════
// CSS GLOBAL (inchangé)
// ═══════════════════════════════════════════════════════════════════
const CSS = `
*, *::before, *::after { box-sizing: border-box; margin: 0; padding: 0; -webkit-tap-highlight-color: transparent; }
html, body, #root { height: 100%; }
body {
  font-family: -apple-system, "SF Pro Display", "SF Pro Text", BlinkMacSystemFont, "Segoe UI", sans-serif;
  background: #070d1a; color: #f0f2f5; overflow: hidden;
}
::-webkit-scrollbar { width: 4px; }
::-webkit-scrollbar-track { background: transparent; }
::-webkit-scrollbar-thumb { background: rgba(255,255,255,.15); border-radius: 4px; }
input, select, textarea {
  font-family: inherit; background: rgba(255,255,255,.06);
  border: 0.5px solid rgba(255,255,255,.16); border-radius: 10px;
  color: #f0f2f5; font-size: 14px; padding: 10px 13px; width: 100%;
  outline: none; transition: border-color .2s; appearance: none; -webkit-appearance: none;
}
input[type="date"], input[type="time"] { color-scheme: dark; }
input[type="checkbox"] { width: 18px; height: 18px; accent-color: #007aff; cursor: pointer; }
input:focus, select:focus, textarea:focus { border-color: rgba(0,122,255,.6); }
input::placeholder, textarea::placeholder { color: rgba(255,255,255,.28); }
select option { background: #1a2035; }
textarea { resize: none; line-height: 1.65; }
button { cursor: pointer; font-family: inherit; }
a { text-decoration: none; }
.app-shell { display: flex; height: 100vh; overflow: hidden; }
.sidebar {
  width: 260px; flex-shrink: 0; background: rgba(255,255,255,.03);
  border-right: 0.5px solid rgba(255,255,255,.07);
  display: flex; flex-direction: column; overflow-y: auto; padding: 0 0 16px;
}
.sidebar-logo {
  padding: 20px 20px 16px; display: flex; align-items: center; gap: 10px;
  border-bottom: 0.5px solid rgba(255,255,255,.06); margin-bottom: 12px;
}
.sidebar-section { padding: 0 12px; margin-bottom: 8px; }
.sidebar-label {
  font-size: 10px; font-weight: 600; text-transform: uppercase;
  letter-spacing: 1px; color: rgba(255,255,255,.3); padding: 0 8px; margin-bottom: 6px;
}
.sidebar-link {
  display: flex; align-items: center; gap: 10px; padding: 9px 12px; border-radius: 10px;
  color: rgba(255,255,255,.55); font-size: 14px; font-weight: 500;
  transition: all .18s; width: 100%; background: none; border: none; text-align: left;
}
.sidebar-link:hover { background: rgba(255,255,255,.06); color: #f0f2f5; }
.sidebar-link.active { background: rgba(0,122,255,.15); color: #4da3ff; }
.sidebar-footer { margin-top: auto; padding: 12px; border-top: 0.5px solid rgba(255,255,255,.06); }
.main-content { flex: 1; overflow: hidden; display: flex; flex-direction: column; }
.mobile-topbar {
  display: none; align-items: center; justify-content: space-between;
  padding: 12px 16px; background: rgba(7,13,26,.95);
  border-bottom: 0.5px solid rgba(255,255,255,.07); flex-shrink: 0;
}
.mobile-nav {
  display: none; height: 70px; flex-shrink: 0;
  background: rgba(7,13,26,.95); backdrop-filter: blur(20px);
  border-top: 0.5px solid rgba(255,255,255,.08); padding-bottom: 4px;
}
.mobile-nav-inner { display: flex; align-items: center; height: 100%; }
.mobile-nav-btn {
  flex: 1; display: flex; flex-direction: column; align-items: center; justify-content: center;
  gap: 3px; background: none; border: none; color: rgba(255,255,255,.35); font-size: 10px;
  font-weight: 400; letter-spacing: .1px; transition: color .18s; padding-top: 6px; height: 100%;
}
.mobile-nav-btn.active { color: #007aff; font-weight: 600; }
.drawer-overlay { position: fixed; inset: 0; z-index: 200; background: rgba(0,0,0,.7); backdrop-filter: blur(4px); }
.drawer {
  position: fixed; top: 0; left: 0; bottom: 0; width: 280px; z-index: 201;
  background: #0d1528; border-right: 0.5px solid rgba(255,255,255,.1);
  display: flex; flex-direction: column; animation: slideIn .25s ease;
}
@keyframes slideIn { from { transform: translateX(-100%); } to { transform: translateX(0); } }
@media (max-width: 767px) {
  .sidebar { display: none !important; }
  .mobile-topbar { display: flex; }
  .mobile-nav { display: block; }
}
@media (min-width: 768px) {
  .mobile-topbar, .mobile-nav, .drawer-overlay, .drawer { display: none !important; }
}
@keyframes fadeUp { from { opacity:0; transform:translateY(8px); } to { opacity:1; transform:translateY(0); } }
@keyframes fadeIn { from { opacity:0; } to { opacity:1; } }
.fade-up { animation: fadeUp .3s ease both; }
.fade-in { animation: fadeIn .25s ease both; }
.glass {
  background: rgba(255,255,255,.06); backdrop-filter: blur(20px);
  -webkit-backdrop-filter: blur(20px);
  border: 0.5px solid rgba(255,255,255,.09); border-radius: 16px;
}
`;

// ═══════════════════════════════════════════════════════════════════
// SIDEBAR CONTENT — sans email, sans logout, avec bouton Accueil
// ═══════════════════════════════════════════════════════════════════
function SidebarContent({ trips, currentTripId, onClose }) {
  const navigate = useNavigate();
  const location = useLocation();

  function go(path) {
    navigate(path);
    onClose?.();
  }

  return (
    <>
      <div className="sidebar-logo">
        <span style={{ fontSize: 22 }}>✈️</span>
        <div>
          <p style={{ fontWeight: 700, fontSize: 16, color: '#f0f2f5' }}>
            TravelFlow
          </p>
          <p style={{ fontSize: 11, color: 'rgba(255,255,255,.3)' }}>
            Vos voyages
          </p>
        </div>
        {onClose && (
          <button
            onClick={onClose}
            style={{
              marginLeft: 'auto',
              background: 'none',
              border: 'none',
              color: 'rgba(255,255,255,.4)',
              padding: 4,
            }}
          >
            <X size={18} />
          </button>
        )}
      </div>

      <div className="sidebar-section">
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            marginBottom: 6,
          }}
        >
          <span className="sidebar-label">Mes voyages</span>
          <button
            onClick={() => go('/')}
            style={{
              background: 'rgba(0,122,255,.15)',
              border: 'none',
              borderRadius: 8,
              color: '#4da3ff',
              padding: '4px 8px',
              fontSize: 12,
              fontWeight: 600,
              display: 'flex',
              alignItems: 'center',
              gap: 4,
            }}
          >
            <Plus size={12} /> Nouveau
          </button>
        </div>
        {trips.length === 0 ? (
          <p
            style={{
              color: 'rgba(255,255,255,.25)',
              fontSize: 13,
              padding: '8px 12px',
            }}
          >
            Aucun voyage
          </p>
        ) : (
          trips.map((t) => (
            <button
              key={t.id}
              onClick={() => go(`/trip/${t.id}`)}
              className={
                'sidebar-link' + (currentTripId === t.id ? ' active' : '')
              }
            >
              <span style={{ fontSize: 18, flexShrink: 0 }}>{t.emoji}</span>
              <span
                style={{
                  overflow: 'hidden',
                  textOverflow: 'ellipsis',
                  whiteSpace: 'nowrap',
                  flex: 1,
                }}
              >
                {t.name}
              </span>
            </button>
          ))
        )}
      </div>

      {currentTripId && (
        <div className="sidebar-section" style={{ marginTop: 8 }}>
          <p className="sidebar-label">Ce voyage</p>
          {[
            { id: 'dashboard', label: 'Accueil', Icon: Home },
            { id: 'itinerary', label: 'Itinéraire', Icon: List },
            { id: 'docs', label: 'Documents', Icon: FileText },
            { id: 'settings', label: 'Paramètres', Icon: Settings },
          ].map(({ id, label, Icon }) => {
            const active =
              location.hash === `#${id}` ||
              (!location.hash && id === 'dashboard');
            return (
              <button
                key={id}
                onClick={() => {
                  window.location.hash = id;
                  onClose?.();
                }}
                className={'sidebar-link' + (active ? ' active' : '')}
              >
                <Icon size={16} /> {label}
              </button>
            );
          })}
        </div>
      )}

      <div className="sidebar-footer">
        <button
          onClick={() => go('/')}
          className="sidebar-link"
          style={{
            background: 'rgba(255,255,255,.04)',
            justifyContent: 'center',
          }}
        >
          <LogIn size={14} /> Accéder à un voyage
        </button>
      </div>
    </>
  );
}

// ═══════════════════════════════════════════════════════════════════
// LAYOUT PRINCIPAL — protège les pages voyage
// ═══════════════════════════════════════════════════════════════════
function AppLayout() {
  const { session } = useAuth();
  const location = useLocation();
  const [trips, setTrips] = useState([]);
  const [drawer, setDrawer] = useState(false);

  const currentTripId = location.pathname.startsWith('/trip/')
    ? location.pathname.split('/')[2]
    : null;

  const [activeTab, setActiveTab] = useState('dashboard');
  useEffect(() => {
    setActiveTab(location.hash.replace('#', '') || 'dashboard');
  }, [location.hash]);

  useEffect(() => {
    if (!session) return;
    async function load() {
      const uid = session.user.id;
      const { data: owned } = await supabase
        .from('trips')
        .select('id,name,emoji')
        .eq('owner_id', uid)
        .order('created_at', { ascending: false });
      const { data: memberships } = await supabase
        .from('trip_members')
        .select('trip_id')
        .eq('user_id', uid);
      const ids = (memberships || []).map((m) => m.trip_id);
      let shared = [];
      if (ids.length) {
        const { data } = await supabase
          .from('trips')
          .select('id,name,emoji')
          .in('id', ids)
          .order('created_at', { ascending: false });
        shared = data || [];
      }
      setTrips([
        ...(owned || []),
        ...shared.filter((s) => !(owned || []).find((o) => o.id === s.id)),
      ]);
    }
    load();
  }, [session, location.pathname]);

  // Sans session anonyme (cas extrêmement rare : auth anonyme désactivée
  // dans Supabase), on renvoie sur l'entrée pour informer.
  if (!session) return <Navigate to="/" replace />;

  const TABS = [
    { id: 'dashboard', label: 'Accueil', Icon: Home },
    { id: 'itinerary', label: 'Itinéraire', Icon: List },
    { id: 'docs', label: 'Docs', Icon: FileText },
    { id: 'settings', label: 'Voyage', Icon: Settings },
  ];

  return (
    <div className="app-shell">
      <nav className="sidebar">
        <SidebarContent trips={trips} currentTripId={currentTripId} />
      </nav>

      <div className="main-content">
        <div className="mobile-topbar">
          <button
            onClick={() => setDrawer(true)}
            style={{
              background: 'none',
              border: 'none',
              color: 'rgba(255,255,255,.7)',
              padding: 4,
              display: 'flex',
            }}
          >
            <Menu size={22} />
          </button>
          <p style={{ fontWeight: 700, fontSize: 15, color: '#f0f2f5' }}>
            ✈️ TravelFlow
          </p>
          <div style={{ width: 30 }} />
        </div>

        <div style={{ flex: 1, overflow: 'hidden' }}>
          <Outlet />
        </div>

        {currentTripId && (
          <nav className="mobile-nav">
            <div className="mobile-nav-inner">
              {TABS.map(({ id, label, Icon }) => (
                <button
                  key={id}
                  onClick={() => {
                    window.location.hash = id;
                  }}
                  className={
                    'mobile-nav-btn' + (activeTab === id ? ' active' : '')
                  }
                >
                  <Icon size={22} strokeWidth={activeTab === id ? 2.1 : 1.6} />
                  <span>{label}</span>
                </button>
              ))}
            </div>
          </nav>
        )}
      </div>

      {drawer && (
        <>
          <div className="drawer-overlay" onClick={() => setDrawer(false)} />
          <div className="drawer">
            <SidebarContent
              trips={trips}
              currentTripId={currentTripId}
              onClose={() => setDrawer(false)}
            />
          </div>
        </>
      )}
    </div>
  );
}

// ═══════════════════════════════════════════════════════════════════
// ROUTER
//   /             → EntryPage  (page d'entrée code + PIN, pas de sidebar)
//   /trips        → liste des voyages auxquels la session a accès
//   /trip/:id     → détail d'un voyage
// ═══════════════════════════════════════════════════════════════════
export default function App() {
  return (
    <>
      <style>{CSS}</style>
      <BrowserRouter>
        <AuthProvider>
          <Routes>
            <Route path="/" element={<EntryPage />} />
            <Route element={<AppLayout />}>
              <Route path="/trips" element={<Trips />} />
              <Route path="/trip/:id" element={<TripView />} />
            </Route>
            {/* Compat : ancienne URL /auth → maintenant l'accueil */}
            <Route path="/auth" element={<Navigate to="/" replace />} />
          </Routes>
        </AuthProvider>
      </BrowserRouter>
    </>
  );
}
