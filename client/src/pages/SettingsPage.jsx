import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import toast from 'react-hot-toast';
import { Eye, EyeOff, Settings, Lock, Trash2 } from 'lucide-react';
import useAuthStore from '../store/authStore';
import { supabase } from '../lib/supabase';
import { Spinner } from '../components/ui/index';

export default function SettingsPage() {
  const { user, logout } = useAuthStore();
  const [showPass, setShowPass] = useState(false);
  const [saving, setSaving] = useState(false);
  const { register, handleSubmit, watch, reset, formState: { errors } } = useForm();
  const navigate = useNavigate();

  const onChangePassword = async (data) => {
    setSaving(true);
    try {
      const { error } = await supabase.auth.updateUser({ password: data.new_password });
      if (error) throw error;
      toast.success('Password updated!');
      reset();
    } catch (err) {
      toast.error(err.message || 'Failed to update password.');
    } finally { setSaving(false); }
  };

  const onDeleteAccount = async () => {
    const confirmed = window.prompt('Type "DELETE" to confirm account deletion:');
    if (confirmed !== 'DELETE') return;
    toast.error('Account deletion requires backend admin action. Contact support.');
  };

  return (
    <div className="fade-in">
      <div style={{ marginBottom: 24 }}>
        <h1 style={{ fontSize: 24, fontWeight: 800, color: 'var(--text-primary)', fontFamily: 'Outfit, sans-serif', marginBottom: 6 }}>Settings</h1>
        <p style={{ color: 'var(--text-muted)', fontSize: 14 }}>Manage your account preferences</p>
      </div>

      <div style={{ maxWidth: 560 }}>
        {/* Account Info */}
        <div className="glass-card" style={{ padding: 24, marginBottom: 16 }}>
          <h2 style={{ fontSize: 16, fontWeight: 700, color: 'var(--text-primary)', marginBottom: 16, display: 'flex', alignItems: 'center', gap: 8 }}>
            <Settings size={18} color="var(--brand-primary)" /> Account Information
          </h2>
          <div style={{ display: 'grid', gridTemplateColumns: 'auto 1fr', gap: '8px 16px' }}>
            <span style={{ fontSize: 13, color: 'var(--text-muted)' }}>Email</span>
            <span style={{ fontSize: 13, color: 'var(--text-primary)' }}>{user?.email}</span>
            <span style={{ fontSize: 13, color: 'var(--text-muted)' }}>User ID</span>
            <span style={{ fontSize: 11, color: 'var(--text-muted)', fontFamily: 'monospace' }}>{user?.id}</span>
            <span style={{ fontSize: 13, color: 'var(--text-muted)' }}>Joined</span>
            <span style={{ fontSize: 13, color: 'var(--text-primary)' }}>{user?.created_at ? new Date(user.created_at).toLocaleDateString() : 'N/A'}</span>
          </div>
        </div>

        {/* Change Password */}
        <div className="glass-card" style={{ padding: 24, marginBottom: 16 }}>
          <h2 style={{ fontSize: 16, fontWeight: 700, color: 'var(--text-primary)', marginBottom: 16, display: 'flex', alignItems: 'center', gap: 8 }}>
            <Lock size={18} color="var(--brand-primary)" /> Change Password
          </h2>
          <form onSubmit={handleSubmit(onChangePassword)}>
            <div className="form-group" style={{ marginBottom: 14 }}>
              <label className="form-label" htmlFor="new_password">New Password</label>
              <div style={{ position: 'relative' }}>
                <input id="new_password" type={showPass ? 'text' : 'password'} className="form-input"
                  placeholder="Minimum 8 characters" style={{ paddingRight: 44 }}
                  {...register('new_password', { required: 'Required', minLength: { value: 8, message: 'Min 8 chars' } })} />
                <button type="button" onClick={() => setShowPass(!showPass)}
                  style={{ position: 'absolute', right: 12, top: '50%', transform: 'translateY(-50%)', background: 'none', border: 'none', cursor: 'pointer' }}>
                  {showPass ? <EyeOff size={16} color="var(--text-muted)" /> : <Eye size={16} color="var(--text-muted)" />}
                </button>
              </div>
              {errors.new_password && <span style={{ color: 'var(--red)', fontSize: 12 }}>{errors.new_password.message}</span>}
            </div>
            <div className="form-group" style={{ marginBottom: 16 }}>
              <label className="form-label" htmlFor="confirm_password">Confirm Password</label>
              <input id="confirm_password" type="password" className="form-input" placeholder="Repeat new password"
                {...register('confirm_password', { required: 'Required', validate: v => v === watch('new_password') || 'Passwords do not match' })} />
              {errors.confirm_password && <span style={{ color: 'var(--red)', fontSize: 12 }}>{errors.confirm_password.message}</span>}
            </div>
            <button type="submit" className="btn btn-primary btn-sm" disabled={saving}>
              {saving ? <Spinner size={14} /> : 'Update Password'}
            </button>
          </form>
        </div>

        {/* Danger Zone */}
        <div className="glass-card" style={{ padding: 24, borderColor: 'rgba(239,68,68,0.3)' }}>
          <h2 style={{ fontSize: 16, fontWeight: 700, color: 'var(--red)', marginBottom: 16, display: 'flex', alignItems: 'center', gap: 8 }}>
            <Trash2 size={18} /> Danger Zone
          </h2>
          <p style={{ fontSize: 13, color: 'var(--text-muted)', marginBottom: 12 }}>
            Deleting your account is permanent and cannot be undone. All your data will be removed.
          </p>
          <button className="btn btn-danger btn-sm" onClick={onDeleteAccount} id="delete-account-btn">
            Delete Account
          </button>
        </div>
      </div>
    </div>
  );
}
