import React, { useState, useEffect } from 'react';
import {
    BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer,
    LineChart, Line, PieChart, Pie, Cell, Legend, AreaChart, Area
} from 'recharts';
import { TrendingUp, Package, AlertTriangle, IndianRupee, ShoppingBag, Users, Zap, ArrowUpRight } from 'lucide-react';
import { useLocation } from 'react-router-dom';
import api from '../api';

const COLORS = ['#22c55e', '#3b82f6', '#f59e0b', '#ef4444', '#8b5cf6', '#06b6d4', '#ec4899'];

const StatCard = ({ title, value, icon: Icon, trend, color = 'primary', subtitle }) => {
    const colorMap = {
        primary: 'primary-500',
        blue: 'blue-500',
        amber: 'amber-500',
        violet: 'violet-500',
        rose: 'rose-500',
        cyan: 'cyan-500',
    };
    const c = colorMap[color] || 'primary-500';

    return (
        <div className="glass-panel p-6 relative overflow-hidden group hover:border-dark-600 transition-all duration-300">
            <div className={`absolute top-0 right-0 w-32 h-32 bg-${c}/10 rounded-full blur-3xl -mr-10 -mt-10 transition-transform group-hover:scale-150 duration-700`}></div>
            <div className="flex justify-between items-start">
                <div>
                    <p className="text-slate-400 text-sm font-medium mb-1">{title}</p>
                    <h3 className="text-3xl font-bold">{value}</h3>
                    {subtitle && <p className="text-xs text-slate-500 mt-1">{subtitle}</p>}
                </div>
                <div className={`p-3 bg-dark-700/50 rounded-xl text-${c} border border-dark-600 shadow-inner`}>
                    <Icon size={24} />
                </div>
            </div>
            {trend && (
                <div className="mt-4 flex items-center text-sm">
                    <ArrowUpRight size={16} className={`text-${c} mr-1`} />
                    <span className={`text-${c} font-medium`}>+{trend}%</span>
                    <span className="text-slate-500 ml-2">vs last month</span>
                </div>
            )}
        </div>
    );
};

const CustomTooltip = ({ active, payload, label }) => {
    if (active && payload && payload.length) {
        return (
            <div className="bg-dark-800 border border-dark-700 rounded-lg p-3 shadow-xl">
                <p className="text-slate-300 text-sm font-medium mb-1">{label}</p>
                {payload.map((p, i) => (
                    <p key={i} className="text-sm font-bold" style={{ color: p.color }}>
                        ₹{p.value?.toLocaleString()}
                    </p>
                ))}
            </div>
        );
    }
    return null;
};

