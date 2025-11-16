import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import axios from 'axios';
import { LootBoxDefinitionItem, ArtifactDefinitionItem } from 'shared';

function LootBoxes() {
  const [showModal, setShowModal] = useState(false);
  const [selectedLootBox, setSelectedLootBox] = useState<number | null>(null);
  const queryClient = useQueryClient();

  const { data: lootboxes, isLoading } = useQuery({
    queryKey: ['lootboxes'],
    queryFn: async () => {
      const res = await axios.get('/api/v1/admin/lootboxes');
      return res.data.data as LootBoxDefinitionItem[];
    }
  });

  const { data: artifacts } = useQuery({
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
            <h1>Loot Boxes</h1>
            <p>Configure reward distribution and drop rates</p>
          </div>
          <button className="btn btn-primary" onClick={() => setShowModal(true)}>
            + Add Loot Box
          </button>
        </div>
      </div>

      <div className="card">
        {isLoading ? (
          <div>Loading...</div>
        ) : (
          <div>
            {lootboxes?.map(lb => (
              <div key={lb.lootbox_id} style={{ marginBottom: '2rem', padding: '1rem', background: '#f7fafc', borderRadius: '8px' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem' }}>
                  <div>
                    <h3>{lb.name}</h3>
                    <p style={{ color: '#718096', fontSize: '0.875rem' }}>
                      Trigger: <code>{lb.trigger_event}</code>
                    </p>
                  </div>
                  <button 
                    className="btn btn-sm btn-primary"
                    onClick={() => setSelectedLootBox(lb.lootbox_id)}
                  >
                    Manage Contents
                  </button>
                </div>
                
                {lb.contents && lb.contents.length > 0 ? (
                  <table style={{ width: '100%', background: 'white' }}>
                    <thead>
                      <tr>
                        <th>Artifact</th>
                        <th>Weight</th>
                        <th>Drop Chance</th>
                      </tr>
                    </thead>
                    <tbody>
                      {(() => {
                        const totalWeight = lb.contents.reduce((sum, c) => sum + c.rarity_weight, 0);
                        return lb.contents.map(c => (
                          <tr key={c.lootbox_content_id}>
                            <td><code>{c.artifact?.artifact_code}</code></td>
                            <td>{c.rarity_weight}</td>
                            <td>{((c.rarity_weight / totalWeight) * 100).toFixed(2)}%</td>
                          </tr>
                        ));
                      })()}
                    </tbody>
                  </table>
                ) : (
                  <div style={{ textAlign: 'center', padding: '2rem', color: '#718096' }}>
                    No contents configured
                  </div>
                )}
              </div>
            ))}
          </div>
        )}
      </div>

      {showModal && <LootBoxModal onClose={() => setShowModal(false)} />}
      {selectedLootBox && (
        <LootBoxContentModal 
          lootboxId={selectedLootBox} 
          artifacts={artifacts || []}
          onClose={() => setSelectedLootBox(null)} 
        />
      )}
    </div>
  );
}

function LootBoxModal({ onClose }: { onClose: () => void }) {
  const queryClient = useQueryClient();
  const [formData, setFormData] = useState({
    name: '',
    trigger_event: ''
  });

  const saveMutation = useMutation({
    mutationFn: async (data: any) => {
      await axios.post('/api/v1/admin/lootboxes', data);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['lootboxes'] });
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
          <h2>Add Loot Box</h2>
          <button onClick={onClose}>✕</button>
        </div>
        <form onSubmit={handleSubmit}>
          <div className="form-group">
            <label>Name</label>
            <input 
              type="text" 
              value={formData.name}
              onChange={e => setFormData({...formData, name: e.target.value})}
              placeholder="e.g., NPS 10 Reward Box"
              required
            />
          </div>
          <div className="form-group">
            <label>Trigger Event</label>
            <input 
              type="text" 
              value={formData.trigger_event}
              onChange={e => setFormData({...formData, trigger_event: e.target.value})}
              placeholder="e.g., NPS_10_Received"
              required
            />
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

function LootBoxContentModal({ 
  lootboxId, 
  artifacts, 
  onClose 
}: { 
  lootboxId: number; 
  artifacts: ArtifactDefinitionItem[];
  onClose: () => void;
}) {
  const queryClient = useQueryClient();
  const [formData, setFormData] = useState({
    artifact_id: artifacts[0]?.artifact_id || 0,
    rarity_weight: 100
  });

  const saveMutation = useMutation({
    mutationFn: async (data: any) => {
      await axios.post(`/api/v1/admin/lootboxes/${lootboxId}/contents`, data);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['lootboxes'] });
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
          <h2>Add Loot Box Content</h2>
          <button onClick={onClose}>✕</button>
        </div>
        <form onSubmit={handleSubmit}>
          <div className="form-group">
            <label>Artifact</label>
            <select 
              value={formData.artifact_id}
              onChange={e => setFormData({...formData, artifact_id: parseInt(e.target.value)})}
            >
              {artifacts.map(a => (
                <option key={a.artifact_id} value={a.artifact_id}>
                  {a.artifact_code} ({a.type})
                </option>
              ))}
            </select>
          </div>
          <div className="form-group">
            <label>Rarity Weight</label>
            <input 
              type="number" 
              value={formData.rarity_weight}
              onChange={e => setFormData({...formData, rarity_weight: parseInt(e.target.value)})}
              placeholder="e.g., 100 for common, 1 for legendary"
              required
            />
            <small style={{ color: '#718096', display: 'block', marginTop: '0.25rem' }}>
              Higher weight = more common. E.g., weight 100 vs weight 1 means 100x more likely.
            </small>
          </div>
          <div className="modal-footer">
            <button type="button" className="btn" onClick={onClose}>Cancel</button>
            <button type="submit" className="btn btn-primary">Add</button>
          </div>
        </form>
      </div>
    </div>
  );
}

export default LootBoxes;

