import { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { Trash2, RefreshCw, Server, Zap } from 'lucide-react';
import { useAppStore } from '../store/appStore';
import { useToastStore } from '../store/toastStore';
import { ConfirmModal } from '../components/Modal';
import { Button, Card, Badge } from '../components/ui';
import { SimpleRegisterForm } from '../components/SimpleRegisterForm';
import { Pagination } from '../components/Pagination';

const ITEMS_PER_PAGE = 5;

export const RegisterLLM = ({ setActiveTab }) => {
  const { llms, fetchLLMs, registerLLM, removeLLM, isLoadingLLMs } = useAppStore();
  const { addToast } = useToastStore();
  const [errors, setErrors] = useState({});
  const [deleteModal, setDeleteModal] = useState({ isOpen: false, name: '' });
  const [currentPage, setCurrentPage] = useState(1);

  useEffect(() => {
    fetchLLMs();
  }, [fetchLLMs]);

  const handleFormSubmit = async (llmData) => {
    const result = await registerLLM(llmData);

    if (result.success) {
      addToast({ type: 'success', message: `${llmData.name} registered successfully!` });
      setErrors({});
    } else {
      setErrors({ submit: result.error });
      addToast({ type: 'error', message: result.error || 'Failed to register LLM' });
    }
  };

  const handleRemove = (name) => {
    setDeleteModal({ isOpen: true, name });
  };

  const confirmDelete = async () => {
    const { name } = deleteModal;
    const result = await removeLLM(name);
    if (result?.success) {
      addToast({ type: 'success', message: `${name} removed successfully` });
    } else {
      addToast({ type: 'error', message: 'Failed to remove LLM' });
    }
  };

  // Pagination logic
  const totalPages = Math.ceil(llms.length / ITEMS_PER_PAGE);
  const startIndex = (currentPage - 1) * ITEMS_PER_PAGE;
  const endIndex = startIndex + ITEMS_PER_PAGE;
  const paginatedLLMs = llms.slice(startIndex, endIndex);

  // Reset to page 1 when llms change
  useEffect(() => {
    if (currentPage > totalPages && totalPages > 0) {
      setCurrentPage(1);
    }
  }, [llms.length, currentPage, totalPages]);

  return (
    <div className="space-y-8">
      {/* Hero Section */}
      <motion.div
        className="glass-card rounded-2xl p-8 border-2 border-white/50 relative overflow-hidden"
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.6 }}
      >
        <div className="absolute top-0 right-0 w-64 h-64 bg-gradient-to-br from-sky-500/10 to-cyan-500/10 rounded-full blur-3xl" />
        <div className="relative z-10">
          <div className="flex items-center gap-4 mb-4">
            <div className="p-3 rounded-xl bg-gradient-to-br from-sky-500 to-cyan-600 shadow-lg shadow-sky-500/30">
              <Server className="w-8 h-8 text-white" />
            </div>
            <div>
              <h1 className="text-3xl font-bold text-gray-900">Manage LLM APIs</h1>
              <p className="text-gray-600 mt-1">Register and manage your language model endpoints</p>
            </div>
          </div>

          {/* Stats Cards */}
          <div className="grid grid-cols-2 gap-4 mt-6">
            <motion.div
              className="glass rounded-xl p-4 border border-white/30"
              whileHover={{ y: -4, boxShadow: '0 10px 30px rgba(99, 102, 241, 0.2)' }}
            >
              <div className="flex items-center gap-3">
                <div className="p-2 rounded-lg bg-blue-100">
                  <Server className="w-5 h-5 text-blue-600" />
                </div>
                <div>
                  <div className="text-2xl font-bold text-gray-900">{llms.length}</div>
                  <div className="text-xs text-gray-600">LLMs Registered</div>
                </div>
              </div>
            </motion.div>

            <motion.div
              className="glass rounded-xl p-4 border border-white/30"
              whileHover={{ y: -4, boxShadow: '0 10px 30px rgba(6, 182, 212, 0.2)' }}
            >
              <div className="flex items-center gap-3">
                <div className="p-2 rounded-lg bg-cyan-100">
                  <Zap className="w-5 h-5 text-cyan-600" />
                </div>
                <div>
                  <div className="text-2xl font-bold text-gray-900">{llms.length * llms.length}</div>
                  <div className="text-xs text-gray-600">Total Evaluations per Race</div>
                </div>
              </div>
            </motion.div>
          </div>
        </div>
      </motion.div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Left Column - Registration Form */}
        <motion.div
          className="space-y-6"
          initial={{ opacity: 0, x: -50 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ duration: 0.5, delay: 0.2 }}
        >
          <Card>
            <div className="mb-6">
              <h3 className="text-lg font-bold text-gray-900">Register New LLM</h3>
              <p className="text-sm text-gray-600 mt-1">Add a new LLM API to compare</p>
            </div>

            <SimpleRegisterForm
              onSubmit={handleFormSubmit}
              errors={errors}
              setErrors={setErrors}
            />
          </Card>
      </motion.div>

      {/* Right Column - Registered LLMs List */}
      <motion.div
        initial={{ opacity: 0, x: 50 }}
        animate={{ opacity: 1, x: 0 }}
        transition={{ duration: 0.5, delay: 0.2 }}
      >
        <Card
          title="Registered LLMs"
          subtitle={`${llms.length} LLM${llms.length !== 1 ? 's' : ''} registered`}
        >
          <div className="flex items-center gap-2 mb-4">
            <Button
              variant="secondary"
              onClick={fetchLLMs}
              disabled={isLoadingLLMs}
            >
              <RefreshCw className={`w-4 h-4 mr-2 ${isLoadingLLMs ? 'animate-spin' : ''}`} />
              Refresh
            </Button>
          </div>

          {llms.length === 0 ? (
            <div className="text-center py-16">
              <div className="mb-4">
                <svg className="w-20 h-20 mx-auto text-gray-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M9 3v2m6-2v2M9 19v2m6-2v2M5 9H3m2 6H3m18-6h-2m2 6h-2M7 19h10a2 2 0 002-2V7a2 2 0 00-2-2H7a2 2 0 00-2 2v10a2 2 0 002 2zM9 9h6v6H9V9z" />
                </svg>
              </div>
              <p className="text-lg font-semibold text-gray-900">No LLMs registered yet</p>
              <p className="text-sm text-gray-600 mt-2">Fill out the form on the left to register your first LLM</p>
            </div>
          ) : (
            <>
              <div className="space-y-2">
                {paginatedLLMs.map((llm, index) => (
                  <motion.div
                    key={llm.name}
                    className="group flex items-center justify-between p-4 rounded-xl bg-white border border-gray-200 transition-all hover:shadow-sm hover:border-blue-300"
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, x: -100 }}
                    transition={{ delay: index * 0.05 }}
                    whileHover={{ y: -2 }}
                    layout
                  >
                    <div className="flex items-center gap-3 flex-1 min-w-0">
                      <div className="w-10 h-10 rounded-lg bg-gradient-to-br from-blue-500 to-cyan-600 flex items-center justify-center flex-shrink-0">
                        <Server className="w-5 h-5 text-white" />
                      </div>
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-2 mb-1">
                          <h4 className="font-semibold text-gray-900 truncate">{llm.name}</h4>
                          <Badge variant="info">{llm.api_type.toUpperCase()}</Badge>
                        </div>
                        <p className="text-xs text-gray-500">
                          {llm.default_params?.model ? `Model: ${llm.default_params.model}` : 'Ready to use'}
                        </p>
                      </div>
                    </div>
                    <motion.div whileHover={{ scale: 1.1 }} whileTap={{ scale: 0.9 }}>
                      <Button
                        variant="danger"
                        size="sm"
                        onClick={() => handleRemove(llm.name)}
                      >
                        <Trash2 className="w-4 h-4" />
                      </Button>
                    </motion.div>
                  </motion.div>
                ))}
              </div>

              {/* Pagination */}
              {totalPages > 1 && (
                <Pagination
                  currentPage={currentPage}
                  totalPages={totalPages}
                  onPageChange={setCurrentPage}
                  itemsPerPage={ITEMS_PER_PAGE}
                  totalItems={llms.length}
                  className="mt-4"
                />
              )}
            </>
          )}
        </Card>

        {/* Go to Race Runner Card - Below Registered LLMs */}
        {llms.length > 0 && (
          <Card className="mt-6 relative z-10">
            <div className="bg-gradient-to-r from-sky-50 to-cyan-50 border-2 border-sky-200 rounded-lg p-5">
              <div className="flex items-center gap-3 mb-4">
                <div className="w-12 h-12 bg-sky-500 rounded-full flex items-center justify-center shadow-lg">
                  <Zap className="w-6 h-6 text-white" />
                </div>
                <div className="flex-1">
                  <h4 className="font-bold text-sky-900 text-lg">Ready to Race!</h4>
                  <p className="text-sm text-sky-700 mt-0.5">
                    You have {llms.length} LLM{llms.length > 1 ? 's' : ''} registered
                  </p>
                </div>
              </div>
              <div className="relative z-10">
                <Button
                  variant="primary"
                  size="lg"
                  onClick={() => {
                    console.log('Go to Race Runner clicked', setActiveTab);
                    if (setActiveTab) {
                      setActiveTab('race');
                    } else {
                      console.error('setActiveTab is undefined');
                    }
                  }}
                  className="w-full relative z-10 pointer-events-auto"
                  style={{ cursor: 'pointer' }}
                >
                  <Zap className="w-5 h-5 mr-2" />
                  Go to Race Runner
                </Button>
              </div>
            </div>
          </Card>
        )}
      </motion.div>
      </div>

      {/* Delete Confirmation Modal */}
      <ConfirmModal
        isOpen={deleteModal.isOpen}
        onClose={() => setDeleteModal({ isOpen: false, name: '' })}
        onConfirm={confirmDelete}
        title="Remove LLM"
        message={`Are you sure you want to remove "${deleteModal.name}"? This will unregister it from your configuration.`}
        confirmText="Remove"
        cancelText="Cancel"
        type="warning"
      />
    </div>
  );
};
