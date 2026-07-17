import { useState, useEffect, useCallback } from 'react';
import { useDropzone } from 'react-dropzone';
import toast from 'react-hot-toast';
import { Upload, FileText, Star, Trash2, Eye, Clock, CheckCircle } from 'lucide-react';
import api from '../lib/api';
import { LoadingSkeleton, EmptyState, SkillBadge, Spinner } from '../components/ui/index';

export default function ResumePage() {
  const [resumes, setResumes] = useState([]);
  const [loading, setLoading] = useState(true);
  const [uploading, setUploading] = useState(false);
  const [selectedResume, setSelectedResume] = useState(null);

  useEffect(() => { loadResumes(); }, []);

  const loadResumes = async () => {
    setLoading(true);
    try {
      const { data } = await api.get('/resumes');
      setResumes(data.resumes || []);
    } catch { toast.error('Failed to load resumes.'); }
    finally { setLoading(false); }
  };

  const onDrop = useCallback(async (accepted) => {
    if (!accepted[0]) return;
    setUploading(true);
    const formData = new FormData();
    formData.append('resume', accepted[0]);
    try {
      await api.post('/resumes/upload', formData, { headers: { 'Content-Type': 'multipart/form-data' } });
      toast.success('Resume uploaded! AI is extracting data...');
      setTimeout(loadResumes, 3000);
    } catch (err) {
      toast.error(err.response?.data?.error || 'Upload failed.');
    } finally { setUploading(false); }
  }, []);

  const { getRootProps, getInputProps, isDragActive } = useDropzone({
    onDrop,
    accept: { 'application/pdf': ['.pdf'], 'application/vnd.openxmlformats-officedocument.wordprocessingml.document': ['.docx'] },
    maxFiles: 1,
  });

  const setPrimary = async (id) => {
    try {
      await api.post(`/resumes/${id}/set-primary`);
      toast.success('Set as primary resume!');
      loadResumes();
    } catch { toast.error('Failed.'); }
  };

  const deleteResume = async (id) => {
    if (!window.confirm('Delete this resume?')) return;
    try {
      await api.delete(`/resumes/${id}`);
      toast.success('Resume deleted.');
      loadResumes();
    } catch (err) { toast.error(err.response?.data?.error || 'Cannot delete.'); }
  };

  const viewDetails = async (id) => {
    try {
      const { data } = await api.get(`/resumes/${id}`);
      setSelectedResume(data.resume);
    } catch { toast.error('Failed to load resume details.'); }
  };

  const statusConfig = {
    pending: { label: 'Pending', color: 'var(--text-muted)' },
    processing: { label: '⏳ Processing...', color: 'var(--yellow)' },
    completed: { label: '✓ Extracted', color: 'var(--green)' },
    failed: { label: '✗ Failed', color: 'var(--red)' },
  };

  return (
    <div className="fade-in">
      <div style={{ marginBottom: 24 }}>
        <h1 style={{ fontSize: 24, fontWeight: 800, color: 'var(--text-primary)', fontFamily: 'Outfit, sans-serif', marginBottom: 6 }}>My Resume</h1>
        <p style={{ color: 'var(--text-muted)', fontSize: 14 }}>Upload and manage your resumes</p>
      </div>

      {/* Upload Zone */}
      <div className="glass-card" style={{ padding: 24, marginBottom: 24 }}>
        <h2 style={{ fontSize: 16, fontWeight: 700, color: 'var(--text-primary)', marginBottom: 16 }}>Upload New Resume</h2>
        <div {...getRootProps()} className={`dropzone ${isDragActive ? 'active' : ''}`}>
          <input {...getInputProps()} id="resume-dropzone-input" />
          {uploading ? (
            <><Spinner size={32} /><div style={{ marginTop: 12, color: 'var(--text-secondary)' }}>Uploading...</div></>
          ) : (
            <>
              <Upload size={36} color="var(--brand-primary)" style={{ marginBottom: 12 }} />
              <div style={{ fontSize: 16, fontWeight: 600, color: 'var(--text-primary)', marginBottom: 4 }}>
                {isDragActive ? 'Drop here!' : 'Drag & drop your resume'}
              </div>
              <div style={{ fontSize: 13, color: 'var(--text-muted)', marginBottom: 12 }}>PDF or DOCX • Max 5MB</div>
              <button type="button" className="btn btn-secondary btn-sm">Browse Files</button>
            </>
          )}
        </div>
      </div>

      {/* Resume List + Detail */}
      <div style={{ display: 'grid', gridTemplateColumns: selectedResume ? '1fr 1fr' : '1fr', gap: 20 }}>
        {/* List */}
        <div>
          {loading ? (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
              {[1,2,3].map(i => <LoadingSkeleton key={i} height={80} />)}
            </div>
          ) : resumes.length === 0 ? (
            <EmptyState icon={FileText} title="No resumes yet" description="Upload your first resume to get started." />
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
              {resumes.map(r => {
                const status = statusConfig[r.extraction_status] || statusConfig.pending;
                return (
                  <div key={r.id} className="glass-card" style={{
                    padding: '16px 18px', display: 'flex', alignItems: 'center', gap: 14,
                    border: r.is_primary ? '1px solid rgba(99,102,241,0.4)' : '1px solid var(--border-subtle)',
                  }}>
                    <div style={{
                      width: 44, height: 44, borderRadius: 12, flexShrink: 0,
                      background: r.file_type === 'pdf' ? 'rgba(239,68,68,0.12)' : 'rgba(59,130,246,0.12)',
                      display: 'flex', alignItems: 'center', justifyContent: 'center',
                    }}>
                      <FileText size={20} color={r.file_type === 'pdf' ? 'var(--red)' : 'var(--blue)'} />
                    </div>

                    <div style={{ flex: 1, minWidth: 0 }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 4 }}>
                        <span style={{ fontSize: 14, fontWeight: 600, color: 'var(--text-primary)', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                          {r.original_filename}
                        </span>
                        {r.is_primary && <span className="badge badge-purple" style={{ fontSize: 10 }}>Primary</span>}
                        {r.is_generated && <span className="badge badge-blue" style={{ fontSize: 10 }}>AI Generated</span>}
                      </div>
                      <div style={{ display: 'flex', gap: 12 }}>
                        <span style={{ fontSize: 11, color: status.color }}>{status.label}</span>
                        <span style={{ fontSize: 11, color: 'var(--text-muted)' }}>v{r.version_number}</span>
                        <span style={{ fontSize: 11, color: 'var(--text-muted)' }}>{new Date(r.created_at).toLocaleDateString()}</span>
                      </div>
                    </div>

                    <div style={{ display: 'flex', gap: 6, flexShrink: 0 }}>
                      {r.extraction_status === 'completed' && (
                        <button className="btn btn-ghost btn-icon" title="View details" onClick={() => viewDetails(r.id)}>
                          <Eye size={15} />
                        </button>
                      )}
                      {!r.is_primary && (
                        <button className="btn btn-ghost btn-icon" title="Set as primary" onClick={() => setPrimary(r.id)}>
                          <Star size={15} color="var(--yellow)" />
                        </button>
                      )}
                      {!r.is_primary && (
                        <button className="btn btn-ghost btn-icon" title="Delete" onClick={() => deleteResume(r.id)}>
                          <Trash2 size={15} color="var(--red)" />
                        </button>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Resume Detail Panel */}
        {selectedResume && (
          <div className="glass-card" style={{ padding: 24 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
              <h3 style={{ fontSize: 16, fontWeight: 700, color: 'var(--text-primary)' }}>Extracted Data</h3>
              <button className="btn btn-ghost btn-icon" onClick={() => setSelectedResume(null)}>✕</button>
            </div>

            {selectedResume.extracted_data ? (
              <div style={{ overflowY: 'auto', maxHeight: 600 }}>
                {[
                  { label: 'Name', value: selectedResume.extracted_data.name },
                  { label: 'Email', value: selectedResume.extracted_data.email },
                  { label: 'Phone', value: selectedResume.extracted_data.phone },
                  { label: 'Location', value: selectedResume.extracted_data.location },
                ].filter(f => f.value).map(f => (
                  <div key={f.label} style={{ marginBottom: 10 }}>
                    <div style={{ fontSize: 11, color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.06em', marginBottom: 2 }}>{f.label}</div>
                    <div style={{ fontSize: 14, color: 'var(--text-primary)' }}>{f.value}</div>
                  </div>
                ))}

                {selectedResume.extracted_data.skills?.length > 0 && (
                  <div style={{ marginBottom: 14 }}>
                    <div style={{ fontSize: 11, color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.06em', marginBottom: 8 }}>
                      Technical Skills ({selectedResume.extracted_data.skills.length})
                    </div>
                    <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
                      {selectedResume.extracted_data.skills.map(s => <SkillBadge key={s} skill={s} type="purple" />)}
                    </div>
                  </div>
                )}

                {selectedResume.extracted_data.experience?.length > 0 && (
                  <div style={{ marginBottom: 14 }}>
                    <div style={{ fontSize: 11, color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.06em', marginBottom: 8 }}>Work Experience</div>
                    {selectedResume.extracted_data.experience.map((e, i) => (
                      <div key={i} style={{ marginBottom: 10, paddingLeft: 10, borderLeft: '2px solid var(--brand-primary)' }}>
                        <div style={{ fontWeight: 600, fontSize: 13, color: 'var(--text-primary)' }}>{e.role} — {e.company}</div>
                        <div style={{ fontSize: 12, color: 'var(--text-muted)' }}>{e.start_date} – {e.end_date || 'Present'}</div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            ) : (
              <div style={{ color: 'var(--text-muted)', fontSize: 14 }}>No data extracted yet.</div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
