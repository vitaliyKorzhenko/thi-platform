import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import axios from 'axios';
import { CaseItem, CaseStatus } from 'shared';

// Identical to curator portal, but displays "Mentor" branding
// Backend filters cases by role (Mentor = Clinical pillar only)

function App() {
  const [filter, setFilter] = useState<'pending' | 'active'>('pending');
  const [selectedCase, setSelectedCase] = useState<CaseItem | null>(null);
  const queryClient = useQueryClient();

  const { data: cases, isLoading } = useQuery({
    queryKey: ['cases', filter],
    queryFn: async () => {
      const status = filter === 'pending' ? CaseStatus.PENDING : CaseStatus.ACTIVE;
      const res = await axios.get(`/api/v1/management/queue?status=${status}`);
      return res.data.data as CaseItem[];
    }
  });

  const verifyMutation = useMutation({
    mutationFn: async (data: { caseId: number; deadline?: string }) => {
      await axios.post(`/api/v1/management/cases/${data.caseId}/verify`, {
        deadline_for_fix: data.deadline
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['cases'] });
      setSelectedCase(null);
    }
  });

  const resolveMutation = useMutation({
    mutationFn: async (caseId: number) => {
      await axios.post(`/api/v1/management/cases/${caseId}/resolve`);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['cases'] });
    }
  });

  const rejectMutation = useMutation({
    mutationFn: async (data: { caseId: number; reason: string }) => {
      await axios.post(`/api/v1/management/cases/${data.caseId}/reject`, {
        reason: data.reason
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['cases'] });
      setSelectedCase(null);
    }
  });

  return (
    <div className="app">
      <div className="header">
        <div>
          <h1>THI Mentor Portal</h1>
          <p>Clinical Case Queue & Verification</p>
        </div>
        <div className="stats">
          <div className="stat-card">
            <div className="stat-value">{cases?.filter(c => c.status === CaseStatus.PENDING).length || 0}</div>
            <div className="stat-label">Pending (Yellow)</div>
          </div>
          <div className="stat-card">
            <div className="stat-value">{cases?.filter(c => c.status === CaseStatus.ACTIVE).length || 0}</div>
            <div className="stat-label">Active (Red)</div>
          </div>
        </div>
      </div>

      <div className="main-content">
        <div className="toolbar">
          <div className="filter-buttons">
            <button 
              className={`btn ${filter === 'pending' ? 'btn-primary' : ''}`}
              onClick={() => setFilter('pending')}
            >
              Pending (Yellow)
            </button>
            <button 
              className={`btn ${filter === 'active' ? 'btn-primary' : ''}`}
              onClick={() => setFilter('active')}
            >
              Active (Red)
            </button>
          </div>
        </div>

        <div className="card">
          {isLoading ? (
            <div>Loading cases...</div>
          ) : cases && cases.length > 0 ? (
            <table>
              <thead>
                <tr>
                  <th>Specialist</th>
                  <th>Violation</th>
                  <th>Pillar</th>
                  <th>Severity</th>
                  <th>Created</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {cases.map(c => (
                  <tr key={c.case_id}>
                    <td>{c.specialist_name || 'Unknown'}</td>
                    <td><code>{c.violation_code}</code></td>
                    <td>
                      <span className={`badge badge-${c.violation_pillar?.toLowerCase()}`}>
                        {c.violation_pillar}
                      </span>
                    </td>
                    <td>
                      <span className={`badge badge-${c.severity.toLowerCase()}`}>
                        {c.severity}
                      </span>
                    </td>
                    <td>{new Date(c.created_at).toLocaleString()}</td>
                    <td>
                      {c.status === CaseStatus.PENDING ? (
                        <div>
                          <button 
                            className="btn btn-sm btn-success"
                            onClick={() => setSelectedCase(c)}
                            style={{ marginRight: '0.5rem' }}
                          >
                            Verify
                          </button>
                          <button 
                            className="btn btn-sm btn-danger"
                            onClick={() => {
                              const reason = prompt('Reason for rejection:');
                              if (reason) {
                                rejectMutation.mutate({ caseId: c.case_id, reason });
                              }
                            }}
                          >
                            Reject
                          </button>
                        </div>
                      ) : (
                        <button 
                          className="btn btn-sm btn-success"
                          onClick={() => {
                            if (confirm('Mark this case as resolved?')) {
                              resolveMutation.mutate(c.case_id);
                            }
                          }}
                        >
                          Resolve
                        </button>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          ) : (
            <div style={{ textAlign: 'center', padding: '3rem', color: '#718096' }}>
              <div style={{ fontSize: '3rem', marginBottom: '1rem' }}>✓</div>
              <div style={{ fontSize: '1.25rem', fontWeight: '500' }}>No {filter} cases</div>
              <p style={{ marginTop: '0.5rem' }}>All caught up!</p>
            </div>
          )}
        </div>
      </div>

      {selectedCase && (
        <VerificationModal 
          case_={selectedCase}
          onVerify={(deadline) => verifyMutation.mutate({ caseId: selectedCase.case_id, deadline })}
          onClose={() => setSelectedCase(null)}
        />
      )}
    </div>
  );
}

function VerificationModal({ 
  case_, 
  onVerify, 
  onClose 
}: { 
  case_: CaseItem; 
  onVerify: (deadline?: string) => void;
  onClose: () => void;
}) {
  const [deadline, setDeadline] = useState('');

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onVerify(deadline || undefined);
  };

  return (
    <div className="modal-overlay">
      <div className="modal">
        <div className="modal-header">
          <h2>Verify Violation</h2>
          <button onClick={onClose}>✕</button>
        </div>
        
        <div style={{ marginBottom: '1.5rem' }}>
          <div><strong>Specialist:</strong> {case_.specialist_name}</div>
          <div><strong>Violation:</strong> <code>{case_.violation_code}</code></div>
          <div>
            <strong>Severity:</strong>{' '}
            <span className={`badge badge-${case_.severity.toLowerCase()}`}>
              {case_.severity}
            </span>
          </div>
          <div><strong>Penalty:</strong> {case_.penalty} THI points</div>
        </div>

        {case_.evidence && (
          <div style={{ padding: '1rem', background: '#f7fafc', borderRadius: '4px', marginBottom: '1.5rem' }}>
            <strong>Evidence:</strong>
            <pre style={{ marginTop: '0.5rem', fontSize: '0.875rem' }}>
              {JSON.stringify(case_.evidence, null, 2)}
            </pre>
          </div>
        )}

        <form onSubmit={handleSubmit}>
          <div className="form-group">
            <label>Deadline for Fix (optional)</label>
            <input 
              type="date" 
              value={deadline}
              onChange={e => setDeadline(e.target.value)}
            />
          </div>

          <div style={{ padding: '1rem', background: '#fff5f5', border: '1px solid #fc8181', borderRadius: '4px', marginBottom: '1rem' }}>
            <strong>Warning:</strong> This case will become ACTIVE (Red) and will deduct {case_.penalty} points from the specialist's THI score.
          </div>

          <div className="modal-footer">
            <button type="button" className="btn" onClick={onClose}>Cancel</button>
            <button type="submit" className="btn btn-success">Confirm Verification</button>
          </div>
        </form>
      </div>
    </div>
  );
}

export default App;

