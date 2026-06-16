import React from 'react';
import { Shield, Info, Link as LinkIcon, Lock } from 'lucide-react';

const TermsOfService = () => {
  return (
    <div className="max-w-4xl mx-auto py-12 px-4 sm:px-6 lg:px-8">
      <div className="bg-white shadow-sm border border-gray-100 rounded-2xl p-8 md:p-12">
        <h1 className="text-4xl font-extrabold text-gray-900 mb-8 border-b pb-4">Terms of Service</h1>

        <div className="space-y-10">
          <section>
            <div className="flex items-center mb-4">
              <LinkIcon className="w-6 h-6 text-indigo-600 mr-3" />
              <h2 className="text-2xl font-bold text-gray-900">1. Linked-Storage Model</h2>
            </div>
            <p className="text-gray-600 leading-relaxed">
              Cost Collective operates on a "linked-storage" basis. This means we do not host or store your receipt image files on our servers.
              Instead, you provide a URL reference to an image hosted elsewhere (e.g., Google Photos, iCloud, Imgur).
              The responsibility for hosting, maintaining, and managing the availability of these images remains entirely with you.
            </p>
          </section>

          <section>
            <div className="flex items-center mb-4">
              <Shield className="w-6 h-6 text-indigo-600 mr-3" />
              <h2 className="text-2xl font-bold text-gray-900">2. User Responsibility</h2>
            </div>
            <p className="text-gray-600 leading-relaxed mb-4">
              By providing a link to a receipt, you warrant that:
            </p>
            <ul className="list-disc pl-6 space-y-2 text-gray-600">
              <li>You have the right to share the link and the content it points to.</li>
              <li>The content does not violate any third-party copyrights or privacy rights.</li>
              <li>The content is accurate and represents a genuine transaction.</li>
            </ul>
          </section>

          <section>
            <div className="flex items-center mb-4">
              <Lock className="w-6 h-6 text-indigo-600 mr-3" />
              <h2 className="text-2xl font-bold text-gray-900">3. Privacy & Personal Information</h2>
            </div>
            <p className="text-gray-600 leading-relaxed">
              Receipts often contain sensitive personal information (full name, address, payment details).
              <strong> You are strongly advised to redact or crop out any personal information</strong> before linking to an image.
              Since URLs provided to Cost Collective are used for community validation, they may be visible to other registered users.
              Cost Collective is not responsible for any exposure of personal data contained within images you link to.
            </p>
          </section>

          <section>
            <div className="flex items-center mb-4">
              <Info className="w-6 h-6 text-indigo-600 mr-3" />
              <h2 className="text-2xl font-bold text-gray-900">4. Link Rot & Availability</h2>
            </div>
            <p className="text-gray-600 leading-relaxed">
              If a linked image becomes unavailable (404 error, account deletion, etc.), Cost Collective reserves the right to mark the
              associated receipt as "image-unavailable." While we strive to preserve the validated line-item data, the loss of
              the source image may impact the long-term trust score of the contribution.
            </p>
          </section>

          <section className="pt-8 border-t border-gray-100">
            <p className="text-sm text-gray-500 italic">
              Last updated: June 2026. By using Cost Collective, you agree to these terms.
            </p>
          </section>
        </div>
      </div>
    </div>
  );
};

export default TermsOfService;
