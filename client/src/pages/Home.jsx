import React from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { ShieldCheck, TrendingUp, Users, ArrowRight } from 'lucide-react';

const Home = () => {
  return (
    <div className="space-y-32 py-10">
      {/* Hero Section */}
      <section className="text-center space-y-10">
        <motion.div
          initial={{ opacity: 0, scale: 0.95 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ duration: 0.5 }}
          className="inline-block px-4 py-1.5 bg-indigo-50 text-indigo-700 rounded-full text-sm font-bold tracking-wide uppercase mb-4"
        >
          Community-Owned Price Index
        </motion.div>
        <motion.h1
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.1 }}
          className="text-6xl md:text-7xl font-black text-slate-900 leading-tight tracking-tight"
        >
          Own the Data. <br />
          <span className="text-transparent bg-clip-text bg-gradient-to-r from-indigo-600 to-violet-600">Know the Price.</span>
        </motion.h1>
        <motion.p
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.2 }}
          className="text-xl text-slate-600 max-w-2xl mx-auto leading-relaxed"
        >
          Join a contributor-owned movement for price transparency. Upload receipts, validate data, and earn your share of the collective dataset.
        </motion.p>
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.3 }}
          className="flex flex-col sm:flex-row justify-center gap-4 pt-4"
        >
          <Link to="/search" className="bg-indigo-600 text-white px-10 py-4 rounded-2xl font-bold hover:bg-indigo-700 shadow-xl shadow-indigo-100 transition-all flex items-center justify-center gap-2 group">
            Explore Prices <ArrowRight className="w-5 h-5 group-hover:translate-x-1 transition-transform" />
          </Link>
          <Link to="/upload" className="bg-white text-slate-900 border-2 border-slate-200 px-10 py-4 rounded-2xl font-bold hover:border-indigo-600 hover:text-indigo-600 transition-all">
            Contribute Receipt
          </Link>
        </motion.div>
      </section>

      {/* Features Grid */}
      <section className="grid grid-cols-1 md:grid-cols-3 gap-8">
        {[
          {
            icon: Users,
            title: "Crowdsourced",
            desc: "Every data point is contributed by real people scanning real receipts in their local neighborhoods.",
            color: "bg-blue-50 text-blue-600"
          },
          {
            icon: ShieldCheck,
            title: "Verified",
            desc: "Our validation protocol ensures high accuracy through community review and consensus.",
            color: "bg-emerald-50 text-emerald-600"
          },
          {
            icon: TrendingUp,
            title: "Fair Share",
            desc: "Contributors earn digital ownership weights. When the data helps the world, you share in the value.",
            color: "bg-purple-50 text-purple-600"
          }
        ].map((feature, i) => (
          <motion.div
            key={i}
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ delay: i * 0.1 }}
            className="bg-white p-8 rounded-3xl border border-slate-100 shadow-sm hover:shadow-xl hover:shadow-indigo-50/50 transition-all"
          >
            <div className={`${feature.color} w-14 h-14 rounded-2xl flex items-center justify-center mb-6`}>
              <feature.icon className="w-7 h-7" />
            </div>
            <h3 className="text-2xl font-bold mb-4">{feature.title}</h3>
            <p className="text-slate-600 leading-relaxed">{feature.desc}</p>
          </motion.div>
        ))}
      </section>

      {/* CTA Section */}
      <motion.section
        initial={{ opacity: 0 }}
        whileInView={{ opacity: 1 }}
        viewport={{ once: true }}
        className="bg-slate-900 rounded-[3rem] p-12 md:p-20 text-center text-white relative overflow-hidden"
      >
        <div className="absolute top-0 right-0 -translate-y-1/2 translate-x-1/2 w-96 h-96 bg-indigo-500/20 blur-[100px] rounded-full"></div>
        <div className="relative z-10 space-y-8">
          <h2 className="text-4xl md:text-5xl font-black">Ready to reclaim your data?</h2>
          <p className="text-slate-400 text-lg max-w-xl mx-auto">
            Stop giving your shopping habits away for free. Join the collective and build a transparent future together.
          </p>
          <Link to="/signup" className="inline-block bg-white text-slate-900 px-10 py-4 rounded-2xl font-bold hover:bg-slate-100 transition-colors">
            Create Free Account
          </Link>
        </div>
      </motion.section>
    </div>
  );
};

export default Home;
