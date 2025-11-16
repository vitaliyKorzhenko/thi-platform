import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import axios from 'axios';
import { ViolationMatrixItem, Pillar, Severity, UserRole } from 'shared';

function ViolationMatrix() {
  const [showModal, setShowModal] = useState(false);
  const [editingItem, setEditingItem] = useState<ViolationMatrixItem | null>(null);
  const queryClient = useQueryClient();

  const { data: violations, isLoading } = useQuery({
    queryKey: ['violations'],
    queryFn: async () => {
      const res = await axios.get('/api/v1/admin/violations');
      return res.data.data as ViolationMatrixItem[];
    }
  });

  const deleteMutation = useMutation({
    mutationFn: async (id: number) => {
      await axios.delete(`/api/v1/admin/violations/${id}`);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['violations'] });
    }
  });

  const handleEdit = (item: ViolationMatrixItem) => {
    setEditingItem(item);
    setShowModal(true);
  };

  const handleDelete = (id: number) => {
    if (confirm('Are you sure you want to delete this violation?')) {
      deleteMutation.mutate(id);
    }
  };

  return (
    <div>
      <div className="page-header">
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <div>
            <h1>Violation Matrix</h1>
            <p>Manage violations, penalties, and escalation rules</p>
          </div>
          <button 
            className="btn btn-primary" 
            onClick={() => { setEditingItem(null); setShowModal(true); }}
          >
            + Add Violation
          </button>
        </div>
      </div>

      <div className="card">
        {isLoading ? (
          <div>Loading...</div>
        ) : (
          <div className="table-container">
            <table>
              <thead>
                <tr>
                  <th>Code</th>
                  <th>Pillar</th>
                  <th>Severity</th>
                  <th>Penalty</th>
                  <th>Escalation</th>
                  <th>Verifier</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {violations?.map(v => (
                  <tr key={v.violation_id}>
                    <td><code>{v.violation_code}</code></td>
                    <td>
                      <span className={`badge badge-${v.pillar.toLowerCase()}`}>
                        {v.pillar}
                      </span>
                    </td>
                    <td>
                      <span className={`badge badge-${v.default_severity.toLowerCase()}`}>
                        {v.default_severity}
                      </span>
                    </td>
                    <td>{v.default_penalty_score}</td>
                    <td>
                      {v.escalation_rule_type === 'Count' 
                        ? `${v.escalation_count}x → ${v.escalation_target_severity}` 
                        : 'None'}
                    </td>
                    <td>{v.responsible_verifier_role}</td>
                    <td>
                      <button 
                        className="btn btn-sm btn-primary" 
                        onClick={() => handleEdit(v)}
                        style={{ marginRight: '0.5rem' }}
                      >
                        Edit
                      </button>
                      <button 
                        className="btn btn-sm btn-danger" 
                        onClick={() => handleDelete(v.violation_id)}
                      >
                        Delete
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {showModal && (
        <ViolationModal 
          item={editingItem} 
          onClose={() => setShowModal(false)} 
        />
      )}
    </div>
  );
}

function ViolationModal({ item, onClose }: { item: ViolationMatrixItem | null; onClose: () => void }) {
  const queryClient = useQueryClient();
  const [formData, setFormData] = useState(item || {
    violation_code: '',
    pillar: Pillar.COMMUNICATION,
    default_severity: Severity.LOW,
    default_penalty_score: 25,
    escalation_rule_type: 'None',
    escalation_count: undefined,
    escalation_target_severity: undefined,
    responsible_verifier_role: UserRole.CURATOR
  });

  const saveMutation = useMutation({
    mutationFn: async (data: any) => {
      if (item) {
        await axios.put(`/api/v1/admin/violations/${item.violation_id}`, data);
      } else {
        await axios.post('/api/v1/admin/violations', data);
      }
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['violations'] });
      onClose();
    }
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    saveMutation.mutate(formData);
  };

  return (
    <div className="modal-overlay">
      <div className="modal">
        <div className="modal-header">
          <h2>{item ? 'Edit Violation' : 'Add Violation'}</h2>
          <button onClick={onClose}>✕</button>
        </div>
        <form onSubmit={handleSubmit}>
          <div className="form-group">
            <label>Violation Code</label>
            <input 
              type="text" 
              value={formData.violation_code}
              onChange={e => setFormData({...formData, violation_code: e.target.value})}
              placeholder="e.g., COMM_001"
              required
            />
          </div>
          <div className="form-group">
            <label>Pillar</label>
            <select 
              value={formData.pillar}
              onChange={e => setFormData({...formData, pillar: e.target.value as Pillar})}
            >
              <option value={Pillar.CLINICAL}>Clinical</option>
              <option value={Pillar.COMMUNICATION}>Communication</option>
              <option value={Pillar.ADMIN}>Admin</option>
            </select>
          </div>
          <div className="form-group">
            <label>Default Severity</label>
            <select 
              value={formData.default_severity}
              onChange={e => setFormData({...formData, default_severity: e.target.value as Severity})}
            >
              <option value={Severity.LOW}>Low (25 points)</option>
              <option value={Severity.MEDIUM}>Medium (75 points)</option>
              <option value={Severity.HIGH}>High (150 points)</option>
              <option value={Severity.CRITICAL}>Critical (300 points)</option>
            </select>
          </div>
          <div className="form-group">
            <label>Default Penalty Score</label>
            <input 
              type="number" 
              value={formData.default_penalty_score}
              onChange={e => setFormData({...formData, default_penalty_score: parseInt(e.target.value)})}
              required
            />
          </div>
          <div className="form-group">
            <label>Escalation Rule Type</label>
            <select 
              value={formData.escalation_rule_type}
              onChange={e => setFormData({...formData, escalation_rule_type: e.target.value as any})}
            >
              <option value="None">None</option>
              <option value="Count">Count-based</option>
            </select>
          </div>
          {formData.escalation_rule_type === 'Count' && (
            <>
              <div className="form-group">
                <label>Escalation Count</label>
                <input 
                  type="number" 
                  value={formData.escalation_count || 3}
                  onChange={e => setFormData({...formData, escalation_count: parseInt(e.target.value)})}
                />
              </div>
              <div className="form-group">
                <label>Escalation Target Severity</label>
                <select 
                  value={formData.escalation_target_severity || Severity.MEDIUM}
                  onChange={e => setFormData({...formData, escalation_target_severity: e.target.value as Severity})}
                >
                  <option value={Severity.MEDIUM}>Medium</option>
                  <option value={Severity.HIGH}>High</option>
                  <option value={Severity.CRITICAL}>Critical</option>
                </select>
              </div>
            </>
          )}
          <div className="form-group">
            <label>Responsible Verifier Role</label>
            <select 
              value={formData.responsible_verifier_role}
              onChange={e => setFormData({...formData, responsible_verifier_role: e.target.value as UserRole})}
            >
              <option value={UserRole.CURATOR}>Curator</option>
              <option value={UserRole.MENTOR}>Mentor</option>
            </select>
          </div>
          <div className="modal-footer">
            <button type="button" className="btn" onClick={onClose}>Cancel</button>
            <button type="submit" className="btn btn-primary">Save</button>
          </div>
        </form>
      </div>
    </div>
  );
}

export default ViolationMatrix;

