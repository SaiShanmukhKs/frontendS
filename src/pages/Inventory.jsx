import React, { useState, useEffect } from 'react';
import { Plus, Edit2, Trash2, Search, X, UploadCloud, FileSpreadsheet } from 'lucide-react';
import Papa from 'papaparse';
import api from '../api';

const Inventory = () => {
    const [products, setProducts] = useState([]);
    const [searchTerm, setSearchTerm] = useState('');
    const [isModalOpen, setIsModalOpen] = useState(false);
    const [formData, setFormData] = useState({ name: '', category: '', price: '', quantity: '', sku: '' });
    const [editingId, setEditingId] = useState(null);
    const [isUploading, setIsUploading] = useState(false);

    const fetchProducts = async () => {
        try {
            const res = await api.get('/products');
            setProducts(res.data);
        } catch (error) {
            console.error("Failed to fetch products:", error);
            // Mock data if backend is not running
            if (products.length === 0) {
                setProducts([
                    { _id: '1', name: 'Milk 1L', category: 'Dairy', price: 60, quantity: 45, sku: 'DAI-001' },
                    { _id: '2', name: 'Whole Wheat Bread', category: 'Bakery', price: 40, quantity: 20, sku: 'BAK-001' },
                    { _id: '3', name: 'Apple 1kg', category: 'Produce', price: 120, quantity: 30, sku: 'PRO-001' },
                ]);
            }
        }
    };

    useEffect(() => {
        fetchProducts();
    }, []);

    const handleInputChange = (e) => {
        setFormData({ ...formData, [e.target.name]: e.target.value });
    };

    const openModal = (product = null) => {
        if (product) {
            setFormData(product);
            setEditingId(product._id);
        } else {
            setFormData({ name: '', category: '', price: '', quantity: '', sku: '' });
            setEditingId(null);
        }
        setIsModalOpen(true);
    };

    const closeModal = () => {
        setIsModalOpen(false);
        setFormData({ name: '', category: '', price: '', quantity: '', sku: '' });
        setEditingId(null);
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        try {
            if (editingId) {
                await api.put(`/products/${editingId}`, formData);
            } else {
                await api.post('/products', formData);
            }
            fetchProducts();
            closeModal();
        } catch (error) {
            console.error('Error saving product:', error);
            // optimistic update for mock
            if (error.message === "Network Error") {
                if (editingId) {
                    setProducts(products.map(p => p._id === editingId ? { ...formData, _id: editingId } : p));
                } else {
                    setProducts([{ ...formData, _id: Date.now().toString() }, ...products]);
                }
                closeModal();
            }
        }
    };

    const handleDelete = async (id) => {
        if (window.confirm('Are you sure you want to delete this product?')) {
            try {
                await api.delete(`/products/${id}`);
                fetchProducts();
            } catch (error) {
                console.error('Error deleting product:', error);
                // optimal update for mock
                if (error.message === "Network Error") {
                    setProducts(products.filter(p => p._id !== id));
                }
            }
        }
    };

    const handleFileUpload = (e) => {
        const file = e.target.files[0];
        if (!file) return;

        setIsUploading(true);

        Papa.parse(file, {
            header: true,
            skipEmptyLines: true,
            complete: async (results) => {
                try {
                    // Check if headers are correct
                    const requiredHeaders = ['name', 'category', 'price', 'quantity', 'sku'];
                    const hasHeaders = requiredHeaders.every(h => Object.keys(results.data[0]).includes(h));

                    if (!hasHeaders) {
                        alert('Invalid CSV format. Please ensure headers are exactly: name, category, price, quantity, sku');
                        setIsUploading(false);
                        return;
                    }

                    // Format data numbers
                    const formattedData = results.data.map(item => ({
                        ...item,
                        price: Number(item.price),
                        quantity: Number(item.quantity)
                    }));

                    const res = await api.post('/products/bulk', formattedData);
                    alert(`Successfully imported products!`);
                    fetchProducts();
                } catch (error) {
                    alert(error.response?.data?.message || 'Error importing CSV');
                } finally {
                    setIsUploading(false);
                    // reset file input
                    e.target.value = null;
                }
            },
            error: (error) => {
                alert(`Error parsing CSV: ${error.message}`);
                setIsUploading(false);
            }
        });
    };

    const filteredProducts = products.filter(p =>
        p.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
        p.sku.toLowerCase().includes(searchTerm.toLowerCase())
    );

    return (
        <div className="space-y-6 animate-in fade-in slide-in-from-bottom-4 duration-700">
            <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
                <div>
                    <h2 className="text-3xl font-bold bg-clip-text text-transparent bg-gradient-to-r from-white to-slate-400">
                        Inventory Management
                    </h2>
                    <p className="text-slate-400 mt-1">Manage your supermarket products and stock.</p>
                </div>
                <div className="flex gap-2">
                    <label className="btn-secondary flex items-center gap-2 cursor-pointer relative overflow-hidden">
                        <input
                            type="file"
                            accept=".csv"
                            onChange={handleFileUpload}
                            disabled={isUploading}
                            className="absolute inset-0 opacity-0 cursor-pointer w-full"
                        />
                        {isUploading ? <UploadCloud size={20} className="animate-bounce text-primary-400" /> : <FileSpreadsheet size={20} className="text-emerald-400" />}
                        <span className="hidden sm:inline">{isUploading ? 'Uploading...' : 'Import CSV'}</span>
                    </label>
                    <button onClick={() => openModal()} className="btn-primary flex items-center gap-2">
                        <Plus size={20} />
                        <span className="hidden sm:inline">Add Product</span>
                    </button>
                </div>
            </div>

            <div className="glass-panel p-6">
                <div className="flex flex-col sm:flex-row justify-between items-center mb-6">
                    <div className="relative w-full sm:w-96">
                        <input
                            type="text"
                            placeholder="Search by name or SKU..."
                            className="input-field w-full pl-10"
                            value={searchTerm}
                            onChange={(e) => setSearchTerm(e.target.value)}
                        />
                        <Search size={18} className="absolute left-3 top-3 text-slate-400" />
                    </div>
                </div>

                <div className="overflow-x-auto">
                    <table className="w-full text-left border-collapse">
                        <thead>
                            <tr className="border-b border-dark-700 text-slate-400 uppercase text-xs tracking-wider">
                                <th className="pb-4 pl-4 font-medium">Product</th>
                                <th className="pb-4 font-medium">SKU</th>
                                <th className="pb-4 font-medium">Category</th>
                                <th className="pb-4 font-medium">Price (₹)</th>
                                <th className="pb-4 font-medium">Stock</th>
                                <th className="pb-4 text-right font-medium pr-4">Actions</th>
                            </tr>
                        </thead>
                        <tbody>
                            {filteredProducts.map((product) => (
                                <tr key={product._id} className="border-b border-dark-700/50 hover:bg-dark-700/30 transition-colors">
                                    <td className="py-4 pl-4 font-medium text-slate-200">{product.name}</td>
                                    <td className="py-4 text-slate-400 font-mono text-sm">{product.sku}</td>
                                    <td className="py-4 text-slate-300">
                                        <span className="px-3 py-1 bg-dark-700 rounded-full text-xs font-medium border border-dark-600">
                                            {product.category}
                                        </span>
                                    </td>
                                    <td className="py-4 text-primary-400 font-medium">₹{product.price}</td>
                                    <td className="py-4">
                                        <span className={`px-3 py-1 rounded-full text-xs font-bold ${product.quantity < 10 ? 'bg-rose-500/10 text-rose-500' : 'bg-primary-500/10 text-primary-500'
                                            }`}>
                                            {product.quantity}
                                        </span>
                                    </td>
                                    <td className="py-4 text-right pr-4">
                                        <div className="flex items-center justify-end gap-2">
                                            <button onClick={() => openModal(product)} className="p-2 text-blue-400 hover:bg-blue-400/10 rounded-lg transition-colors">
                                                <Edit2 size={16} />
                                            </button>
                                            <button onClick={() => handleDelete(product._id)} className="p-2 text-rose-500 hover:bg-rose-500/10 rounded-lg transition-colors">
                                                <Trash2 size={16} />
                                            </button>
                                        </div>
                                    </td>
                                </tr>
                            ))}
                            {filteredProducts.length === 0 && (
                                <tr>
                                    <td colSpan="6" className="py-8 text-center text-slate-500">No products found.</td>
                                </tr>
                            )}
                        </tbody>
                    </table>
                </div>
            </div>

            {isModalOpen && (
                <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-dark-900/80 backdrop-blur-sm">
                    <div className="glass-panel w-full max-w-md p-6 relative animate-in zoom-in-95 duration-200">
                        <button onClick={closeModal} className="absolute top-4 right-4 text-slate-400 hover:text-white transition-colors">
                            <X size={24} />
                        </button>
                        <h3 className="text-xl font-bold mb-6 text-white">{editingId ? 'Edit Product' : 'Add New Product'}</h3>

                        <form onSubmit={handleSubmit} className="space-y-4">
                            <div>
                                <label className="block text-sm font-medium text-slate-400 mb-1">Name</label>
                                <input required type="text" name="name" value={formData.name} onChange={handleInputChange} className="input-field w-full" placeholder="e.g. Fresh Milk" />
                            </div>
                            <div className="grid grid-cols-2 gap-4">
                                <div>
                                    <label className="block text-sm font-medium text-slate-400 mb-1">SKU</label>
                                    <input required type="text" name="sku" value={formData.sku} onChange={handleInputChange} className="input-field w-full font-mono text-sm" placeholder="MILK-001" />
                                </div>
                                <div>
                                    <label className="block text-sm font-medium text-slate-400 mb-1">Category</label>
                                    <input required type="text" name="category" value={formData.category} onChange={handleInputChange} className="input-field w-full" placeholder="Dairy" />
                                </div>
                            </div>
                            <div className="grid grid-cols-2 gap-4">
                                <div>
                                    <label className="block text-sm font-medium text-slate-400 mb-1">Price (₹)</label>
                                    <input required type="number" name="price" value={formData.price} onChange={handleInputChange} className="input-field w-full" placeholder="60" min="0" step="0.01" />
                                </div>
                                <div>
                                    <label className="block text-sm font-medium text-slate-400 mb-1">Quantity</label>
                                    <input required type="number" name="quantity" value={formData.quantity} onChange={handleInputChange} className="input-field w-full" placeholder="45" min="0" />
                                </div>
                            </div>
                            <div className="pt-6 flex justify-end gap-3 border-t border-dark-700/50 mt-6">
                                <button type="button" onClick={closeModal} className="btn-secondary">Cancel</button>
                                <button type="submit" className="btn-primary">{editingId ? 'Save Changes' : 'Add Product'}</button>
                            </div>
                        </form>
                    </div>
                </div>
            )}
        </div>
    );
};

export default Inventory;
