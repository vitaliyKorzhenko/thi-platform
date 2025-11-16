import { useState, useEffect } from 'react';
import { SpecialistProfile } from 'shared';

interface WidgetProps {
  token: string;
}

function Widget({ token }: WidgetProps) {
  const [profile, setProfile] = useState<SpecialistProfile | null>(null);
  const [loading, setLoading] = useState(true);
  const [view, setView] = useState<'dashboard' | 'achievements'>('dashboard');

  useEffect(() => {
    fetchProfile();
  }, []);

  const fetchProfile = async () => {
    try {
      const res = await fetch('/api/v1/specialist/profile', {
        headers: {
          'Authorization': `Bearer ${token}`
        }
      });
      const data = await res.json();
      if (data.success) {
        setProfile(data.data);
      }
    } catch (error) {
      console.error('Failed to fetch profile:', error);
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return <div className="widget-container"><div className="loading">Loading...</div></div>;
  }

  if (!profile) {
    return <div className="widget-container"><div className="error">Failed to load profile</div></div>;
  }

  return (
    <div className="widget-container">
      <div className="widget-tabs">
        <button 
          className={`tab ${view === 'dashboard' ? 'active' : ''}`}
          onClick={() => setView('dashboard')}
        >
          Dashboard
        </button>
        <button 
          className={`tab ${view === 'achievements' ? 'active' : ''}`}
          onClick={() => setView('achievements')}
        >
          Achievements
        </button>
      </div>

      {view === 'dashboard' ? (
        <DashboardView profile={profile} />
      ) : (
        <AchievementsView token={token} />
      )}
    </div>
  );
}

function DashboardView({ profile }: { profile: SpecialistProfile }) {
  // Calculate THI color
  const getTHIColor = (score: number) => {
    if (score >= 950) return '#48bb78'; // green
    if (score >= 900) return '#ecc94b'; // yellow
    if (score >= 800) return '#ed8936'; // orange
    return '#f56565'; // red
  };

  return (
    <div className="widget-content">
      {/* THI Score Widget */}
      <div className="thi-score-widget" style={{ borderColor: getTHIColor(profile.current_thi_score) }}>
        <div className="thi-label">THI Score</div>
        <div className="thi-value" style={{ color: getTHIColor(profile.current_thi_score) }}>
          {profile.current_thi_score}
        </div>
        <div className="thi-details">
          <div className="thi-detail">
            <span className="label">Grade:</span>
            <span className="value">{profile.current_grade}</span>
          </div>
          <div className="thi-detail">
            <span className="label">Penalties:</span>
            <span className="value">-{profile.thi_details.total_penalty}</span>
          </div>
          <div className="thi-detail">
            <span className="label">Buffs:</span>
            <span className="value">+{profile.thi_details.total_buffs}</span>
          </div>
        </div>
        {profile.is_exemplary_status && (
          <div className="exemplary-badge">⭐ Exemplary Specialist</div>
        )}
        {profile.is_blocked_from_new_students && (
          <div className="warning-badge">⚠️ Blocked from new students</div>
        )}
      </div>

      {/* Active Cases */}
      {profile.active_cases.length > 0 && (
        <div className="active-cases">
          <h3>Active Cases ({profile.active_cases.length})</h3>
          {profile.active_cases.map(case_ => (
            <div key={case_.case_id} className="case-card">
              <div className="case-header">
                <span className={`severity-badge severity-${case_.severity.toLowerCase()}`}>
                  {case_.severity}
                </span>
                <span className="penalty">-{case_.penalty} THI</span>
              </div>
              <div className="case-title">{case_.violation_name || case_.violation_code}</div>
              {case_.deadline && (
                <div className="case-deadline">
                  Deadline: {new Date(case_.deadline).toLocaleDateString()}
                </div>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

function AchievementsView({ token }: { token: string }) {
  const [achievements, setAchievements] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchAchievements();
  }, []);

  const fetchAchievements = async () => {
    try {
      const res = await fetch('/api/v1/specialist/achievements', {
        headers: {
          'Authorization': `Bearer ${token}`
        }
      });
      const data = await res.json();
      if (data.success) {
        setAchievements(data.data);
      }
    } catch (error) {
      console.error('Failed to fetch achievements:', error);
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return <div className="widget-content"><div className="loading">Loading...</div></div>;
  }

  if (!achievements) {
    return <div className="widget-content"><div className="error">Failed to load achievements</div></div>;
  }

  return (
    <div className="widget-content">
      <div className="achievements-section">
        <h3>Badges ({achievements.badges?.length || 0})</h3>
        <div className="achievements-grid">
          {achievements.badges?.map((badge: any, idx: number) => (
            <div key={idx} className="achievement-card">
              <div className="achievement-icon">🏆</div>
              <div className="achievement-name">{badge.artifact_name}</div>
              <div className="achievement-rarity">{badge.rarity}</div>
              <div className="achievement-mastery">{badge.mastery}</div>
            </div>
          ))}
        </div>
      </div>

      <div className="achievements-section">
        <h3>Diplomas ({achievements.diplomas?.length || 0})</h3>
        <div className="achievements-grid">
          {achievements.diplomas?.map((diploma: any, idx: number) => (
            <div key={idx} className="achievement-card diploma">
              <div className="achievement-icon">📜</div>
              <div className="achievement-name">{diploma.artifact_name}</div>
              <div className="achievement-rarity">{diploma.rarity}</div>
              <div className="achievement-mastery">{diploma.mastery}</div>
              {diploma.credential_url && (
                <a href={diploma.credential_url} target="_blank" className="view-credential">
                  View Credential →
                </a>
              )}
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

export default Widget;

