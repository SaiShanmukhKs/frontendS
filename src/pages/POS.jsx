import React, { useState, useEffect, useRef, useCallback } from 'react';
import {
    Search, ShoppingCart, IndianRupee, Trash2, Plus, Minus, CreditCard, UserCircle,
    CheckCircle2, Percent, Tag, Barcode, PauseCircle, PlayCircle, StickyNote,
    Hash, Pencil, Zap, Clock, AlertTriangle, X, Keyboard, Divide
} from 'lucide-react';
import { useLocation } from 'react-router-dom';
import { QRCodeSVG } from 'qrcode.react';
import { AuthContext } from '../context/AuthContext';
import api from '../api';

// ─── Category Color Map ───
const CATEGORY_COLORS = {
    Dairy: '#60a5fa',
    Bakery: '#f59e0b',
    Produce: '#34d399',
    Beverages: '#a78bfa',
    Staples: '#fb923c',
    Snacks: '#f472b6',
    Frozen: '#38bdf8',
    Household: '#94a3b8',
    Personal: '#e879f9',
};
const getCategoryColor = (cat) => CATEGORY_COLORS[cat] || '#64748b';

// ─── Numpad Modal ───
const NumpadModal = ({ product, onConfirm, onClose }) => {
    const [value, setValue] = useState('');
    const maxQty = product?.quantity || 99;

    const handleKey = (k) => {
        if (k === 'DEL') return setValue(v => v.slice(0, -1));
        if (k === 'OK') {
            const num = parseInt(value) || 0;
            if (num > 0 && num <= maxQty) onConfirm(num);
            else if (num > maxQty) alert(`Max stock: ${maxQty}`);
            return;
        }
        if (value.length < 4) setValue(v => v + k);
    };

    return (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm animate-fade-in" onClick={onClose}>
            <div className="bg-dark-800 border border-dark-700 rounded-2xl p-6 w-80 shadow-2xl" onClick={e => e.stopPropagation()}>
                <div className="flex justify-between items-center mb-4">
                    <h4 className="text-lg font-bold text-slate-200">Quick Add – {product?.name}</h4>
                    <button onClick={onClose} className="text-slate-400 hover:text-white"><X size={18} /></button>
                </div>
                <p className="text-xs text-slate-500 mb-2">Stock: {maxQty} available</p>
                <div className="bg-dark-900 rounded-xl p-4 text-center text-3xl font-bold text-primary-400 mb-4 min-h-[56px] border border-dark-700">
                    {value || <span className="text-slate-600">0</span>}
                </div>
                <div className="grid grid-cols-3 gap-2">
                    {['1', '2', '3', '4', '5', '6', '7', '8', '9', 'DEL', '0', 'OK'].map(k => (
                        <button
                            key={k}
                            onClick={() => handleKey(k)}
                            className={`numpad-btn ${k === 'OK'
                                ? 'bg-primary-600 hover:bg-primary-500 text-white'
                                : k === 'DEL'
                                    ? 'bg-rose-600/20 hover:bg-rose-600/40 text-rose-400'
                                    : 'bg-dark-700 hover:bg-dark-600 text-slate-200'
                                }`}
                        >
                            {k}
                        </button>
                    ))}
                </div>
            </div>
        </div>
    );
};

// ─── Low Stock Toast ───
const LowStockToast = ({ items, onClose }) => {
    if (!items || items.length === 0) return null;
    return (
        <div className="fixed bottom-6 right-6 z-50 bg-dark-800 border border-amber-500/40 rounded-xl px-5 py-4 shadow-2xl max-w-sm animate-slide-up">
            <div className="flex items-start gap-3">
                <AlertTriangle size={20} className="text-amber-400 mt-0.5 shrink-0" />
                <div className="flex-1">
                    <p className="font-bold text-amber-400 text-sm mb-1">Low Stock Alert</p>
                    {items.map((item, i) => (
                        <p key={i} className="text-xs text-slate-400">{item.name} — only <span className="text-amber-300 font-bold">{item.remaining}</span> left</p>
                    ))}
                </div>
                <button onClick={onClose} className="text-slate-500 hover:text-white"><X size={14} /></button>
            </div>
        </div>
    );
};

