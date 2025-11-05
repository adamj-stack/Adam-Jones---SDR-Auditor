
import React, { useState, useRef, useCallback } from 'react';
import { CallHistoryItem, AnalysisResult } from '../types';
import { analyzeCallRecording } from '../services/geminiService';
import { UploadIcon, CheckCircleIcon, ArrowUpIcon, ArrowDownIcon, ClipboardIcon } from './icons';
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer, BarChart, Bar } from 'recharts';
import Loader from './ui/Loader';
import Card from './ui/Card';

interface DashboardProps {
  sdrName: string;
}

const Dashboard: React.FC<DashboardProps> = ({ sdrName }) => {
  const [history, setHistory] = useState<CallHistoryItem[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const latestAnalysis = history.length > 0 ? history[history.length - 1].analysis : null;

  const handleFileUpload = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (file) {
      setIsLoading(true);
      setError(null);
      try {
        const lastCall = history.length > 0 ? history[history.length - 1] : null;
        const analysisResult = await analyzeCallRecording(file, lastCall);
        const newHistoryItem: CallHistoryItem = {
          id: new Date().toISOString(),
          sdrName,
          analyzedAt: new Date(),
          analysis: analysisResult,
          audioFileName: file.name
        };
        setHistory(prev => [...prev, newHistoryItem]);
      } catch (err: any) {
        setError(err.message || "An unknown error occurred.");
      } finally {
        setIsLoading(false);
      }
    }
  };

  const triggerFileUpload = () => {
    fileInputRef.current?.click();
  };

  const handleCopyEmail = () => {
    if (latestAnalysis?.followUpEmail) {
        navigator.clipboard.writeText(latestAnalysis.followUpEmail);
        setCopied(true);
        setTimeout(() => setCopied(false), 2000);
    }
  };

  const getOutcomeBadge = (outcome: string) => {
    switch(outcome) {
        case 'Appointment Generated': return 'bg-green-500/20 text-green-400 border-green-500/30';
        case 'Good Follow-up': return 'bg-blue-500/20 text-blue-400 border-blue-500/30';
        case 'Rejection': return 'bg-red-500/20 text-red-400 border-red-500/30';
        default: return 'bg-gray-500/20 text-gray-400 border-gray-500/30';
    }
  };
  
  const getChartData = () => {
    if (history.length < 2) return [];
    const current = history[history.length - 1].analysis.scores;
    const previous = history[history.length - 2].analysis.scores;
    return [
      { name: 'Opening', 'Last Call': previous.opening, 'Current Call': current.opening },
      { name: 'Tonality', 'Last Call': previous.tonality, 'Current Call': current.tonality },
      { name: 'Flow', 'Last Call': previous.flow, 'Current Call': current.flow },
    ];
  };

  const renderDashboardContent = () => {
    if (isLoading) {
      return (
        <div className="flex flex-col items-center justify-center text-center p-8 h-full">
            <Loader />
            <p className="text-xl mt-4 text-slate-300">Auden is analyzing your call...</p>
            <p className="text-slate-400 mt-2">This might take a moment. Greatness is worth the wait.</p>
        </div>
      );
    }

    if (error) {
        return <div className="text-center p-8 text-red-400">{error}</div>;
    }

    if (!latestAnalysis) {
      return (
        <div className="text-center p-8">
            <h2 className="text-3xl font-bold mb-2">Welcome, {sdrName}!</h2>
            <p className="text-slate-400 mb-6">Ready to level up? Upload your first call recording to get started.</p>
        </div>
      );
    }
    
    return (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            {/* Main Column */}
            <div className="lg:col-span-2 space-y-6">
                <Card>
                    <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center">
                        <div>
                            <h3 className="text-xl font-bold text-white">Call Outcome</h3>
                            <p className="text-slate-400 text-sm mt-1">File: {history[history.length - 1].audioFileName}</p>
                        </div>
                        <div className={`mt-3 sm:mt-0 px-4 py-2 rounded-full text-sm font-semibold flex items-center border ${getOutcomeBadge(latestAnalysis.callOutcome)}`}>
                            <CheckCircleIcon className="w-4 h-4 mr-2" />
                            {latestAnalysis.callOutcome}
                        </div>
                    </div>
                    { latestAnalysis.callOutcome === 'Appointment Generated' && <p className="mt-4 text-green-300">Strong performance, focus on benefit-driven communication.</p> }
                </Card>
                <Card>
                    <h3 className="text-xl font-bold text-white mb-3">Opening Statement</h3>
                    <p className="text-slate-300 mb-4">{latestAnalysis.openingStatement.analysis}</p>
                    <div className="bg-slate-800/50 p-3 rounded-lg border border-slate-700">
                        <p className="font-semibold text-indigo-400">Suggestion:</p>
                        <p className="text-slate-300">{latestAnalysis.openingStatement.suggestion}</p>
                    </div>
                </Card>
                <Card>
                    <h3 className="text-xl font-bold text-white mb-3">Tonality & Modulation</h3>
                    <p className="text-slate-300 mb-4">{latestAnalysis.tonalityAndModulation.analysis}</p>
                    <div className="bg-slate-800/50 p-3 rounded-lg border border-slate-700">
                        <p className="font-semibold text-indigo-400">Suggestion:</p>
                        <p className="text-slate-300">{latestAnalysis.tonalityAndModulation.suggestion}</p>
                    </div>
                </Card>
                 <Card>
                    <h3 className="text-xl font-bold text-white mb-3">Call Flow & Probing</h3>
                    <p className="text-slate-300 mb-4">{latestAnalysis.callFlowAndProbing.analysis}</p>
                    <ul className="space-y-3">
                        {latestAnalysis.callFlowAndProbing.suggestions.map((s, i) => (
                             <li key={i} className="bg-slate-800/50 p-3 rounded-lg border border-slate-700 text-slate-300">{s}</li>
                        ))}
                    </ul>
                </Card>
                <Card>
                    <h3 className="text-xl font-bold text-white mb-3">Next Follow-up Strategy</h3>
                    <div className="space-y-4">
                        <div>
                            <p className="font-semibold text-indigo-400 mb-1">Suggested Opening Line:</p>
                            <p className="text-slate-300 bg-slate-800/50 p-3 rounded-lg border border-slate-700">
                                "{latestAnalysis.followUpStrategy.openingLine}"
                            </p>
                        </div>
                        <div>
                            <p className="font-semibold text-indigo-400 mb-2">Key Talking Points:</p>
                            <ul className="space-y-2">
                                {latestAnalysis.followUpStrategy.talkingPoints.map((point, i) => (
                                    <li key={i} className="flex items-start">
                                        <span className="text-indigo-400 mr-2 mt-1">&#8226;</span>
                                        <span className="text-slate-300">{point}</span>
                                    </li>
                                ))}
                            </ul>
                        </div>
                    </div>
                </Card>
                <Card>
                    <div className="flex justify-between items-center mb-3">
                        <h3 className="text-xl font-bold text-white">Personalized Follow-up Email</h3>
                        <button 
                            onClick={handleCopyEmail} 
                            className="flex items-center text-sm bg-slate-700 hover:bg-slate-600 text-slate-300 font-semibold py-1 px-3 rounded-lg transition duration-300 disabled:opacity-50"
                            disabled={copied}
                        >
                            <ClipboardIcon className="h-4 w-4 mr-2" />
                            {copied ? 'Copied!' : 'Copy Email'}
                        </button>
                    </div>
                    <pre className="text-slate-300 bg-slate-900/70 p-4 rounded-lg border border-slate-700 whitespace-pre-wrap font-sans text-sm leading-relaxed">
                        {latestAnalysis.followUpEmail}
                    </pre>
                </Card>
            </div>
            {/* Side Column */}
            <div className="lg:col-span-1 space-y-6">
                <Card>
                    <h3 className="text-xl font-bold text-white mb-4">Overall Quality Score</h3>
                    <div className="flex items-center justify-center">
                        <div className="relative w-32 h-32">
                             <svg className="w-full h-full" viewBox="0 0 36 36">
                                <path className="text-slate-700" d="M18 2.0845 a 15.9155 15.9155 0 0 1 0 31.831 a 15.9155 15.9155 0 0 1 0 -31.831" fill="none" strokeWidth="3"></path>
                                <path className="text-indigo-500" strokeDasharray={`${latestAnalysis.overallQualityScore * 10}, 100`} d="M18 2.0845 a 15.9155 15.9155 0 0 1 0 31.831 a 15.9155 15.9155 0 0 1 0 -31.831" fill="none" strokeWidth="3" strokeLinecap="round" transform="rotate(90 18 18)"></path>
                            </svg>
                            <div className="absolute inset-0 flex items-center justify-center">
                                <span className="text-4xl font-bold text-white">{latestAnalysis.overallQualityScore}</span>
                                <span className="text-slate-400 text-lg">/10</span>
                            </div>
                        </div>
                    </div>
                </Card>
                <Card>
                    <h3 className="text-xl font-bold text-white mb-3">Actionable Pointers</h3>
                    <ul className="space-y-2">
                        {latestAnalysis.actionablePointers.map((p, i) => (
                            <li key={i} className="flex items-start">
                                <span className="text-indigo-400 mr-2 mt-1">&#8226;</span>
                                <span className="text-slate-300">{p}</span>
                            </li>
                        ))}
                    </ul>
                </Card>
                {history.length >= 2 && latestAnalysis.improvementAnalysis && (
                    <Card>
                        <h3 className="text-xl font-bold text-white mb-4">Improvement Analysis (vs. Last Call)</h3>
                        <div className="h-48">
                            <ResponsiveContainer width="100%" height="100%">
                                <LineChart data={getChartData()} margin={{ top: 5, right: 20, left: -10, bottom: 5 }}>
                                    <CartesianGrid strokeDasharray="3 3" stroke="#374151" />
                                    <XAxis dataKey="name" stroke="#9ca3af" fontSize={12} />
                                    <YAxis stroke="#9ca3af" fontSize={12} domain={[0, 10]}/>
                                    <Tooltip contentStyle={{ backgroundColor: '#1f2937', border: '1px solid #374151' }}/>
                                    <Legend wrapperStyle={{fontSize: "12px"}}/>
                                    <Line type="monotone" dataKey="Last Call" stroke="#6366f1" strokeWidth={2} />
                                    <Line type="monotone" dataKey="Current Call" stroke="#a78bfa" strokeWidth={2} />
                                </LineChart>
                            </ResponsiveContainer>
                        </div>
                        <div className="mt-4 space-y-3">
                          <div className="flex items-start bg-green-500/10 p-2 rounded-md">
                            <ArrowUpIcon className="w-5 h-5 text-green-400 mr-2 flex-shrink-0 mt-0.5" />
                            <div>
                              <p className="font-semibold text-green-400">What Improved</p>
                              <p className="text-slate-300 text-sm">{latestAnalysis.improvementAnalysis.whatImproved}</p>
                            </div>
                          </div>
                           <div className="flex items-start bg-yellow-500/10 p-2 rounded-md">
                            <ArrowDownIcon className="w-5 h-5 text-yellow-400 mr-2 flex-shrink-0 mt-0.5" />
                            <div>
                              <p className="font-semibold text-yellow-400">Still Needs Work</p>
                              <p className="text-slate-300 text-sm">{latestAnalysis.improvementAnalysis.stillNeedsWork}</p>
                            </div>
                          </div>
                        </div>
                    </Card>
                )}
            </div>
        </div>
    );
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-900 to-gray-900 p-4 sm:p-6 lg:p-8">
      <header className="flex flex-col sm:flex-row justify-between items-center mb-8">
        <h1 className="text-3xl font-bold text-white">SDR Call Auditor</h1>
        <div className="flex items-center mt-4 sm:mt-0">
          <span className="text-slate-400 mr-4">Welcome, {sdrName}</span>
          <input type="file" ref={fileInputRef} onChange={handleFileUpload} accept="audio/*" className="hidden" />
          <button
            onClick={triggerFileUpload}
            disabled={isLoading}
            className="bg-indigo-600 hover:bg-indigo-700 text-white font-semibold py-2 px-4 rounded-lg flex items-center transition duration-300 disabled:bg-indigo-400 disabled:cursor-wait"
          >
            <UploadIcon className="h-5 w-5 mr-2" />
            <span>{isLoading ? 'Analyzing...' : 'Upload New Recording'}</span>
          </button>
        </div>
      </header>
      <main>
        {renderDashboardContent()}
      </main>
    </div>
  );
};

export default Dashboard;
