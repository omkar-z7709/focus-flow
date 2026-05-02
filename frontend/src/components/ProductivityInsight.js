import React from 'react';
import { Zap, TrendingUp, Award, Clock } from 'lucide-react';

export default function ProductivityInsight({ score }) {
  const { today_sessions = 0, total_sessions = 0, total_focus_hours = 0, level = 'Beginner' } = score || {};

  let message = "Start your first session to build momentum!";
  let color = "from-gray-400 to-gray-500";

  if (today_sessions >= 1 && today_sessions < 4) { message = "Great start! Keep the momentum going."; color = "from-blue-500 to-indigo-600"; }
  else if (today_sessions >= 4 && today_sessions < 8) { message = "You're in the zone! Solid productivity today."; color = "from-indigo-500 to-purple-600"; }
  else if (today_sessions >= 8) { message = "Outstanding work! You're on fire today! 🔥"; color = "from-rose-500 to-orange-500"; }

  const levelColors = { 'Beginner': 'text-gray-500', 'Regular': 'text-blue-500', 'Pro': 'text-indigo-500', 'Expert': 'text-rose-500' };

  return (
    <div className={`bg-gradient-to-r ${color} rounded-2xl p-6 text-white transition-all duration-500`}>
      <div className="flex items-center gap-2 mb-4">
        <Zap className="text-yellow-300" size={22} />
        <h2 className="text-lg font-bold">Productivity Insights</h2>
        <span className={`ml-auto text-xs px-3 py-1 bg-white/20 rounded-full font-bold ${levelColors[level] || 'text-white'}`}>{level}</span>
      </div>

      <div className="grid grid-cols-3 gap-3 mb-4">
        <div className="bg-white/10 rounded-xl p-3 text-center">
          <Clock size={14} className="mx-auto mb-1 text-white/70" />
          <div className="text-2xl font-bold">{today_sessions}</div>
          <div className="text-xs text-white/70">Today</div>
        </div>
        <div className="bg-white/10 rounded-xl p-3 text-center">
          <TrendingUp size={14} className="mx-auto mb-1 text-white/70" />
          <div className="text-2xl font-bold">{total_sessions}</div>
          <div className="text-xs text-white/70">Total</div>
        </div>
        <div className="bg-white/10 rounded-xl p-3 text-center">
          <Award size={14} className="mx-auto mb-1 text-white/70" />
          <div className="text-2xl font-bold">{total_focus_hours}h</div>
          <div className="text-xs text-white/70">Focused</div>
        </div>
      </div>

      <div className="mb-3">
        <div className="flex justify-between text-xs text-white/70 mb-1">
          <span>Daily Goal Progress</span>
          <span>{Math.min(today_sessions * 12.5, 100).toFixed(0)}%</span>
        </div>
        <div className="w-full bg-white/20 rounded-full h-2">
          <div className="bg-white rounded-full h-2 transition-all duration-1000" style={{ width: `${Math.min(today_sessions * 12.5, 100)}%` }} />
        </div>
      </div>

      <p className="text-sm text-white/80 leading-relaxed">{message}</p>
    </div>
  );
}
