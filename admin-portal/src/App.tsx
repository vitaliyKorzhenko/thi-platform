import { Routes, Route, Link } from 'react-router-dom';
import ViolationMatrix from './pages/ViolationMatrix';
import Artifacts from './pages/Artifacts';
import LootBoxes from './pages/LootBoxes';
import Dashboard from './pages/Dashboard';

function App() {
  return (
    <div className="app">
      <nav className="sidebar">
        <div className="logo">
          <h1>THI Admin</h1>
          <p>Admin Portal</p>
        </div>
        <ul className="nav-menu">
          <li><Link to="/">Dashboard</Link></li>
          <li><Link to="/violations">Violation Matrix</Link></li>
          <li><Link to="/artifacts">Artifacts</Link></li>
          <li><Link to="/lootboxes">Loot Boxes</Link></li>
        </ul>
      </nav>
      
      <main className="main-content">
        <Routes>
          <Route path="/" element={<Dashboard />} />
          <Route path="/violations" element={<ViolationMatrix />} />
          <Route path="/artifacts" element={<Artifacts />} />
          <Route path="/lootboxes" element={<LootBoxes />} />
        </Routes>
      </main>
    </div>
  );
}

export default App;

