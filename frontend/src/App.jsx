import { SimulationProvider } from './SimulationContext';
import { Routes, Route, Link } from 'react-router-dom';
import Dashboard from './Dashboard';
import ResourceManagement from './ResourceManagement';
import DeadlockManagement from './DeadlockManagement';
import IOManagement from './IOManagement';
import InterruptManagement from './InterruptManagement';
import EventHistory from './EventHistory';
import './App.css';

function ModulePage({ title, activePage, children }) {
  const navigation = [
  { label: 'Dashboard', href: '/', id: 'dashboard' },
  { label: 'Process Management', href: '/processes', id: 'processes' },
  { label: 'CPU Scheduling', href: '/cpu', id: 'cpu' },
  { label: 'Performance Metrics', href: '/metrics', id: 'metrics' },
  { label: 'Memory Management', href: '/memory', id: 'memory' },
  { label: 'Resource Management', href: '/resources', id: 'resources' },
  { label: 'Deadlock Handling', href: '/deadlock', id: 'deadlock' },
  { label: 'I/O Management', href: '/io', id: 'io' },
  { label: 'Interrupt Management', href: '/interrupts', id: 'interrupts' }
];

  return (
    <div className="app">
      <aside className="sidebar">
        <div className="logo">
          <span className="logo-mark">S</span>
          <div>
            <h2>SIMUOS</h2>
            <p>OS Simulator</p>
          </div>
        </div>

        <p className="nav-heading">WORKSPACE</p>

        <nav>
          {navigation.map((item) => (
            
              <Link
  key={item.id}
  className={`nav-link ${
    activePage === item.id ? 'active' : ''
  }`}
  to={item.href}
>
  {item.label}
</Link>
            
          ))}
        </nav>

        <div className="sidebar-footer">
          <span className="status-dot"></span>
          System ready
        </div>
      </aside>

      <main className="main-content">
        <header className="topbar">
          <div>
            <p className="breadcrumb">SIMUOS / Workspace</p>
            <h1>{title}</h1>
          </div>

          <div className="topbar-right">
            <span className="live-indicator"></span>
            Simulation environment
          </div>
        </header>

        {children}
        <EventHistory />
      </main>
    </div>
  );
}

function ResourcePage() {
  return (
    <ModulePage title="Resource Management" activePage="resources">
      <ResourceManagement />
    </ModulePage>
  );
}

function DeadlockPage() {
  return (
    <ModulePage title="Deadlock Handling" activePage="deadlock">
      <DeadlockManagement />
    </ModulePage>
  );
}

function IOPage() {
  return (
    <ModulePage title="I/O Management" activePage="io">
      <IOManagement />
    </ModulePage>
  );
}

function InterruptPage() {
  return (
    <ModulePage title="Interrupt Management" activePage="interrupts">
      <InterruptManagement />
    </ModulePage>
  );
}

function App() {
  return (
    <SimulationProvider>
      <Routes>
      <Route path="/" element={<Dashboard />} />
      <Route path="/processes" element={<Dashboard />} />
<Route path="/cpu" element={<Dashboard />} />
<Route path="/metrics" element={<Dashboard />} />
<Route path="/memory" element={<Dashboard />} />
      <Route path="/resources" element={<ResourcePage />} />
      <Route path="/deadlock" element={<DeadlockPage />} />
      <Route path="/io" element={<IOPage />} />
      <Route path="/interrupts" element={<InterruptPage />} />
          </Routes>
    </SimulationProvider>
  );
}

export default App;
