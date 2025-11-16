function Dashboard() {
  return (
    <div>
      <div className="page-header">
        <h1>Dashboard</h1>
        <p>Overview of THI Platform administration</p>
      </div>

      <div className="card">
        <h2>Welcome to THI Admin Portal</h2>
        <p>Manage your platform configuration:</p>
        <ul style={{ marginTop: '1rem', marginLeft: '1.5rem' }}>
          <li><strong>Violation Matrix:</strong> Configure violations, penalties, and escalation rules</li>
          <li><strong>Artifacts:</strong> Manage badges and diplomas</li>
          <li><strong>Loot Boxes:</strong> Configure reward distribution and drop rates</li>
        </ul>
      </div>

      <div className="card">
        <h3>Quick Stats</h3>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '1rem', marginTop: '1rem' }}>
          <div style={{ padding: '1rem', background: '#f7fafc', borderRadius: '8px' }}>
            <div style={{ fontSize: '2rem', fontWeight: 'bold', color: '#667eea' }}>--</div>
            <div style={{ color: '#718096', fontSize: '0.875rem' }}>Active Specialists</div>
          </div>
          <div style={{ padding: '1rem', background: '#f7fafc', borderRadius: '8px' }}>
            <div style={{ fontSize: '2rem', fontWeight: 'bold', color: '#48bb78' }}>--</div>
            <div style={{ color: '#718096', fontSize: '0.875rem' }}>Pending Cases</div>
          </div>
          <div style={{ padding: '1rem', background: '#f7fafc', borderRadius: '8px' }}>
            <div style={{ fontSize: '2rem', fontWeight: 'bold', color: '#f56565' }}>--</div>
            <div style={{ color: '#718096', fontSize: '0.875rem' }}>Active Cases</div>
          </div>
        </div>
      </div>
    </div>
  );
}

export default Dashboard;

