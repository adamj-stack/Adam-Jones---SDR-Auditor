
import React, { useState } from 'react';
import WelcomeScreen from './components/WelcomeScreen';
import Dashboard from './components/Dashboard';

const App: React.FC = () => {
  const [sdrName, setSdrName] = useState<string | null>(null);

  const handleNameSubmit = (name: string) => {
    if (name.trim()) {
      setSdrName(name.trim());
    }
  };

  return (
    <div className="bg-slate-900 min-h-screen text-white antialiased">
      {sdrName ? (
        <Dashboard sdrName={sdrName} />
      ) : (
        <WelcomeScreen onNameSubmit={handleNameSubmit} />
      )}
    </div>
  );
};

export default App;
