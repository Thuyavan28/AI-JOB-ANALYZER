import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  RefreshCw, CheckCircle, Lock, AlertCircle, Eye, ArrowRight,
  FileText, Zap, Award, Clock, Download, Star, Layers, BookOpen
} from 'lucide-react';
import toast from 'react-hot-toast';
import api from '../lib/api';

function Spinner({ size = 20 }) {
  return <div style={{ width: size, height: size, border: '2px solid rgba(255,255,255,0.15)', borderTopColor: '#6366f1', borderRadius: '50%', animation: 'spin 1s linear infinite' }} />;
}

export default function ResumeGeneratorPage() {
  const [analyses, setAnalyses]           = useState([]);
  const [resumes, setResumes]             = useState([]);
  const [selectedAnalysis, setSelectedAnalysis] = useState('');
  const [selectedResume, setSelectedResume]     = useState('');
  const [eligibility, setEligibility]     = useState(null);
  const [history, setHistory]             = useState([]);
  const [preview, setPreview]             = useState(null);
  const [loading, setLoading]             = useState(true);
  const [previewLoading, setPreviewLoading] = useState(false);
  const [generating, setGenerating]       = useState(false);
  const navigate = useNavigate();

  useEffect(() => { loadData(); }, []);

  const loadData = async () => {
    setLoading(true);
    try {
      const [aRes, rRes, hRes] = await Promise.all([
        api.get('/analyses'),
        api.get('/resumes'),
        api.get('/resume-regeneration/history').catch(() => ({ data: { history: [] } })),
      ]);
      const completed = (aRes.data.analyses || []).filter(a => a.status === 'completed');
      setAnalyses(completed);
      setResumes(rRes.data.resumes?.filter(r => !r.is_generated) || []);
      setHistory(hRes.data.history || []);

      if (completed.length > 0) {
        setSelectedAnalysis(completed[0].id);
        checkEligibility(completed[0].id);
      }
      const primary = rRes.data.resumes?.find(r => r.is_primary);
      if (primary) setSelectedResume(primary.id);
    } catch { toast.error('Failed to load data.'); }
    finally { setLoading(false); }
  };

  const checkEligibility = async (id) => {
    if (!id) return;
    try {
      const { data } = await api.get(`/resume-regeneration/eligibility/${id}`);
      setEligibility(data);
    } catch { setEligibility(null); }
  };

  const generatePreview = async () => {
    if (!selectedAnalysis || !selectedResume) { toast.error('Select both an analysis and a resume.'); return; }
    setPreviewLoading(true);
    try {
      const { data } = await api.post('/resume-regeneration/preview', { analysis_id: selectedAnalysis, resume_id: selectedResume });
      setPreview(data);
      toast.success('Preview ready! Review the changes before confirming.');
    } catch (e) { toast.error(e.response?.data?.error || 'Failed to generate preview.'); }
    finally { setPreviewLoading(false); }
  };

  const confirmGeneration = async () => {
    if (!preview?.preview_id) return;
    if (!window.confirm('Confirm? This uses your one-time regeneration opportunity.')) return;
    setGenerating(true);
    try {
      await api.post('/resume-regeneration/generate', { preview_id: preview.preview_id });
      toast.success('✅ Resume regenerated! New version saved.');
      setPreview(null); loadData();
    } catch (e) { toast.error(e.response?.data?.error || 'Generation failed.'); }
    finally { setGenerating(false); }
  };

  if (loading) return (
    <div style={{ textAlign: 'center', padding: '80px 20px' }}>
      <div style={{ width: 48, height: 48, border: '3px solid rgba(99,102,241,0.2)', borderTopColor: '#6366f1', borderRadius: '50%', animation: 'spin 1s linear infinite', margin: '0 auto 16px' }} />
      <div style={{ color: 'var(--text-muted)', fontSize: 14 }}>Loading resume generator...</div>
    </div>
  );

  return (
    <div className="fade-in" style={{ maxWidth: 1000, margin: '0 auto' }}>

      {/* ── Header ── */}
      <div style={{ marginBottom: 28 }}>
        <h1 style={{ fontSize: 26, fontWeight: 900, color: 'var(--text-primary)', fontFamily: 'Outfit,sans-serif', marginBottom: 6 }}>
          📄 Resume Generator
        </h1>
        <p style={{ color: 'var(--text-muted)', fontSize: 13 }}>
          AI-powered resume upgrade — tailored to the job description using your analysis results
        </p>
      </div>

      {/* ── How It Works ── */}
      <div style={{ background: 'linear-gradient(135deg, rgba(99,102,241,0.08), rgba(139,92,246,0.04))', border: '1px solid rgba(99,102,241,0.2)', borderRadius: 18, padding: '20px 24px', marginBottom: 24 }}>
        <div style={{ fontSize: 14, fontWeight: 700, color: '#818cf8', marginBottom: 14 }}>How Resume Generator Works</div>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 16 }}>
          {[
            { step: '1', icon: '🎯', label: 'Run Analysis', desc: 'Analyze resume vs job description' },
            { step: '2', icon: '📚', label: 'Learn Skills', desc: 'Complete learning plans from roadmap' },
            { step: '3', icon: '🎤', label: 'Pass Interview', desc: 'Verify skills via mock interviews' },
            { step: '4', icon: '📄', label: 'Generate Resume', desc: 'AI upgrades your resume with verified skills' },
          ].map((s, i) => (
            <div key={i} style={{ textAlign: 'center' }}>
              <div style={{ width: 36, height: 36, borderRadius: '50%', background: 'rgba(99,102,241,0.2)', border: '1px solid rgba(99,102,241,0.3)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 14, fontWeight: 800, color: '#818cf8', margin: '0 auto 8px' }}>{s.step}</div>
              <div style={{ fontSize: 20, marginBottom: 4 }}>{s.icon}</div>
              <div style={{ fontSize: 12, fontWeight: 700, color: 'var(--text-primary)', marginBottom: 2 }}>{s.label}</div>
              <div style={{ fontSize: 10, color: 'var(--text-muted)', lineHeight: 1.4 }}>{s.desc}</div>
            </div>
          ))}
        </div>
      </div>

      {analyses.length === 0 ? (
        /* No analyses yet */
        <div style={{ textAlign: 'center', padding: '60px 20px', background: 'rgba(255,255,255,0.02)', border: '1px solid rgba(255,255,255,0.07)', borderRadius: 20 }}>
          <FileText size={52} color="rgba(99,102,241,0.35)" style={{ marginBottom: 20 }} />
          <div style={{ fontSize: 20, fontWeight: 800, color: 'var(--text-primary)', marginBottom: 8 }}>No Completed Analyses</div>
          <div style={{ color: 'var(--text-muted)', fontSize: 14, marginBottom: 24, maxWidth: 420, margin: '0 auto 24px' }}>
            You need to complete a job analysis first. Upload your resume and paste a job description in the Job Analyzer.
          </div>
          <button className="btn btn-primary btn-lg" onClick={() => navigate('/job-analyzer')}>
            🚀 Go to Job Analyzer
          </button>
        </div>
      ) : (
        <>
          {/* ── Setup Card ── */}
          <div style={{ background: 'rgba(255,255,255,0.025)', border: '1px solid rgba(255,255,255,0.08)', borderRadius: 18, padding: 24, marginBottom: 20 }}>
            <div style={{ fontSize: 15, fontWeight: 700, color: 'var(--text-primary)', marginBottom: 18 }}>⚙️ Setup</div>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 16, marginBottom: 20 }}>
              <div>
                <label style={{ fontSize: 12, fontWeight: 600, color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.07em', display: 'block', marginBottom: 8 }}>Select Job Analysis</label>
                <select className="form-input form-select" value={selectedAnalysis}
                  onChange={e => { setSelectedAnalysis(e.target.value); checkEligibility(e.target.value); }}>
                  <option value="">Select an analysis...</option>
                  {analyses.map(a => (
                    <option key={a.id} value={a.id}>{a.jobs?.title || 'Untitled'} — {a.jobs?.company || ''} ({a.overall_score || 0}% match)</option>
                  ))}
                </select>
              </div>
              <div>
                <label style={{ fontSize: 12, fontWeight: 600, color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.07em', display: 'block', marginBottom: 8 }}>Select Your Resume</label>
                <select className="form-input form-select" value={selectedResume} onChange={e => setSelectedResume(e.target.value)}>
                  <option value="">Select a resume...</option>
                  {resumes.map(r => (
                    <option key={r.id} value={r.id}>{r.original_filename} {r.is_primary ? '(Primary)' : ''}</option>
                  ))}
                </select>
              </div>
            </div>

            {/* Eligibility Status */}
            {eligibility && (
              <div style={{
                padding: '16px 18px', borderRadius: 14, marginBottom: 16,
                background: eligibility.is_eligible ? 'rgba(16,185,129,0.08)' : 'rgba(245,158,11,0.06)',
                border: `1px solid ${eligibility.is_eligible ? 'rgba(16,185,129,0.25)' : 'rgba(245,158,11,0.2)'}`,
              }}>
                <div style={{ display: 'flex', gap: 12, alignItems: 'flex-start' }}>
                  {eligibility.is_eligible
                    ? <CheckCircle size={20} color="#10b981" style={{ flexShrink: 0, marginTop: 1 }} />
                    : <Lock size={20} color="#f59e0b" style={{ flexShrink: 0, marginTop: 1 }} />}
                  <div style={{ flex: 1 }}>
                    <div style={{ fontSize: 14, fontWeight: 700, color: eligibility.is_eligible ? '#10b981' : '#f59e0b', marginBottom: 4 }}>
                      {eligibility.is_eligible ? '✅ Eligible for Resume Regeneration!' : '🔒 Not Eligible Yet'}
                    </div>
                    <div style={{ fontSize: 13, color: 'var(--text-secondary)', marginBottom: eligibility.verified_skills?.length > 0 ? 10 : 0 }}>
                      {eligibility.eligibility_reason}
                    </div>
                    {eligibility.verified_skills?.length > 0 && (
                      <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', marginTop: 8 }}>
                        <span style={{ fontSize: 11, color: 'var(--text-muted)' }}>Verified skills:</span>
                        {eligibility.verified_skills.map(s => (
                          <span key={s} style={{ fontSize: 11, padding: '2px 8px', borderRadius: 99, background: 'rgba(16,185,129,0.15)', color: '#10b981', border: '1px solid rgba(16,185,129,0.3)' }}>{s}</span>
                        ))}
                      </div>
                    )}
                    {eligibility.opportunity_used && (
                      <div style={{ marginTop: 8, fontSize: 12, color: '#f59e0b' }}>⚠️ Regeneration opportunity already used for this analysis.</div>
                    )}
                  </div>
                </div>
              </div>
            )}

            {/* Not eligible CTA */}
            {eligibility && !eligibility.is_eligible && (
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
                <button onClick={() => navigate('/learning-roadmap')} style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 8, padding: '12px 20px', borderRadius: 12, background: 'rgba(139,92,246,0.12)', border: '1px solid rgba(139,92,246,0.25)', color: '#a78bfa', fontSize: 13, fontWeight: 600, cursor: 'pointer' }}>
                  <BookOpen size={15} /> Complete Learning Roadmap
                </button>
                <button onClick={() => navigate('/mock-interviews')} style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 8, padding: '12px 20px', borderRadius: 12, background: 'rgba(99,102,241,0.12)', border: '1px solid rgba(99,102,241,0.25)', color: '#818cf8', fontSize: 13, fontWeight: 600, cursor: 'pointer' }}>
                  <Zap size={15} /> Practice Mock Interviews
                </button>
              </div>
            )}

            {/* Generate button */}
            {eligibility?.is_eligible && !eligibility?.opportunity_used && (
              <button
                className="btn btn-primary"
                onClick={generatePreview}
                disabled={previewLoading || !selectedResume}
                style={{ display: 'flex', alignItems: 'center', gap: 8, padding: '12px 24px', fontSize: 14 }}
                id="generate-preview-btn"
              >
                {previewLoading ? <><Spinner size={16} /> Generating Preview...</> : <><Eye size={15} /> Generate Resume Preview</>}
              </button>
            )}
          </div>

          {/* ── Preview ── */}
          {preview && (
            <div style={{ background: 'rgba(255,255,255,0.025)', border: '1px solid rgba(16,185,129,0.2)', borderRadius: 18, padding: 24, marginBottom: 20 }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
                <div style={{ fontSize: 15, fontWeight: 700, color: 'var(--text-primary)' }}>📋 Resume Preview</div>
                <div style={{ display: 'flex', gap: 10 }}>
                  <button className="btn btn-secondary btn-sm" onClick={() => setPreview(null)}>Cancel</button>
                  <button
                    className="btn btn-primary btn-sm"
                    style={{ background: 'linear-gradient(135deg, #10b981, #059669)' }}
                    onClick={confirmGeneration}
                    disabled={generating}
                    id="confirm-regeneration-btn"
                  >
                    {generating ? <Spinner size={14} /> : <><CheckCircle size={14} /> Confirm & Generate</>}
                  </button>
                </div>
              </div>

              <p style={{ fontSize: 13, color: 'var(--text-secondary)', marginBottom: 16, lineHeight: 1.6 }}>{preview.improvements_summary}</p>

              {preview.diff && (
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 16 }}>
                  <div style={{ padding: '14px 16px', background: 'rgba(16,185,129,0.06)', borderRadius: 12, border: '1px solid rgba(16,185,129,0.15)' }}>
                    <div style={{ fontSize: 12, fontWeight: 700, color: '#10b981', marginBottom: 10 }}>✅ Skills Being Added</div>
                    <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
                      {(preview.diff.added_skills || []).map(s => (
                        <span key={s} style={{ fontSize: 11, padding: '3px 10px', borderRadius: 99, background: 'rgba(16,185,129,0.12)', color: '#10b981', border: '1px solid rgba(16,185,129,0.25)' }}>{s}</span>
                      ))}
                      {(!preview.diff.added_skills?.length) && <span style={{ fontSize: 12, color: 'var(--text-muted)' }}>None</span>}
                    </div>
                  </div>
                  <div style={{ padding: '14px 16px', background: 'rgba(99,102,241,0.06)', borderRadius: 12, border: '1px solid rgba(99,102,241,0.15)' }}>
                    <div style={{ fontSize: 12, fontWeight: 700, color: '#818cf8', marginBottom: 10 }}>🔑 Keywords Being Added</div>
                    <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
                      {(preview.diff.added_keywords || []).map(k => (
                        <span key={k} style={{ fontSize: 11, padding: '3px 10px', borderRadius: 99, background: 'rgba(99,102,241,0.12)', color: '#818cf8', border: '1px solid rgba(99,102,241,0.25)' }}>{k}</span>
                      ))}
                      {(!preview.diff.added_keywords?.length) && <span style={{ fontSize: 12, color: 'var(--text-muted)' }}>None</span>}
                    </div>
                  </div>
                </div>
              )}

              {preview.diff?.placeholders?.length > 0 && (
                <div style={{ marginTop: 14, padding: '12px 14px', background: 'rgba(245,158,11,0.07)', borderRadius: 10, border: '1px solid rgba(245,158,11,0.2)' }}>
                  <div style={{ fontSize: 12, fontWeight: 700, color: '#f59e0b', marginBottom: 6 }}>⚠️ Items needing your review:</div>
                  <ul style={{ paddingLeft: 16, margin: 0 }}>
                    {preview.diff.placeholders.map((p, i) => <li key={i} style={{ fontSize: 12, color: 'var(--text-secondary)', marginBottom: 3 }}>{p}</li>)}
                  </ul>
                </div>
              )}
            </div>
          )}

          {/* ── Generation History ── */}
          {history.length > 0 && (
            <div style={{ background: 'rgba(255,255,255,0.025)', border: '1px solid rgba(255,255,255,0.07)', borderRadius: 18, padding: 24 }}>
              <div style={{ fontSize: 15, fontWeight: 700, color: 'var(--text-primary)', marginBottom: 16 }}>📜 Generation History</div>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                {history.map(h => (
                  <div key={h.id} style={{ padding: '13px 16px', background: 'rgba(255,255,255,0.02)', borderRadius: 12, border: '1px solid rgba(255,255,255,0.07)', display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 10 }}>
                    <div>
                      <div style={{ fontSize: 13, fontWeight: 600, color: 'var(--text-primary)' }}>{h.analyses?.jobs?.title || 'Analysis'}</div>
                      <div style={{ fontSize: 11, color: 'var(--text-muted)' }}>{new Date(h.created_at).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })} · v{h.version_number}</div>
                      {h.newly_added_skills?.length > 0 && (
                        <div style={{ marginTop: 6, display: 'flex', gap: 5, flexWrap: 'wrap' }}>
                          {h.newly_added_skills.map(s => <span key={s} style={{ fontSize: 10, padding: '2px 7px', borderRadius: 99, background: 'rgba(16,185,129,0.12)', color: '#10b981', border: '1px solid rgba(16,185,129,0.2)' }}>{s}</span>)}
                        </div>
                      )}
                    </div>
                    <span style={{ fontSize: 11, padding: '4px 12px', borderRadius: 99, fontWeight: 700, background: h.status === 'generated' ? 'rgba(16,185,129,0.15)' : 'rgba(245,158,11,0.12)', color: h.status === 'generated' ? '#10b981' : '#f59e0b', border: `1px solid ${h.status === 'generated' ? 'rgba(16,185,129,0.3)' : 'rgba(245,158,11,0.25)'}` }}>
                      {h.status}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </>
      )}
    </div>
  );
}
