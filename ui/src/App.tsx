// @ts-nocheck
import { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Zap, Settings, BarChart3, FolderOpen, Award, FileText, HelpCircle } from 'lucide-react';
import { RaceRunner } from './pages/RaceRunner';
import { RegisterLLM } from './pages/RegisterLLM';
import { Evaluate } from './pages/Evaluate';
import { Analytics } from './pages/Analytics';
import { Summary } from './pages/Summary';
import { SavedConfigs } from './pages/SavedConfigs';
import { FAQ } from './components/FAQ';

function App() {
  const [activeTab, setActiveTab] = useState<'race' | 'evaluate' | 'analytics' | 'summary' | 'manage' | 'configs'>('race');
  const [showFAQ, setShowFAQ] = useState(false);

  // Reset scroll to top when tab changes
  useEffect(() => {
    window.scrollTo(0, 0);
  }, [activeTab]);

  const tabs = [
    { id: 'race', label: 'Race Runner', icon: Zap, component: RaceRunner },
    { id: 'evaluate', label: 'Evaluate', icon: Award, component: Evaluate },
    { id: 'analytics', label: 'Analytics', icon: BarChart3, component: Analytics },
    { id: 'summary', label: 'Summary', icon: FileText, component: Summary },
    { id: 'manage', label: 'Manage LLMs', icon: Settings, component: RegisterLLM },
    { id: 'configs', label: 'Saved Configs', icon: FolderOpen, component: SavedConfigs },
  ];

  const ActiveComponent = tabs.find(tab => tab.id === activeTab)?.component || RaceRunner;

  return (
    <div className="min-h-screen bg-gray-50 gradient-mesh relative">
      {/* Grid Pattern Overlay */}
      <div className="fixed inset-0 grid-pattern pointer-events-none opacity-50" />

      {/* Header + Navigation - Sticky Combined */}
      <div className="sticky top-0 z-50">
        <motion.header
          className="glass border-b border-white/30 relative"
          initial={{ y: -100, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          transition={{ duration: 0.5, ease: 'easeOut' }}
        >
          <div className="max-w-7xl mx-auto px-6">
            <div className="flex items-center justify-between h-16">
              <div className="flex items-center gap-3">
                <motion.div
                  className="flex items-center justify-center w-10 h-10 rounded-lg bg-gradient-to-br from-sky-500 to-cyan-600 shadow-lg shadow-sky-500/30"
                  whileHover={{ scale: 1.1, rotate: 5 }}
                  whileTap={{ scale: 0.95 }}
                >
                  <Zap className="w-5 h-5 text-white" strokeWidth={2.5} />
                </motion.div>
                <div>
                  <h1 className="text-xl font-bold text-gray-900 tracking-tight">
                    LLM Race
                  </h1>
                </div>
              </div>

              <motion.button
                onClick={() => setShowFAQ(true)}
                className="flex items-center gap-2 px-4 py-2 text-sm font-medium text-gray-700 bg-white border border-gray-300 rounded-lg hover:bg-gray-50 transition-colors"
                whileHover={{ scale: 1.05 }}
                whileTap={{ scale: 0.95 }}
              >
                <HelpCircle className="w-4 h-4" />
                Help
              </motion.button>
            </div>
          </div>
        </motion.header>

        {/* Navigation Tabs */}
        <nav className="glass border-b border-white/30 relative">
          <div className="max-w-7xl mx-auto px-6">
            <div className="flex justify-center items-center gap-2">
            {tabs.map((tab, index) => {
              const Icon = tab.icon;
              const isActive = activeTab === tab.id;

              return (
                <motion.button
                  key={tab.id}
                  onClick={() => setActiveTab(tab.id as any)}
                  className={`group flex items-center gap-2 px-6 py-3 text-sm font-semibold border-b-2 transition-all whitespace-nowrap ${
                    isActive
                      ? 'border-blue-600 text-blue-600'
                      : 'border-transparent text-gray-600 hover:text-gray-900 hover:border-gray-300'
                  }`}
                  initial={{ opacity: 0, y: -20 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: index * 0.1, duration: 0.3 }}
                  whileHover={{ y: -2 }}
                  whileTap={{ scale: 0.95 }}
                >
                  <motion.div
                    animate={{
                      scale: isActive ? 1.1 : 1,
                      rotate: isActive ? [0, -10, 10, -10, 0] : 0
                    }}
                    transition={{ duration: 0.5 }}
                  >
                    <Icon className="w-4 h-4" />
                  </motion.div>
                  {tab.label}
                </motion.button>
              );
            })}
            </div>
          </div>
        </nav>
      </div>

      {/* Main Content */}
      <main className="max-w-7xl mx-auto px-6 py-8 relative z-10">
        <AnimatePresence mode="wait">
          <motion.div
            key={activeTab}
            initial={{ opacity: 0, x: 20 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: -20 }}
            transition={{ duration: 0.3 }}
          >
            <ActiveComponent setActiveTab={setActiveTab} />
          </motion.div>
        </AnimatePresence>
      </main>

      {/* Footer */}
      <footer className="glass border-t border-white/30 mt-16 relative">
        <div className="max-w-7xl mx-auto px-6 py-6">
          <div className="flex items-center justify-center">
            <p className="text-sm text-gray-600">
              LLM Race - Compare and evaluate multiple LLM APIs
            </p>
          </div>
        </div>
      </footer>

      {/* FAQ Modal */}
      <FAQ isOpen={showFAQ} onClose={() => setShowFAQ(false)} />
    </div>
  );
}

export default App;
