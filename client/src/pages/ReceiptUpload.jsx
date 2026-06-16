import React, { useState } from 'react';
import axios from 'axios';
import { useNavigate, Link } from 'react-router-dom';
import { Plus, Trash, UploadCloud, Info, Link as LinkIcon } from 'lucide-react';

const ReceiptUpload = () => {
  const [categoryName, setCategoryName] = useState('');
  const [locationName, setLocationName] = useState('');
  const [imageUrl, setImageUrl] = useState('');
  const [lineItems, setLineItems] = useState([{ itemName: '', price: '', quantity: 1 }]);
  const [loading, setLoading] = useState(false);
  const navigate = useNavigate();

  const handleAddItem = () => {
    setLineItems([...lineItems, { itemName: '', price: '', quantity: 1 }]);
  };

  const handleRemoveItem = (index) => {
    setLineItems(lineItems.filter((_, i) => i !== index));
  };

  const handleItemChange = (index, field, value) => {
    const newList = [...lineItems];
    newList[index][field] = value;
    setLineItems(newList);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    try {
      const token = localStorage.getItem('token');

      await axios.post('http://localhost:5000/receipts', {
        categoryName,
        locationName,
        imageUrl,
        lineItems
      }, {
        headers: { Authorization: `Bearer ${token}` }
      });
      navigate('/dashboard');
    } catch (err) {
      alert('Error uploading receipt: ' + (err.response?.data?.error || err.message));
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="max-w-3xl mx-auto">
      <div className="flex justify-between items-center mb-8">
        <h2 className="text-3xl font-bold">Contribute a Receipt</h2>
        <div className="flex items-center text-sm text-gray-500 bg-gray-50 px-3 py-1 rounded-full border border-gray-100">
          <Info className="w-4 h-4 mr-1.5 text-indigo-500" />
          <span>Linked-storage model</span>
        </div>
      </div>

      <form onSubmit={handleSubmit} className="space-y-8 bg-white p-8 rounded-xl shadow-sm border border-gray-100">
        {/* Image URL Section */}
        <div className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Receipt Image URL</label>
            <div className="relative">
              <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                <LinkIcon className="h-5 w-5 text-gray-400" />
              </div>
              <input
                type="url"
                value={imageUrl}
                onChange={(e) => setImageUrl(e.target.value)}
                placeholder="https://imgur.com/your-receipt.jpg"
                className="pl-10 block w-full rounded-md border-gray-300 shadow-sm focus:border-indigo-500 focus:ring-indigo-500 h-10 border px-3"
                required
              />
            </div>
            <p className="mt-2 text-xs text-gray-500 flex items-center">
              <Info className="w-3 h-3 mr-1" />
              Paste a link from Google Photos, iCloud, Imgur, or any public host.
            </p>
          </div>

          {imageUrl && (
            <div className="mt-4 p-4 bg-gray-50 rounded-lg border border-dashed border-gray-300">
              <p className="text-xs font-medium text-gray-500 mb-2 uppercase tracking-wider">Preview</p>
              <img
                src={imageUrl}
                alt="Receipt Preview"
                className="max-h-64 mx-auto rounded shadow-sm"
                onError={(e) => {
                  e.target.onerror = null;
                  e.target.src = 'https://placehold.co/400x200?text=Invalid+Image+URL';
                }}
              />
            </div>
          )}
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 pt-4 border-t border-gray-100">
          <div>
            <label className="block text-sm font-medium text-gray-700">Category (e.g. Groceries)</label>
            <input
              type="text"
              value={categoryName}
              onChange={(e) => setCategoryName(e.target.value)}
              className="mt-1 block w-full rounded-md border-gray-300 shadow-sm focus:border-indigo-500 focus:ring-indigo-500 h-10 border px-3"
              required
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700">Location (e.g. Walmart)</label>
            <input
              type="text"
              value={locationName}
              onChange={(e) => setLocationName(e.target.value)}
              className="mt-1 block w-full rounded-md border-gray-300 shadow-sm focus:border-indigo-500 focus:ring-indigo-500 h-10 border px-3"
              required
            />
          </div>
        </div>

        <div className="space-y-4">
          <div className="flex justify-between items-center">
            <h3 className="text-lg font-semibold text-gray-900">Line Items</h3>
            <button
              type="button"
              onClick={handleAddItem}
              className="text-indigo-600 hover:text-indigo-500 flex items-center text-sm font-medium"
            >
              <Plus className="w-4 h-4 mr-1" /> Add Item
            </button>
          </div>

          {lineItems.map((item, index) => (
            <div key={index} className="flex gap-4 items-end">
              <div className="flex-1">
                <label className="block text-xs font-medium text-gray-500 mb-1">Item Name</label>
                <input
                  type="text"
                  placeholder="Milk"
                  value={item.itemName}
                  onChange={(e) => handleItemChange(index, 'itemName', e.target.value)}
                  className="block w-full rounded-md border-gray-300 shadow-sm focus:border-indigo-500 focus:ring-indigo-500 h-10 border px-3"
                  required
                />
              </div>
              <div className="w-32">
                <label className="block text-xs font-medium text-gray-500 mb-1">Price</label>
                <input
                  type="number"
                  step="0.01"
                  placeholder="0.00"
                  value={item.price}
                  onChange={(e) => handleItemChange(index, 'price', e.target.value)}
                  className="block w-full rounded-md border-gray-300 shadow-sm focus:border-indigo-500 focus:ring-indigo-500 h-10 border px-3"
                  required
                />
              </div>
              <div className="w-24">
                <label className="block text-xs font-medium text-gray-500 mb-1">Qty</label>
                <input
                  type="number"
                  value={item.quantity}
                  onChange={(e) => handleItemChange(index, 'quantity', e.target.value)}
                  className="block w-full rounded-md border-gray-300 shadow-sm focus:border-indigo-500 focus:ring-indigo-500 h-10 border px-3"
                  required
                />
              </div>
              {lineItems.length > 1 && (
                <button
                  type="button"
                  onClick={() => handleRemoveItem(index)}
                  className="p-2 text-gray-400 hover:text-red-500"
                >
                  <Trash className="w-5 h-5" />
                </button>
              )}
            </div>
          ))}
        </div>

        <div className="pt-6 border-t border-gray-100">
          <p className="text-xs text-gray-500 mb-4 text-center">
            By submitting, you agree to our <Link to="/terms" className="text-indigo-600 hover:underline">Terms of Service</Link>.
            Linked images remain hosted by you and are not stored by Cost Collective.
          </p>
          <button
            type="submit"
            disabled={loading}
            className="w-full flex justify-center items-center gap-2 bg-indigo-600 text-white py-3 rounded-lg font-bold hover:bg-indigo-700 disabled:opacity-50 shadow-lg"
          >
            <UploadCloud className="w-5 h-5" />
            {loading ? 'Processing...' : 'Submit to Collective'}
          </button>
        </div>
      </form>
    </div>
  );
};

export default ReceiptUpload;
