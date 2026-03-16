import React, { useState, useEffect } from 'react';
import {
    Search, Calendar, Download, ChevronDown, ChevronUp, Receipt,
    IndianRupee, ShoppingBag, Users, TrendingUp, Filter, X
} from 'lucide-react';
import api from '../api';
import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';

const Sales = () => {
    const [sales, setSales] = useState([]);
    const [loading, setLoading] = useState(true);
    const [searchTerm, setSearchTerm] = useState('');
    const [selectedMonth, setSelectedMonth] = useState(new Date().getMonth() + 1);
    const [selectedYear, setSelectedYear] = useState(new Date().getFullYear());
    const [expandedSale, setExpandedSale] = useState(null);
    const [reportData, setReportData] = useState(null);
    const [generatingPdf, setGeneratingPdf] = useState(false);
    const [viewMode, setViewMode] = useState('all'); // 'all' or 'monthly'

    const months = [
        { value: 1, label: 'January' }, { value: 2, label: 'February' },
        { value: 3, label: 'March' }, { value: 4, label: 'April' },
        { value: 5, label: 'May' }, { value: 6, label: 'June' },
        { value: 7, label: 'July' }, { value: 8, label: 'August' },
        { value: 9, label: 'September' }, { value: 10, label: 'October' },
        { value: 11, label: 'November' }, { value: 12, label: 'December' },
    ];

    const fetchSales = async () => {
        setLoading(true);
        try {
            const params = {};
            if (viewMode === 'monthly') {
                params.month = selectedMonth;
                params.year = selectedYear;
            }
            if (searchTerm) params.search = searchTerm;

            const res = await api.get('/sales', { params });
            setSales(res.data);
        } catch (error) {
            console.error('Failed to fetch sales:', error);
            // Mock data
            setSales([
                {
                    _id: '1', date: new Date().toISOString(),
                    items: [{ name: 'Milk 1L', quantity: 2, price: 60 }, { name: 'Bread', quantity: 1, price: 40 }],
                    totalAmount: 160, customerPhone: '9876543210', paymentMethod: 'UPI', discount: 0
                },
                {
                    _id: '2', date: new Date(Date.now() - 86400000).toISOString(),
                    items: [{ name: 'Apple 1kg', quantity: 3, price: 120 }],
                    totalAmount: 360, customerPhone: '', paymentMethod: 'Cash', discount: 10
                },
                {
                    _id: '3', date: new Date(Date.now() - 172800000).toISOString(),
                    items: [{ name: 'Rice 5kg', quantity: 1, price: 450 }, { name: 'Dal 1kg', quantity: 2, price: 80 }],
                    totalAmount: 610, customerPhone: '8765432109', paymentMethod: 'UPI', discount: 0
                },
            ]);
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        fetchSales();
    }, [selectedMonth, selectedYear, viewMode]);

    const handleSearch = () => {
        fetchSales();
    };

    const filteredSales = sales.filter(sale => {
        if (!searchTerm) return true;
        const term = searchTerm.toLowerCase();
        return (
            sale.customerPhone?.toLowerCase().includes(term) ||
            sale.items.some(item => item.name.toLowerCase().includes(term)) ||
            sale.paymentMethod?.toLowerCase().includes(term)
        );
    });

    // Stats
    const totalRevenue = filteredSales.reduce((sum, s) => sum + s.totalAmount, 0);
    const totalOrders = filteredSales.length;
    const avgOrderValue = totalOrders > 0 ? Math.round(totalRevenue / totalOrders) : 0;
    const customersWithPhone = filteredSales.filter(s => s.customerPhone).length;

    const generatePDF = async () => {
        setGeneratingPdf(true);
        try {
            // Try to get report data from backend
            let data;
            try {
                const res = await api.get('/sales/report', { params: { month: selectedMonth, year: selectedYear } });
                data = res.data;
            } catch {
                // Use current filtered sales as fallback
                data = null;
            }

            const doc = new jsPDF();
            const monthName = months.find(m => m.value === selectedMonth)?.label;

            // Header
            doc.setFillColor(15, 23, 42);
            doc.rect(0, 0, 210, 45, 'F');
            doc.setTextColor(34, 197, 94);
            doc.setFontSize(22);
            doc.text('SuperManage PRO', 14, 20);
            doc.setFontSize(12);
            doc.setTextColor(148, 163, 184);
            doc.text(`Monthly Sales Report — ${monthName} ${selectedYear}`, 14, 30);
            doc.setTextColor(100, 116, 139);
            doc.text(`Generated: ${new Date().toLocaleDateString('en-IN', { day: 'numeric', month: 'long', year: 'numeric' })}`, 14, 38);

            doc.setTextColor(30, 41, 59);
            let y = 55;

            // Summary section
            doc.setFontSize(14);
            doc.setFont(undefined, 'bold');
            doc.text('Summary', 14, y);
            y += 10;

            doc.setFontSize(10);
            doc.setFont(undefined, 'normal');

            const salesData = data?.sales || filteredSales;
            const rev = data?.totalRevenue ?? totalRevenue;
            const txns = data?.totalTransactions ?? totalOrders;
            const aov = data?.avgOrderValue ?? avgOrderValue;
            const disc = data?.totalDiscount ?? 0;

            const summaryData = [
                ['Total Revenue', `Rs.${rev.toLocaleString()}`],
                ['Total Transactions', txns.toString()],
                ['Average Order Value', `Rs.${aov.toLocaleString()}`],
                ['Total Discounts Given', `Rs.${disc.toLocaleString()}`],
            ];

            if (data?.paymentSplit) {
                summaryData.push(['UPI Revenue', `Rs.${data.paymentSplit.upi.toLocaleString()}`]);
                summaryData.push(['Cash Revenue', `Rs.${data.paymentSplit.cash.toLocaleString()}`]);
            }

            autoTable(doc, {
                startY: y,
                head: [['Metric', 'Value']],
                body: summaryData,
                theme: 'grid',
                headStyles: { fillColor: [34, 197, 94], textColor: 255, fontStyle: 'bold' },
                styles: { fontSize: 10, cellPadding: 4 },
                margin: { left: 14 },
            });

            y = doc.lastAutoTable.finalY + 15;

            // Top products
            if (data?.topProducts && data.topProducts.length > 0) {
                doc.setFontSize(14);
                doc.setFont(undefined, 'bold');
                doc.text('Top Selling Products', 14, y);
                y += 8;

                autoTable(doc, {
                    startY: y,
                    head: [['Product', 'Qty Sold', 'Revenue']],
                    body: data.topProducts.map(p => [p.name, p.quantity.toString(), `Rs.${p.revenue.toLocaleString()}`]),
                    theme: 'striped',
                    headStyles: { fillColor: [34, 197, 94], textColor: 255, fontStyle: 'bold' },
                    styles: { fontSize: 9, cellPadding: 3 },
                    margin: { left: 14 },
                });

                y = doc.lastAutoTable.finalY + 15;
            }

            // Sales detail table
            if (y > 240) { doc.addPage(); y = 20; }
            doc.setFontSize(14);
            doc.setFont(undefined, 'bold');
            doc.text('Transaction Details', 14, y);
            y += 8;

            const tableBody = salesData.map(sale => [
                new Date(sale.date).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' }),
                new Date(sale.date).toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' }),
                sale.items.map(i => `${i.name} x${i.quantity}`).join(', '),
                sale.customerPhone || '—',
                sale.paymentMethod || 'Cash',
                `Rs.${sale.totalAmount.toLocaleString()}`
            ]);

            autoTable(doc, {
                startY: y,
                head: [['Date', 'Time', 'Items', 'Customer', 'Payment', 'Amount']],
                body: tableBody,
                theme: 'striped',
                headStyles: { fillColor: [34, 197, 94], textColor: 255, fontStyle: 'bold' },
                styles: { fontSize: 8, cellPadding: 3, overflow: 'linebreak' },
                columnStyles: {
                    2: { cellWidth: 55 },
                    3: { cellWidth: 25 },
                },
                margin: { left: 14 },
            });

            // Footer
            const pageCount = doc.internal.getNumberOfPages();
            for (let i = 1; i <= pageCount; i++) {
                doc.setPage(i);
                doc.setFontSize(8);
                doc.setTextColor(150);
                doc.text(`Page ${i} of ${pageCount} — SuperManage PRO`, 14, doc.internal.pageSize.height - 10);
            }

            doc.save(`SuperManage_Report_${monthName}_${selectedYear}.pdf`);
        } catch (error) {
            console.error('PDF generation failed:', error);
            alert('Failed to generate PDF. Please try again.');
        } finally {
            setGeneratingPdf(false);
        }
    };

    const formatDate = (dateStr) => {
        return new Date(dateStr).toLocaleDateString('en-IN', {
            day: '2-digit', month: 'short', year: 'numeric'
        });
    };

    const formatTime = (dateStr) => {
        return new Date(dateStr).toLocaleTimeString('en-IN', {
            hour: '2-digit', minute: '2-digit'
        });
    };

    return (
        <div className="space-y-6 animate-in fade-in slide-in-from-bottom-4 duration-700">
            <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
                <div>
                    <h2 className="text-3xl font-bold bg-clip-text text-transparent bg-gradient-to-r from-white to-slate-400">
                        Sales History
                    </h2>
                    <p className="text-slate-400 mt-1">Track all transactions with detailed insights.</p>
                </div>
                <button
                    onClick={generatePDF}
                    disabled={generatingPdf}
                    className="btn-primary flex items-center gap-2 disabled:opacity-50"
                >
                    <Download size={18} />
                    {generatingPdf ? 'Generating...' : 'Download Monthly PDF'}
                </button>
            </div>

            {/* Stats Strip */}
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                <div className="glass-panel p-4 relative overflow-hidden group">
                    <div className="absolute top-0 right-0 w-20 h-20 bg-primary-500/10 rounded-full blur-2xl -mr-6 -mt-6 transition-transform group-hover:scale-150 duration-700"></div>
                    <div className="flex items-center gap-3">
                        <div className="p-2 bg-primary-500/10 rounded-lg text-primary-500">
                            <IndianRupee size={20} />
                        </div>
                        <div>
                            <p className="text-xs text-slate-400 font-medium">Revenue</p>
                            <p className="text-xl font-bold text-slate-100">₹{totalRevenue.toLocaleString()}</p>
                        </div>
                    </div>
                </div>
                <div className="glass-panel p-4 relative overflow-hidden group">
                    <div className="absolute top-0 right-0 w-20 h-20 bg-blue-500/10 rounded-full blur-2xl -mr-6 -mt-6 transition-transform group-hover:scale-150 duration-700"></div>
                    <div className="flex items-center gap-3">
                        <div className="p-2 bg-blue-500/10 rounded-lg text-blue-400">
                            <ShoppingBag size={20} />
                        </div>
                        <div>
                            <p className="text-xs text-slate-400 font-medium">Orders</p>
                            <p className="text-xl font-bold text-slate-100">{totalOrders}</p>
                        </div>
                    </div>
                </div>
                <div className="glass-panel p-4 relative overflow-hidden group">
                    <div className="absolute top-0 right-0 w-20 h-20 bg-amber-500/10 rounded-full blur-2xl -mr-6 -mt-6 transition-transform group-hover:scale-150 duration-700"></div>
                    <div className="flex items-center gap-3">
                        <div className="p-2 bg-amber-500/10 rounded-lg text-amber-400">
                            <TrendingUp size={20} />
                        </div>
                        <div>
                            <p className="text-xs text-slate-400 font-medium">Avg Order</p>
                            <p className="text-xl font-bold text-slate-100">₹{avgOrderValue.toLocaleString()}</p>
                        </div>
                    </div>
                </div>
                <div className="glass-panel p-4 relative overflow-hidden group">
                    <div className="absolute top-0 right-0 w-20 h-20 bg-violet-500/10 rounded-full blur-2xl -mr-6 -mt-6 transition-transform group-hover:scale-150 duration-700"></div>
                    <div className="flex items-center gap-3">
                        <div className="p-2 bg-violet-500/10 rounded-lg text-violet-400">
                            <Users size={20} />
                        </div>
                        <div>
                            <p className="text-xs text-slate-400 font-medium">Customers</p>
                            <p className="text-xl font-bold text-slate-100">{customersWithPhone}</p>
                        </div>
                    </div>
                </div>
            </div>

            {/* Filters */}
            <div className="glass-panel p-4">
                <div className="flex flex-col md:flex-row gap-4 items-center">
                    {/* View mode toggle */}
                    <div className="flex rounded-xl bg-dark-900 p-1 border border-dark-700">
                        <button
                            onClick={() => setViewMode('all')}
                            className={`px-4 py-2 text-sm font-medium rounded-lg transition-colors ${viewMode === 'all'
                                ? 'bg-primary-500 text-white shadow-sm'
                                : 'text-slate-400 hover:text-white hover:bg-dark-700'
                                }`}
                        >
                            All Sales
                        </button>
                        <button
                            onClick={() => setViewMode('monthly')}
                            className={`px-4 py-2 text-sm font-medium rounded-lg transition-colors ${viewMode === 'monthly'
                                ? 'bg-primary-500 text-white shadow-sm'
                                : 'text-slate-400 hover:text-white hover:bg-dark-700'
                                }`}
                        >
                            <Calendar size={14} className="inline mr-1 -mt-0.5" />
                            Monthly
                        </button>
                    </div>

                    {viewMode === 'monthly' && (
                        <div className="flex gap-2">
                            <select
                                value={selectedMonth}
                                onChange={(e) => setSelectedMonth(parseInt(e.target.value))}
                                className="input-field py-2 text-sm"
                            >
                                {months.map(m => (
                                    <option key={m.value} value={m.value}>{m.label}</option>
                                ))}
                            </select>
                            <select
                                value={selectedYear}
                                onChange={(e) => setSelectedYear(parseInt(e.target.value))}
                                className="input-field py-2 text-sm"
                            >
                                {[2024, 2025, 2026, 2027].map(y => (
                                    <option key={y} value={y}>{y}</option>
                                ))}
                            </select>
                        </div>
                    )}

                    <div className="relative flex-1 max-w-sm">
                        <input
                            type="text"
                            placeholder="Search by product, phone, payment..."
                            className="input-field w-full pl-10 py-2 text-sm"
                            value={searchTerm}
                            onChange={(e) => setSearchTerm(e.target.value)}
                            onKeyDown={(e) => e.key === 'Enter' && handleSearch()}
                        />
                        <Search size={16} className="absolute left-3 top-2.5 text-slate-400" />
                        {searchTerm && (
                            <button onClick={() => { setSearchTerm(''); fetchSales(); }} className="absolute right-3 top-2.5 text-slate-400 hover:text-white">
                                <X size={16} />
                            </button>
                        )}
                    </div>
                </div>
            </div>

            {/* Sales Table */}
            <div className="glass-panel p-6">
                {loading ? (
                    <div className="py-16 text-center text-slate-400 animate-pulse text-lg">Loading sales data...</div>
                ) : filteredSales.length === 0 ? (
                    <div className="py-16 text-center text-slate-500">
                        <Receipt size={48} className="mx-auto mb-4 opacity-20" />
                        <p className="text-lg font-medium">No sales found</p>
                        <p className="text-sm mt-1">Try adjusting your filters or date range.</p>
                    </div>
                ) : (
                    <div className="overflow-x-auto">
                        <table className="w-full text-left border-collapse">
                            <thead>
                                <tr className="border-b border-dark-700 text-slate-400 uppercase text-xs tracking-wider">
                                    <th className="pb-4 pl-4 font-medium">Date & Time</th>
                                    <th className="pb-4 font-medium">Items</th>
                                    <th className="pb-4 font-medium">Customer</th>
                                    <th className="pb-4 font-medium">Payment</th>
                                    <th className="pb-4 font-medium">Discount</th>
                                    <th className="pb-4 font-medium text-right pr-4">Amount</th>
                                    <th className="pb-4 font-medium w-10"></th>
                                </tr>
                            </thead>
                            <tbody>
                                {filteredSales.map((sale) => (
                                    <React.Fragment key={sale._id}>
                                        <tr
                                            className="border-b border-dark-700/50 hover:bg-dark-700/30 transition-colors cursor-pointer"
                                            onClick={() => setExpandedSale(expandedSale === sale._id ? null : sale._id)}
                                        >
                                            <td className="py-4 pl-4">
                                                <div className="font-medium text-slate-200 text-sm">{formatDate(sale.date)}</div>
                                                <div className="text-xs text-slate-500">{formatTime(sale.date)}</div>
                                            </td>
                                            <td className="py-4 text-slate-300 text-sm">
                                                {sale.items.length === 1
                                                    ? sale.items[0].name
                                                    : `${sale.items[0].name} +${sale.items.length - 1} more`}
                                            </td>
                                            <td className="py-4">
                                                {sale.customerPhone ? (
                                                    <span className="text-sm text-slate-200 font-mono">{sale.customerPhone}</span>
                                                ) : (
                                                    <span className="text-xs text-slate-500 italic">Walk-in</span>
                                                )}
                                            </td>
                                            <td className="py-4">
                                                <span className={`px-3 py-1 rounded-full text-xs font-bold ${sale.paymentMethod === 'UPI'
                                                    ? 'bg-blue-500/10 text-blue-400 border border-blue-500/20'
                                                    : 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/20'
                                                    }`}>
                                                    {sale.paymentMethod || 'Cash'}
                                                </span>
                                            </td>
                                            <td className="py-4 text-sm">
                                                {sale.discount > 0 ? (
                                                    <span className="text-amber-400 font-medium">₹{sale.discount}</span>
                                                ) : (
                                                    <span className="text-slate-600">—</span>
                                                )}
                                            </td>
                                            <td className="py-4 text-right pr-4">
                                                <span className="text-primary-400 font-bold text-lg">₹{sale.totalAmount.toLocaleString()}</span>
                                            </td>
                                            <td className="py-4 text-slate-400">
                                                {expandedSale === sale._id ? <ChevronUp size={16} /> : <ChevronDown size={16} />}
                                            </td>
                                        </tr>
                                        {expandedSale === sale._id && (
                                            <tr className="bg-dark-800/50">
                                                <td colSpan="7" className="p-4">
                                                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                                                        <div>
                                                            <h4 className="text-xs text-slate-400 font-medium uppercase tracking-wider mb-2">Items Purchased</h4>
                                                            <div className="space-y-2">
                                                                {sale.items.map((item, idx) => (
                                                                    <div key={idx} className="flex justify-between items-center bg-dark-900/50 rounded-lg px-3 py-2 border border-dark-700/50">
                                                                        <span className="text-sm text-slate-200">{item.name}</span>
                                                                        <div className="text-right">
                                                                            <span className="text-xs text-slate-400 mr-3">x{item.quantity}</span>
                                                                            <span className="text-sm font-medium text-primary-400">₹{(item.price * item.quantity).toLocaleString()}</span>
                                                                        </div>
                                                                    </div>
                                                                ))}
                                                            </div>
                                                        </div>
                                                        <div>
                                                            <h4 className="text-xs text-slate-400 font-medium uppercase tracking-wider mb-2">Transaction Details</h4>
                                                            <div className="space-y-2 text-sm">
                                                                <div className="flex justify-between bg-dark-900/50 rounded-lg px-3 py-2 border border-dark-700/50">
                                                                    <span className="text-slate-400">Transaction ID</span>
                                                                    <span className="text-slate-200 font-mono text-xs">{sale._id}</span>
                                                                </div>
                                                                <div className="flex justify-between bg-dark-900/50 rounded-lg px-3 py-2 border border-dark-700/50">
                                                                    <span className="text-slate-400">Payment Method</span>
                                                                    <span className="text-slate-200">{sale.paymentMethod || 'Cash'}</span>
                                                                </div>
                                                                <div className="flex justify-between bg-dark-900/50 rounded-lg px-3 py-2 border border-dark-700/50">
                                                                    <span className="text-slate-400">Customer Phone</span>
                                                                    <span className="text-slate-200">{sale.customerPhone || 'Not provided'}</span>
                                                                </div>
                                                                {sale.discount > 0 && (
                                                                    <div className="flex justify-between bg-dark-900/50 rounded-lg px-3 py-2 border border-dark-700/50">
                                                                        <span className="text-slate-400">Discount Applied</span>
                                                                        <span className="text-amber-400 font-medium">₹{sale.discount}</span>
                                                                    </div>
                                                                )}
                                                            </div>
                                                        </div>
                                                    </div>
                                                </td>
                                            </tr>
                                        )}
                                    </React.Fragment>
                                ))}
                            </tbody>
                        </table>
                    </div>
                )}
            </div>
        </div>
    );
};

export default Sales;
