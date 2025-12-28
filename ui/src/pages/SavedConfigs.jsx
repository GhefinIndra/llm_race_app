import { useState, useEffect, useRef } from 'react';
import { FolderOpen, Download, Upload, Trash2, Save, FileJson } from 'lucide-react';
import { useAppStore } from '../store/appStore';
import { Button, Card, Input } from '../components/ui';
import { ConfirmModal } from '../components/Modal';
import { useToastStore } from '../store/toastStore';

// LocalStorage key for saved configs
const CONFIGS_STORAGE_KEY = 'llm_race_saved_configs';

// Helper functions
const loadConfigsFromStorage = () => {
  try {
    const stored = localStorage.getItem(CONFIGS_STORAGE_KEY);
    return stored ? JSON.parse(stored) : [];
  } catch (error) {
    console.error('Failed to load configs from localStorage:', error);
    return [];
  }
};

const saveConfigsToStorage = (configs) => {
  try {
    localStorage.setItem(CONFIGS_STORAGE_KEY, JSON.stringify(configs));
  } catch (error) {
    console.error('Failed to save configs to localStorage:', error);
  }
};

export const SavedConfigs = () => {
  const { llms, fetchLLMs } = useAppStore();
  const { addToast } = useToastStore();
  const [configurations, setConfigurations] = useState([]);
  const [configName, setConfigName] = useState('');
  const [showSaveForm, setShowSaveForm] = useState(false);
  const [deleteModal, setDeleteModal] = useState({ isOpen: false, configName: '' });
  const [loadModal, setLoadModal] = useState({ isOpen: false, config: null });
  const fileInputRef = useRef(null);

  // Load configs from localStorage on mount
  useEffect(() => {
    const configs = loadConfigsFromStorage();
    setConfigurations(configs);
  }, []);

  // Save config to localStorage and show in list
  const handleSave = () => {
    if (llms.length === 0) {
      addToast({ type: 'warning', message: 'No LLMs registered to save' });
      return;
    }

    if (!configName.trim()) {
      addToast({ type: 'warning', message: 'Please enter a config name' });
      return;
    }

    const configs = loadConfigsFromStorage();

    // Check if name already exists
    if (configs.some(c => c.name === configName)) {
      addToast({ type: 'error', message: 'Config with this name already exists' });
      return;
    }

    const newConfig = {
      name: configName,
      llms: llms,
      savedAt: new Date().toISOString(),
      llmCount: llms.length,
    };

    configs.push(newConfig);
    saveConfigsToStorage(configs);
    setConfigurations(configs);
    setConfigName('');
    setShowSaveForm(false);
    addToast({ type: 'success', message: `Config "${configName}" saved successfully!` });
  };

  // Export config to JSON file (download)
  const handleExport = (config) => {
    const dataStr = JSON.stringify(config, null, 2);
    const dataBlob = new Blob([dataStr], { type: 'application/json' });
    const url = URL.createObjectURL(dataBlob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `${config.name.replace(/\s+/g, '_')}_config.json`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
    addToast({ type: 'success', message: 'Config exported successfully!' });
  };

  // Import config from JSON file (upload)
  const handleImport = (event) => {
    const file = event.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (e) => {
      try {
        const config = JSON.parse(e.target?.result);

        // Validate config structure
        if (!config.name || !config.llms || !Array.isArray(config.llms)) {
          addToast({ type: 'error', message: 'Invalid config file format' });
          return;
        }

        // Add to localStorage
        const configs = loadConfigsFromStorage();

        // Check if name exists, add suffix if needed
        let finalName = config.name;
        let counter = 1;
        while (configs.some(c => c.name === finalName)) {
          finalName = `${config.name} (${counter})`;
          counter++;
        }

        config.name = finalName;
        config.savedAt = new Date().toISOString();

        configs.push(config);
        saveConfigsToStorage(configs);
        setConfigurations(configs);

        addToast({ type: 'success', message: `Config "${finalName}" imported successfully!` });
      } catch (error) {
        addToast({ type: 'error', message: 'Failed to import config file' });
      }
    };
    reader.readAsText(file);

    // Reset file input
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  };

  // Load config - show confirmation modal
  const handleLoad = (config) => {
    setLoadModal({ isOpen: true, config });
  };

  // Confirm load - replace all LLMs
  const confirmLoad = () => {
    const { config } = loadModal;
    if (!config) return;

    // Clear localStorage and load new LLMs
    localStorage.setItem('llm_race_registered_llms', JSON.stringify(config.llms));

    // Refresh LLMs from store
    fetchLLMs();

    setLoadModal({ isOpen: false, config: null });
    addToast({ type: 'success', message: `Config "${config.name}" loaded! All LLMs replaced.` });
  };

  // Delete config
  const handleDelete = (configName) => {
    setDeleteModal({ isOpen: true, configName });
  };

  const confirmDelete = () => {
    const { configName } = deleteModal;
    const configs = loadConfigsFromStorage();
    const updatedConfigs = configs.filter(c => c.name !== configName);
    saveConfigsToStorage(updatedConfigs);
    setConfigurations(updatedConfigs);
    setDeleteModal({ isOpen: false, configName: '' });
    addToast({ type: 'success', message: `Config "${configName}" deleted successfully!` });
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold text-gray-900 mb-2">Configuration Manager</h2>
          <p className="text-sm text-gray-600">Save, load, and manage your LLM configurations</p>
        </div>
      </div>

      {/* Save Current Configuration */}
      <Card>
        <div className="mb-4">
          <h3 className="text-lg font-bold text-gray-900 mb-1">Current LLMs</h3>
          <p className="text-sm text-gray-600">You have {llms.length} LLM{llms.length !== 1 ? 's' : ''} registered</p>
        </div>

        {llms.length === 0 ? (
          <div className="text-center py-8 bg-gray-50 rounded-lg">
            <p className="text-sm text-gray-600">No LLMs registered. Go to Register LLM tab to add some.</p>
          </div>
        ) : (
          <div className="space-y-4">
            {/* LLM Preview */}
            <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-2">
              {llms.map((llm) => (
                <div
                  key={llm.name}
                  className="px-3 py-2 bg-blue-50 border border-blue-200 rounded-lg text-sm"
                >
                  <div className="font-semibold text-gray-900 truncate">{llm.name}</div>
                  <div className="text-xs text-gray-600">{llm.api_type}</div>
                </div>
              ))}
            </div>

            {/* Save Form */}
            {showSaveForm ? (
              <div className="bg-gray-50 p-4 rounded-lg border border-gray-200">
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Config Name *
                </label>
                <div className="flex gap-2">
                  <input
                    type="text"
                    placeholder="e.g., Production Setup, Testing Config"
                    value={configName}
                    onChange={(e) => setConfigName(e.target.value)}
                    className="flex-1 px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                    autoFocus
                  />
                  <Button variant="primary" onClick={handleSave}>
                    <Save className="w-4 h-4" />
                    Save
                  </Button>
                  <Button variant="secondary" onClick={() => setShowSaveForm(false)}>
                    Cancel
                  </Button>
                </div>
              </div>
            ) : (
              <Button variant="primary" onClick={() => setShowSaveForm(true)}>
                <Save className="w-4 h-4" />
                Save Current Config
              </Button>
            )}
          </div>
        )}
      </Card>

      {/* Import/Export */}
      <Card>
        <div className="mb-4">
          <h3 className="text-lg font-bold text-gray-900 mb-1">Import / Export</h3>
          <p className="text-sm text-gray-600">Download or upload config files from your computer</p>
        </div>

        <div className="flex gap-3">
          <Button
            variant="secondary"
            onClick={() => fileInputRef.current?.click()}
          >
            <Upload className="w-4 h-4" />
            Import from File
          </Button>
          <input
            ref={fileInputRef}
            type="file"
            accept=".json"
            onChange={handleImport}
            className="hidden"
          />
        </div>
      </Card>

      {/* Saved Configurations List */}
      <Card>
        <div className="mb-4">
          <h3 className="text-lg font-bold text-gray-900 mb-1">Saved Configs</h3>
          <p className="text-sm text-gray-600">{configurations.length} configuration{configurations.length !== 1 ? 's' : ''} saved</p>
        </div>

        {configurations.length === 0 ? (
          <div className="text-center py-12 bg-gray-50 rounded-lg">
            <FolderOpen className="w-16 h-16 text-gray-400 mx-auto mb-4" />
            <h3 className="text-lg font-semibold text-gray-900 mb-2">No Saved Configs</h3>
            <p className="text-sm text-gray-600">Save your current configuration to get started</p>
          </div>
        ) : (
          <div className="space-y-2">
            {configurations.map((config) => (
              <div
                key={config.name}
                className="flex items-center justify-between p-4 bg-gray-50 border border-gray-200 rounded-lg hover:border-blue-300 transition-all"
              >
                <div className="flex-1">
                  <div className="font-semibold text-gray-900 mb-1">{config.name}</div>
                  <div className="flex items-center gap-4 text-xs text-gray-600">
                    <span>{config.llmCount} LLM{config.llmCount !== 1 ? 's' : ''}</span>
                    <span>Saved: {new Date(config.savedAt).toLocaleDateString()}</span>
                  </div>
                </div>
                <div className="flex gap-2">
                  <Button
                    variant="primary"
                    size="sm"
                    onClick={() => handleLoad(config)}
                  >
                    <Download className="w-4 h-4" />
                    Load
                  </Button>
                  <Button
                    variant="secondary"
                    size="sm"
                    onClick={() => handleExport(config)}
                  >
                    <FileJson className="w-4 h-4" />
                    Export
                  </Button>
                  <Button
                    variant="danger"
                    size="sm"
                    onClick={() => handleDelete(config.name)}
                  >
                    <Trash2 className="w-4 h-4" />
                  </Button>
                </div>
              </div>
            ))}
          </div>
        )}
      </Card>

      {/* Load Confirmation Modal */}
      <ConfirmModal
        isOpen={loadModal.isOpen}
        onClose={() => setLoadModal({ isOpen: false, config: null })}
        onConfirm={confirmLoad}
        title="Load Configuration"
        message={`Load "${loadModal.config?.name}"? This will replace all current LLMs with ${loadModal.config?.llmCount} LLM${loadModal.config?.llmCount !== 1 ? 's' : ''} from this config.`}
        confirmText="Load"
        cancelText="Cancel"
        type="warning"
      />

      {/* Delete Confirmation Modal */}
      <ConfirmModal
        isOpen={deleteModal.isOpen}
        onClose={() => setDeleteModal({ isOpen: false, configName: '' })}
        onConfirm={confirmDelete}
        title="Delete Configuration"
        message={`Are you sure you want to delete "${deleteModal.configName}"? This action cannot be undone.`}
        confirmText="Delete"
        cancelText="Cancel"
        type="error"
      />
    </div>
  );
};
