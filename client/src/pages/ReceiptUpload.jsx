import { useState } from 'react';
import api from '../api/axios';
import { useNavigate, Link } from 'react-router-dom';
import { Plus, Trash, UploadCloud, Info, Link as LinkIcon } from 'lucide-react';
import GooglePlacesAutocomplete, { geocodeByPlaceId } from 'react-google-places-autocomplete';

const CATEGORIES = [
  { name: 'Groceries', subcategories: ['Produce', 'Dairy', 'Meat', 'Bakery', 'Beverages', 'Frozen', 'Pantry'] },
  { name: 'Electronics', subcategories: ['Computers', 'Phones', 'Audio', 'Video', 'Gaming'] },
  { name: 'Gas & Fuel', subcategories: ['Regular', 'Premium', 'Diesel', 'Electric'] },
  { name: 'Restaurants', subcategories: ['Fast Food', 'Casual', 'Fine Dining', 'Cafe'] },
  { name: 'Healthcare', subcategories: ['Pharmacy', 'Personal Care', 'Supplements'] },
  { name: 'Household', subcategories: ['Cleaning', 'Supplies', 'Decor', 'Kitchen'] },
  { name: 'Clothing', subcategories: ['Mens', 'Womens', 'Kids', 'Accessories'] },
  { name: 'Other', subcategories: [] }
];

const ReceiptUpload = () => {
  const [categoryName, setCategoryName] = useState(CATEGORIES[0].name);
  const [subcategoryName, setSubcategoryName] = useState('');
  const [locationData, setLocationData] = useState({
    name: '',
    city: '',
    state: '',
    postalCode: '',
  });
  const [selectedPlace, setSelectedPlace] = useState(null);
  const [imageUrl, setImageUrl] = useState('');
  const [lineItems, setLineItems] = useState([{ itemName: '', price: '', quantity: 1 }]);
  const [loading, setLoading] = useState(false);
  const [analyzing, setAnalyzing] = useState(false);
  const navigate = useNavigate();

  const handleAnalyze = async () => {
    if (!imageUrl) return;
    setAnalyzing(true);
    try {
      const response = await api.post('/receipts/analyze', { imageUrl });
      setLineItems(response.data.lineItems);
    } catch (err) {
      console.error('OCR failed:', err);
    } finally {
      setAnalyzing(false);
    }
  };

  const handlePlaceSelect = async (place) => {
    setSelectedPlace(place);
    if (!place) return;

    try {
      const results = await geocodeByPlaceId(place.value.place_id);
      const addressComponents = results[0].address_components;

      const getComponent = (type) =>
        addressComponents.find(c => c.types.includes(type))?.long_name || '';

      const getShortComponent = (type) =>
        addressComponents.find(c => c.types.includes(type))?.short_name || '';

      setLocationData({
        name: place.label.split(',')[0], // Use the first part of the label as store name
        city: getComponent('locality'),
        state: getShortComponent('administrative_area_level_1'),
        postalCode: getComponent('postal_code'),
      });
    } catch (err) {
      console.error('Error fetching place details:', err);
    }
  };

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
      await api.post('/receipts', {
        categoryName,
        subcategoryName,
        locationData,
        imageUrl,
        lineItems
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
              <div className="flex justify-between items-center mb-2">
                <p className="text-xs font-medium text-gray-500 uppercase tracking-wider">Preview</p>
                <button
                  type="button"
                  onClick={handleAnalyze}
                  disabled={analyzing}
                  className="text-xs bg-indigo-600 text-white px-3 py-1 rounded-md hover:bg-indigo-700 disabled:opacity-50 flex items-center gap-1"
                >
                  {analyzing ? 'Analyzing...' : 'Auto-fill from image'}
                </button>
              </div>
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

        <div className="pt-4 border-t border-gray-100">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-6">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Category</label>
              <select
                value={categoryName}
                onChange={(e) => {
                    setCategoryName(e.target.value);
                    setSubcategoryName('');
                }}
                className="mt-1 block w-full rounded-md border-gray-300 shadow-sm focus:border-indigo-500 focus:ring-indigo-500 h-10 border px-3 bg-white"
                required
              >
                {CATEGORIES.map(cat => (
                  <option key={cat.name} value={cat.name}>{cat.name}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Subcategory (Optional)</label>
              <select
                value={subcategoryName}
                onChange={(e) => setSubcategoryName(e.target.value)}
                className="mt-1 block w-full rounded-md border-gray-300 shadow-sm focus:border-indigo-500 focus:ring-indigo-500 h-10 border px-3 bg-white"
              >
                <option value="">Select a subcategory</option>
                {CATEGORIES.find(c => c.name === categoryName)?.subcategories.map(sub => (
                  <option key={sub} value={sub}>{sub}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Search Store Location</label>
              <GooglePlacesAutocomplete
                apiKey={import.meta.env.VITE_GOOGLE_MAPS_API_KEY}
                selectProps={{
                  value: selectedPlace,
                  onChange: handlePlaceSelect,
                  placeholder: 'Search Walmart, Starbucks...',
                  isClearable: true,
                  className: 'react-google-places-autocomplete-container'
                }}
              />
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-6">
            <div>
              <label className="block text-sm font-medium text-gray-700">Store / Chain Name (Confirmed)</label>
              <input
                type="text"
                value={locationData.name}
                onChange={(e) => setLocationData({ ...locationData, name: e.target.value })}
                placeholder="Walmart"
                className="mt-1 block w-full rounded-md border-gray-300 shadow-sm focus:border-indigo-500 focus:ring-indigo-500 h-10 border px-3"
                required
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700">City</label>
              <input
                type="text"
                value={locationData.city}
                onChange={(e) => setLocationData({ ...locationData, city: e.target.value })}
                placeholder="New York"
                className="mt-1 block w-full rounded-md border-gray-300 shadow-sm focus:border-indigo-500 focus:ring-indigo-500 h-10 border px-3"
                required
              />
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-6">

            <div>
              <label className="block text-sm font-medium text-gray-700">State (2-letter)</label>
              <input
                type="text"
                maxLength="2"
                value={locationData.state}
                onChange={(e) => setLocationData({ ...locationData, state: e.target.value.toUpperCase() })}
                placeholder="NY"
                className="mt-1 block w-full rounded-md border-gray-300 shadow-sm focus:border-indigo-500 focus:ring-indigo-500 h-10 border px-3"
                required
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700">Postal Code</label>
              <input
                type="text"
                value={locationData.postalCode}
                onChange={(e) => setLocationData({ ...locationData, postalCode: e.target.value })}
                placeholder="10001"
                className="mt-1 block w-full rounded-md border-gray-300 shadow-sm focus:border-indigo-500 focus:ring-indigo-500 h-10 border px-3"
                required
              />
            </div>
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
