import React, { useState, useEffect } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import { apiService } from '../services/api';
import { socketService } from '../services/socket';
import type { Wishlist, WishItem } from '../types';
import toast from 'react-hot-toast';

const WishlistDetailPage: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [wishlist, setWishlist] = useState<Wishlist | null>(null);
  const [items, setItems] = useState<WishItem[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [showAddModal, setShowAddModal] = useState(false);
  const [showEditModal, setShowEditModal] = useState(false);
  const [editingItem, setEditingItem] = useState<WishItem | null>(null);
  
  const [newItem, setNewItem] = useState({
    name: '',
    productLink: '',
    description: '',
    price: '',
    imageUrl: '',
    productUrl: ''
  });

  useEffect(() => {
    if (id) {
      loadWishlist();
      loadItems();
      
      socketService.connect();
      
      // Get current user and join their room for real-time updates
      apiService.getCurrentUser().then(user => {
        if (user?.id) {
          socketService.joinUser(user.id);
        }
        
        // Listen for item reserved events
        socketService.onItemReserved((data) => {
          console.log('Item reserved:', data);
          // Update the specific item in the state
          setItems(prev => prev.map(item => 
            item.id === data.itemId 
              ? { ...item, reservation: data.reserved ? { id: 'reserved', createdAt: new Date() } : null, isReserved: data.reserved }
              : item
          ));
        });
        
        // Listen for item contribution events
        socketService.onItemContribution((data) => {
          console.log('Item contribution:', data);
          // Update the specific item in the state
          setItems(prev => prev.map(item => 
            item.id === data.itemId 
              ? { 
                  ...item, 
                  totalContributed: data.totalContributed,
                  fundingStatus: data.status
                }
              : item
          ));
        });
        
        // Listen for item unreserved events
        socketService.onItemUnreserved((data) => {
          console.log('Item unreserved:', data);
          // Update the specific item in the state
          setItems(prev => prev.map(item => 
            item.id === data.itemId 
              ? { ...item, reservation: null, isReserved: false }
              : item
          ));
        });
      });
      
      return () => {
        socketService.removeAllListeners();
      };
    }
  }, [id]);

  // Join wishlist room after wishlist data is loaded
  useEffect(() => {
    if (wishlist?.publicSlug) {
      socketService.joinWishlist(wishlist.publicSlug);
      
      return () => {
        socketService.leaveWishlist(wishlist.publicSlug || '');
      };
    }
  }, [wishlist?.publicSlug]);

  const loadWishlist = async () => {
    if (!id) return;
    
    try {
      const data = await apiService.getWishlistById(id);
      setWishlist(data);
    } catch (error) {
      toast.error('❌ Wishlist not found');
      navigate('/dashboard');
    }
  };

  const loadItems = async () => {
    if (!id) return;
    
    try {
      const data = await apiService.getWishlistItems(id);
      setItems(data);
    } catch (error) {
      toast.error('❌ Error loading gifts');
    } finally {
      setIsLoading(false);
    }
  };

  const handleAddItem = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!newItem.name.trim()) {
      toast.error('❌ Name is required');
      return;
    }

    try {
      const itemData = {
        ...newItem,
        price: newItem.price ? parseFloat(newItem.price) : undefined,
        wishlistId: id!
      };
      
      const created = await apiService.createWishItem(itemData);
      setItems([...items, created]);
      setNewItem({ name: '', description: '', price: '', imageUrl: '', productUrl: '', productLink: '' });
      setShowAddModal(false);
      toast.success('✅ Gift added successfully!');
    } catch (error: any) {
      toast.error(error.response?.data?.message || '❌ Error adding');
    }
  };

  const handleUpdateItem = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!editingItem || !editingItem.name.trim() || !editingItem.price) {
      toast.error('❌ Name and price are required');
      return;
    }

    try {
      const updated = await apiService.updateWishItem(editingItem.id, {
        name: editingItem.name,
        description: editingItem.description,
        price: editingItem.price,
        imageUrl: editingItem.imageUrl,
        productUrl: editingItem.productUrl
      });
      
      setItems(items.map(item => item.id === updated.id ? updated : item));
      setShowEditModal(false);
      setEditingItem(null);
      toast.success('✅ Gift updated successfully!');
    } catch (error: any) {
      toast.error(error.response?.data?.message || '❌ Error updating');
    }
  };

  const handleDeleteItem = async (itemId: string) => {
    if (!confirm('Haqiqatan ham bu sovg\'ani o\'chirmoqchimisiz?')) return;

    try {
      await apiService.deleteWishItem(itemId);
      setItems(items.filter(item => item.id !== itemId));
      toast.success('✅ Gift deleted');
    } catch (error) {
      toast.error('❌ Error deleting gift');
    }
  };

  const handleMarkUnavailable = async (itemId: string) => {
    if (!confirm('Are you sure you want to mark this gift as unavailable?')) return;

    try {
      await apiService.markItemUnavailable(itemId);
      setItems(items.map(item => 
        item.id === itemId ? { ...item, isAvailable: false } : item
      ));
      toast.success('✅ Gift marked as unavailable');
    } catch (error) {
      toast.error('❌ An error occurred');
    }
  };

  const copyPublicLink = () => {
    if (wishlist) {
      const link = `${window.location.origin}/w/${wishlist.publicSlug}`;
      navigator.clipboard.writeText(link);
      toast.success('🔗 Public link copied!');
    }
  };

  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-purple-50 via-white to-yellow-50">
        <div className="text-center">
          <div className="inline-flex items-center justify-center w-16 h-16 bg-gradient-to-br from-purple-500 to-pink-500 rounded-full mb-4">
            <svg className="animate-spin h-8 w-8 text-white" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
              <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
              <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
            </svg>
          </div>
          <p className="text-gray-600">Loading...</p>
        </div>
      </div>
    );
  }

  if (!wishlist) {
    return null;
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-purple-50 via-white to-yellow-50">
      <header className="bg-white/80 backdrop-blur-sm shadow-sm border-b border-purple-100">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between items-center h-16">
            <Link to="/dashboard" className="flex items-center space-x-2">
              <svg className="w-5 h-5 text-gray-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
              </svg>
              <span className="text-gray-600">Back</span>
            </Link>
            
            <h1 className="text-xl font-bold text-gray-800">{wishlist.title}</h1>
            
            <button
              onClick={copyPublicLink}
              className="text-purple-600 hover:text-purple-700 font-medium"
            >
              copy link
            </button>
          </div>
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="surprise-card p-6 mb-8">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h2 className="text-2xl font-bold text-gray-800 mb-2">{wishlist.title}</h2>
              {wishlist.description && (
                <p className="text-gray-600">{wishlist.description}</p>
              )}
              <div className="mt-4 flex items-center space-x-4 text-sm text-gray-500">
                <span>{items.length} gifts</span>
                <span>•</span>
                <span>Public link: /wishlist/{wishlist.publicSlug}</span>
              </div>
            </div>
            
            <button
              onClick={() => setShowAddModal(true)}
              className="surprise-button flex items-center space-x-2"
            >
              <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
              </svg>
              <span>Add Gift</span>
            </button>
          </div>
        </div>

        {items.length === 0 ? (
          <div className="text-center py-12">
            <div className="inline-flex items-center justify-center w-20 h-20 bg-gray-100 rounded-full mb-4">
              <svg className="w-10 h-10 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 6v6m0 0v6m0-6h6m-6 0H6" />
              </svg>
            </div>
            <h3 className="text-lg font-medium text-gray-900 mb-2">No gifts added yet</h3>
            <p className="text-gray-500 mb-6">Add your first gift</p>
            <button
              onClick={() => setShowAddModal(true)}
              className="surprise-button"
            >
              Add Gift
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {items.map((item) => {
              const isReserved = item.reservation != null;
              const totalContributed = item.contributions?.reduce((sum, c) => sum + c.amount, 0) || 0;
              const isFullyFunded = item.price && totalContributed >= item.price;
              const isFullyReserved = isReserved || isFullyFunded;
              
              return (
                <div key={item.id} className={`surprise-card p-6 relative group ${!item.isAvailable ? 'opacity-60' : ''}`}>
                  <div className="absolute top-4 right-4 opacity-0 group-hover:opacity-100 transition-opacity flex space-x-2">
                    <button
                      onClick={() => {
                        setEditingItem(item);
                        setShowEditModal(true);
                      }}
                      className="text-blue-500 hover:text-blue-700 transition-colors"
                    >
                      <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" />
                      </svg>
                    </button>
                    {item.isAvailable && (
                      <button
                        onClick={() => handleMarkUnavailable(item.id)}
                        className="text-yellow-500 hover:text-yellow-700 transition-colors"
                        title="Mavjud emas deb belgilash"
                      >
                        <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
                        </svg>
                      </button>
                    )}
                    <button
                      onClick={() => handleDeleteItem(item.id)}
                      className="text-red-500 hover:text-red-700 transition-colors"
                    >
                      <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                      </svg>
                    </button>
                  </div>
                  
                  {!item.isAvailable && (
                    <div className="mb-2">
                      <span className="inline-flex items-center px-2 py-1 rounded-full text-xs font-medium bg-yellow-100 text-yellow-800">
                        Mavjud emas
                      </span>
                    </div>
                  )}
                  
                  {item.imageUrl && (
                    <div className="w-full h-48 bg-gray-100 rounded-lg mb-4 overflow-hidden">
                      <img 
                        src={item.imageUrl} 
                        alt={item.name}
                        className="w-full h-full object-cover"
                      />
                    </div>
                  )}
                  
                  <div className="mb-4">
                    <h3 className="text-lg font-bold text-gray-800 mb-2">{item.name}</h3>
                    {item.description && (
                      <p className="text-gray-600 text-sm mb-2">{item.description}</p>
                    )}
                    <div className="flex items-center justify-between">
                      <span className="text-2xl font-bold text-purple-600">
                        {item.price ? '$' + item.price : 'No price set'}
                      </span>
                      {isFullyReserved && (
                        <span className="inline-flex items-center px-2 py-1 rounded-full text-xs font-medium bg-red-100 text-red-800">
                          Fully Reserved
                        </span>
                      )}
                    </div>
                  </div>

                  {totalContributed > 0 && item.price && (
                    <div className="mb-4">
                      <div className="flex justify-between text-sm text-gray-600 mb-1">
                        <span>Yig'ilgan:</span>
                        <span className="font-medium">
                          ${totalContributed} / ${item.price}
                        </span>
                      </div>
                      <div className="w-full bg-gray-200 rounded-full h-2">
                        <div 
                          className="bg-gradient-to-r from-purple-500 to-pink-500 h-2 rounded-full transition-all duration-300"
                          style={{ width: Math.min((totalContributed / item.price) * 100, 100) + '%' }}
                        ></div>
                      </div>
                    </div>
                  )}

                  {(item.productUrl || item.productLink) && (
                    <a
                      href={item.productLink || item.productUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center text-sm text-purple-600 hover:text-purple-800"
                    >
                      <svg className="w-4 h-4 mr-1" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10 6H6a2 2 0 00-2 2v10a2 2 0 002 2h10a2 2 0 002-2v-4M14 4h6m0 0v6m0-6L10 14" />
                      </svg>
                      Go to Product
                    </a>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </main>

      {showAddModal && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-xl shadow-2xl max-w-md w-full p-6 max-h-[90vh] overflow-y-auto">
            <div className="flex justify-between items-center mb-4">
              <h2 className="text-xl font-bold text-gray-800">Add New Gift</h2>
              <button onClick={() => setShowAddModal(false)} className="text-gray-500 hover:text-gray-700">
                <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                </svg>
              </button>
            </div>

            <form onSubmit={handleAddItem}>
              <div className="mb-4">
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Name *
                </label>
                <input
                  type="text"
                  value={newItem.name}
                  onChange={(e) => setNewItem({ ...newItem, name: e.target.value })}
                  className="surprise-input"
                  required
                />
              </div>
              <div className="mb-4">
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Price *
                </label>
                <input
                  type="number"
                  value={newItem.price}
                  onChange={(e) => setNewItem({ ...newItem, price: e.target.value })}
                  className="surprise-input"
                  step="0.01"
                  min="0"
                  required
                />
              </div>
              <div className="mb-4">
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Description
                </label>
                <textarea
                  value={newItem.description}
                  onChange={(e) => setNewItem({ ...newItem, description: e.target.value })}
                  className="surprise-input resize-none"
                  rows={3}
                />
              </div>
              <div className="mb-4">
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Image URL (optional)
                </label>
                <input
                  type="url"
                  value={newItem.imageUrl}
                  onChange={(e) => setNewItem({ ...newItem, imageUrl: e.target.value })}
                  className="surprise-input"
                  placeholder="https://..."
                />
              </div>
              <div className="mb-4">
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Product URL (optional)
                </label>
                <input
                  type="url"
                  value={newItem.productUrl}
                  onChange={(e) => setNewItem({ ...newItem, productUrl: e.target.value })}
                  className="surprise-input"
                  placeholder="https://amazon.com/..."
                />
              </div>
              <div className="flex space-x-3">
                <button
                  type="button"
                  onClick={() => {
                    setShowAddModal(false);
                    setNewItem({ name: '', description: '', price: '', imageUrl: '', productUrl: '', productLink: '' });
                  }}
                  className="flex-1 px-4 py-2 border border-gray-300 rounded-lg text-gray-700 hover:bg-gray-50 transition-colors"
                  >
                    Cancel
                  </button>
                <button
                  type="submit"
                  className="flex-1 surprise-button"
                >
                  Add
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {showEditModal && editingItem && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-xl shadow-2xl max-w-md w-full p-6 max-h-[90vh] overflow-y-auto">
            <div className="flex justify-between items-center mb-4">
              <h2 className="text-xl font-bold text-gray-800">Edit Gift</h2>
              <button onClick={() => setShowEditModal(false)} className="text-gray-500 hover:text-gray-700">
                <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                </svg>
              </button>
            </div>

            <form onSubmit={handleUpdateItem}>
              <div className="mb-4">
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Name *
                </label>
                <input
                  type="text"
                  value={editingItem.name}
                  onChange={(e) => setEditingItem({ ...editingItem, name: e.target.value })}
                  className="surprise-input"
                  required
                />
              </div>
              <div className="mb-4">
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Price *
                </label>
                <input
                  type="number"
                  value={editingItem.price ?? ''}
                  onChange={(e) => setEditingItem({ ...editingItem, price: parseFloat(e.target.value) || undefined })}
                  className="surprise-input"
                  step="0.01"
                  min="0"
                  required
                />
              </div>
              <div className="mb-4">
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Description
                </label>
                <textarea
                  value={editingItem.description || ''}
                  onChange={(e) => setEditingItem({ ...editingItem, description: e.target.value })}
                  className="surprise-input resize-none"
                  rows={3}
                />
              </div>
              <div className="mb-4">
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Image URL
                </label>
                <input
                  type="url"
                  value={editingItem.imageUrl || ''}
                  onChange={(e) => setEditingItem({ ...editingItem, imageUrl: e.target.value })}
                  className="surprise-input"
                />
              </div>
              <div className="mb-4">
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Product URL
                </label>
                <input
                  type="url"
                  value={editingItem.productUrl || ''}
                  onChange={(e) => setEditingItem({ ...editingItem, productUrl: e.target.value })}
                  className="surprise-input"
                />
              </div>
              <div className="flex space-x-3">
                <button
                  type="button"
                  onClick={() => {
                    setShowEditModal(false);
                    setEditingItem(null);
                  }}
                  className="flex-1 px-4 py-2 border border-gray-300 rounded-lg text-gray-700 hover:bg-gray-50 transition-colors"
                  >
                    Cancel
                  </button>
                <button
                  type="submit"
                  className="flex-1 surprise-button"
                >
                  Save
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default WishlistDetailPage;
