import { Activity, CloudSun, Github, LayoutDashboard, MapPin, Settings2 } from 'lucide-react';

export default function Sidebar() {
  return (
    <aside className="sidebar">
      <div className="brand">
        <div className="brand-mark"><CloudSun size={22} /></div>
        <span>weather<span className="brand-accent">pulse</span></span>
      </div>

      <div className="workspace-label">WORKSPACE</div>
      <nav aria-label="Main navigation">
        <a className="nav-link active" href="#overview" aria-current="page">
          <LayoutDashboard size={18} /> Overview
        </a>
        <a className="nav-link" href="#analytics">
          <Activity size={18} /> Analytics
        </a>
      </nav>
    </aside>
  );
}
