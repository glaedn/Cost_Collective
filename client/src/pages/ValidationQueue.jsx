import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { Check, X, AlertCircle } from 'lucide-react';

const ValidationQueue = () => {
  const [receipts, setReceipts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [validating, setValidating] = useState(null);

  useEffect(() => {
    fetchPending();
  }, []);

  const fetchPending = async () => {
    try {
      const token = localStorage.getItem('token');
      const response = await axios.get('http://localhost:5000/receipts/pending', {
        headers: { Authorization: `Bearer ${token}` }
      });
      setReceipts(response.data);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const handleValidate = async (receiptId, score) => {
    setValidating(receiptId);
    try {
      const token = localStorage.getItem('token');
      await axios.post('http://localhost:5000/validations', {
        receiptId,
        accuracyScore: score,
        notes: score === 1 ? 'Perfectly extracted' : 'Incorrect data'
      }, {
        headers: { Authorization: `Bearer ${token}` }
      });
      setReceipts(receipts.filter(r => r.id !== receiptId));
    } catch (err) {
      alert('Error submitting validation');
    } finally {
      setValidating(null);
    }
  };

  if (loading) return <div>Loading queue...</div>;

  return (
    <div className="max-w-4xl mx-auto">
      <h2 className="text-3xl font-bold mb-8">Validation Queue</h2>
      {receipts.length === 0 ? (
        <div className="text-center py-12 bg-white rounded-xl border border-dashed border-gray-300">
          <p className="text-gray-500">No pending receipts to validate. Check back later!</p>
        </div>
      ) : (
        <div className="space-y-6">
          {receipts.map(receipt => (
            <div key={receipt.id} className="bg-white p-6 rounded-xl shadow-sm border border-gray-100">
              <div className="flex justify-between items-start mb-4">
                <div>
                  <span className="inline-block px-2 py-1 bg-indigo-50 text-indigo-700 text-xs font-bold rounded uppercase tracking-wider mb-2">
                    {receipt.category.name}
                  </span>
                  <h3 className="text-xl font-bold text-gray-900">{receipt.location.name}</h3>
                  <p className="text-sm text-gray-500">Uploaded on {new Date(receipt.uploadedAt).toLocaleDateString()}</p>
                </div>
                <div className="flex gap-2">
                  <button
                    onClick={() => handleValidate(receipt.id, 0)}
                    disabled={validating === receipt.id}
                    className="p-2 text-red-600 hover:bg-red-50 rounded-lg transition border border-red-100"
                    title="Reject"
                  >
                    <X className="w-6 h-6" />
                  </button>
                  <button
                    onClick={() => handleValidate(receipt.id, 1)}
                    disabled={validating === receipt.id}
                    className="p-2 text-green-600 hover:bg-green-50 rounded-lg transition border border-green-100"
                    title="Verify"
                  >
                    <Check className="w-6 h-6" />
                  </button>
                </div>
              </div>

              <div className="border-t border-gray-50 pt-4">
                <table className="w-full text-sm">
                  <thead>
                    <tr className="text-gray-400 text-left">
                      <th className="pb-2">Item</th>
                      <th className="pb-2 text-right">Price</th>
                      <th className="pb-2 text-right">Qty</th>
                    </tr>
                  </thead>
                  <tbody>
                    {receipt.lineItems.map(item => (
                      <tr key={item.id} className="border-b border-gray-50 last:border-0">
                        <td className="py-2 text-gray-700">{item.itemName}</td>
                        <td className="py-2 text-right font-medium">${item.price}</td>
                        <td className="py-2 text-right text-gray-500">{item.quantity}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              <div className="mt-4 flex items-center gap-2 text-xs text-amber-600 bg-amber-50 p-2 rounded">
                <AlertCircle className="w-4 h-4" />
                <span>Please verify if the line items match the actual receipt image (not shown in demo).</span>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

export default ValidationQueue;
