import React, { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import api from '../services/api';
import { Plus, Filter, Edit2, Trash2, Check, RefreshCw, Search } from 'lucide-react';
import { toast } from 'react-hot-toast';
import dayjs from 'dayjs';
import AddItemModal from '../components/pantry/AddItemModal';

const fetchPantry = async (filters) => {
  const params = new URLSearchParams(filters).toString();
  const { data } = await api.get(`/pantry?${params}`);
  return data;
};

export default function PantryPage() {
  const [filters, setFilters] = useState({ consumed: 'false', sortBy: 'expiryDate', order: 'asc' });
  const [search, setSearch] = useState('');
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  
  const queryClient = useQueryClient();

  const { data: items, isLoading } = useQuery({
    queryKey: ['pantryItems', filters],
    queryFn: () => fetchPantry(filters),
  });

  const consumeMutation = useMutation({
    mutationFn: (id) => api.patch(`/pantry/${id}/consume`),
    onSuccess: () => {
      queryClient.invalidateQueries(['pantryItems']);
      queryClient.invalidateQueries(['pantryStats']);
      toast.success('Item marked as consumed!');
    }
  });

  const deleteMutation = useMutation({
    mutationFn: (id) => api.delete(`/pantry/${id}`),
    onSuccess: () => {
      queryClient.invalidateQueries(['pantryItems']);
      queryClient.invalidateQueries(['pantryStats']);
      toast.success('Item deleted permanently.');
    }
  });

  const filteredItems = items?.filter(item => 
    item.name.toLowerCase().includes(search.toLowerCase()) || 
    (item.brand && item.brand.toLowerCase().includes(search.toLowerCase()))
  );

  const getExpiryBadge = (date) => {
    if (!date) return <span className="text-muted-foreground text-sm">No date</span>;
    const diff = dayjs(date).diff(dayjs(), 'day');
    if (diff < 0) return <span className="px-2 py-1 bg-destructive/10 text-destructive rounded-full text-xs font-bold">Expired</span>;
    if (diff <= 3) return <span className="px-2 py-1 bg-warning/10 text-warning rounded-full text-xs font-bold">{diff} days</span>;
    return <span className="px-2 py-1 bg-success/10 text-success rounded-full text-xs font-bold">{dayjs(date).format('MMM D')}</span>;
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <h1 className="text-3xl font-bold font-serif">My Pantry</h1>
        <div className="flex space-x-2">
          <button 
            onClick={() => setIsAddModalOpen(true)}
            className="flex items-center px-4 py-2 bg-primary text-white rounded-md hover:bg-primary-dark transition-colors shadow-sm font-medium"
          >
            <Plus size={18} className="mr-2" /> Add Item
          </button>
        </div>
      </div>

      <AddItemModal isOpen={isAddModalOpen} onClose={() => setIsAddModalOpen(false)} />

      {/* Controls Bar */}
      <div className="flex flex-col md:flex-row gap-4 p-4 bg-card rounded-xl border shadow-sm">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" size={18} />
          <input 
            type="text" 
            placeholder="Search items..." 
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full pl-10 pr-4 py-2 bg-background border rounded-md focus:ring-2 focus:ring-primary focus:border-primary outline-none transition-all"
          />
        </div>
        
        <div className="flex gap-2">
          <select 
            className="px-3 py-2 bg-background border rounded-md outline-none focus:ring-2 focus:ring-primary"
            value={filters.category || ''}
            onChange={(e) => setFilters(f => ({ ...f, category: e.target.value }))}
          >
            <option value="">All Categories</option>
            <option value="Dairy">Dairy</option>
            <option value="Produce">Produce</option>
            <option value="Meat">Meat</option>
            <option value="Beverages">Beverages</option>
            <option value="Grains">Grains</option>
            <option value="Frozen">Frozen</option>
            <option value="Other">Other</option>
          </select>
          
          <select 
            className="px-3 py-2 bg-background border rounded-md outline-none focus:ring-2 focus:ring-primary"
            value={filters.location || ''}
            onChange={(e) => setFilters(f => ({ ...f, location: e.target.value }))}
          >
            <option value="">All Locations</option>
            <option value="Pantry">Pantry</option>
            <option value="Fridge">Fridge</option>
            <option value="Freezer">Freezer</option>
          </select>

          <select 
            className="px-3 py-2 bg-background border rounded-md outline-none focus:ring-2 focus:ring-primary"
            value={filters.consumed}
            onChange={(e) => setFilters(f => ({ ...f, consumed: e.target.value }))}
          >
            <option value="false">Active Only</option>
            <option value="true">Consumed History</option>
          </select>
        </div>
      </div>

      {/* Data Table */}
      <div className="bg-card rounded-xl border shadow-sm overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm text-left">
            <thead className="bg-muted/50 text-muted-foreground">
              <tr>
                <th className="px-6 py-4 font-medium">Product</th>
                <th className="px-6 py-4 font-medium">Category</th>
                <th className="px-6 py-4 font-medium">Location</th>
                <th className="px-6 py-4 font-medium">Quantity</th>
                <th className="px-6 py-4 font-medium">Expiry</th>
                <th className="px-6 py-4 font-medium text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y">
              {isLoading ? (
                <tr><td colSpan="6" className="px-6 py-8 text-center animate-pulse">Loading items...</td></tr>
              ) : filteredItems?.length === 0 ? (
                <tr><td colSpan="6" className="px-6 py-12 text-center text-muted-foreground border-dashed">No items found matching your filters.</td></tr>
              ) : (
                filteredItems?.map(item => (
                  <tr key={item.id} className="hover:bg-muted/30 transition-colors group">
                    <td className="px-6 py-4">
                      <div className="font-medium text-foreground">{item.name}</div>
                      {item.brand && <div className="text-xs text-muted-foreground">{item.brand}</div>}
                    </td>
                    <td className="px-6 py-4">
                      <span className="px-2 py-1 bg-primary/10 text-primary rounded-md text-xs">{item.category}</span>
                    </td>
                    <td className="px-6 py-4 text-muted-foreground">{item.location}</td>
                    <td className="px-6 py-4 font-medium">{item.quantity} <span className="text-muted-foreground font-normal">{item.unit}</span></td>
                    <td className="px-6 py-4">{getExpiryBadge(item.expiryDate)}</td>
                    <td className="px-6 py-4 text-right">
                      <div className="flex justify-end space-x-2 opacity-0 group-hover:opacity-100 transition-opacity">
                        {!item.isConsumed ? (
                          <>
                            <button className="p-2 text-muted-foreground hover:text-success hover:bg-success/10 rounded-md transition-colors" title="Mark Consumed" onClick={() => consumeMutation.mutate(item.id)}>
                              <Check size={16} />
                            </button>
                            <button className="p-2 text-muted-foreground hover:text-primary hover:bg-primary/10 rounded-md transition-colors" title="Edit">
                              <Edit2 size={16} />
                            </button>
                          </>
                        ) : (
                          <button className="p-2 text-muted-foreground hover:text-primary hover:bg-primary/10 rounded-md transition-colors" title="Restock">
                            <RefreshCw size={16} />
                          </button>
                        )}
                        <button className="p-2 text-muted-foreground hover:text-destructive hover:bg-destructive/10 rounded-md transition-colors" title="Delete" onClick={() => deleteMutation.mutate(item.id)}>
                          <Trash2 size={16} />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
