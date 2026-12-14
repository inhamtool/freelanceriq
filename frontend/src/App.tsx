import { lazy, Suspense } from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { AnimatePresence, MotionConfig } from 'framer-motion';
import { ThemeProvider } from './theme/ThemeContext';
import { AuthProvider } from './context/AuthContext';
import { ProtectedRoute } from './components/ProtectedRoute';
import { Navbar } from './components/Navbar';
import { Footer } from './components/Footer';
import { PageTransition } from './components/PageTransition';

import { HomePage } from './pages/HomePage';
import { FiverrAnalyzerPage } from './pages/FiverrAnalyzerPage';
import { LinkedInOptimizerPage } from './pages/LinkedInOptimizerPage';
import { UpworkPage } from './pages/UpworkPage';
import { LoginPage } from './pages/LoginPage';
import { SignupPage } from './pages/SignupPage';

import { AboutPage } from './pages/AboutPage';
import { ContactPage } from './pages/ContactPage';
import { PrivacyPage } from './pages/PrivacyPage';
import { TermsPage } from './pages/TermsPage';
import { HistoryPage } from './pages/HistoryPage';
import { AccountPage } from './pages/AccountPage';
import { SettingsPage } from './pages/SettingsPage';
import { FiverrGuidePage } from './pages/guides/FiverrGuidePage';
import { LinkedInGuidePage } from './pages/guides/LinkedInGuidePage';
import { UpworkGuidePage } from './pages/guides/UpworkGuidePage';
import { LayoutPreviewPage } from './pages/LayoutPreviewPage';

const ArchitecturePage = lazy(() => import('./pages/ArchitecturePage'));

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      retry: false,
      refetchOnWindowFocus: false,
    },
    mutations: {
      retry: false,
    },
  },
});

function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <ThemeProvider>
        <MotionConfig reducedMotion="user">
          <AuthProvider>
            <Router>
              <div className="min-h-screen bg-app-bg text-txt-primary font-sans flex flex-col">
                <a href="#main-content" className="skip-link">
                  Skip to main content
                </a>
                <Navbar />
                <main id="main-content" className="flex-1 flex flex-col">
                <AnimatePresence mode="wait">
                  <Routes>
                    <Route path="/" element={<PageTransition><HomePage /></PageTransition>} />
                    <Route path="/guides/fiverr-account-setup" element={<PageTransition><FiverrGuidePage /></PageTransition>} />
                    <Route path="/guides/linkedin-profile-setup" element={<PageTransition><LinkedInGuidePage /></PageTransition>} />
                    <Route path="/guides/upwork-profile-setup" element={<PageTransition><UpworkGuidePage /></PageTransition>} />
                    <Route path="/login" element={<PageTransition><LoginPage /></PageTransition>} />
                    <Route path="/signup" element={<PageTransition><SignupPage /></PageTransition>} />
                    <Route path="/about" element={<PageTransition><AboutPage /></PageTransition>} />
                    <Route path="/architecture" element={<Suspense fallback={<p role="status" className="p-8">Loading architecture explorer…</p>}><ArchitecturePage /></Suspense>} />
                    <Route path="/how-it-works" element={<Navigate to="/architecture" replace />} />
                    <Route path="/contact" element={<PageTransition><ContactPage /></PageTransition>} />
                    <Route path="/privacy" element={<PageTransition><PrivacyPage /></PageTransition>} />
                    <Route path="/terms" element={<PageTransition><TermsPage /></PageTransition>} />
                    <Route path="/upwork" element={<PageTransition><UpworkPage /></PageTransition>} />
                    <Route path="/layout-preview" element={<PageTransition><LayoutPreviewPage /></PageTransition>} />

                    {/* Protected Routes */}
                    <Route
                      path="/fiverr"
                      element={
                        <ProtectedRoute>
                          <PageTransition><FiverrAnalyzerPage /></PageTransition>
                        </ProtectedRoute>
                      }
                    />
                    <Route
                      path="/linkedin"
                      element={
                        <ProtectedRoute>
                          <PageTransition><LinkedInOptimizerPage /></PageTransition>
                        </ProtectedRoute>
                      }
                    />
                    <Route
                      path="/history"
                      element={
                        <ProtectedRoute>
                          <PageTransition><HistoryPage /></PageTransition>
                        </ProtectedRoute>
                      }
                    />
                    <Route
                      path="/account"
                      element={
                        <ProtectedRoute>
                          <PageTransition><AccountPage /></PageTransition>
                        </ProtectedRoute>
                      }
                    />
                    <Route
                      path="/settings"
                      element={
                        <ProtectedRoute>
                          <PageTransition><SettingsPage /></PageTransition>
                        </ProtectedRoute>
                      }
                    />

                    <Route path="*" element={<Navigate to="/" replace />} />
                  </Routes>
                </AnimatePresence>
              </main>
                <Footer />
              </div>
            </Router>
          </AuthProvider>
        </MotionConfig>
      </ThemeProvider>
    </QueryClientProvider>
  );
}

export default App;
