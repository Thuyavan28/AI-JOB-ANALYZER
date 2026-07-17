import { useState, useRef, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { Bell, Menu, ChevronLeft, ChevronRight, Settings, User, LogOut, CheckCircle, Search } from 'lucide-react';
import useAuthStore from '../../store/authStore';
import api from '../../lib/api';

export default function TopNav({ collapsed, setCollapsed, setMobileOpen }) {
  const { user, profile, logout } = useAuthStore();
  const [profileOpen, setProfileOpen] = useState(false);
  const [notifications, setNotifications] = useState([]);
  const [notifOpen, setNotifOpen] = useState(false);
  const profileRef = useRef(null);
  const notifRef = useRef(null);
  const navigate = useNavigate();

  useEffect(() => {
    const fetchNotifications = async () => {
      try {
        const { data } = await api.get('/notifications');
        setNotifications(data.notifications || []);
      } catch {}
    };
    fetchNotifications();
  }, []);

  // Close popups on outside click
  useEffect(() => {
    const handler = (e) => {
      if (profileRef.current && !profileRef.current.contains(e.target)) setProfileOpen(false);
      if (notifRef.current && !notifRef.current.contains(e.target)) setNotifOpen(false);
    };
    document.addEventListener('mousedown', handler);
    return () => document.removeEventListener('mousedown', handler);
  }, []);

  const unreadCount = notifications.filter(n => !n.is_read).length;
  const completionPct = profile?.profile_completion || 0;
  const verifiedCount = 0; // TODO: from skills store

  const handleLogout = async () => {
    await logout();
    navigate('/login');
  };

  return (
    <header className="top-nav">
      {/* Mobile menu toggle */}
      <button
        className="btn btn-ghost btn-icon md:hidden"
        onClick={() => setMobileOpen(prev => !prev)}
        id="mobile-menu-toggle"
      >
        <Menu size={20} />
      </button>

      {/* Desktop collapse toggle */}
      <button
        className="btn btn-ghost btn-icon hidden-mobile"
        onClick={() => setCollapsed(!collapsed)}
        id="sidebar-collapse-btn"
        style={{ display: 'flex' }}
      >
        {collapsed ? <ChevronRight size={18} /> : <ChevronLeft size={18} />}
      </button>

      {/* Spacer */}
      <div style={{ flex: 1 }} />

      {/* Notifications */}
      <div ref={notifRef} style={{ position: 'relative' }}>
        <button
          className="btn btn-ghost btn-icon"
          onClick={() => setNotifOpen(!notifOpen)}
          id="notifications-btn"
          style={{ position: 'relative' }}
        >
          <Bell size={20} />
          {unreadCount > 0 && (
            <span style={{
              position: 'absolute', top: 4, right: 4,
              width: 8, height: 8, borderRadius: '50%',
              background: 'var(--red)', border: '2px solid var(--bg-surface)',
            }} />
          )}
        </button>

        {notifOpen && (
          <div style={{
            position: 'absolute', top: '100%', right: 0, marginTop: 8,
            width: 340, background: 'var(--bg-elevated)',
            border: '1px solid var(--border-normal)',
            borderRadius: 16, padding: 16, zIndex: 200,
            boxShadow: '0 20px 60px rgba(0,0,0,0.5)',
          }} className="fade-in">
            <div style={{ fontSize: 14, fontWeight: 600, marginBottom: 12, color: 'var(--text-primary)' }}>
              Notifications {unreadCount > 0 && <span className="badge badge-red" style={{ marginLeft: 6 }}>{unreadCount}</span>}
            </div>
            {notifications.length === 0 ? (
              <div style={{ color: 'var(--text-muted)', fontSize: 13, textAlign: 'center', padding: '20px 0' }}>No notifications yet</div>
            ) : (
              notifications.slice(0, 6).map(n => (
                <div key={n.id} style={{
                  padding: '10px 12px', borderRadius: 10,
                  background: n.is_read ? 'transparent' : 'rgba(99,102,241,0.08)',
                  border: '1px solid transparent',
                  marginBottom: 4, cursor: 'pointer',
                }} onClick={() => { navigate(n.action_url || '/dashboard'); setNotifOpen(false); }}>
                  <div style={{ fontSize: 13, fontWeight: 600, color: 'var(--text-primary)', marginBottom: 2 }}>{n.title}</div>
                  <div style={{ fontSize: 12, color: 'var(--text-secondary)' }}>{n.message}</div>
                </div>
              ))
            )}
          </div>
        )}
      </div>

      {/* Profile Popup */}
      <div ref={profileRef} style={{ position: 'relative' }}>
        <button
          className="btn btn-ghost btn-icon"
          onClick={() => setProfileOpen(!profileOpen)}
          id="profile-popup-btn"
          style={{
            width: 40, height: 40, borderRadius: '50%', padding: 0,
            background: 'linear-gradient(135deg, #6366f1, #8b5cf6)',
            fontSize: 15, fontWeight: 700, color: 'white',
          }}
        >
          {profile?.avatar_url ? (
            <img src={profile.avatar_url} alt="avatar" style={{ width: '100%', height: '100%', borderRadius: '50%', objectFit: 'cover' }} />
          ) : (
            profile?.full_name?.[0]?.toUpperCase() || 'U'
          )}
        </button>

        {profileOpen && (
          <div style={{
            position: 'absolute', top: '100%', right: 0, marginTop: 8,
            width: 300, background: 'var(--bg-elevated)',
            border: '1px solid var(--border-normal)',
            borderRadius: 20, padding: 20, zIndex: 200,
            boxShadow: '0 20px 60px rgba(0,0,0,0.5)',
          }} className="fade-in" id="profile-popup">
            {/* Avatar + Name */}
            <div style={{ textAlign: 'center', marginBottom: 16 }}>
              <div style={{
                width: 64, height: 64, borderRadius: '50%', margin: '0 auto 12px',
                background: 'linear-gradient(135deg, #6366f1, #8b5cf6)',
                display: 'flex', alignItems: 'center', justifyContent: 'center',
                fontSize: 24, fontWeight: 700, color: 'white',
                overflow: 'hidden',
                boxShadow: '0 4px 20px rgba(99,102,241,0.4)',
              }}>
                {profile?.avatar_url ? (
                  <img src={profile.avatar_url} alt="avatar" style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                ) : profile?.full_name?.[0]?.toUpperCase() || 'U'}
              </div>
              <div style={{ fontSize: 16, fontWeight: 700, color: 'var(--text-primary)' }}>{profile?.full_name || 'Your Name'}</div>
              <div style={{ fontSize: 13, color: 'var(--text-muted)' }}>{user?.email}</div>
            </div>

            {/* Role badges */}
            <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', justifyContent: 'center', marginBottom: 16 }}>
              {profile?.current_role && <span className="badge badge-gray">{profile.current_role}</span>}
              {profile?.target_role && <span className="badge badge-blue">→ {profile.target_role}</span>}
            </div>

            {/* Stats */}
            <div style={{
              display: 'grid', gridTemplateColumns: '1fr 1fr',
              gap: 8, marginBottom: 16,
              background: 'var(--bg-glass)', borderRadius: 12, padding: 12,
            }}>
              <div style={{ textAlign: 'center' }}>
                <div style={{ fontSize: 20, fontWeight: 700, color: 'var(--green)' }}>{verifiedCount}</div>
                <div style={{ fontSize: 11, color: 'var(--text-muted)' }}>Verified Skills</div>
              </div>
              <div style={{ textAlign: 'center' }}>
                <div style={{ fontSize: 20, fontWeight: 700, color: 'var(--brand-primary)' }}>{completionPct}%</div>
                <div style={{ fontSize: 11, color: 'var(--text-muted)' }}>Profile Complete</div>
              </div>
            </div>

            {/* Progress bar */}
            <div style={{ marginBottom: 16 }}>
              <div style={{ fontSize: 12, color: 'var(--text-muted)', marginBottom: 6 }}>Profile Completion</div>
              <div className="progress-bar-track">
                <div className="progress-bar-fill" style={{ width: `${completionPct}%` }} />
              </div>
            </div>

            {/* Actions */}
            <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
              <button
                className="btn btn-secondary"
                style={{ width: '100%', justifyContent: 'center' }}
                onClick={() => { navigate('/profile'); setProfileOpen(false); }}
                id="view-profile-btn"
              >
                <User size={14} /> View Profile
              </button>
              <button
                className="btn btn-secondary"
                style={{ width: '100%', justifyContent: 'center' }}
                onClick={() => { navigate('/settings'); setProfileOpen(false); }}
                id="settings-btn"
              >
                <Settings size={14} /> Settings
              </button>
              <button
                className="btn btn-danger"
                style={{ width: '100%', justifyContent: 'center' }}
                onClick={handleLogout}
                id="logout-popup-btn"
              >
                <LogOut size={14} /> Logout
              </button>
            </div>
          </div>
        )}
      </div>
    </header>
  );
}
