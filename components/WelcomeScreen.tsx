
import React, { useState } from 'react';
import { UserIcon, ArrowRightIcon } from './icons';

interface WelcomeScreenProps {
  onNameSubmit: (name: string) => void;
}

const WelcomeScreen: React.FC<WelcomeScreenProps> = ({ onNameSubmit }) => {
  const [name, setName] = useState('');

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onNameSubmit(name);
  };

  return (
    <div className="flex items-center justify-center min-h-screen bg-gradient-to-br from-slate-900 to-gray-900 p-4">
      <div className="w-full max-w-md text-center">
        <h1 className="text-5xl font-bold text-white mb-2">SDR Call Auditor</h1>
        <p className="text-lg text-slate-400 mb-8">Your personal AI Sales Trainer</p>

        <form onSubmit={handleSubmit} className="w-full">
          <div className="relative">
            <div className="absolute inset-y-0 left-0 pl-4 flex items-center pointer-events-none">
                <UserIcon className="h-5 w-5 text-slate-400" />
            </div>
            <input
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Enter your name to begin"
              className="w-full bg-slate-800 border border-slate-700 text-white rounded-lg py-3 pl-12 pr-4 focus:outline-none focus:ring-2 focus:ring-indigo-500 transition duration-300"
              required
            />
          </div>
          <button
            type="submit"
            className="mt-6 w-full bg-indigo-600 hover:bg-indigo-700 text-white font-semibold py-3 rounded-lg flex items-center justify-center transition duration-300 disabled:bg-indigo-400 disabled:cursor-not-allowed"
            disabled={!name.trim()}
          >
            <span>Start Auditing</span>
            <ArrowRightIcon className="h-5 w-5 ml-2" />
          </button>
        </form>
      </div>
    </div>
  );
};

export default WelcomeScreen;
