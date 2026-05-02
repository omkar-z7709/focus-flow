import React from 'react';
import { Play, Pause, RotateCcw, Target } from 'lucide-react';

const FOCUS_TIME = 25 * 60;
const BREAK_TIME = 5 * 60;

function formatTime(seconds) {
  const m = Math.floor(seconds / 60).toString().padStart(2, '0');
  const s = (seconds % 60).toString().padStart(2, '0');
  return `${m}:${s}`;
}

export default function Timer({ mode, timeLeft, isRunning, onStart, onPause, onReset, completedSessions }) {
  const totalTime = mode === 'focus' ? FOCUS_TIME : BREAK_TIME;
  const progress = ((totalTime - timeLeft) / totalTime) * 100;

  const radius = 120;
  const circumference = 2 * Math.PI * radius;
  const offset = circumference * (1 - progress / 100);

  return (
    <div className="flex flex-col items-center justify-center p-8">
      <div className={`px-4 py-1.5 rounded-full text-sm font-semibold mb-6 ${
        mode === 'focus' 
          ? 'bg-rose-100 text-rose-700' 
          : 'bg-emerald-100 text-emerald-700'
      }`}>
        {mode === 'focus' ? '🔥 Focus Mode' : '☕ Break Time'}
      </div>

      <div className="relative w-64 h-64 mb-8">
        <svg className="w-full h-full transform -rotate-90">
          <circle cx="128" cy="128" r={radius} stroke="currentColor" strokeWidth="8" fill="transparent" className="text-gray-100" />
          <circle cx="128" cy="128" r={radius} stroke="currentColor" strokeWidth="8" fill="transparent" 
            strokeDasharray={circumference} strokeDashoffset={offset} strokeLinecap="round"
            className={`timer-circle-progress ${mode === 'focus' ? 'text-rose-500' : 'text-emerald-500'}`} />
        </svg>
        <div className="absolute inset-0 flex flex-col items-center justify-center">
          <span className="text-5xl font-bold text-gray-800 tracking-tight">{formatTime(timeLeft)}</span>
          <span className="text-sm text-gray-400 mt-2 font-medium">{isRunning ? 'Running...' : 'Paused'}</span>
        </div>
      </div>

      <div className="flex gap-4">
        {!isRunning ? (
          <button onClick={onStart} className="btn-primary flex items-center gap-2">
            <Play size={20} /> Start
          </button>
        ) : (
          <button onClick={onPause} className="flex items-center gap-2 px-6 py-3 bg-amber-500 hover:bg-amber-600 text-white rounded-xl font-semibold transition-all shadow-lg shadow-amber-200 active:scale-95">
            <Pause size={20} /> Pause
          </button>
        )}
        <button onClick={onReset} className="btn-secondary flex items-center gap-2">
          <RotateCcw size={20} /> Reset
        </button>
      </div>

      <div className="mt-8 flex items-center gap-2 text-gray-500">
        <Target size={16} />
        <span className="text-sm font-medium">
          Completed Sessions: <span className="text-gray-800 font-bold">{completedSessions}</span>
        </span>
      </div>
    </div>
  );
}
