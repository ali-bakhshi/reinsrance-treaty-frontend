import React from 'react';
import { AuthProvider, useAuth } from './contexts/AuthContext';
import Login from './components/Login/Login';
import Loading from './components/Loading/Loading';
import { useTreatyData } from './hooks/useTreatyData';
import { useTreatyList } from './hooks/useTreatyList';
import Header from './components/Header/Header';
import TabNavigation from './components/TabNavigation/TabNavigation';
import TreatySelector from './components/TreatySelector/TreatySelector';
import TreatySection from './components/TreatySection/TreatySection';
import PdfViewer from './components/PdfViewer/PdfViewer';
import UserManagement from './components/UserManagement';
import TreatyManagementPanel from './components/TreatyManagementPanel';
import LatestValuesTab from './components/LatestValuesTab/LatestValuesTab'; // ✅ ADD THIS

const AppContent = () => {
  const { user, logout, loading: authLoading } = useAuth();
  const [activeTab, setActiveTab] = React.useState('Death');
  const [showLatestValues, setShowLatestValues] = React.useState(false); // ✅ ADD THIS
  const [selectedPdf, setSelectedPdf] = React.useState(null);
  const [showTreatySelector, setShowTreatySelector] = React.useState(false);
  const [showUserManagement, setShowUserManagement] = React.useState(false);
  const [showTreatyManagement, setShowTreatyManagement] = React.useState(false);
  const [treatySearchTerm, setTreatySearchTerm] = React.useState('');

  const { treatyList, selectedTreaty, setSelectedTreaty, loading: listLoading, error: listError, refreshList } = useTreatyList();
  const { treatyData, loading: dataLoading, error: dataError, updateField } = useTreatyData(selectedTreaty, activeTab);

  const isLoading = listLoading || dataLoading;
  const error = listError || dataError;
  const tabs = ['Death', 'TPD', 'Trauma', 'IP', 'BEX'];

  const openCitation = (citation, filename) => {
    console.log('Opening citation:', { citation, filename, selectedTreaty });
    setSelectedPdf({
      citation,
      filename,
      treatyNumber: selectedTreaty
    });
  };

  const handleTreatySelect = (ttyNumber) => {
    setSelectedTreaty(ttyNumber);
    setShowTreatySelector(false);
    setTreatySearchTerm('');
  };

  const handleTreatyManagementClose = () => {
    setShowTreatyManagement(false);
    refreshList();
  };

  // ✅ ADD THIS: Handle tab changes
  const handleTabChange = (tab) => {
    if (tab === 'LatestValues') {
      setShowLatestValues(true);
    } else {
      setShowLatestValues(false);
      setActiveTab(tab);
    }
  };

  if (authLoading) {
    return <Loading message="Loading..." />;
  }

  if (!user) {
    return <Login />;
  }

  return (
    <div style={{ display: 'flex', height: '100vh', backgroundColor: '#F9FAFB' }}>
      <div style={{
        flex: 1,
        display: 'flex',
        flexDirection: 'column',
        transition: 'margin-right 0.3s',
        marginRight: selectedPdf ? '50vw' : '0'
      }}>
        <Header
          selectedTreaty={selectedTreaty}
          treatyList={treatyList}
          loading={isLoading}
          onOpenTreatySelector={() => setShowTreatySelector(true)}
          onOpenUserManagement={() => setShowUserManagement(true)}
          onOpenTreatyManagement={() => setShowTreatyManagement(true)}
        />

        {/* ✅ UPDATE THIS: Pass handleTabChange and add Latest Values button */}
        <TabNavigation
          tabs={tabs}
          activeTab={showLatestValues ? 'LatestValues' : activeTab}
          onTabChange={handleTabChange}
          loading={isLoading}
          showLatestValues={showLatestValues}
        />

        <div style={{ flex: 1, overflow: 'auto', padding: '32px' }}>
          {error && (
            <div style={{
              backgroundColor: '#FEE2E2',
              border: '1px solid #FCA5A5',
              borderRadius: '6px',
              padding: '16px',
              marginBottom: '16px',
              color: '#991B1B'
            }}>
              <strong>Error:</strong> {error}
            </div>
          )}

          {isLoading ? (
            <Loading message="Loading treaty data..." />
          ) : showLatestValues ? (
            /* ✅ ADD THIS: Show Latest Values Tab */
            <LatestValuesTab
              selectedTreaty={selectedTreaty}
              selectedCategory={activeTab}
              onOpenCitation={openCitation}
            />
          ) : treatyData ? (
            <TreatySection
              treatyData={treatyData}
              activeTab={activeTab}
              selectedTreaty={selectedTreaty}
              onOpenCitation={openCitation}
              onUpdateField={updateField}
            />
          ) : (
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', height: '300px' }}>
              <p style={{ color: '#6B7280' }}>
                {selectedTreaty ? 'No data available for this treaty' : 'Select a treaty to view details'}
              </p>
            </div>
          )}
        </div>
      </div>

      {selectedPdf && (
        <PdfViewer
          selectedPdf={selectedPdf}
          onClose={() => setSelectedPdf(null)}
        />
      )}

      {showTreatySelector && (
        <TreatySelector
          treatyList={treatyList}
          selectedTreaty={selectedTreaty}
          searchTerm={treatySearchTerm}
          onSearchChange={setTreatySearchTerm}
          onSelect={handleTreatySelect}
          onClose={() => {
            setShowTreatySelector(false);
            setTreatySearchTerm('');
          }}
        />
      )}

      {showUserManagement && user?.role === 'admin' && (
        <UserManagement onClose={() => setShowUserManagement(false)} />
      )}

      {showTreatyManagement && user?.role === 'admin' && (
        <TreatyManagementPanel onClose={handleTreatyManagementClose} />
      )}
    </div>
  );
};

const App = () => {
  return (
    <AuthProvider>
      <AppContent />
    </AuthProvider>
  );
};

export default App;