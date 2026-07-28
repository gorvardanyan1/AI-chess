import { useState } from 'react';
import { Navbar, type Page } from '@/components/Navbar';
import { AnimatedBackground } from '@/components/AnimatedBackground';
import { HomePage } from '@/pages/HomePage';
import { GamesPage } from '@/pages/GamesPage';
import { OptionsPage } from '@/pages/OptionsPage';
import { AuthPage } from '@/pages/AuthPage';
import { AuthProvider, useAuth } from '@/lib/auth';

function AppContent() {
  const { user } = useAuth();
  const [page, setPage] = useState<Page>('home');

  const navigate = (p: Page) => {
    if (p === 'auth' && user) {
      setPage('home');
      return;
    }
    setPage(p);
  };

  if (page === 'auth') {
    return (
      <>
        <Navbar page={page} onNavigate={navigate} />
        <main key="auth" className="animate-fade-in">
          <AuthPage onNavigate={navigate} />
        </main>
      </>
    );
  }

  return (
    <>
      <AnimatedBackground />
      <Navbar page={page} onNavigate={navigate} />
      <main key={page} className="animate-fade-in">
        {page === 'home' && <HomePage onNavigate={setPage} />}
        {page === 'games' && <GamesPage />}
        {page === 'options' && <OptionsPage />}
      </main>
    </>
  );
}

function App() {
  return (
    <AuthProvider>
      <AppContent />
    </AuthProvider>
  );
}

export default App;