// ─── POS Component ───
const POS = () => {
    // Core state
    const [products, setProducts] = useState([]);
    const [searchTerm, setSearchTerm] = useState('');
    const [cart, setCart] = useState([]);
    const [isProcessing, setIsProcessing] = useState(false);
    const [successMessage, setSuccessMessage] = useState('');
    const [customerPhone, setCustomerPhone] = useState('');
    const [paymentMethod, setPaymentMethod] = useState('UPI');
    const [showQR, setShowQR] = useState(false);
    const [discount, setDiscount] = useState(0);
    const [discountType, setDiscountType] = useState('flat');
    const [showDiscount, setShowDiscount] = useState(false);
    const [selectedCategory, setSelectedCategory] = useState('All');

    // New advanced state
    const [barcodeInput, setBarcodeInput] = useState('');
    const [heldOrders, setHeldOrders] = useState([]);
    const [showHeldOrders, setShowHeldOrders] = useState(false);
    const [orderNotes, setOrderNotes] = useState('');
    const [showNumpad, setShowNumpad] = useState(false);
    const [numpadProduct, setNumpadProduct] = useState(null);
    const [splitMode, setSplitMode] = useState(false);
    const [splitUPI, setSplitUPI] = useState('');
    const [splitCash, setSplitCash] = useState('');
    const [recentProducts, setRecentProducts] = useState([]);
    const [lowStockAlerts, setLowStockAlerts] = useState([]);
    const [showShortcuts, setShowShortcuts] = useState(false);
    const [editingPriceId, setEditingPriceId] = useState(null);
    const [overridePrice, setOverridePrice] = useState('');

    const location = useLocation();
    const { user } = React.useContext(AuthContext);
    const searchRef = useRef(null);
    const barcodeRef = useRef(null);

    // Load products
    useEffect(() => {
        const fetchProducts = async () => {
            try {
                const res = await api.get('/products');
                setProducts(res.data);
            } catch (error) {
                console.error("Failed to fetch products:", error);
                if (products.length === 0) {
                    setProducts([
                        { _id: '1', name: 'Milk 1L', category: 'Dairy', price: 60, quantity: 45, sku: 'DAI-001' },
                        { _id: '2', name: 'Whole Wheat Bread', category: 'Bakery', price: 40, quantity: 20, sku: 'BAK-001' },
                        { _id: '3', name: 'Apple 1kg', category: 'Produce', price: 120, quantity: 30, sku: 'PRO-001' },
                        { _id: '4', name: 'Orange Juice 1L', category: 'Beverages', price: 90, quantity: 18, sku: 'BEV-001' },
                        { _id: '5', name: 'Cheddar Cheese 200g', category: 'Dairy', price: 180, quantity: 12, sku: 'DAI-002' },
                        { _id: '6', name: 'Rice 5kg', category: 'Staples', price: 450, quantity: 25, sku: 'STA-001' },
                    ]);
                }
            }
        };
        fetchProducts();
    }, [location.pathname]);

    // Load recent products from localStorage
    useEffect(() => {
        try {
            const stored = JSON.parse(localStorage.getItem('pos_recent_products') || '[]');
            setRecentProducts(stored);
        } catch { setRecentProducts([]); }
    }, []);

    // Keyboard shortcuts
    useEffect(() => {
        const handler = (e) => {
            if (e.key === 'F1') { e.preventDefault(); searchRef.current?.focus(); }
            if (e.key === 'F2') { e.preventDefault(); barcodeRef.current?.focus(); }
            if (e.key === 'F3') { e.preventDefault(); setShowHeldOrders(v => !v); }
            if (e.key === 'Escape') { setSearchTerm(''); setBarcodeInput(''); setShowNumpad(false); setShowShortcuts(false); setShowHeldOrders(false); }
        };
        window.addEventListener('keydown', handler);
        return () => window.removeEventListener('keydown', handler);
    }, []);

    const categories = ['All', ...new Set(products.map(p => p.category))];

    const filteredProducts = products.filter(p =>
        (p.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
            p.sku.toLowerCase().includes(searchTerm.toLowerCase())) &&
        p.quantity > 0 &&
        (selectedCategory === 'All' || p.category === selectedCategory)
    );

    // Save to recent products
    const saveToRecent = (product) => {
        const updated = [product, ...recentProducts.filter(p => p._id !== product._id)].slice(0, 8);
        setRecentProducts(updated);
        localStorage.setItem('pos_recent_products', JSON.stringify(updated));
    };

    const addToCart = (product, qty = 1) => {
        const existingItem = cart.find(item => item.product_id === product._id);
        if (existingItem) {
            if (existingItem.quantity + qty <= product.quantity) {
                setCart(cart.map(item =>
                    item.product_id === product._id ? { ...item, quantity: item.quantity + qty } : item
                ));
            } else {
                alert("Not enough stock available!");
            }
        } else {
            if (qty <= product.quantity) {
                setCart([...cart, {
                    product_id: product._id,
                    name: product.name,
                    price: product.price,
                    originalPrice: product.price,
                    quantity: qty,
                    maxStock: product.quantity
                }]);
            } else {
                alert("Not enough stock available!");
            }
        }
        saveToRecent(product);
    };

    // Barcode scan handler
    const handleBarcodeScan = (e) => {
        if (e.key === 'Enter' && barcodeInput.trim()) {
            const product = products.find(p => p.sku.toLowerCase() === barcodeInput.trim().toLowerCase());
            if (product && product.quantity > 0) {
                addToCart(product);
                setBarcodeInput('');
            } else {
                alert(product ? 'Product out of stock!' : 'Product not found for SKU: ' + barcodeInput);
            }
        }
    };

    // Numpad confirm
    const handleNumpadConfirm = (qty) => {
        if (numpadProduct) addToCart(numpadProduct, qty);
        setShowNumpad(false);
        setNumpadProduct(null);
    };

    const updateCartQuantity = (id, newQuantity) => {
        if (newQuantity <= 0) { removeFromCart(id); return; }
        const item = cart.find(i => i.product_id === id);
        if (newQuantity > item.maxStock) { alert("Not enough stock available!"); return; }
        setCart(cart.map(item =>
            item.product_id === id ? { ...item, quantity: newQuantity } : item
        ));
    };

    const removeFromCart = (id) => setCart(cart.filter(item => item.product_id !== id));

    // Price override
    const applyPriceOverride = (id) => {
        const newPrice = parseFloat(overridePrice);
        if (isNaN(newPrice) || newPrice < 0) return;
        setCart(cart.map(item =>
            item.product_id === id ? { ...item, price: newPrice } : item
        ));
        setEditingPriceId(null);
        setOverridePrice('');
    };

    // Hold / Recall
    const holdCurrentOrder = () => {
        if (cart.length === 0) return;
        setHeldOrders([...heldOrders, {
            id: Date.now(),
            cart: [...cart],
            customerPhone,
            orderNotes,
            discount,
            discountType,
            timestamp: new Date().toLocaleTimeString()
        }]);
        setCart([]);
        setCustomerPhone('');
        setOrderNotes('');
        setDiscount(0);
    };

    const recallOrder = (orderId) => {
        const order = heldOrders.find(o => o.id === orderId);
        if (!order) return;
        setCart(order.cart);
        setCustomerPhone(order.customerPhone);
        setOrderNotes(order.orderNotes);
        setDiscount(order.discount);
        setDiscountType(order.discountType);
        setHeldOrders(heldOrders.filter(o => o.id !== orderId));
        setShowHeldOrders(false);
    };

    const deleteHeldOrder = (orderId) => {
        setHeldOrders(heldOrders.filter(o => o.id !== orderId));
    };

    // Calculations
    const subtotal = cart.reduce((sum, item) => sum + (item.price * item.quantity), 0);
    const calcDiscount = () => discountType === 'percent' ? Math.round(subtotal * (discount / 100)) : discount;
    const discountAmount = calcDiscount();
    const totalAmount = Math.max(0, subtotal - discountAmount);
    const totalItemCount = cart.reduce((sum, item) => sum + item.quantity, 0);

    // Checkout
    const handleCheckout = async () => {
        if (cart.length === 0) return;

        // Split payment validation
        if (splitMode) {
            const upiAmt = parseFloat(splitUPI) || 0;
            const cashAmt = parseFloat(splitCash) || 0;
            if (Math.abs((upiAmt + cashAmt) - totalAmount) > 1) {
                alert(`Split amounts must equal ₹${totalAmount}. Currently: ₹${upiAmt + cashAmt}`);
                return;
            }
        }

        setIsProcessing(true);
        try {
            const saleData = {
                items: cart.map(item => ({ product_id: item.product_id, name: item.name, quantity: item.quantity, price: item.price })),
                totalAmount,
                customerPhone,
                paymentMethod: splitMode ? 'Split' : paymentMethod,
                discount: discountAmount,
                orderNotes,
                splitPayment: splitMode ? { upiAmount: parseFloat(splitUPI) || 0, cashAmount: parseFloat(splitCash) || 0 } : undefined,
            };
            await api.post('/sales', saleData);

            // Refetch products to update stock
            const res = await api.get('/products');
            setProducts(res.data);

            // Check for low stock items
            const lowItems = [];
            for (const cartItem of cart) {
                const updatedProduct = res.data.find(p => p._id === cartItem.product_id);
                if (updatedProduct && updatedProduct.quantity <= 5 && updatedProduct.quantity > 0) {
                    lowItems.push({ name: updatedProduct.name, remaining: updatedProduct.quantity });
                }
            }
            if (lowItems.length > 0) setLowStockAlerts(lowItems);

            if (!splitMode && paymentMethod === 'UPI') {
                setShowQR(true);
                setSuccessMessage('Sale recorded! Scan QR to pay via UPI.');
            } else {
                setSuccessMessage(splitMode ? 'Checkout successful! Split payment recorded.' : `Checkout successful! Paid via ${paymentMethod}.`);
                setTimeout(() => resetCheckout(), 3000);
            }
        } catch (error) {
            console.error('Checkout failed:', error);
            if (error.message === "Network Error") {
                if (!splitMode && paymentMethod === 'UPI') {
                    setShowQR(true);
                    setSuccessMessage('Sale recorded! Scan QR to pay. (Mock mode)');
                } else {
                    setSuccessMessage('Checkout successful! (Mock mode)');
                    setTimeout(() => resetCheckout(), 3000);
                }
            } else {
                alert('Checkout failed: ' + (error.response?.data?.message || error.message));
            }
        } finally {
            setIsProcessing(false);
        }
    };

    const handleBillComplete = () => {
        setSuccessMessage('Payment confirmed! Bill complete.');
        setTimeout(() => resetCheckout(), 2000);
    };

    const resetCheckout = () => {
        setSuccessMessage('');
        setShowQR(false);
        setCart([]);
        setCustomerPhone('');
        setPaymentMethod('UPI');
        setDiscount(0);
        setShowDiscount(false);
        setOrderNotes('');
        setSplitMode(false);
        setSplitUPI('');
        setSplitCash('');
    };

    return (
        <div className="animate-in fade-in slide-in-from-bottom-4 duration-700 h-[calc(100vh-6rem)] flex flex-col">
            {/* Header */}
            <div className="flex items-center justify-between mb-6 shrink-0">
                <div>
                    <h2 className="text-3xl font-bold bg-clip-text text-transparent bg-gradient-to-r from-white to-slate-400">
                        Point of Sale
                    </h2>
                    <p className="text-slate-400 mt-1">Professional checkout terminal</p>
                </div>
                <div className="flex items-center gap-3">
                    {heldOrders.length > 0 && (
                        <button
                            onClick={() => setShowHeldOrders(!showHeldOrders)}
                            className="relative flex items-center gap-2 px-4 py-2 bg-amber-600/15 hover:bg-amber-600/25 border border-amber-500/30 rounded-xl text-amber-400 text-sm font-bold transition-all"
                        >
                            <PauseCircle size={16} />
                            Held Orders
                            <span className="held-order-badge">{heldOrders.length}</span>
                        </button>
                    )}
                    <button
                        onClick={() => setShowShortcuts(!showShortcuts)}
                        className="p-2.5 bg-dark-700/50 hover:bg-dark-600 border border-dark-600 rounded-xl text-slate-400 hover:text-slate-200 transition-all"
                        title="Keyboard shortcuts"
                    >
                        <Keyboard size={18} />
                    </button>
                </div>
            </div>

            {/* Keyboard Shortcuts Overlay */}
            {showShortcuts && (
                <div className="mb-4 p-4 rounded-xl bg-dark-800/90 border border-dark-700 animate-fade-in shrink-0">
                    <div className="flex items-center justify-between mb-2">
                        <h4 className="text-sm font-bold text-slate-300 flex items-center gap-2"><Keyboard size={14} /> Keyboard Shortcuts</h4>
                        <button onClick={() => setShowShortcuts(false)} className="text-slate-500 hover:text-white"><X size={14} /></button>
                    </div>
                    <div className="grid grid-cols-2 md:grid-cols-4 gap-2 text-xs">
                        {[
                            ['F1', 'Focus Search'],
                            ['F2', 'Focus Barcode'],
                            ['F3', 'Held Orders'],
                            ['Esc', 'Clear / Close'],
                        ].map(([key, desc]) => (
                            <div key={key} className="flex items-center gap-2">
                                <kbd className="bg-dark-900 border border-dark-600 px-2 py-0.5 rounded text-primary-400 font-mono">{key}</kbd>
                                <span className="text-slate-400">{desc}</span>
                            </div>
                        ))}
                    </div>
                </div>
            )}

            {/* Success Message */}
            {successMessage && (
                <div className="mb-6 p-4 rounded-xl bg-primary-500/10 border border-primary-500/30 text-primary-400 font-medium flex items-center justify-center gap-2 animate-in zoom-in duration-300 shrink-0">
                    <CheckCircle2 size={20} />
                    {successMessage}
                </div>
            )}

            {/* Held Orders Panel */}
            {showHeldOrders && heldOrders.length > 0 && (
                <div className="mb-6 p-4 rounded-xl bg-dark-800 border border-amber-500/20 animate-fade-in shrink-0">
                    <h4 className="text-sm font-bold text-amber-400 mb-3 flex items-center gap-2"><PauseCircle size={14} /> Parked Orders</h4>
                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                        {heldOrders.map(order => (
                            <div key={order.id} className="bg-dark-900/80 rounded-xl p-3 border border-dark-700 hover:border-amber-500/30 transition-all">
                                <div className="flex justify-between items-start mb-2">
                                    <div>
                                        <p className="text-xs text-slate-500">Parked at {order.timestamp}</p>
                                        <p className="text-sm font-bold text-slate-300">{order.cart.length} item{order.cart.length > 1 ? 's' : ''}</p>
                                    </div>
                                    <p className="text-sm font-bold text-primary-400">
                                        ₹{order.cart.reduce((s, i) => s + i.price * i.quantity, 0).toLocaleString()}
                                    </p>
                                </div>
                                <p className="text-xs text-slate-500 mb-2 line-clamp-1">{order.cart.map(i => i.name).join(', ')}</p>
                                <div className="flex gap-2">
                                    <button onClick={() => recallOrder(order.id)} className="flex-1 py-1.5 text-xs font-bold rounded-lg bg-primary-600/20 hover:bg-primary-600/40 text-primary-400 transition-all flex items-center justify-center gap-1">
                                        <PlayCircle size={12} /> Recall
                                    </button>
                                    <button onClick={() => deleteHeldOrder(order.id)} className="py-1.5 px-3 text-xs font-bold rounded-lg bg-rose-600/15 hover:bg-rose-600/30 text-rose-400 transition-all">
                                        <Trash2 size={12} />
                                    </button>
                                </div>
                            </div>
                        ))}
                    </div>
                </div>
            )}

            <div className="grid grid-cols-1 lg:grid-cols-3 gap-8 flex-1 min-h-0">
                {/* ─── Product Selection Area ─── */}
                <div className="lg:col-span-2 glass-panel p-6 flex flex-col min-h-0">
                    {/* Barcode Scanner Input */}
                    <div className="flex gap-3 mb-4 shrink-0">
                        <div className="relative flex-1">
                            <input
                                ref={barcodeRef}
                                type="text"
                                placeholder="Scan barcode / Enter SKU — press Enter to add"
                                className="input-field w-full pl-11 py-3 text-sm font-mono bg-dark-900/80 border-amber-500/20 focus:border-amber-500"
                                value={barcodeInput}
                                onChange={(e) => setBarcodeInput(e.target.value)}
                                onKeyDown={handleBarcodeScan}
                            />
                            <Barcode size={18} className="absolute left-4 top-3.5 text-amber-400" />
                            <kbd className="absolute right-3 top-3 text-[10px] bg-dark-700 border border-dark-600 px-1.5 py-0.5 rounded text-slate-500 font-mono">F2</kbd>
                        </div>
                    </div>

                    {/* Search Bar */}
                    <div className="relative mb-4 shrink-0">
                        <input
                            ref={searchRef}
                            type="text"
                            placeholder="Search products by name or SKU..."
                            className="input-field w-full pl-11 py-3 text-lg"
                            value={searchTerm}
                            onChange={(e) => setSearchTerm(e.target.value)}
                        />
                        <Search size={20} className="absolute left-4 top-3.5 text-slate-400" />
                        <kbd className="absolute right-3 top-3.5 text-[10px] bg-dark-700 border border-dark-600 px-1.5 py-0.5 rounded text-slate-500 font-mono">F1</kbd>
                    </div>

                    {/* Recent Products Quick Access */}
                    {recentProducts.length > 0 && !searchTerm && (
                        <div className="mb-4 shrink-0">
                            <p className="text-xs text-slate-500 mb-2 flex items-center gap-1"><Clock size={10} /> Recent</p>
                            <div className="flex gap-2 overflow-x-auto pb-1">
                                {recentProducts
                                    .filter(rp => products.some(p => p._id === rp._id && p.quantity > 0))
                                    .map(rp => {
                                        const liveProduct = products.find(p => p._id === rp._id);
                                        return (
                                            <button
                                                key={rp._id}
                                                onClick={() => liveProduct && addToCart(liveProduct)}
                                                className="flex items-center gap-2 px-3 py-1.5 rounded-lg bg-dark-700/40 hover:bg-dark-600/60 border border-dark-600 text-xs whitespace-nowrap transition-all hover:border-primary-500/30 group"
                                            >
                                                <Zap size={10} className="text-primary-500 group-hover:scale-110 transition-transform" />
                                                <span className="text-slate-300 font-medium">{rp.name}</span>
                                                <span className="text-slate-500">₹{liveProduct?.price}</span>
                                            </button>
                                        );
                                    })}
                            </div>
                        </div>
                    )}

                    {/* Category Filter */}
                    <div className="flex gap-2 mb-4 overflow-x-auto pb-2 shrink-0">
                        {categories.map(cat => (
                            <button
                                key={cat}
                                onClick={() => setSelectedCategory(cat)}
                                className={`px-3 py-1.5 rounded-lg text-xs font-medium whitespace-nowrap transition-all duration-200 flex items-center gap-1.5 ${selectedCategory === cat
                                    ? 'bg-primary-500 text-white shadow-sm shadow-primary-500/30'
                                    : 'bg-dark-700/50 text-slate-400 hover:bg-dark-600 hover:text-slate-200 border border-dark-600'
                                    }`}
                            >
                                {cat !== 'All' && (
                                    <span className="w-2 h-2 rounded-full" style={{ backgroundColor: getCategoryColor(cat) }}></span>
                                )}
                                {cat}
                            </button>
                        ))}
                    </div>

                    {/* Product Grid */}
                    <div className="flex-1 overflow-y-auto pr-2 grid grid-cols-3 xl:grid-cols-4 gap-4 pb-12">
                        {filteredProducts.map((product) => {
                            const isLowStock = product.quantity <= 5;
                            return (
                                <div
                                    key={product._id}
                                    className="bg-dark-700/50 hover:bg-dark-600/50 border border-dark-600 rounded-2xl p-4 text-left transition-all duration-300 transform hover:-translate-y-1 hover:shadow-lg hover:border-primary-500/50 group flex flex-col h-36 relative"
                                >
                                    {/* Low stock indicator */}
                                    {isLowStock && (
                                        <div className="absolute top-2 right-2 low-stock-pulse">
                                            <span className="flex items-center gap-1 text-[10px] font-bold text-amber-400 bg-amber-500/15 px-1.5 py-0.5 rounded-full border border-amber-500/30">
                                                <AlertTriangle size={8} /> Low
                                            </span>
                                        </div>
                                    )}

                                    {/* Category dot */}
                                    <div className="flex items-center gap-1.5 mb-1">
                                        <span className="w-2 h-2 rounded-full shrink-0" style={{ backgroundColor: getCategoryColor(product.category) }}></span>
                                        <span className="text-[10px] text-slate-500 uppercase tracking-wider">{product.category}</span>
                                    </div>

                                    <button
                                        onClick={() => addToCart(product)}
                                        className="flex-1 text-left"
                                    >
                                        <h4 className="font-bold text-slate-200 group-hover:text-primary-400 transition-colors line-clamp-2 text-sm">{product.name}</h4>
                                        <p className="text-xs text-slate-500 font-mono mt-0.5">{product.sku}</p>
                                    </button>

                                    <div className="flex justify-between items-end mt-2">
                                        <span className="text-sm font-bold text-slate-400">₹{product.price}</span>
                                        <div className="flex items-center gap-1.5">
                                            <button
                                                onClick={(e) => {
                                                    e.stopPropagation();
                                                    setNumpadProduct(product);
                                                    setShowNumpad(true);
                                                }}
                                                className="p-1 rounded bg-dark-900/60 hover:bg-primary-500/20 text-slate-500 hover:text-primary-400 transition-all border border-transparent hover:border-primary-500/30"
                                                title="Enter quantity"
                                            >
                                                <Hash size={12} />
                                            </button>
                                            <span className={`text-xs font-medium px-2 py-1 rounded-full border transition-colors ${isLowStock
                                                ? 'bg-amber-500/10 border-amber-500/30 text-amber-400'
                                                : 'bg-dark-900 border-dark-700 group-hover:bg-primary-500/10 group-hover:border-primary-500/30 group-hover:text-primary-500'
                                                }`}>
                                                {product.quantity} left
                                            </span>
                                        </div>
                                    </div>
                                </div>
                            );
                        })}
                        {filteredProducts.length === 0 && (
                            <div className="col-span-full py-12 text-center text-slate-500">
                                No available products found.
                            </div>
                        )}
                    </div>
                </div>

                {/* ─── Cart Area ─── */}
                <div className="glass-panel p-6 flex flex-col bg-dark-900/50 min-h-0">
                    {/* Cart Header */}
                    <div className="flex items-center gap-3 mb-4 pb-4 border-b border-dark-700 shrink-0">
                        <div className="p-2 bg-primary-500/10 rounded-lg text-primary-500">
                            <ShoppingCart size={22} />
                        </div>
                        <div className="flex-1">
                            <h3 className="text-lg font-bold">Current Order</h3>
                            <p className="text-xs text-slate-500">{cart.length} line{cart.length !== 1 ? 's' : ''} · {totalItemCount} item{totalItemCount !== 1 ? 's' : ''}</p>
                        </div>
                        <button
                            onClick={holdCurrentOrder}
                            disabled={cart.length === 0 || showQR}
                            className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold transition-all ${cart.length === 0
                                ? 'bg-dark-700/30 text-slate-600 cursor-not-allowed'
                                : 'bg-amber-600/15 hover:bg-amber-600/25 border border-amber-500/30 text-amber-400'
                                }`}
                            title="Park this order (F3)"
                        >
                            <PauseCircle size={14} /> Hold
                        </button>
                    </div>

                    {/* Cart Items and Scrollable Order Details */}
                    <div className="flex-1 min-h-0 overflow-y-auto pr-1 pb-2 flex flex-col gap-4">
                        
                        {/* Items List */}
                        <div className="space-y-3 shrink-0">
                            {cart.map((item) => (
                                <div key={item.product_id} className="bg-dark-800 border border-dark-700 rounded-xl p-3 transition-all duration-200 hover:border-dark-600 cart-item-enter shrink-0">
                                    <div className="flex justify-between items-start mb-2">
                                        <h4 className="font-bold text-slate-200 text-sm">{item.name}</h4>
                                        <button onClick={() => removeFromCart(item.product_id)} className="text-rose-500 hover:text-rose-400 transition-colors p-0.5">
                                            <Trash2 size={14} />
                                        </button>
                                    </div>
                                    <div className="flex justify-between items-center">
                                        {/* Price with override */}
                                        <div className="flex items-center gap-1">
                                            {editingPriceId === item.product_id ? (
                                                <div className="flex items-center gap-1">
                                                    <span className="text-slate-500 text-xs">₹</span>
                                                    <input
                                                        type="number"
                                                        className="w-16 bg-dark-900 border border-primary-500/50 rounded px-1.5 py-0.5 text-sm text-primary-400 outline-none"
                                                        value={overridePrice}
                                                        onChange={(e) => setOverridePrice(e.target.value)}
                                                        onKeyDown={(e) => { if (e.key === 'Enter') applyPriceOverride(item.product_id); if (e.key === 'Escape') setEditingPriceId(null); }}
                                                        autoFocus
                                                        onBlur={() => setEditingPriceId(null)}
                                                    />
                                                </div>
                                            ) : (
                                                <button
                                                    onClick={() => { setEditingPriceId(item.product_id); setOverridePrice(item.price.toString()); }}
                                                    className="flex items-center gap-1 group/price hover:text-primary-400 transition-colors"
                                                    title="Click to override price"
                                                >
                                                    {item.price !== item.originalPrice && (
                                                        <span className="text-[10px] text-slate-600 line-through">₹{item.originalPrice}</span>
                                                    )}
                                                    <span className="text-slate-400 text-sm">₹{item.price}</span>
                                                    <Pencil size={10} className="text-slate-600 group-hover/price:text-primary-400 transition-colors" />
                                                </button>
                                            )}
                                        </div>
                                        <div className="flex items-center gap-3 bg-dark-900 rounded-lg p-1">
                                            <button
                                                onClick={() => updateCartQuantity(item.product_id, item.quantity - 1)}
                                                className="p-1 hover:bg-dark-700 rounded text-slate-400 hover:text-white transition-colors"
                                            >
                                                <Minus size={13} />
                                            </button>
                                            <span className="font-bold w-5 text-center text-sm">{item.quantity}</span>
                                            <button
                                                onClick={() => updateCartQuantity(item.product_id, item.quantity + 1)}
                                                className="p-1 hover:bg-dark-700 rounded text-slate-400 hover:text-white transition-colors"
                                            >
                                                <Plus size={13} />
                                            </button>
                                        </div>
                                        <span className="font-bold text-primary-400 text-sm">₹{(item.price * item.quantity).toLocaleString()}</span>
                                    </div>
                                </div>
                            ))}
                            {cart.length === 0 && !showQR && (
                                <div className="py-16 flex flex-col justify-center items-center text-slate-500">
                                    <ShoppingCart size={48} className="mb-4 opacity-20" />
                                    <p>Your cart is empty</p>
                                    <p className="text-sm">Click products to add them</p>
                                </div>
                            )}
                        </div>

                        {/* Scrollable Order Details */}
                        {cart.length > 0 && !showQR && (
                            <div className="p-4 bg-dark-800/40 rounded-xl border border-dark-700 space-y-4 shrink-0">
                                {/* Customer Info */}
                                <div>
                                    <label className="block text-xs font-medium text-slate-400 mb-1 flex items-center gap-1">
                                        <UserCircle size={12} /> Customer Phone <span className="text-slate-600">(optional)</span>
                                    </label>
                                    <input
                                        type="tel"
                                        placeholder="Enter phone number"
                                        className="input-field w-full py-2 text-sm bg-dark-900 border-dark-600 focus:border-primary-500"
                                        value={customerPhone}
                                        onChange={(e) => setCustomerPhone(e.target.value)}
                                        disabled={showQR}
                                    />
                                </div>

                                {/* Order Notes */}
                                <div>
                                    <label className="block text-xs font-medium text-slate-400 mb-1 flex items-center gap-1">
                                        <StickyNote size={12} /> Order Notes <span className="text-slate-600">(optional)</span>
                                    </label>
                                    <textarea
                                        placeholder="e.g., gift wrap, deliver to table 3..."
                                        className="input-field w-full py-2 text-sm resize-none h-14 bg-dark-900 border-dark-600 focus:border-primary-500"
                                        value={orderNotes}
                                        onChange={(e) => setOrderNotes(e.target.value)}
                                        disabled={showQR}
                                    />
                                </div>

                                {/* Discount Toggle */}
                                <div>
                                    <button
                                        onClick={() => setShowDiscount(!showDiscount)}
                                        className="text-xs text-slate-400 hover:text-primary-400 flex items-center gap-1 transition-colors font-medium"
                                        disabled={showQR}
                                    >
                                        <Tag size={12} />
                                        {showDiscount ? 'Hide discount' : 'Apply discount'}
                                    </button>
                                    {showDiscount && (
                                        <div className="mt-2 flex gap-2 animate-in slide-in-from-top-2 duration-200">
                                            <div className="flex rounded-lg bg-dark-900 p-0.5 border border-dark-700">
                                                <button
                                                    onClick={() => setDiscountType('flat')}
                                                    className={`px-2 py-1 text-xs rounded transition-colors ${discountType === 'flat' ? 'bg-primary-500 text-white' : 'text-slate-400'}`}
                                                >
                                                    ₹ Flat
                                                </button>
                                                <button
                                                    onClick={() => setDiscountType('percent')}
                                                    className={`px-2 py-1 text-xs rounded transition-colors ${discountType === 'percent' ? 'bg-primary-500 text-white' : 'text-slate-400'}`}
                                                >
                                                    <Percent size={10} className="inline" /> %
                                                </button>
                                            </div>
                                            <input
                                                type="number"
                                                min="0"
                                                placeholder={discountType === 'flat' ? 'Amount' : 'Percentage'}
                                                className="input-field flex-1 py-1 px-3 text-sm bg-dark-900 border-dark-600 focus:border-primary-500"
                                                value={discount || ''}
                                                onChange={(e) => setDiscount(Number(e.target.value))}
                                            />
                                        </div>
                                    )}
                                </div>
                            </div>
                        )}
                    </div>

                    {/* Checkout Section (Fixed at Bottom) */}
                    <div className="mt-auto pt-4 border-t border-dark-700 shrink-0">

                        {/* Totals */}
                        <div className="space-y-1.5 mb-3">
                            <div className="flex justify-between text-sm text-slate-400">
                                <span>Subtotal ({totalItemCount} items)</span>
                                <span>₹{subtotal.toLocaleString()}</span>
                            </div>
                            {discountAmount > 0 && (
                                <div className="flex justify-between text-sm text-amber-400">
                                    <span>Discount</span>
                                    <span>-₹{discountAmount.toLocaleString()}</span>
                                </div>
                            )}
                            <div className="flex justify-between items-center text-xl pt-2 border-t border-dark-700/50">
                                <span className="text-slate-400">Total</span>
                                <span className="text-2xl font-bold text-primary-500 flex items-center">
                                    <IndianRupee size={20} className="mr-0.5" />
                                    {totalAmount.toLocaleString()}
                                </span>
                            </div>
                        </div>

                        {/* Payment Method Toggle */}
                        <div className="flex rounded-xl bg-dark-800 p-1 mb-3 border border-dark-700">
                            {['UPI', 'Cash'].map(method => (
                                <button
                                    key={method}
                                    onClick={() => { setPaymentMethod(method); setSplitMode(false); }}
                                    disabled={showQR}
                                    className={`flex-1 py-2 text-sm font-bold rounded-lg transition-colors ${!splitMode && paymentMethod === method
                                        ? 'bg-primary-500 text-white shadow-sm'
                                        : 'text-slate-400 hover:text-white hover:bg-dark-700'
                                        }`}
                                >
                                    {method}
                                </button>
                            ))}
                            <button
                                onClick={() => {
                                    setSplitMode(!splitMode);
                                    if (!splitMode) {
                                        setSplitUPI(Math.ceil(totalAmount / 2).toString());
                                        setSplitCash(Math.floor(totalAmount / 2).toString());
                                    }
                                }}
                                disabled={showQR}
                                className={`flex-1 py-2 text-sm font-bold rounded-lg transition-colors flex items-center justify-center gap-1 ${splitMode
                                    ? 'bg-primary-500 text-white shadow-sm'
                                    : 'text-slate-400 hover:text-white hover:bg-dark-700'
                                    }`}
                            >
                                <Divide size={12} /> Split
                            </button>
                        </div>

                        {/* Split Payment Fields */}
                        {splitMode && (
                            <div className="mb-3 space-y-2 animate-in slide-in-from-top-2 duration-200">
                                <div className="flex gap-2">
                                    <div className="flex-1">
                                        <label className="text-[10px] text-slate-500 mb-0.5 block">UPI Amount</label>
                                        <input
                                            type="number"
                                            className="input-field w-full py-1.5 px-3 text-sm"
                                            value={splitUPI}
                                            onChange={(e) => {
                                                setSplitUPI(e.target.value);
                                                setSplitCash((totalAmount - (parseFloat(e.target.value) || 0)).toString());
                                            }}
                                        />
                                    </div>
                                    <div className="flex-1">
                                        <label className="text-[10px] text-slate-500 mb-0.5 block">Cash Amount</label>
                                        <input
                                            type="number"
                                            className="input-field w-full py-1.5 px-3 text-sm"
                                            value={splitCash}
                                            onChange={(e) => {
                                                setSplitCash(e.target.value);
                                                setSplitUPI((totalAmount - (parseFloat(e.target.value) || 0)).toString());
                                            }}
                                        />
                                    </div>
                                </div>
                                {Math.abs((parseFloat(splitUPI) || 0) + (parseFloat(splitCash) || 0) - totalAmount) > 1 && (
                                    <p className="text-[10px] text-rose-400 flex items-center gap-1">
                                        <AlertTriangle size={10} /> Amounts must equal ₹{totalAmount.toLocaleString()}
                                    </p>
                                )}
                            </div>
                        )}

                        {/* UPI QR Code */}
                        {showQR && user?.upiId && paymentMethod === 'UPI' ? (
                            <div className="mb-3 animate-in zoom-in duration-300">
                                <div className="flex justify-center p-4 bg-white rounded-xl mb-3">
                                    <div className="text-center">
                                        <h4 className="font-bold text-dark-900 mb-2">Scan to Pay via UPI</h4>
                                        <QRCodeSVG
                                            value={`upi://pay?pa=${user.upiId}&pn=${encodeURIComponent(user.merchantName || 'SuperMarket')}&am=${totalAmount}&cu=INR`}
                                            size={180}
                                            level="H"
                                        />
                                        <p className="text-sm font-mono text-dark-500 mt-2">{user.upiId}</p>
                                        <p className="text-xs text-dark-400 mt-1">Amount: ₹{totalAmount.toLocaleString()}</p>
                                    </div>
                                </div>
                                <button
                                    onClick={handleBillComplete}
                                    className="w-full py-3 rounded-xl flex items-center justify-center gap-2 font-bold text-lg bg-gradient-to-r from-emerald-600 to-emerald-500 text-white hover:from-emerald-500 hover:to-emerald-400 shadow-lg shadow-emerald-500/25 transition-all duration-300"
                                >
                                    <CheckCircle2 size={20} />
                                    Bill Complete
                                </button>
                            </div>
                        ) : null}

                        {/* Checkout Button */}
                        {!showQR && (
                            <button
                                onClick={handleCheckout}
                                disabled={cart.length === 0 || isProcessing}
                                className={`w-full py-3.5 rounded-xl flex items-center justify-center gap-2 font-bold text-lg transition-all duration-300 ${cart.length === 0 || isProcessing
                                    ? 'bg-dark-700 text-slate-500 cursor-not-allowed'
                                    : 'bg-gradient-to-r from-primary-600 to-primary-500 text-white hover:from-primary-500 hover:to-primary-400 shadow-lg shadow-primary-500/25'
                                    }`}
                            >
                                {isProcessing ? (
                                    <>
                                        <div className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin"></div>
                                        Processing...
                                    </>
                                ) : (
                                    <>
                                        <CreditCard size={18} />
                                        {splitMode ? `Split Pay ₹${totalAmount.toLocaleString()}` : `Collect ${paymentMethod} ₹${totalAmount.toLocaleString()}`}
                                    </>
                                )}
                            </button>
                        )}
                    </div>
                </div>
            </div>

            {/* Numpad Modal */}
            {showNumpad && numpadProduct && (
                <NumpadModal
                    product={numpadProduct}
                    onConfirm={handleNumpadConfirm}
                    onClose={() => { setShowNumpad(false); setNumpadProduct(null); }}
                />
            )}

            {/* Low Stock Toast */}
            <LowStockToast items={lowStockAlerts} onClose={() => setLowStockAlerts([])} />
        </div>
    );
};

export default POS;
