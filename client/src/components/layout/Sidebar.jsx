import { useState, useEffect } from 'react';
import { NavLink, useNavigate, useLocation } from 'react-router-dom';
import {
  LayoutDashboard, User, FileText, Search, TrendingDown, Map,
  Mic, RefreshCw, History, Settings, LogOut, ChevronLeft,
  ChevronRight, Zap, Menu, X, Cpu, Shield, Sparkles, Brain
} from 'lucide-react';
import useAuthStore from '../../store/authStore';

// Flat list for rendering
const NAV_GROUPS = [
  {
    label: null,
    items: [
      { to: '/dashboard', icon: LayoutDashboard, label: 'Dashboard' },
      { to: '/profile',   icon: User,            label: 'My Profile' },
      { to: '/resume',    icon: FileText,         label: 'My Resume' },
    ],
  },
  {
    label: '01 · Semantic ATS Engine',
    color: '#6366f1',
    items: [
      { to: '/job-analyzer', icon: Brain,         label: 'Job Analyzer' },
      { to: '/skill-gaps',   icon: Cpu,           label: 'ATS Dashboard' },
    ],
  },
  {
    label: '02 · AI Skill Verification',
    color: '#10b981',
    items: [
      { to: '/mock-interviews', icon: Shield,      label: 'Mock Interviews' },
    ],
  },
  {
    label: '03 · AI Career Roadmap',
    color: '#a78bfa',
    items: [
      { to: '/learning-roadmap', icon: Map,       label: 'Learning Roadmap' },
    ],
  },
  {
    label: '04 · AI Intelligence',
    color: '#f43f5e',
    items: [
      { to: '/resume-intelligence', icon: Search, label: 'Resume Intelligence' },
    ],
  },
  {
    label: null,
    items: [
      { to: '/history',  icon: History,           label: 'Analysis History' },
      { to: '/settings', icon: Settings,          label: 'Settings' },
    ],
  },
];

