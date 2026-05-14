import React from 'react';
import { useQuery } from '@tanstack/react-query';
import api from '../services/api';
import { PieChart, Pie, Cell, ResponsiveContainer, Tooltip, Legend } from 'recharts';
import { Package, AlertTriangle, AlertCircle, CheckCircle } from 'lucide-react';
import dayjs from 'dayjs';

const fetchStats = async () => {
  const { data } = await api.get('/pantry/stats');
  return data;
};

const fetchItems = async () => {
  const { data } = await api.get('/pantry');
  return data;
};

const COLORS = ['#2D9B6F', '#F59E0B', '#EF4444', '#3B82F6', '#8B5CF6', '#EC4899', '#14B8A6'];

export default function DashboardPage() {
  const { data: stats, isLoading: statsLoading } = useQuery({
    queryKey: ['pantryStats'],
    queryFn: fetchStats,
    staleTime: 60000,
  });

  const { data: items, isLoading: itemsLoading } = useQuery({
    queryKey: ['pantryItems'],
    queryFn: fetchItems,
    staleTime: 60000,
  });

  if (statsLoading || itemsLoading) {
    return <div className="animate-pulse flex items-center justify-center min-h-[50vh]">Loading dashboard...</div>;
  }

  // Prepare chart data
  const categoryData = Object.entries(stats?.categoryCounts || {}).map(([name, value]) => ({
    name,
    value,
  }));

  // Prepare expiry timeline (sort items by expiry date)
  const expiringItems = items
    ?.filter(item => item.expiryDate && !item.isConsumed)
    .sort((a, b) => new Date(a.expiryDate) - new Date(b.expiryDate))
    .slice(0, 5);

  const getExpiryColor = (date) => {
    const diff = dayjs(date).diff(dayjs(), 'day');
    if (diff < 0) return 'text-destructive bg-destructive/10';
    if (diff <= 3) return 'text-warning bg-warning/10';
    return 'text-success bg-success/10';
  };

  const getExpiryText = (date) => {
    const diff = dayjs(date).diff(dayjs(), 'day');
    if (diff < 0) return 'Expired';
    if (diff === 0) return 'Expires today';
    return `Expires in ${diff} day(s)`;
  };

  return (
    <div className="space-y-6">
      <h1 className="text-3xl font-bold font-serif">Dashboard</h1>
      
      {/* Stats Cards */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="p-6 bg-card rounded-xl border shadow-sm flex items-center space-x-4">
          <div className="p-3 bg-primary/10 text-primary rounded-full">
            <Package size={24} />
          </div>
          <div>
            <p className="text-sm font-medium text-muted-foreground">Total Items</p>
            <h3 className="text-2xl font-bold">{stats?.totalItems || 0}</h3>
          </div>
        </div>
        
        <div className="p-6 bg-card rounded-xl border shadow-sm flex items-center space-x-4">
          <div className="p-3 bg-warning/10 text-warning rounded-full">
            <AlertTriangle size={24} />
          </div>
          <div>
            <p className="text-sm font-medium text-muted-foreground">Expiring Soon</p>
            <h3 className="text-2xl font-bold">{stats?.expiringSoon || 0}</h3>
          </div>
        </div>
        
        <div className="p-6 bg-card rounded-xl border shadow-sm flex items-center space-x-4 border-destructive/20">
          <div className="p-3 bg-destructive/10 text-destructive rounded-full">
            <AlertCircle size={24} />
          </div>
          <div>
            <p className="text-sm font-medium text-muted-foreground">Expired</p>
            <h3 className="text-2xl font-bold text-destructive">{stats?.expired || 0}</h3>
          </div>
        </div>
        
        <div className="p-6 bg-card rounded-xl border shadow-sm flex items-center space-x-4">
          <div className="p-3 bg-success/10 text-success rounded-full">
            <CheckCircle size={24} />
          </div>
          <div>
            <p className="text-sm font-medium text-muted-foreground">Used This Week</p>
            <h3 className="text-2xl font-bold">{stats?.usedThisWeek || 0}</h3>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Expiry Timeline */}
        <div className="bg-card p-6 rounded-xl border shadow-sm">
          <h2 className="text-xl font-semibold mb-4 font-serif">Expiry Timeline</h2>
          {expiringItems?.length > 0 ? (
            <div className="space-y-4">
              {expiringItems.map(item => (
                <div key={item.id} className="flex items-center justify-between p-3 rounded-lg border hover:bg-muted/50 transition-colors">
                  <div>
                    <p className="font-medium">{item.name}</p>
                    <p className="text-sm text-muted-foreground">{item.quantity} {item.unit} • {item.location}</p>
                  </div>
                  <div className={`px-3 py-1 rounded-full text-xs font-bold ${getExpiryColor(item.expiryDate)}`}>
                    {getExpiryText(item.expiryDate)}
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <p className="text-muted-foreground py-8 text-center border border-dashed rounded-lg">No items expiring soon! 🎉</p>
          )}
        </div>

        {/* Category Breakdown */}
        <div className="bg-card p-6 rounded-xl border shadow-sm">
          <h2 className="text-xl font-semibold mb-4 font-serif">Categories</h2>
          {categoryData.length > 0 ? (
            <div className="h-64">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={categoryData}
                    cx="50%"
                    cy="50%"
                    innerRadius={60}
                    outerRadius={80}
                    paddingAngle={5}
                    dataKey="value"
                  >
                    {categoryData.map((entry, index) => (
                      <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                    ))}
                  </Pie>
                  <Tooltip 
                    contentStyle={{ borderRadius: '8px', border: 'none', boxShadow: '0 4px 6px -1px rgb(0 0 0 / 0.1)' }}
                  />
                  <Legend />
                </PieChart>
              </ResponsiveContainer>
            </div>
          ) : (
            <p className="text-muted-foreground py-8 text-center border border-dashed rounded-lg">Your pantry is empty.</p>
          )}
        </div>
      </div>
    </div>
  );
}
