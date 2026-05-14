import React, { useState } from 'react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import api from '../../services/api';
import { toast } from 'react-hot-toast';
import { X, ScanLine, Edit3 } from 'lucide-react';
import BarcodeScanner from './BarcodeScanner';

const ALLOWED_UNITS = ["pcs", "kg", "g", "L", "mL", "oz"];
const CATEGORIES = ["Dairy", "Produce", "Meat", "Beverages", "Grains", "Frozen", "Canned", "Other"];
const LOCATIONS = ["Pantry", "Fridge", "Freezer"];

export default function AddItemModal({ isOpen, onClose }) {
  const [mode, setMode] = useState('manual'); // 'manual' or 'scan'
  const [formData, setFormData] = useState({
    name: '',
    brand: '',
    category: 'Other',
    location: 'Pantry',
    quantity: 1,
    unit: 'pcs',
    expiryDate: '',
    barcode: ''
  });
  const [isLookingUp, setIsLookingUp] = useState(false);

  const queryClient = useQueryClient();

  const addMutation = useMutation({
    mutationFn: (data) => api.post('/pantry', data),
    onSuccess: () => {
      queryClient.invalidateQueries(['pantryItems']);
      queryClient.invalidateQueries(['pantryStats']);
      toast.success('Item added to pantry!');
      onClose();
      resetForm();
    },
    onError: (err) => {
      toast.error(err.response?.data?.error?.message || 'Failed to add item');
    }
  });

  const resetForm = () => {
    setFormData({
      name: '', brand: '', category: 'Other', location: 'Pantry',
      quantity: 1, unit: 'pcs', expiryDate: '', barcode: ''
    });
    setMode('manual');
  };

  const handleBarcodeDetected = async (code) => {
    setMode('manual');
    setIsLookingUp(true);
    setFormData(prev => ({ ...prev, barcode: code }));
    
    try {
      const { data } = await api.get(`/barcode/${code}`);
      if (data.found && data.product) {
        toast.success('Product found!');
        setFormData(prev => ({
          ...prev,
          name: data.product.name || prev.name,
          brand: data.product.brand || prev.brand,
          category: data.product.category || prev.category,
          unit: data.product.suggestedUnit || prev.unit
        }));
      } else {
        toast.error('Product not found in database. Please enter details manually.');
      }
    } catch (err) {
      toast.error('Product not found. Please enter details manually.');
    } finally {
      setIsLookingUp(false);
    }
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    addMutation.mutate(formData);
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm">
      <div className="bg-card w-full max-w-lg rounded-xl shadow-lg border flex flex-col max-h-[90vh]">
        <div className="flex items-center justify-between p-4 border-b">
          <h2 className="text-xl font-bold font-serif text-foreground">Add to Pantry</h2>
          <button onClick={onClose} className="p-1 rounded-md hover:bg-muted text-muted-foreground transition-colors">
            <X size={20} />
          </button>
        </div>

        <div className="p-4 flex gap-2 border-b bg-muted/30">
          <button 
            onClick={() => setMode('manual')}
            className={`flex-1 py-2 px-4 rounded-md text-sm font-medium transition-colors flex items-center justify-center gap-2 ${mode === 'manual' ? 'bg-background shadow-sm border text-foreground' : 'text-muted-foreground hover:bg-background/50'}`}
          >
            <Edit3 size={16} /> Manual Entry
          </button>
          <button 
            onClick={() => setMode('scan')}
            className={`flex-1 py-2 px-4 rounded-md text-sm font-medium transition-colors flex items-center justify-center gap-2 ${mode === 'scan' ? 'bg-primary text-white shadow-sm' : 'text-muted-foreground hover:bg-background/50'}`}
          >
            <ScanLine size={16} /> Scan Barcode
          </button>
        </div>

        <div className="p-4 overflow-y-auto">
          {mode === 'scan' ? (
            <BarcodeScanner onDetected={handleBarcodeDetected} onCancel={() => setMode('manual')} />
          ) : (
            <form id="addItemForm" onSubmit={handleSubmit} className="space-y-4">
              {isLookingUp && <div className="p-3 bg-primary/10 text-primary rounded-md text-sm font-medium text-center animate-pulse">Looking up product data...</div>}
              
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="space-y-1">
                  <label className="text-sm font-medium text-foreground">Product Name <span className="text-destructive">*</span></label>
                  <input required type="text" value={formData.name} onChange={e => setFormData({...formData, name: e.target.value})} className="w-full px-3 py-2 bg-background border rounded-md focus:ring-2 focus:ring-primary outline-none" />
                </div>
                <div className="space-y-1">
                  <label className="text-sm font-medium text-foreground">Brand</label>
                  <input type="text" value={formData.brand} onChange={e => setFormData({...formData, brand: e.target.value})} className="w-full px-3 py-2 bg-background border rounded-md focus:ring-2 focus:ring-primary outline-none" />
                </div>
                
                <div className="space-y-1">
                  <label className="text-sm font-medium text-foreground">Category <span className="text-destructive">*</span></label>
                  <select required value={formData.category} onChange={e => setFormData({...formData, category: e.target.value})} className="w-full px-3 py-2 bg-background border rounded-md focus:ring-2 focus:ring-primary outline-none">
                    {CATEGORIES.map(c => <option key={c} value={c}>{c}</option>)}
                  </select>
                </div>
                <div className="space-y-1">
                  <label className="text-sm font-medium text-foreground">Location <span className="text-destructive">*</span></label>
                  <select required value={formData.location} onChange={e => setFormData({...formData, location: e.target.value})} className="w-full px-3 py-2 bg-background border rounded-md focus:ring-2 focus:ring-primary outline-none">
                    {LOCATIONS.map(c => <option key={c} value={c}>{c}</option>)}
                  </select>
                </div>

                <div className="space-y-1">
                  <label className="text-sm font-medium text-foreground">Quantity <span className="text-destructive">*</span></label>
                  <input required type="number" min="0.1" step="0.1" value={formData.quantity} onChange={e => setFormData({...formData, quantity: parseFloat(e.target.value)})} className="w-full px-3 py-2 bg-background border rounded-md focus:ring-2 focus:ring-primary outline-none" />
                </div>
                <div className="space-y-1">
                  <label className="text-sm font-medium text-foreground">Unit <span className="text-destructive">*</span></label>
                  <select required value={formData.unit} onChange={e => setFormData({...formData, unit: e.target.value})} className="w-full px-3 py-2 bg-background border rounded-md focus:ring-2 focus:ring-primary outline-none">
                    {ALLOWED_UNITS.map(c => <option key={c} value={c}>{c}</option>)}
                  </select>
                </div>

                <div className="space-y-1 md:col-span-2">
                  <label className="text-sm font-medium text-foreground">Expiry Date</label>
                  <input type="date" value={formData.expiryDate} onChange={e => setFormData({...formData, expiryDate: e.target.value})} className="w-full px-3 py-2 bg-background border rounded-md focus:ring-2 focus:ring-primary outline-none" />
                </div>

                {formData.barcode && (
                  <div className="space-y-1 md:col-span-2">
                    <label className="text-sm font-medium text-foreground">Barcode</label>
                    <input disabled type="text" value={formData.barcode} className="w-full px-3 py-2 bg-muted text-muted-foreground border rounded-md outline-none" />
                  </div>
                )}
              </div>
            </form>
          )}
        </div>

        <div className="p-4 border-t flex justify-end gap-2 bg-muted/20">
          <button type="button" onClick={onClose} className="px-4 py-2 border rounded-md text-sm font-medium hover:bg-muted transition-colors">
            Cancel
          </button>
          {mode === 'manual' && (
            <button 
              type="submit" 
              form="addItemForm" 
              disabled={addMutation.isLoading}
              className="px-4 py-2 bg-primary text-white rounded-md text-sm font-medium hover:bg-primary-dark transition-colors disabled:opacity-50"
            >
              {addMutation.isLoading ? 'Saving...' : 'Add to Pantry'}
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