export default function Sidebar({ collapsed, setCollapsed, mobileOpen, setMobileOpen }) {
  const { logout, profile } = useAuthStore();
  const navigate = useNavigate();
  const location = useLocation();

  const handleLogout = async () => {
    await logout();
    navigate('/login');
  };

  return (
    <>
      {/* Mobile backdrop */}
      {mobileOpen && (
        <div
          className="fixed inset-0 bg-black/60 z-[290] md:hidden"
          onClick={() => setMobileOpen(false)}
        />
      )}

      <aside className={`sidebar ${collapsed ? 'collapsed' : ''} ${mobileOpen ? 'mobile-open' : ''}`}>
        {/* Logo */}
        <div style={{
          padding: collapsed ? '20px 0' : '20px 20px',
          borderBottom: '1px solid var(--border-subtle)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: collapsed ? 'center' : 'space-between',
          gap: 12,
          minHeight: 64,
        }}>
          {!collapsed && (
            <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
              <div style={{
                width: 36, height: 36, borderRadius: 10,
                background: 'linear-gradient(135deg, #6366f1, #8b5cf6)',
                display: 'flex', alignItems: 'center', justifyContent: 'center',
                boxShadow: '0 4px 15px rgba(99,102,241,0.4)',
              }}>
                <Zap size={18} color="white" />
              </div>
              <div>
                <div style={{ fontSize: 15, fontWeight: 700, fontFamily: 'Outfit, sans-serif', color: 'var(--text-primary)' }}>SkillBridge</div>
                <div style={{ fontSize: 10, color: 'var(--text-muted)', letterSpacing: '0.1em', textTransform: 'uppercase' }}>AI Career Platform</div>
              </div>
            </div>
          )}
          {collapsed && (
            <div style={{
              width: 36, height: 36, borderRadius: 10,
              background: 'linear-gradient(135deg, #6366f1, #8b5cf6)',
              display: 'flex', alignItems: 'center', justifyContent: 'center',
            }}>
              <Zap size={18} color="white" />
            </div>
          )}
          <button
            onClick={() => setCollapsed(!collapsed)}
            className="btn btn-ghost btn-icon"
            style={{ flexShrink: 0, display: 'none' }}
            title={collapsed ? 'Expand' : 'Collapse'}
            id="sidebar-toggle"
          >
            {collapsed ? <ChevronRight size={16} /> : <ChevronLeft size={16} />}
          </button>
        </div>

        {/* Navigation */}
        <nav style={{ flex: 1, padding: '8px 8px', overflowY: 'auto', overflowX: 'hidden' }}>
          {NAV_GROUPS.map((group, gi) => (
            <div key={gi} style={{ marginBottom: group.label ? 4 : 0 }}>
              {/* Group label */}
              {group.label && !collapsed && (
                <div style={{ padding: '10px 10px 4px', fontSize: 9.5, fontWeight: 800, color: group.color, textTransform: 'uppercase', letterSpacing: '0.1em', opacity: 0.85 }}>
                  {group.label}
                </div>
              )}
              {group.label && collapsed && (
                <div style={{ height: 1, background: 'rgba(255,255,255,0.06)', margin: '8px 8px 4px' }} />
              )}
              {group.items.map(({ to, icon: Icon, label }) => (
                <NavLink
                  key={to}
                  to={to}
                  onClick={() => setMobileOpen(false)}
                  style={({ isActive }) => ({
                    display: 'flex',
                    alignItems: 'center',
                    gap: 12,
                    padding: collapsed ? '10px 0' : '9px 10px',
                    borderRadius: 10,
                    marginBottom: 2,
                    textDecoration: 'none',
                    transition: 'all 200ms',
                    justifyContent: collapsed ? 'center' : 'flex-start',
                    color: isActive ? (group.color || 'var(--brand-primary)') : 'var(--text-secondary)',
                    background: isActive ? `${group.color || '#6366f1'}15` : 'transparent',
                    border: isActive ? `1px solid ${group.color || '#6366f1'}30` : '1px solid transparent',
                    position: 'relative',
                  })}
                >
                  {({ isActive }) => (
                    <>
                      {isActive && (
                        <span style={{
                          position: 'absolute', left: 0, top: '50%',
                          transform: 'translateY(-50%)',
                          width: 3, height: '60%',
                          background: group.color || 'var(--brand-primary)',
                          borderRadius: '0 3px 3px 0',
                        }} />
                      )}
                      <Icon size={17} style={{ flexShrink: 0 }} />
                      {!collapsed && (
                        <span style={{ fontSize: 13, fontWeight: isActive ? 600 : 400, whiteSpace: 'nowrap' }}>
                          {label}
                        </span>
                      )}
                    </>
                  )}
                </NavLink>
              ))}
            </div>
          ))}
        </nav>

        {/* Profile Quick Access */}
        {!collapsed && (
          <div style={{
            padding: '12px 12px',
            borderTop: '1px solid var(--border-subtle)',
            display: 'flex',
            alignItems: 'center',
            gap: 10,
            cursor: 'pointer',
          }}>
            <div style={{
              width: 36, height: 36, borderRadius: '50%',
              background: 'linear-gradient(135deg, #6366f1, #8b5cf6)',
              display: 'flex', alignItems: 'center', justifyContent: 'center',
              fontSize: 14, fontWeight: 700, color: 'white', flexShrink: 0,
            }}>
              {profile?.full_name?.[0]?.toUpperCase() || 'U'}
            </div>
            <div style={{ flex: 1, minWidth: 0 }}>
              <div style={{ fontSize: 13, fontWeight: 600, color: 'var(--text-primary)', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                {profile?.full_name || 'Your Name'}
              </div>
              <div style={{ fontSize: 11, color: 'var(--text-muted)', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                {profile?.target_role || 'Set target role'}
              </div>
            </div>
            <button
              onClick={handleLogout}
              className="btn btn-ghost btn-icon"
              title="Logout"
              style={{ flexShrink: 0 }}
            >
              <LogOut size={15} color="var(--red)" />
            </button>
          </div>
        )}
      </aside>
    </>
  );
}
