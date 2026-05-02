import React from 'react';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Cell } from 'recharts';
import { Calendar } from 'lucide-react';

export default function StatsChart({ weeklyData }) {
  const data = weeklyData || [];
  const days = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

  const last7Days = Array.from({ length: 7 }, (_, i) => {
    const d = new Date();
    d.setDate(d.getDate() - (6 - i));
    const dateStr = d.toISOString().split('T')[0];
    const dayName = days[d.getDay()];
    const existing = data.find(item => item.date === dateStr);
    return { day: dayName, date: dateStr, sessions: existing?.sessions_count || 0, minutes: existing?.total_focus_minutes || 0, isToday: i === 6 };
  });

  return (
    <div className="card p-6">
      <div className="flex items-center gap-2 mb-4">
        <Calendar className="text-indigo-500" size={20} />
        <h2 className="text-lg font-bold text-gray-800">Weekly Activity</h2>
      </div>
      <div className="h-48">
        <ResponsiveContainer width="100%" height="100%">
          <BarChart data={last7Days}>
            <CartesianGrid strokeDasharray="3 3" stroke="#f3f4f6" />
            <XAxis dataKey="day" tick={{ fontSize: 12, fill: '#9ca3af' }} axisLine={false} tickLine={false} />
            <YAxis tick={{ fontSize: 12, fill: '#9ca3af' }} axisLine={false} tickLine={false} />
            <Tooltip contentStyle={{ borderRadius: '12px', border: 'none', boxShadow: '0 4px 12px rgba(0,0,0,0.1)', fontSize: '12px' }} />
            <Bar dataKey="sessions" radius={[6, 6, 0, 0]}>
              {last7Days.map((entry, index) => (
                <Cell key={index} fill={entry.isToday ? '#f43f5e' : '#e5e7eb'} />
              ))}
            </Bar>
          </BarChart>
        </ResponsiveContainer>
      </div>
      <div className="flex justify-between mt-4 text-xs text-gray-400">
        <span>Last 7 days</span>
        <span className="flex items-center gap-1"><span className="w-2 h-2 bg-rose-500 rounded-full"></span> Today</span>
      </div>
    </div>
  );
}
