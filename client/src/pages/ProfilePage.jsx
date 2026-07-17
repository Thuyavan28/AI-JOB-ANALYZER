import { useState, useEffect, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { useDropzone } from 'react-dropzone';
import { useForm } from 'react-hook-form';
import toast from 'react-hot-toast';
import { Upload, FileText, CheckCircle, User, Camera, Save, Plus, Trash2, Edit } from 'lucide-react';
import api from '../lib/api';
import useAuthStore from '../store/authStore';
import { LoadingSkeleton, SkillBadge, EmptyState, Spinner } from '../components/ui/index';

const SKILL_STATUS_CONFIG = {
  'unverified': { label: 'Unverified', type: 'gray' },
  'learning': { label: 'Learning', type: 'blue' },
  'interview-pending': { label: 'Interview Pending', type: 'yellow' },
  'verified': { label: 'Verified ✓', type: 'green' },
  'failed': { label: 'Failed', type: 'red' },
  'expired': { label: 'Expired', type: 'gray' },
};

export default function ProfilePage() {
  const { user, setProfile } = useAuthStore();
  const [profile, setLocalProfile] = useState(null);
  const [skills, setSkills] = useState([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [activeTab, setActiveTab] = useState('personal');
  const { register, handleSubmit, reset, setValue } = useForm();

  useEffect(() => {
    loadProfile();
  }, []);

  const loadProfile = async () => {
    setLoading(true);
    try {
      const [profileRes, skillsRes] = await Promise.all([
        api.get('/profile'),
        api.get('/profile/skills'),
      ]);
      const p = profileRes.data.profile;
      setLocalProfile(p);
      setSkills(skillsRes.data.skills || []);
      reset({
        full_name: p.full_name || '',
        phone: p.phone || '',
        location: p.location || '',
        current_job_role: p.current_job_role || '',
        target_role: p.target_role || '',
        experience_level: p.experience_level || '',
        professional_summary: p.professional_summary || '',
        github_url: p.github_url || '',
        linkedin_url: p.linkedin_url || '',
        portfolio_url: p.portfolio_url || '',
      });
    } catch (err) {
      toast.error('Failed to load profile.');
    } finally {
      setLoading(false);
    }
  };

  const onSubmit = async (data) => {
    setSaving(true);
    try {
      const { data: res } = await api.put('/profile', {
        ...data,
        education: profile?.education || [],
        work_experience: profile?.work_experience || [],
        projects: profile?.projects || [],
        certifications: profile?.certifications || [],
      });
      setLocalProfile(res.profile);
      setProfile(res.profile);
      toast.success('Profile saved!');
    } catch (err) {
      toast.error('Failed to save profile.');
    } finally {
      setSaving(false);
    }
  };

  const onAvatarDrop = useCallback(async (accepted) => {
    if (!accepted[0]) return;
    const formData = new FormData();
    formData.append('avatar', accepted[0]);
    try {
      const { data } = await api.post('/profile/avatar', formData, { headers: { 'Content-Type': 'multipart/form-data' } });
      setLocalProfile(p => ({ ...p, avatar_url: data.avatar_url }));
      toast.success('Avatar updated!');
    } catch {
      toast.error('Failed to upload avatar.');
    }
  }, []);

  const { getRootProps: getAvatarRootProps, getInputProps: getAvatarInputProps } = useDropzone({
    onDrop: onAvatarDrop,
    accept: { 'image/*': ['.jpg', '.jpeg', '.png', '.webp'] },
    maxFiles: 1,
    maxSize: 2 * 1024 * 1024,
  });

  const verifiedSkills = skills.filter(s => s.status === 'verified');
  const learningSkills = skills.filter(s => s.status === 'learning' || s.status === 'interview-pending');

  const tabs = [
    { id: 'personal', label: 'Personal Info' },
    { id: 'skills', label: `Skills (${skills.length})` },
    { id: 'education', label: 'Education' },
    { id: 'experience', label: 'Experience' },
    { id: 'projects', label: 'Projects' },
  ];

  return (
    <div className="fade-in">
      <div style={{ marginBottom: 24 }}>
        <h1 style={{ fontSize: 24, fontWeight: 800, color: 'var(--text-primary)', fontFamily: 'Outfit, sans-serif', marginBottom: 6 }}>My Profile</h1>
        <p style={{ color: 'var(--text-muted)', fontSize: 14 }}>Manage your professional information</p>
      </div>

      {loading ? <LoadingSkeleton height={400} /> : (
        <form onSubmit={handleSubmit(onSubmit)}>
          <div style={{ display: 'grid', gridTemplateColumns: '300px 1fr', gap: 20 }}>
            {/* Left: Avatar + Stats */}
            <div>
              <div className="glass-card" style={{ padding: 24, textAlign: 'center', marginBottom: 16 }}>
                <div
                  {...getAvatarRootProps()}
                  style={{ position: 'relative', width: 100, height: 100, margin: '0 auto 16px', cursor: 'pointer' }}
                >
                  <input {...getAvatarInputProps()} id="avatar-upload" />
                  <div style={{
                    width: 100, height: 100, borderRadius: '50%',
                    background: 'linear-gradient(135deg, #6366f1, #8b5cf6)',
                    display: 'flex', alignItems: 'center', justifyContent: 'center',
                    fontSize: 36, fontWeight: 700, color: 'white', overflow: 'hidden',
                    boxShadow: '0 4px 20px rgba(99,102,241,0.4)',
                  }}>
                    {profile?.avatar_url ? (
                      <img src={profile.avatar_url} alt="avatar" style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                    ) : profile?.full_name?.[0]?.toUpperCase() || 'U'}
                  </div>
                  <div style={{
                    position: 'absolute', bottom: 0, right: 0, width: 28, height: 28, borderRadius: '50%',
                    background: 'var(--brand-primary)', display: 'flex', alignItems: 'center', justifyContent: 'center',
                    border: '2px solid var(--bg-surface)',
                  }}>
                    <Camera size={13} color="white" />
                  </div>
                </div>

                <div style={{ fontSize: 18, fontWeight: 700, color: 'var(--text-primary)', marginBottom: 4 }}>
                  {profile?.full_name || 'Your Name'}
                </div>
                <div style={{ fontSize: 13, color: 'var(--text-muted)', marginBottom: 12 }}>{user?.email}</div>
                <div style={{ fontSize: 12, color: 'var(--text-secondary)', marginBottom: 16 }}>
                  {profile?.current_job_role} → {profile?.target_role}
                </div>

                {/* Profile Completion */}
                <div style={{ marginBottom: 16 }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 6 }}>
                    <span style={{ fontSize: 12, color: 'var(--text-muted)' }}>Profile Completion</span>
                    <span style={{ fontSize: 12, fontWeight: 600, color: 'var(--brand-primary)' }}>{profile?.profile_completion || 0}%</span>
                  </div>
                  <div className="progress-bar-track">
                    <div className="progress-bar-fill" style={{ width: `${profile?.profile_completion || 0}%` }} />
                  </div>
                </div>

                {/* Skill stats */}
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8 }}>
                  <div style={{ padding: 10, background: 'var(--green-muted)', borderRadius: 10, textAlign: 'center' }}>
                    <div style={{ fontSize: 20, fontWeight: 700, color: 'var(--green)' }}>{verifiedSkills.length}</div>
                    <div style={{ fontSize: 11, color: 'var(--text-muted)' }}>Verified</div>
                  </div>
                  <div style={{ padding: 10, background: 'var(--blue-muted)', borderRadius: 10, textAlign: 'center' }}>
                    <div style={{ fontSize: 20, fontWeight: 700, color: 'var(--blue)' }}>{learningSkills.length}</div>
                    <div style={{ fontSize: 11, color: 'var(--text-muted)' }}>Learning</div>
                  </div>
                </div>
              </div>
            </div>

            {/* Right: Form */}
            <div className="glass-card" style={{ padding: 24 }}>
              {/* Tabs */}
              <div style={{ display: 'flex', gap: 4, borderBottom: '1px solid var(--border-subtle)', marginBottom: 24, overflowX: 'auto' }}>
                {tabs.map(tab => (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => setActiveTab(tab.id)}
                    style={{
                      padding: '8px 16px', fontSize: 13, fontWeight: 500, border: 'none', cursor: 'pointer',
                      background: 'none', whiteSpace: 'nowrap',
                      color: activeTab === tab.id ? 'var(--brand-primary)' : 'var(--text-muted)',
                      borderBottom: activeTab === tab.id ? '2px solid var(--brand-primary)' : '2px solid transparent',
                      marginBottom: -1, transition: 'all 200ms',
                    }}
                  >
                    {tab.label}
                  </button>
                ))}
              </div>

              {activeTab === 'personal' && (
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 16 }}>
                  {[
                    { id: 'full_name', label: 'Full Name', required: true, placeholder: 'John Doe', full: true },
                    { id: 'phone', label: 'Phone', placeholder: '+1 555 0000' },
                    { id: 'location', label: 'Location', placeholder: 'City, Country' },
                    { id: 'current_job_role', label: 'Current Role', required: true, placeholder: 'Frontend Developer' },
                    { id: 'target_role', label: 'Target Role', required: true, placeholder: 'Full Stack Developer' },
                    { id: 'github_url', label: 'GitHub URL', placeholder: 'https://github.com/...' },
                    { id: 'linkedin_url', label: 'LinkedIn URL', placeholder: 'https://linkedin.com/in/...' },
                    { id: 'portfolio_url', label: 'Portfolio URL', placeholder: 'https://yoursite.com' },
                  ].map(field => (
                    <div key={field.id} className="form-group" style={{ gridColumn: field.full ? '1 / -1' : 'auto' }}>
                      <label className="form-label" htmlFor={field.id}>{field.label}</label>
                      <input id={field.id} type="text" className="form-input" placeholder={field.placeholder}
                        {...register(field.id, { required: field.required ? `${field.label} is required` : false })} />
                    </div>
                  ))}
                  <div className="form-group" style={{ gridColumn: '1 / -1' }}>
                    <label className="form-label" htmlFor="professional_summary">Professional Summary</label>
                    <textarea id="professional_summary" className="form-input form-textarea" placeholder="Brief professional summary..."
                      {...register('professional_summary')} />
                  </div>
                  <div className="form-group" style={{ gridColumn: '1 / -1' }}>
                    <label className="form-label" htmlFor="experience_level">Experience Level</label>
                    <select id="experience_level" className="form-input form-select" {...register('experience_level')}>
                      <option value="">Select...</option>
                      {['student','fresher','junior','mid-level','senior','career-switcher'].map(l => (
                        <option key={l} value={l}>{l.charAt(0).toUpperCase() + l.slice(1)}</option>
                      ))}
                    </select>
                  </div>
                </div>
              )}

              {activeTab === 'skills' && (
                <div>
                  <div style={{ marginBottom: 20 }}>
                    <h3 style={{ fontSize: 15, fontWeight: 700, color: 'var(--green)', marginBottom: 10 }}>✅ Verified Skills</h3>
                    <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
                      {verifiedSkills.length > 0
                        ? verifiedSkills.map(s => (
                          <div key={s.id} className="badge badge-green">
                            {s.skill_name} ✓
                            {s.verified_at && <span style={{ fontSize: 10, marginLeft: 4, opacity: 0.8 }}>
                              {new Date(s.verified_at).toLocaleDateString()}
                            </span>}
                          </div>
                        ))
                        : <span style={{ color: 'var(--text-muted)', fontSize: 13 }}>No verified skills yet. Complete mock interviews to verify skills.</span>
                      }
                    </div>
                  </div>

                  {[
                    { label: '🔵 Currently Learning', filter: s => s.status === 'learning' || s.status === 'interview-pending', type: 'blue' },
                    { label: '⚪ Resume-Extracted Skills', filter: s => s.source === 'resume-extracted' && s.status === 'unverified', type: 'gray' },
                    { label: '🤖 AI-Inferred Skills', filter: s => s.source === 'ai-inferred', type: 'purple' },
                  ].map(group => {
                    const groupSkills = skills.filter(group.filter);
                    return groupSkills.length > 0 ? (
                      <div key={group.label} style={{ marginBottom: 16 }}>
                        <h3 style={{ fontSize: 14, fontWeight: 600, color: 'var(--text-secondary)', marginBottom: 8 }}>{group.label}</h3>
                        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
                          {groupSkills.map(s => (
                            <SkillBadge key={s.id} skill={`${s.skill_name}`} type={group.type} />
                          ))}
                        </div>
                      </div>
                    ) : null;
                  })}
                </div>
              )}

              {activeTab === 'education' && (
                <div>
                  {(profile?.education || []).length === 0 ? (
                    <EmptyState icon={User} title="No education added" description="Add your educational background." />
                  ) : (profile?.education || []).map((edu, i) => (
                    <div key={i} style={{ padding: 16, background: 'var(--bg-glass)', borderRadius: 12, marginBottom: 10, border: '1px solid var(--border-subtle)' }}>
                      <div style={{ fontWeight: 600, color: 'var(--text-primary)' }}>{edu.institution}</div>
                      <div style={{ fontSize: 13, color: 'var(--text-secondary)' }}>{edu.degree} in {edu.field}</div>
                      <div style={{ fontSize: 12, color: 'var(--text-muted)' }}>{edu.start_year} – {edu.end_year || 'Present'}</div>
                    </div>
                  ))}
                </div>
              )}

              {activeTab === 'experience' && (
                <div>
                  {(profile?.work_experience || []).map((exp, i) => (
                    <div key={i} style={{ padding: 16, background: 'var(--bg-glass)', borderRadius: 12, marginBottom: 10, border: '1px solid var(--border-subtle)' }}>
                      <div style={{ fontWeight: 600, color: 'var(--text-primary)' }}>{exp.role}</div>
                      <div style={{ fontSize: 13, color: 'var(--brand-primary)' }}>{exp.company}</div>
                      <div style={{ fontSize: 12, color: 'var(--text-muted)', marginTop: 4 }}>{exp.description}</div>
                    </div>
                  ))}
                </div>
              )}

              {activeTab === 'projects' && (
                <div>
                  {(profile?.projects || []).map((proj, i) => (
                    <div key={i} style={{ padding: 16, background: 'var(--bg-glass)', borderRadius: 12, marginBottom: 10, border: '1px solid var(--border-subtle)' }}>
                      <div style={{ fontWeight: 600, color: 'var(--text-primary)', marginBottom: 6 }}>{proj.name}</div>
                      <div style={{ fontSize: 13, color: 'var(--text-secondary)', marginBottom: 8 }}>{proj.description}</div>
                      <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                        {(proj.tech_stack || []).map(t => <SkillBadge key={t} skill={t} type="purple" />)}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>

          {/* Save Button */}
          <div style={{ marginTop: 20, display: 'flex', justifyContent: 'flex-end' }}>
            <button type="submit" className="btn btn-primary" disabled={saving} id="save-profile-btn">
              {saving ? <><Spinner size={16} /> Saving...</> : <><Save size={15} /> Save Profile</>}
            </button>
          </div>
        </form>
      )}
    </div>
  );
}
