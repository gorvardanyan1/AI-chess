import { BrowserRouter, Routes, Route } from 'react-router-dom';
import { AuthProvider } from './context/AuthContext';
import { ProtectedRoute } from './components/ProtectedRoute';
import { AdminLayout } from './components/AdminLayout';
import { Navbar } from './components/Navbar';
import { Login } from './pages/Login';
import { Register } from './pages/Register';
import { Dashboard } from './pages/Dashboard';
import { Users } from './pages/Users';
import { BlockedEmails } from './pages/BlockedEmails';
import { Puzzles } from './pages/Puzzles';
import { Levels } from './pages/Levels';
import { Settings } from './pages/Settings';
import { Play } from './pages/Play';
import { HomePage } from './pages/HomePage';
import { GamesPage } from './pages/GamesPage';
import { HistoryPage } from './pages/HistoryPage';
import { Profile } from './pages/Profile';
import { Tutorial } from './pages/Tutorial';

function PublicPage({ children }: { children: React.ReactNode }) {
  return (
    <>
      <Navbar />
      <main className="animate-fade-in">{children}</main>
    </>
  );
}

function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <Routes>
          <Route path="/login" element={<Login />} />
          <Route path="/register" element={<Register />} />

          <Route
            path="/"
            element={
              <PublicPage>
                <HomePage />
              </PublicPage>
            }
          />
          <Route
            path="/games"
            element={
              <PublicPage>
                <GamesPage />
              </PublicPage>
            }
          />

          <Route
            path="/play"
            element={
              <ProtectedRoute>
                <PublicPage>
                  <Play />
                </PublicPage>
              </ProtectedRoute>
            }
          />
          <Route
            path="/tutorial"
            element={
              <ProtectedRoute>
                <PublicPage>
                  <Tutorial />
                </PublicPage>
              </ProtectedRoute>
            }
          />
          <Route
            path="/history"
            element={
              <ProtectedRoute>
                <PublicPage>
                  <HistoryPage />
                </PublicPage>
              </ProtectedRoute>
            }
          />
          <Route
            path="/profile"
            element={
              <ProtectedRoute>
                <PublicPage>
                  <Profile />
                </PublicPage>
              </ProtectedRoute>
            }
          />
          <Route
            path="/play/invite/:inviteId"
            element={
              <ProtectedRoute>
                <PublicPage>
                  <Play />
                </PublicPage>
              </ProtectedRoute>
            }
          />
          <Route
            path="/play/:gameId"
            element={
              <ProtectedRoute>
                <PublicPage>
                  <Play />
                </PublicPage>
              </ProtectedRoute>
            }
          />

          <Route
            path="/admin"
            element={
              <ProtectedRoute requireAdmin>
                <AdminLayout>
                  <Dashboard />
                </AdminLayout>
              </ProtectedRoute>
            }
          />
          <Route
            path="/admin/users"
            element={
              <ProtectedRoute requireAdmin>
                <AdminLayout>
                  <Users />
                </AdminLayout>
              </ProtectedRoute>
            }
          />
          <Route
            path="/admin/levels"
            element={
              <ProtectedRoute requireAdmin>
                <AdminLayout>
                  <Levels />
                </AdminLayout>
              </ProtectedRoute>
            }
          />
          <Route
            path="/admin/puzzles"
            element={
              <ProtectedRoute requireAdmin>
                <AdminLayout>
                  <Puzzles />
                </AdminLayout>
              </ProtectedRoute>
            }
          />
          <Route
            path="/admin/blocked-emails"
            element={
              <ProtectedRoute requireAdmin>
                <AdminLayout>
                  <BlockedEmails />
                </AdminLayout>
              </ProtectedRoute>
            }
          />
          <Route
            path="/admin/settings"
            element={
              <ProtectedRoute requireAdmin>
                <AdminLayout>
                  <Settings />
                </AdminLayout>
              </ProtectedRoute>
            }
          />
        </Routes>
      </AuthProvider>
    </BrowserRouter>
  );
}

export default App;
