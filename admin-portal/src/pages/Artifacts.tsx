import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import axios from 'axios';
import { ArtifactDefinitionItem, ArtifactType, Rarity } from 'shared';

function Artifacts() {
  const [showModal, setShowModal] = useState(false);
  const queryClient = useQueryClient();

  const { data: artifacts, isLoading } = useQuery({
    queryKey: ['artifacts'],
    queryFn: async () => {
      const res = await axios.get('/api/v1/admin/artifacts');
      return res.data.data as ArtifactDefinitionItem[];
    }
  });

  return (
    <div>
      <div className="page-header">
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <div>
            <h1>Artifacts</h1>
            <p>Manage badges and diplomas</p>
          </div>
          <button className="btn btn-primary" onClick={() => setShowModal(true)}>
            + Add Artifact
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
                  <th>Type</th>
                  <th>Default Rarity</th>
                  <th>ID</th>
                </tr>
              </thead>
              <tbody>
                {artifacts?.map(a => (
                  <tr key={a.artifact_id}>
                    <td><code>{a.artifact_code}</code></td>
                    <td>
                      <span className="badge">{a.type}</span>
                    </td>
                    <td>{a.default_rarity}</td>
                    <td>#{a.artifact_id}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {showModal && <ArtifactModal onClose={() => setShowModal(false)} />}
    </div>
  );
}

function ArtifactModal({ onClose }: { onClose: () => void }) {
  const queryClient = useQueryClient();
  const [formData, setFormData] = useState({
    artifact_code: '',
    type: ArtifactType.BADGE,
    default_rarity: Rarity.COMMON
  });

  const saveMutation = useMutation({
    mutationFn: async (data: any) => {
      await axios.post('/api/v1/admin/artifacts', data);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['artifacts'] });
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
          <h2>Add Artifact</h2>
          <button onClick={onClose}>✕</button>
        </div>
        <form onSubmit={handleSubmit}>
          <div className="form-group">
            <label>Artifact Code</label>
            <input 
              type="text" 
              value={formData.artifact_code}
              onChange={e => setFormData({...formData, artifact_code: e.target.value})}
              placeholder="e.g., DIPLOMA_DYSARTHRIA"
              required
            />
          </div>
          <div className="form-group">
            <label>Type</label>
            <select 
              value={formData.type}
              onChange={e => setFormData({...formData, type: e.target.value as ArtifactType})}
            >
              <option value={ArtifactType.BADGE}>Badge</option>
              <option value={ArtifactType.DIPLOMA}>Diploma</option>
            </select>
          </div>
          <div className="form-group">
            <label>Default Rarity</label>
            <select 
              value={formData.default_rarity}
              onChange={e => setFormData({...formData, default_rarity: e.target.value as Rarity})}
            >
              <option value={Rarity.COMMON}>Common</option>
              <option value={Rarity.UNCOMMON}>Uncommon</option>
              <option value={Rarity.RARE}>Rare</option>
              <option value={Rarity.LEGENDARY}>Legendary</option>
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

export default Artifacts;

