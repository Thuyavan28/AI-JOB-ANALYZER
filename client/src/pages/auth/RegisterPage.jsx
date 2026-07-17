import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import toast from 'react-hot-toast';
import { Eye, EyeOff, Zap, ArrowRight, User, Briefcase, GraduationCap } from 'lucide-react';
import { supabase } from '../../lib/supabase';
import api from '../../lib/api';

const EXPERIENCE_LEVELS = [
  { value: 'student', label: '🎓 Student' },
  { value: 'fresher', label: '🌱 Fresher (0–1 yr)' },
  { value: 'junior', label: '💼 Junior (1–2 yrs)' },
  { value: 'mid-level', label: '🚀 Mid-level (3–5 yrs)' },
  { value: 'senior', label: '⭐ Senior (5+ yrs)' },
  { value: 'career-switcher', label: '🔄 Career Switcher' },
];

export default function RegisterPage() {
  const { register, handleSubmit, watch, formState: { errors } } = useForm();
  const [showPass, setShowPass] = useState(false);
  const [loading, setLoading] = useState(false);
  const navigate = useNavigate();
  const password = watch('password');

  const onSubmit = async (data) => {
    setLoading(true);
    try {
      // Step 1: Create Supabase auth user
      const { data: authData, error: authError } = await supabase.auth.signUp({
        email: data.email,
        password: data.password,
        options: {
          data: {
            full_name: data.full_name,
            current_job_role: data.current_job_role,
            target_role: data.target_role,
            experience_level: data.experience_level,
          },
        },
      });

      if (authError) throw authError;

      if (authData.session) {
        toast.success('Account created! Welcome to SkillBridge AI 🎉');
        navigate('/dashboard');
      } else {
        toast.success('Account created! Please check your email for a confirmation link.');
        navigate('/login');
      }
    } catch (err) {
      toast.error(err.message || 'Registration failed. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div style={{
      minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center',
      background: 'var(--bg-base)', padding: 24,
      backgroundImage: 'radial-gradient(ellipse 80% 50% at 50% -20%, rgba(99,102,241,0.15), transparent)',
    }}>
      <div style={{ width: '100%', maxWidth: 480 }}>
        {/* Logo */}
        <div style={{ textAlign: 'center', marginBottom: 28 }}>
          <div style={{
            width: 56, height: 56, borderRadius: 16, margin: '0 auto 16px',
            background: 'linear-gradient(135deg, #6366f1, #8b5cf6)',
            display: 'flex', alignItems: 'center', justifyContent: 'center',
            boxShadow: '0 8px 30px rgba(99,102,241,0.4)',
          }}>
            <Zap size={28} color="white" />
          </div>
          <h1 style={{ fontSize: 28, fontWeight: 800, fontFamily: 'Outfit, sans-serif', color: 'var(--text-primary)', marginBottom: 6 }}>
            Create Account
          </h1>
          <p style={{ color: 'var(--text-muted)', fontSize: 14 }}>Start your career journey with AI</p>
        </div>

        <div className="glass-card" style={{ padding: 32 }}>
          <form onSubmit={handleSubmit(onSubmit)} noValidate>
            {/* Full Name */}
            <div className="form-group" style={{ marginBottom: 16 }}>
              <label className="form-label" htmlFor="full_name">Full Name</label>
              <input id="full_name" type="text" className="form-input" placeholder="John Doe"
                {...register('full_name', { required: 'Full name is required', minLength: { value: 2, message: 'Min 2 characters' } })} />
              {errors.full_name && <span style={{ color: 'var(--red)', fontSize: 12 }}>{errors.full_name.message}</span>}
            </div>

            {/* Email */}
            <div className="form-group" style={{ marginBottom: 16 }}>
              <label className="form-label" htmlFor="reg-email">Email Address</label>
              <input id="reg-email" type="email" className="form-input" placeholder="you@example.com"
                {...register('email', { required: 'Email is required', pattern: { value: /^[^\s@]+@[^\s@]+\.[^\s@]+$/, message: 'Invalid email' } })} />
              {errors.email && <span style={{ color: 'var(--red)', fontSize: 12 }}>{errors.email.message}</span>}
            </div>

            {/* Password */}
            <div className="form-group" style={{ marginBottom: 16 }}>
              <label className="form-label" htmlFor="reg-password">Password</label>
              <div style={{ position: 'relative' }}>
                <input id="reg-password" type={showPass ? 'text' : 'password'} className="form-input"
                  placeholder="Minimum 8 characters" style={{ paddingRight: 44 }}
                  {...register('password', { required: 'Password is required', minLength: { value: 8, message: 'Minimum 8 characters' } })} />
                <button type="button" onClick={() => setShowPass(!showPass)}
                  style={{ position: 'absolute', right: 12, top: '50%', transform: 'translateY(-50%)', background: 'none', border: 'none', cursor: 'pointer', color: 'var(--text-muted)' }}>
                  {showPass ? <EyeOff size={16} /> : <Eye size={16} />}
                </button>
              </div>
              {errors.password && <span style={{ color: 'var(--red)', fontSize: 12 }}>{errors.password.message}</span>}
            </div>

            {/* Current Role */}
            <div className="form-group" style={{ marginBottom: 16 }}>
              <label className="form-label" htmlFor="current_job_role">Current Role</label>
              <input id="current_job_role" type="text" className="form-input" placeholder="e.g. Frontend Developer, Student"
                {...register('current_job_role', { required: 'Current role is required' })} />
              {errors.current_job_role && <span style={{ color: 'var(--red)', fontSize: 12 }}>{errors.current_job_role.message}</span>}
            </div>

            {/* Target Role */}
            <div className="form-group" style={{ marginBottom: 16 }}>
              <label className="form-label" htmlFor="target_role">Target Role</label>
              <input id="target_role" type="text" className="form-input" placeholder="e.g. Full Stack Developer, Data Scientist"
                {...register('target_role', { required: 'Target role is required' })} />
              {errors.target_role && <span style={{ color: 'var(--red)', fontSize: 12 }}>{errors.target_role.message}</span>}
            </div>

            {/* Experience Level */}
            <div className="form-group" style={{ marginBottom: 24 }}>
              <label className="form-label" htmlFor="experience_level">Experience Level</label>
              <select id="experience_level" className="form-input form-select"
                {...register('experience_level', { required: 'Experience level is required' })}>
                <option value="">Select experience level...</option>
                {EXPERIENCE_LEVELS.map(l => (
                  <option key={l.value} value={l.value}>{l.label}</option>
                ))}
              </select>
              {errors.experience_level && <span style={{ color: 'var(--red)', fontSize: 12 }}>{errors.experience_level.message}</span>}
            </div>

            <button
              id="register-btn"
              type="submit"
              className="btn btn-primary btn-lg"
              style={{ width: '100%', justifyContent: 'center' }}
              disabled={loading}
            >
              {loading
                ? <><div className="spinner" style={{ width: 18, height: 18, borderColor: 'rgba(255,255,255,0.3)', borderTopColor: 'white' }} /> Creating account...</>
                : <><span>Create Account</span><ArrowRight size={16} /></>}
            </button>
          </form>
        </div>

        <p style={{ textAlign: 'center', marginTop: 24, fontSize: 14, color: 'var(--text-muted)' }}>
          Already have an account?{' '}
          <Link to="/login" style={{ color: 'var(--brand-primary)', textDecoration: 'none', fontWeight: 600 }}>Sign in</Link>
        </p>
      </div>
    </div>
  );
}
