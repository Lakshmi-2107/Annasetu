import React, { useState } from 'react';
import { AuthProvider, useAuth } from './context/AuthContext';
import { AIWebsiteTranslator } from './components/AIWebsiteTranslator';

import { Navbar } from './components/Navbar';
import { Footer } from './components/Footer';
import { AnnaMitraChat } from './components/AnnaMitraChat';

import { LandingPage } from './pages/LandingPage';
import { AuthPage } from './pages/AuthPage';
import { BeneficiaryDashboard } from './pages/BeneficiaryDashboard';
import { DealerDashboard } from './pages/DealerDashboard';
import { AdminDashboard } from './pages/AdminDashboard';

const MainLayout: React.FC = () => {
  const { user, role } = useAuth();

  const [activeTab, setActiveTab] = useState<
    'home' | 'auth' | 'dashboard'
  >('home');

  const [isChatOpen, setIsChatOpen] = useState(false);

  return (
    <div className="min-h-screen flex flex-col">

      {/* Global AI Website Translator */}
      <AIWebsiteTranslator />

      {/* Top Header Navbar */}
      <Navbar
        onOpenChat={() => setIsChatOpen(true)}
        activeTab={activeTab}
        setActiveTab={(tab) => setActiveTab(tab as any)}
      />

      {/* Main Content */}
      <main className="flex-1 max-w-7xl w-full mx-auto px-4 lg:px-8 pt-6">

        {user && activeTab !== 'home' ? (
          <>
            {role === 'beneficiary' && (
              <BeneficiaryDashboard
                onBackToHome={() => setActiveTab('home')}
              />
            )}

            {role === 'dealer' && (
              <DealerDashboard
                onBackToHome={() => setActiveTab('home')}
              />
            )}

            {role === 'admin' && (
              <AdminDashboard
                onBackToHome={() => setActiveTab('home')}
              />
            )}
          </>
        ) : activeTab === 'auth' ? (
          <AuthPage
            onLoginSuccess={() => setActiveTab('dashboard')}
            onBackToHome={() => setActiveTab('home')}
          />
        ) : (
          <LandingPage
            onNavigateAuth={() => setActiveTab('auth')}
            onOpenChat={() => setIsChatOpen(true)}
          />
        )}

      </main>

      {/* Footer */}
      <Footer />

      {/* AnnaMitra */}
      <AnnaMitraChat
        isOpen={isChatOpen}
        onClose={() => setIsChatOpen(false)}
      />

    </div>
  );
};

export function App() {
  return (
    <AuthProvider>
      <MainLayout />
    </AuthProvider>
  );
}

export default App;