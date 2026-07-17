import { useState, useCallback } from 'react';
import { useDropzone } from 'react-dropzone';
import { useNavigate } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import toast from 'react-hot-toast';
import { Upload, FileText, Briefcase, MapPin, Building, ArrowRight, Loader } from 'lucide-react';
import api from '../lib/api';

export default function JobAnalyzerPage() {
  const { register, handleSubmit, formState: { errors } } = useForm();
  const [loading, setLoading] = useState(false);
  const [loadingStep, setLoadingStep] = useState(0);
  const [resumeFile, setResumeFile] = useState(null);
  const [selectedResumeId, setSelectedResumeId] = useState('');
  const [resumes, setResumes] = useState([]);
  const navigate = useNavigate();

  const STEPS = [
    { label: 'Uploading your resume...', icon: '📄' },
    { label: 'Parsing job description with AI...', icon: '🔍' },
    { label: 'Starting semantic analysis...', icon: '🧠' },
    { label: 'Almost done! Redirecting to results...', icon: '📊' },
  ];

  useState(() => {
    api.get('/resumes').then(({ data }) => setResumes(data.resumes || [])).catch(() => {});
  });

  const onDrop = useCallback((accepted) => {
    if (accepted[0]) setResumeFile(accepted[0]);
  }, []);

  const { getRootProps, getInputProps, isDragActive } = useDropzone({
    onDrop,
    accept: { 'application/pdf': ['.pdf'], 'application/vnd.openxmlformats-officedocument.wordprocessingml.document': ['.docx'] },
    maxFiles: 1,
  });

  const onSubmit = async (data) => {
    setLoading(true);
    setLoadingStep(0);
    try {
      let resumeId = selectedResumeId;

      if (resumeFile && !selectedResumeId) {
        setLoadingStep(0);
        const formData = new FormData();
        formData.append('resume', resumeFile);
        const uploadRes = await api.post('/resumes/upload', formData, {
          headers: { 'Content-Type': 'multipart/form-data' },
        });
        resumeId = uploadRes.data.resume.id;
        toast.success('Resume uploaded!');
        await new Promise(r => setTimeout(r, 1500));
      }

      if (!resumeId) {
        toast.error('Please upload or select a resume.');
        return;
      }

      setLoadingStep(1);
      const jobRes = await api.post('/jobs', {
        title: data.job_title,
        company: data.company_name,
        location: data.job_location,
        description: data.job_description,
      });
      const jobId = jobRes.data.job.id;
      await new Promise(r => setTimeout(r, 2500));

      setLoadingStep(2);
      const analysisRes = await api.post('/analyses', { resume_id: resumeId, job_id: jobId });
      await new Promise(r => setTimeout(r, 800));

      setLoadingStep(3);
      toast.success('Analysis started! Redirecting to dashboard...');
      await new Promise(r => setTimeout(r, 600));
      navigate(`/skill-gaps?analysisId=${analysisRes.data.analysis.id}`);
    } catch (err) {
      toast.error(err.response?.data?.error || 'Failed to start analysis.');
    } finally {
      setLoading(false);
      setLoadingStep(0);
    }
  };

  return (
    <div className="fade-in">
      <div style={{ marginBottom: 24 }}>
        <h1 style={{ fontSize: 24, fontWeight: 800, color: 'var(--text-primary)', fontFamily: 'Outfit, sans-serif', marginBottom: 6 }}>
          Job Analyzer
        </h1>
        <p style={{ color: 'var(--text-muted)', fontSize: 14 }}>
          Analyze your resume against a job description to identify skill gaps
        </p>
      </div>

      <form onSubmit={handleSubmit(onSubmit)}>
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 20 }}>
          {/* Left: Resume */}
          <div className="glass-card" style={{ padding: 24 }}>
            <h2 style={{ fontSize: 16, fontWeight: 700, color: 'var(--text-primary)', marginBottom: 16, display: 'flex', alignItems: 'center', gap: 8 }}>
              <FileText size={18} color="var(--brand-primary)" /> Your Resume
            </h2>

            {resumes.length > 0 && (
              <div style={{ marginBottom: 16 }}>
                <label className="form-label" style={{ marginBottom: 8, display: 'block' }}>Select existing resume</label>
                <select
                  className="form-input form-select"
                  value={selectedResumeId}
                  onChange={e => { setSelectedResumeId(e.target.value); if (e.target.value) setResumeFile(null); }}
                >
                  <option value="">-- Upload new resume --</option>
                  {resumes.map(r => (
                    <option key={r.id} value={r.id}>
                      {r.original_filename} {r.is_primary ? '(Primary)' : ''} — v{r.version_number}
                    </option>
                  ))}
                </select>
              </div>
            )}

            {!selectedResumeId && (
              <div {...getRootProps()} className={`dropzone ${isDragActive ? 'active' : ''}`}>
                <input {...getInputProps()} id="resume-upload-input" />
                <Upload size={32} color="var(--brand-primary)" style={{ marginBottom: 12 }} />
                <div style={{ fontSize: 15, fontWeight: 600, color: 'var(--text-primary)', marginBottom: 4 }}>
                  {isDragActive ? 'Drop your resume here' : 'Drag & drop your resume'}
                </div>
                <div style={{ fontSize: 13, color: 'var(--text-muted)', marginBottom: 12 }}>PDF or DOCX, max 5MB</div>
                <button type="button" className="btn btn-secondary btn-sm">Browse Files</button>
                {resumeFile && (
                  <div style={{ marginTop: 12, padding: '8px 14px', background: 'var(--green-muted)', borderRadius: 8, border: '1px solid rgba(16,185,129,0.3)' }}>
                    <span style={{ fontSize: 13, color: 'var(--green)' }}>✓ {resumeFile.name}</span>
                  </div>
                )}
              </div>
            )}
          </div>

          {/* Right: Job Description */}
          <div className="glass-card" style={{ padding: 24 }}>
            <h2 style={{ fontSize: 16, fontWeight: 700, color: 'var(--text-primary)', marginBottom: 16, display: 'flex', alignItems: 'center', gap: 8 }}>
              <Briefcase size={18} color="var(--brand-primary)" /> Job Description
            </h2>

            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12, marginBottom: 12 }}>
              <div className="form-group">
                <label className="form-label" htmlFor="job_title">Job Title *</label>
                <input id="job_title" type="text" className="form-input" placeholder="e.g. Frontend Developer"
                  {...register('job_title', { required: 'Job title is required' })} />
                {errors.job_title && <span style={{ color: 'var(--red)', fontSize: 12 }}>{errors.job_title.message}</span>}
              </div>
              <div className="form-group">
                <label className="form-label" htmlFor="company_name">Company Name</label>
                <input id="company_name" type="text" className="form-input" placeholder="e.g. Google"
                  {...register('company_name')} />
              </div>
            </div>

            <div className="form-group" style={{ marginBottom: 12 }}>
              <label className="form-label" htmlFor="job_location">Location</label>
              <input id="job_location" type="text" className="form-input" placeholder="e.g. Remote, New York"
                {...register('job_location')} />
            </div>

            <div className="form-group">
              <label className="form-label" htmlFor="job_description">Job Description *</label>
              <textarea id="job_description" className="form-input form-textarea" rows={10}
                placeholder="Paste the full job description here..."
                style={{ minHeight: 200, resize: 'vertical' }}
                {...register('job_description', { required: 'Job description is required', minLength: { value: 100, message: 'Please paste the full job description (min 100 chars)' } })}
              />
              {errors.job_description && <span style={{ color: 'var(--red)', fontSize: 12 }}>{errors.job_description.message}</span>}
            </div>
          </div>
        </div>

        {/* Submit + Loader */}
        <div style={{ marginTop: 24 }}>
          {loading ? (
            <div style={{
              background: 'linear-gradient(135deg, rgba(99,102,241,0.08), rgba(139,92,246,0.04))',
              border: '1px solid rgba(99,102,241,0.2)', borderRadius: 20, padding: '32px 24px',
            }}>
              {/* Step indicators */}
              <div style={{ display: 'flex', justifyContent: 'center', gap: 0, marginBottom: 28 }}>
                {STEPS.map((s, i) => (
                  <div key={i} style={{ display: 'flex', alignItems: 'center' }}>
                    <div style={{
                      width: 40, height: 40, borderRadius: '50%', display: 'flex', alignItems: 'center', justifyContent: 'center',
                      background: i < loadingStep ? '#10b981' : i === loadingStep ? '#6366f1' : 'rgba(255,255,255,0.06)',
                      border: i === loadingStep ? '2px solid #818cf8' : '2px solid transparent',
                      boxShadow: i === loadingStep ? '0 0 16px rgba(99,102,241,0.5)' : 'none',
                      fontSize: 18, transition: 'all 0.4s ease',
                    }}>
                      {i < loadingStep ? '✓' : s.icon}
                    </div>
                    {i < STEPS.length - 1 && (
                      <div style={{ width: 48, height: 2, background: i < loadingStep ? '#10b981' : 'rgba(255,255,255,0.08)', transition: 'background 0.4s ease', margin: '0 4px' }} />
                    )}
                  </div>
                ))}
              </div>
              {/* Current step label */}
              <div style={{ textAlign: 'center' }}>
                <div style={{ fontSize: 17, fontWeight: 700, color: 'var(--text-primary)', marginBottom: 6, fontFamily: 'Outfit,sans-serif' }}>
                  {STEPS[loadingStep]?.label}
                </div>
                <div style={{ fontSize: 13, color: 'var(--text-muted)' }}>
                  Please wait — AI is processing your data...
                </div>
                {/* Animated dots */}
                <div style={{ display: 'flex', justifyContent: 'center', gap: 5, marginTop: 16 }}>
                  {[0,1,2].map(i => (
                    <div key={i} style={{
                      width: 8, height: 8, borderRadius: '50%', background: '#6366f1',
                      animation: `bounce 1.2s ease ${i * 0.2}s infinite`,
                    }} />
                  ))}
                </div>
              </div>
              <style>{`
                @keyframes bounce { 0%,100%{transform:translateY(0);opacity:0.4} 50%{transform:translateY(-8px);opacity:1} }
              `}</style>
            </div>
          ) : (
            <div style={{ display: 'flex', justifyContent: 'center' }}>
              <button
                id="run-analysis-btn"
                type="submit"
                className="btn btn-primary btn-lg"
                style={{ minWidth: 280, justifyContent: 'center', gap: 10, fontSize: 15, padding: '14px 32px' }}
                disabled={!resumeFile && !selectedResumeId}
              >
                <span>🚀 Run AI ATS Analysis</span>
                <ArrowRight size={16} />
              </button>
            </div>
          )}
        </div>
      </form>
    </div>
  );
}
