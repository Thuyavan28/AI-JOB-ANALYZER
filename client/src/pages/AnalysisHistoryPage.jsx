import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { History, ArrowRight, Search } from 'lucide-react';
import api from '../lib/api';
import { LoadingSkeleton, EmptyState, SkillBadge } from '../components/ui/index';

export default function AnalysisHistoryPage() {
  const [analyses, setAnalyses] = useState([]);
  const [loading, setLoading] = useState(true);
  const navigate = useNavigate();

  useEffect(() => {
    api.get('/analyses').then(({ data }) => setAnalyses(data.analyses || [])).catch(() => {}).finally(() => setLoading(false));
  }, []);

  const scoreColor = (s) => s >= 70 ? 'green' : s >= 50 ? 'yellow' : 'red';

  return (
    <div className="fade-in">
      <div style={{ marginBottom: 24 }}>
        <h1 style={{ fontSize: 24, fontWeight: 800, color: 'var(--text-primary)', fontFamily: 'Outfit, sans-serif', marginBottom: 6 }}>
          Analysis History
        </h1>
        <p style={{ color: 'var(--text-muted)', fontSize: 14 }}>All your resume-to-job analyses</p>
      </div>

      {loading ? (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
          {[1,2,3,4].map(i => <LoadingSkeleton key={i} height={90} />)}
        </div>
      ) : analyses.length === 0 ? (
        <EmptyState icon={History} title="No analyses yet"
          description="Run your first analysis to see results here."
          action={<button className="btn btn-primary" onClick={() => navigate('/job-analyzer')}>Run Analysis</button>}
        />
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
          {analyses.map(a => (
            <div
              key={a.id}
              className="glass-card"
              style={{ padding: '16px 20px', cursor: 'pointer', transition: 'all 200ms' }}
              onClick={() => navigate(`/skill-gaps?analysisId=${a.id}`)}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: 16, flexWrap: 'wrap' }}>
                <div style={{
                  width: 52, height: 52, borderRadius: 14, flexShrink: 0,
                  background: `${a.overall_score >= 70 ? 'var(--green-muted)' : a.overall_score >= 50 ? 'var(--yellow-muted)' : 'var(--red-muted)'}`,
                  display: 'flex', alignItems: 'center', justifyContent: 'center',
                  fontSize: 16, fontWeight: 800,
                  color: a.overall_score >= 70 ? 'var(--green)' : a.overall_score >= 50 ? 'var(--yellow)' : 'var(--red)',
                }}>
                  {a.overall_score || '?'}%
                </div>
                <div style={{ flex: 1, minWidth: 0 }}>
                  <div style={{ fontSize: 15, fontWeight: 700, color: 'var(--text-primary)', marginBottom: 4 }}>
                    {a.jobs?.title || 'Unknown Job'} {a.jobs?.company ? `at ${a.jobs.company}` : ''}
                  </div>
                  <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                    <SkillBadge skill={a.score_label || a.status} type={scoreColor(a.overall_score)} />
                    {a.is_role_mismatch && <SkillBadge skill="Role Mismatch" type="red" />}
                    <span style={{ fontSize: 12, color: 'var(--text-muted)' }}>{new Date(a.created_at).toLocaleDateString()}</span>
                  </div>
                </div>
                <ArrowRight size={18} color="var(--text-muted)" style={{ flexShrink: 0 }} />
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