const Dashboard = () => {
    const [data, setData] = useState({
        totalProducts: 0,
        totalSales: 0,
        totalRevenue: 0,
        averageOrderValue: 0,
        todaySalesCount: 0,
        todayRevenue: 0,
        lowStockAlerts: [],
        monthlySales: [],
        stockByCategory: [],
        topProducts: [],
        dailySales: [],
        paymentSplit: { upi: 0, cash: 0 }
    });
    const [loading, setLoading] = useState(true);
    const location = useLocation();

    useEffect(() => {
        const fetchDashboard = async () => {
            try {
                const res = await api.get('/dashboard');
                setData(res.data);
            } catch (error) {
                console.error("Failed to fetch dashboard, using mock data");
                setData({
                    totalProducts: 145,
                    totalSales: 89,
                    totalRevenue: 124500,
                    averageOrderValue: 1399,
                    todaySalesCount: 12,
                    todayRevenue: 18500,
                    lowStockAlerts: [
                        { _id: '1', name: 'Milk 1L', quantity: 2 },
                        { _id: '2', name: 'Whole Wheat Bread', quantity: 4 },
                        { _id: '3', name: 'Butter 500g', quantity: 3 },
                    ],
                    monthlySales: [
                        { name: 'Jan', total: 40000 },
                        { name: 'Feb', total: 30000 },
                        { name: 'Mar', total: 54500 },
                        { name: 'Apr', total: 45000 },
                        { name: 'May', total: 62000 },
                        { name: 'Jun', total: 48000 },
                    ],
                    stockByCategory: [
                        { name: 'Dairy', value: 400 },
                        { name: 'Bakery', value: 300 },
                        { name: 'Produce', value: 800 },
                        { name: 'Beverages', value: 600 },
                        { name: 'Staples', value: 500 },
                    ],
                    topProducts: [
                        { name: 'Milk 1L', qty: 120, revenue: 7200 },
                        { name: 'Bread', qty: 95, revenue: 3800 },
                        { name: 'Rice 5kg', qty: 60, revenue: 27000 },
                        { name: 'Apple 1kg', qty: 55, revenue: 6600 },
                        { name: 'Oil 1L', qty: 45, revenue: 5850 },
                    ],
                    dailySales: Array.from({ length: 12 }, (_, i) => ({
                        day: `Day ${i + 1}`,
                        total: Math.round(3000 + Math.random() * 12000)
                    })),
                    paymentSplit: { upi: 78500, cash: 46000 }
                });
            } finally {
                setLoading(false);
            }
        };
        fetchDashboard();
    }, [location.pathname]);

    if (loading) return <div className="animate-pulse text-center mt-20 text-xl font-medium text-slate-400">Loading Dashboard...</div>;

    const upiPercent = data.paymentSplit.upi + data.paymentSplit.cash > 0
        ? Math.round((data.paymentSplit.upi / (data.paymentSplit.upi + data.paymentSplit.cash)) * 100)
        : 0;

    return (
        <div className="space-y-8 animate-in fade-in slide-in-from-bottom-4 duration-700">
            <div>
                <h2 className="text-3xl font-bold bg-clip-text text-transparent bg-gradient-to-r from-white to-slate-400">
                    Overview
                </h2>
                <p className="text-slate-400 mt-1">Your business performance at a glance.</p>
            </div>

            {/* Stat Cards */}
            <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-5">
                <StatCard title="Total Revenue" value={`₹${data.totalRevenue.toLocaleString()}`} icon={IndianRupee} trend="12.5" color="primary" />
                <StatCard title="Total Sales" value={data.totalSales} icon={TrendingUp} trend="8.2" color="blue" />
                <StatCard title="Today's Sales" value={data.todaySalesCount} icon={Zap} color="amber" subtitle={`₹${(data.todayRevenue || 0).toLocaleString()} today`} />
                <StatCard title="Avg Order Value" value={`₹${(data.averageOrderValue || 0).toLocaleString()}`} icon={ShoppingBag} color="violet" />
            </div>

            {/* Charts Row 1 */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                <div className="glass-panel p-6">
                    <h3 className="text-lg font-bold mb-6 text-slate-200">Revenue Trend</h3>
                    <div className="h-72">
                        <ResponsiveContainer width="100%" height="100%">
                            <AreaChart data={data.monthlySales}>
                                <defs>
                                    <linearGradient id="colorRevenue" x1="0" y1="0" x2="0" y2="1">
                                        <stop offset="5%" stopColor="#22c55e" stopOpacity={0.3} />
                                        <stop offset="95%" stopColor="#22c55e" stopOpacity={0} />
                                    </linearGradient>
                                </defs>
                                <CartesianGrid strokeDasharray="3 3" stroke="#334155" vertical={false} />
                                <XAxis dataKey="name" stroke="#94a3b8" axisLine={false} tickLine={false} />
                                <YAxis stroke="#94a3b8" axisLine={false} tickLine={false} tickFormatter={(value) => `₹${(value / 1000).toFixed(0)}k`} />
                                <Tooltip content={<CustomTooltip />} />
                                <Area type="monotone" dataKey="total" stroke="#22c55e" strokeWidth={3} fill="url(#colorRevenue)" dot={{ r: 5, fill: '#22c55e', strokeWidth: 2, stroke: '#1e293b' }} activeDot={{ r: 7 }} />
                            </AreaChart>
                        </ResponsiveContainer>
                    </div>
                </div>

                {/* Daily Sales */}
                <div className="glass-panel p-6">
                    <h3 className="text-lg font-bold mb-6 text-slate-200">Daily Sales (This Month)</h3>
                    <div className="h-72">
                        <ResponsiveContainer width="100%" height="100%">
                            <BarChart data={data.dailySales}>
                                <CartesianGrid strokeDasharray="3 3" stroke="#334155" vertical={false} />
                                <XAxis dataKey="day" stroke="#94a3b8" axisLine={false} tickLine={false} tick={{ fontSize: 10 }} />
                                <YAxis stroke="#94a3b8" axisLine={false} tickLine={false} tickFormatter={(v) => `₹${(v / 1000).toFixed(0)}k`} />
                                <Tooltip content={<CustomTooltip />} />
                                <Bar dataKey="total" fill="#3b82f6" radius={[4, 4, 0, 0]} barSize={16} />
                            </BarChart>
                        </ResponsiveContainer>
                    </div>
                </div>
            </div>

            {/* Charts Row 2 */}
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                {/* Stock by Category */}
                <div className="glass-panel p-6 flex flex-col h-[400px]">
                    <div className="flex justify-between items-start mb-2 shrink-0">
                        <div>
                            <h3 className="text-lg font-bold text-slate-200">Stock Directory</h3>
                            <p className="text-xs text-slate-500 mt-1">{data.stockByCategory.length} recorded categories</p>
                        </div>
                        <div className="p-2 bg-indigo-500/10 text-indigo-400 rounded-lg">
                            <Package size={18} />
                        </div>
                    </div>
                    
                    <div className="relative h-44 mt-2 shrink-0">
                        <ResponsiveContainer width="100%" height="100%">
                            <PieChart>
                                <Pie
                                    data={data.stockByCategory}
                                    cx="50%"
                                    cy="50%"
                                    innerRadius={55}
                                    outerRadius={75}
                                    paddingAngle={4}
                                    dataKey="value"
                                    stroke="none"
                                >
                                    {data.stockByCategory.map((entry, index) => (
                                        <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} style={{ outline: 'none' }} />
                                    ))}
                                </Pie>
                                <Tooltip
                                    cursor={{ fill: 'transparent' }}
                                    contentStyle={{ backgroundColor: '#1e293b', borderColor: '#334155', borderRadius: '12px', boxShadow: '0 10px 15px -3px rgba(0, 0, 0, 0.5)' }}
                                    itemStyle={{ color: '#f8fafc', fontWeight: 'bold' }}
                                    labelStyle={{ display: 'none' }}
                                    formatter={(value, name) => [`${value} units`, name]}
                                />
                            </PieChart>
                        </ResponsiveContainer>
                        <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none">
                            <span className="text-xs text-slate-500 font-medium mb-0.5">Total Units</span>
                            <span className="text-2xl font-black text-white">
                                {data.stockByCategory.reduce((sum, item) => sum + item.value, 0).toLocaleString()}
                            </span>
                        </div>
                    </div>
                    
                    <div className="mt-4 flex-1 min-h-0 overflow-y-auto pr-1 space-y-2 custom-scrollbar">
                        {[...data.stockByCategory].sort((a,b) => b.value - a.value).map((entry, index) => {
                            const total = data.stockByCategory.reduce((sum, item) => sum + item.value, 0);
                            const percent = total > 0 ? ((entry.value / total) * 100).toFixed(1) : 0;
                            const colorIndex = data.stockByCategory.findIndex(e => e.name === entry.name); // Find original index for stable color
                            const color = COLORS[colorIndex % COLORS.length];
                            
                            return (
                                <div key={index} className="flex items-center justify-between p-2.5 rounded-lg bg-dark-800/40 border border-dark-700/50 hover:bg-dark-700/80 transition-all duration-200 group">
                                    <div className="flex items-center gap-3">
                                        <div className="w-3 h-3 rounded-full shadow-sm transition-transform group-hover:scale-125 duration-300" style={{ backgroundColor: color, boxShadow: `0 0 10px ${color}60` }}></div>
                                        <span className="text-sm font-medium text-slate-300 group-hover:text-white transition-colors">{entry.name}</span>
                                    </div>
                                    <div className="flex items-center gap-3">
                                        <span className="text-[10px] font-mono text-slate-500 bg-dark-900 px-1.5 py-0.5 rounded border border-dark-700">{percent}%</span>
                                        <span className="text-sm font-bold text-slate-200 min-w-[36px] text-right">{entry.value}</span>
                                    </div>
                                </div>
                            );
                        })}
                    </div>
                </div>

                {/* Top Selling Products */}
                <div className="glass-panel p-6">
                    <h3 className="text-lg font-bold mb-6 text-slate-200">Top Selling Products</h3>
                    <div className="space-y-3">
                        {(data.topProducts || []).map((product, idx) => (
                            <div key={idx} className="flex items-center gap-3 group">
                                <span className={`w-7 h-7 rounded-lg flex items-center justify-center text-xs font-bold ${idx === 0 ? 'bg-amber-500/20 text-amber-400' : idx === 1 ? 'bg-slate-400/20 text-slate-300' : idx === 2 ? 'bg-orange-500/20 text-orange-400' : 'bg-dark-700 text-slate-400'}`}>
                                    {idx + 1}
                                </span>
                                <div className="flex-1 min-w-0">
                                    <p className="text-sm font-medium text-slate-200 truncate group-hover:text-primary-400 transition-colors">{product.name}</p>
                                    <p className="text-xs text-slate-500">{product.qty} units sold</p>
                                </div>
                                <span className="text-sm font-bold text-primary-400">₹{product.revenue?.toLocaleString()}</span>
                            </div>
                        ))}
                        {(!data.topProducts || data.topProducts.length === 0) && (
                            <p className="text-slate-500 text-sm text-center py-4">No sales data yet</p>
                        )}
                    </div>
                </div>

                {/* Payment Split & Low Stock */}
                <div className="space-y-6">
                    {/* Payment Split */}
                    <div className="glass-panel p-6">
                        <h3 className="text-lg font-bold mb-4 text-slate-200">Payment Methods</h3>
                        <div className="space-y-3">
                            <div>
                                <div className="flex justify-between text-sm mb-1">
                                    <span className="text-blue-400 font-medium">UPI</span>
                                    <span className="text-slate-400">{upiPercent}%</span>
                                </div>
                                <div className="w-full bg-dark-700 rounded-full h-2.5">
                                    <div className="bg-gradient-to-r from-blue-500 to-blue-400 h-2.5 rounded-full transition-all duration-700" style={{ width: `${upiPercent}%` }}></div>
                                </div>
                                <p className="text-xs text-slate-500 mt-1">₹{data.paymentSplit.upi.toLocaleString()}</p>
                            </div>
                            <div>
                                <div className="flex justify-between text-sm mb-1">
                                    <span className="text-emerald-400 font-medium">Cash</span>
                                    <span className="text-slate-400">{100 - upiPercent}%</span>
                                </div>
                                <div className="w-full bg-dark-700 rounded-full h-2.5">
                                    <div className="bg-gradient-to-r from-emerald-500 to-emerald-400 h-2.5 rounded-full transition-all duration-700" style={{ width: `${100 - upiPercent}%` }}></div>
                                </div>
                                <p className="text-xs text-slate-500 mt-1">₹{data.paymentSplit.cash.toLocaleString()}</p>
                            </div>
                        </div>
                    </div>

                    {/* Low Stock Alerts */}
                    <div className="glass-panel p-6 border-l-4 border-l-rose-500">
                        <div className="flex items-center gap-2 mb-4 text-rose-500">
                            <AlertTriangle size={18} />
                            <h3 className="text-sm font-bold text-slate-200 uppercase tracking-wider">Low Stock Alerts</h3>
                        </div>
                        {data.lowStockAlerts.length > 0 ? (
                            <div className="space-y-2">
                                {data.lowStockAlerts.map(item => (
                                    <div key={item._id} className="flex justify-between items-center p-3 rounded-xl bg-dark-700/50 border border-dark-600/50 hover:bg-dark-700 transition-colors">
                                        <span className="font-medium text-sm text-slate-200">{item.name}</span>
                                        <span className="bg-rose-500/10 text-rose-500 text-xs py-1 px-2 rounded-full font-bold">
                                            {item.quantity} left
                                        </span>
                                    </div>
                                ))}
                            </div>
                        ) : (
                            <p className="text-slate-400 text-sm">All stocks are sufficient.</p>
                        )}
                    </div>
                </div>
            </div>
        </div>
    );
};

export default Dashboard;
