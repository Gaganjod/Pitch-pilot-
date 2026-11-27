import React, { useEffect, useState, useCallback } from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { useAuth, useClerk } from '@clerk/clerk-react';
import { Sidebar } from './components/shell/Sidebar';
import { IslandHeader as Header } from './components/shell/IslandHeader';
import { AmbientBackground } from './components/ambient/AmbientBackground';
import { LandingPage } from './pages/LandingPage';

import { PrivacyPolicy } from './pages/PrivacyPolicy';
import { TermsAndConditions } from './pages/TermsAndConditions';
import { SupportPage } from './pages/SupportPage';
import { UnsubscribePage } from './pages/UnsubscribePage';
import { ExtensionLogin } from './pages/ExtensionLogin';

// Views
import { Dashboard } from './pages/Dashboard';
import { Campaigns } from './pages/Campaigns';
import { Outbox } from './pages/Outbox';
import { Resumes } from './pages/Resumes';
import { History } from './pages/History';
import { Logs } from './pages/Logs';
import { Settings } from './pages/Settings';
import { Subscription } from './pages/Subscription';
import { AdminPortal } from './pages/AdminPortal';
import { UiPreview } from './pages/UiPreview';

import { APP_CONFIG } from './config/app';

// Global dynamic token resolver for fetch interceptor
const activeTokenResolver: () => Promise<string | null> = async () => {
  try {
    const clerkGetToken = (window as any).__clerkGetToken;
    const clerkSignedIn = (window as any).__clerkSignedIn;
    if (clerkSignedIn && typeof clerkGetToken === 'function') {
      for (let attempt = 0; attempt < 3; attempt++) {
        try {
          const t = await clerkGetToken();
          if (t) return t;
        } catch (e) {}
        if (attempt < 2) await new Promise(r => setTimeout(r, 200));
      }
    }
  } catch (err) {}
  return localStorage.getItem('token');
};
const API_BASE_URL = APP_CONFIG.apiBaseUrl;
// Global fetch interceptor to append authorization token & handle 401s for backend API calls
const originalFetch = window.fetch;

window.fetch = async (input, init) => {
  const originalUrl =
    typeof input === 'string'
      ? input
      : input instanceof Request
        ? input.url
        : String(input);

  // Detect requests intended for our backend
  const isInternalApi =
    originalUrl.startsWith('/api') ||
    originalUrl.startsWith(`${window.location.origin}/api`) ||
    (Boolean(API_BASE_URL) && originalUrl.startsWith(`${API_BASE_URL}/api`));

  const isClerk = originalUrl.includes('clerk');

  // Convert relative /api/... requests to configured backend URL (or keep relative when using Vite/Vercel proxy)
  let apiUrl = originalUrl;

  if (isInternalApi && !isClerk && API_BASE_URL) {
    if (originalUrl.startsWith('/api')) {
      apiUrl = `${API_BASE_URL}${originalUrl}`;
    } else if (originalUrl.startsWith(`${window.location.origin}/api`)) {
      apiUrl = originalUrl.replace(window.location.origin, API_BASE_URL);
    }
  }

  let newInit = init;
  let didAttachToken = false;

  if (isInternalApi && !isClerk) {
    try {
      const rawToken = await activeTokenResolver();
      const token = rawToken?.trim();

      if (token && token !== 'null' && token !== 'undefined') {
        const existingHeaders =
          init?.headers ||
          (input instanceof Request ? input.headers : undefined);

        const headers = new Headers(existingHeaders || {});

        if (!headers.has('Authorization')) {
          headers.set('Authorization', `Bearer ${token}`);
          didAttachToken = true;
        }

        newInit = {
          ...init,
          headers,
        };
      }
    } catch (err) {
      console.warn(
        'Error setting auth header in fetch interceptor:',
        err
      );
    }
  }

  try {
    const response = await originalFetch(apiUrl, newInit);

    if (
      response.status === 401 &&
      isInternalApi &&
      !isClerk &&
      didAttachToken
    ) {
      localStorage.removeItem('token');
      window.dispatchEvent(new Event('unauthorized'));
    }

    return response;
  } catch (err) {
    if (isInternalApi && !isClerk) {
      console.error(
        `[Fetch Interceptor Error] Request to ${apiUrl} failed:`,
        err
      );
    }

    throw err;
  }
};

interface AppCoreProps {
  clerkEnabled: boolean;
  clerkLoaded: boolean;
  clerkSignedIn: boolean | undefined;
  getToken: () => Promise<string | null>;
  signOut: () => Promise<void>;
  openSignIn?: () => void;
  openSignUp?: () => void;
}

const ClerkAppWrapper: React.FC = () => {
  const { isLoaded: clerkLoaded, isSignedIn: clerkSignedIn, getToken } = useAuth();
  const { signOut, openSignIn, openSignUp } = useClerk();
  return (
    <AppCore
      clerkEnabled={true}
      clerkLoaded={clerkLoaded}
      clerkSignedIn={clerkSignedIn}
      getToken={getToken}
      signOut={signOut}
      openSignIn={() => openSignIn()}
      openSignUp={() => openSignUp()}
    />
  );
};

export const App: React.FC<{ clerkEnabled?: boolean }> = ({ clerkEnabled = true }) => {
  if (clerkEnabled) {
    return <ClerkAppWrapper />;
  }
  return (
    <AppCore
      clerkEnabled={false}
      clerkLoaded={true}
      clerkSignedIn={false}
      getToken={async () => null}
      signOut={async () => {}}
    />
  );
};

const AppCore: React.FC<AppCoreProps> = ({
  clerkEnabled,
  clerkLoaded,
  clerkSignedIn,
  getToken,
  signOut,
  openSignIn,
  openSignUp,
}) => {
  
  // Attach Clerk references to window for immediate global fetch interceptor availability
  (window as any).__clerkSignedIn = clerkSignedIn;
  (window as any).__clerkGetToken = getToken;

  const [adminToken, setAdminToken] = useState<string | null>(localStorage.getItem('token'));
  const [gmailStatus, setGmailStatus] = useState<{ connected: boolean; email?: string } | null>(null);
  const [currentTitle, setCurrentTitle] = useState('Dashboard');
  const [paymentRequiredUserId, setPaymentRequiredUserId] = useState<string | null>(null);
  
  // Subscription / User profile status
  const [currentUser, setCurrentUser] = useState<{
    id: number;
    email: string | null;
    role: string;
    paid: boolean;
    plan: string | null;
    paidUntil: string | null;
    trialEndsAt: string | null;
    createdAt: string;
  } | null>(null);
  const [loadingUser, setLoadingUser] = useState(true);
  const [sidebarOpen, setSidebarOpen] = useState(false);

  const isAuthenticated = (clerkLoaded && clerkSignedIn) || !!adminToken;

  // Sync token resolver with Clerk auth state
  useEffect(() => {
    (window as any).__clerkSignedIn = clerkSignedIn;
    (window as any).__clerkGetToken = getToken;
  }, [clerkSignedIn, getToken]);

  // Ensure local state and tokens are wiped ONLY when transitioning from Clerk signed-in to signed-out
  const wasClerkSignedInRef = React.useRef(clerkSignedIn);
  useEffect(() => {
    if (wasClerkSignedInRef.current && !clerkSignedIn) {
      localStorage.removeItem('token');
      setAdminToken(null);
      setCurrentUser(null);
      setGmailStatus(null);
    }
    wasClerkSignedInRef.current = clerkSignedIn;
  }, [clerkSignedIn]);

  const isLoggingOutRef = React.useRef(false);
  const handleLogout = useCallback(async () => {
    if (isLoggingOutRef.current) return;
    isLoggingOutRef.current = true;
    try {
      localStorage.removeItem('token');
      setAdminToken(null);
      setCurrentUser(null);
      setGmailStatus(null);
      if (clerkSignedIn) {
        try {
          await signOut();
        } catch (err) {
          console.warn('Clerk sign out error', err);
        }
      }
    } finally {
      isLoggingOutRef.current = false;
    }
  }, [clerkSignedIn, signOut]);

  const fetchUserProfile = useCallback(async (retryCount = 0) => {
    if (!clerkLoaded) return;

    const token = await activeTokenResolver();
    if (!token && !clerkSignedIn && !localStorage.getItem('token')) {
      setLoadingUser(false);
      return;
    }

    try {
      setLoadingUser(true);
      const response = await fetch('/api/auth/google/me');
      if (response.ok) {
        const text = await response.text();
        try {
          const data = JSON.parse(text);
          setCurrentUser(data);
        } catch (jsonErr) {
          console.warn('Failed to parse user profile JSON. Response was:', text, jsonErr);
        }
      } else if (response.status === 401) {
        // If Clerk says we're signed in, the token may just not be ready yet — retry once
        if (clerkSignedIn && retryCount < 2) {
          await new Promise(r => setTimeout(r, 1200));
          return fetchUserProfile(retryCount + 1);
        }
        if (!clerkSignedIn) {
          handleLogout();
        }
      }
    } catch (err) {
      console.error('Failed to retrieve user profile', err);
    } finally {
      setLoadingUser(false);
    }
  }, [clerkLoaded, clerkSignedIn, handleLogout]);

  const fetchGmailStatus = useCallback(async () => {
    if (!clerkLoaded) return;
    const token = await activeTokenResolver();
    if (!token && !clerkSignedIn && !localStorage.getItem('token')) return;

    try {
      const response = await fetch('/api/auth/google/status');
      if (!response.ok) return;
      const text = await response.text();
      try {
        const data = JSON.parse(text);
        setGmailStatus(data);
      } catch (jsonErr) {
        console.warn('Failed to parse Gmail status JSON. Response was:', text, jsonErr);
      }
    } catch (err) {
      console.error('Failed to retrieve Gmail OAuth connection status', err);
    }
  }, [clerkLoaded, clerkSignedIn]);

  useEffect(() => {
    // Process URL authentication or payment redirects from Google Callback (supports query params or hash)
    const hash = window.location.hash;
    const search = window.location.search;
    
    let params: URLSearchParams | null = null;
    let isHash = false;
    
    if (hash) {
      const cleanHash = hash.startsWith('#') ? hash.substring(1) : hash;
      if (cleanHash.includes('=')) {
        params = new URLSearchParams(cleanHash);
        isHash = true;
      }
    }
    
    if (!params && search) {
      params = new URLSearchParams(search);
    }
    
    if (params) {
      const token = params.get('token');
      const paymentRequired = params.get('payment_required');
      const userId = params.get('userId');
      const error = params.get('error');

      if (token) {
        localStorage.setItem('token', token);
        setAdminToken(token);
        if (isHash) {
          window.location.hash = '';
        } else {
          try {
            window.history.replaceState({}, '', window.location.pathname);
          } catch (err) {
            console.warn('replaceState failed', err);
          }
        }
      } else if (paymentRequired === 'true' && userId) {
        setPaymentRequiredUserId(userId);
        if (isHash) {
          window.location.hash = '';
        } else {
          try {
            window.history.replaceState({}, '', window.location.pathname);
          } catch (err) {
            console.warn('replaceState failed', err);
          }
        }
      } else if (error) {
        alert(`Authentication Failed: ${error}`);
        if (isHash) {
          window.location.hash = '';
        } else {
          try {
            window.history.replaceState({}, '', window.location.pathname);
          } catch (err) {
            console.warn('replaceState failed', err);
          }
        }
      }
    }
  }, []);

  useEffect(() => {
    if (isAuthenticated) {
      fetchUserProfile();
      fetchGmailStatus();
      const interval = setInterval(fetchGmailStatus, 30000);
      return () => clearInterval(interval);
    } else {
      setCurrentUser(null);
      setLoadingUser(false);
    }
  }, [isAuthenticated, fetchUserProfile, fetchGmailStatus]);

  useEffect(() => {
    const handleUnauthorized = () => {
      // Clear local state only — don't call signOut() which triggers network requests to Clerk
      // that cascade into repeated "Load failed" errors. Clerk will detect the invalid session itself.
      localStorage.removeItem('token');
      setAdminToken(null);
      setCurrentUser(null);
      setGmailStatus(null);
    };
    window.addEventListener('unauthorized', handleUnauthorized);
    return () => window.removeEventListener('unauthorized', handleUnauthorized);
  }, []);

  if (!clerkLoaded || (loadingUser && isAuthenticated)) {
    return (
      <div className="min-h-screen bg-[#07070B] flex flex-col items-center justify-center text-zinc-400 gap-4">
        <div className="w-8 h-8 rounded-full border-2 border-zinc-800 border-t-violet-500 animate-spin" />
        <span className="text-[10px] font-bold uppercase tracking-widest text-zinc-500 animate-pulse">Loading Session...</span>
      </div>
    );
  }


  const isPaid = currentUser?.paid || currentUser?.role === 'admin' || currentUser?.role === 'super_admin';
  const isTrialActive = !!(currentUser?.trialEndsAt && new Date(currentUser.trialEndsAt) > new Date());

  return (
    <BrowserRouter>
      <Routes>
        {/* Public static content routes */}
        <Route path="/privacy" element={<PrivacyPolicy />} />
        <Route path="/terms" element={<TermsAndConditions />} />
        <Route path="/unsubscribe" element={<UnsubscribePage />} />
        {import.meta.env.DEV && (
          <Route path="/ui-preview" element={<UiPreview />} />
        )}
        <Route
          path="/extension-login"
          element={
            clerkEnabled ? (
              <ExtensionLogin />
            ) : (
              <div className="min-h-screen bg-[#07070B] text-zinc-100 flex items-center justify-center p-6">
                <div className="glass-surface-strong rounded-3xl max-w-md w-full p-6 space-y-3 text-center">
                  <h2 className="text-lg font-display font-bold text-white">Extension Auth Setup</h2>
                  <p className="text-xs text-zinc-400">
                    Add <code className="text-violet-300">VITE_CLERK_PUBLISHABLE_KEY</code> in{' '}
                    <code className="text-violet-300">frontend/.env</code> to enable 1-click Chrome Extension login.
                  </p>
                </div>
              </div>
            )
          }
        />

        {!isAuthenticated ? (
          <>
            {/* Unauthenticated support portal */}
            <Route path="/support" element={<SupportPage isPublic={true} />} />
            {/* Unauthenticated admin portal */}
            <Route 
              path="/admin-portal" 
              element={
                <div className="min-h-screen bg-zinc-950 text-neutral-100 flex flex-col justify-center">
                  <AdminPortal 
                    currentUser={currentUser}
                    onAdminLoginSuccess={fetchUserProfile}
                    onAdminLogout={handleLogout}
                  />
                </div>
              } 
            />
            {/* Catch-all maps to LandingPage if unauthenticated */}
            <Route 
              path="*" 
              element={
                <LandingPage 
                  onAuthenticated={fetchUserProfile} 
                  initialPaymentRequiredUserId={paymentRequiredUserId}
                  onClearPaymentRequired={() => setPaymentRequiredUserId(null)}
                  clerkEnabled={clerkEnabled}
                  onOpenSignIn={openSignIn}
                  onOpenSignUp={openSignUp}
                />
              } 
            />
          </>
        ) : (
          /* Authenticated workspace layout routes */
          <Route 
            path="*" 
            element={
              <div className="min-h-screen text-zinc-100 font-sans selection:bg-violet-500/30 selection:text-violet-100">
                <AmbientBackground />
                {/* Nav Sidebar */}
                <Sidebar 
                  gmailStatus={gmailStatus} 
                  onLogout={handleLogout} 
                  isPaid={isPaid || isTrialActive} 
                  userRole={currentUser?.role}
                  isOpen={sidebarOpen}
                  onClose={() => setSidebarOpen(false)}
                  currentUser={currentUser}
                />

                {/* Main Content Pane */}
                <div className="lg:pl-72 flex flex-col min-h-screen">
                  
                  {/* Top Navbar */}
                  <Header 
                    title={currentTitle} 
                    gmailStatus={gmailStatus} 
                    onMenuClick={() => setSidebarOpen(!sidebarOpen)}
                  />

                  {/* View Router */}
                  <main className="flex-grow px-4 sm:px-6 max-w-7xl w-full mx-auto pb-16">
                    <Routes>
                      <Route 
                        path="/" 
                        element={
                          <PageWrapper title="Dashboard" setTitle={setCurrentTitle}>
                            <Dashboard 
                              isPaid={isPaid || isTrialActive}
                              user={currentUser}
                              onPaymentSuccess={(newToken) => {
                                localStorage.setItem('token', newToken);
                                fetchUserProfile();
                              }}
                            />
                          </PageWrapper>
                        } 
                      />
                      <Route 
                        path="/compose" 
                        element={<Navigate to="/campaigns" replace />} 
                      />
                      <Route 
                        path="/campaigns" 
                        element={
                          <PageWrapper title="Campaigns" setTitle={setCurrentTitle}>
                            <CampaignsRouteGuard>
                              <Campaigns />
                            </CampaignsRouteGuard>
                          </PageWrapper>
                        } 
                      />
                      <Route 
                        path="/outbox" 
                        element={
                          <PageWrapper title="Outbox Queue" setTitle={setCurrentTitle}>
                            <Outbox />
                          </PageWrapper>
                        } 
                      />
                      <Route 
                        path="/resumes" 
                        element={
                          <PageWrapper title="Resumes" setTitle={setCurrentTitle}>
                            <Resumes />
                          </PageWrapper>
                        } 
                      />
                      <Route 
                        path="/history" 
                        element={
                          <PageWrapper title="Outreach History" setTitle={setCurrentTitle}>
                            <History />
                          </PageWrapper>
                        } 
                      />
                      <Route 
                        path="/logs" 
                        element={
                          <PageWrapper title="System Logs" setTitle={setCurrentTitle}>
                            <Logs />
                          </PageWrapper>
                        } 
                      />
                      <Route 
                        path="/settings" 
                        element={
                          <PageWrapper title="Settings" setTitle={setCurrentTitle}>
                              <Settings 
                                gmailStatus={gmailStatus} 
                                onRefreshGmailStatus={fetchGmailStatus} 
                                isPaid={isPaid || isTrialActive}
                                currentUser={currentUser}
                              />
                          </PageWrapper>
                        } 
                      />
                      <Route 
                        path="/subscription" 
                        element={
                          <PageWrapper title="Subscription Details" setTitle={setCurrentTitle}>
                            <Subscription 
                              user={currentUser} 
                              onPaymentSuccess={(newToken) => {
                                localStorage.setItem('token', newToken);
                                fetchUserProfile();
                              }}
                            />
                          </PageWrapper>
                        } 
                      />
                      <Route 
                        path="/support" 
                        element={
                          <PageWrapper title="Support Help Center" description={`Get help with your ${APP_CONFIG.appName} account, search frequently asked questions, or contact support.`} setTitle={setCurrentTitle}>
                            <SupportPage isPublic={false} />
                          </PageWrapper>
                        } 
                      />
                      <Route 
                        path="/admin-portal" 
                        element={
                          <PageWrapper title="Admin Command Center" setTitle={setCurrentTitle}>
                            <AdminPortal 
                              currentUser={currentUser}
                              onAdminLoginSuccess={fetchUserProfile}
                              onAdminLogout={handleLogout}
                            />
                          </PageWrapper>
                        } 
                      />
                      <Route path="*" element={<Navigate to="/" replace />} />
                    </Routes>
                  </main>
                </div>
              </div>
            }
          />
        )}
      </Routes>
    </BrowserRouter>
  );
};

// Guard ensuring campaigns is accessible only when at least 1 resume is uploaded
const CampaignsRouteGuard: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [resumeCount, setResumeCount] = useState<number | null>(() => {
    const cached = localStorage.getItem('outreach_resumes_count');
    return cached !== null ? parseInt(cached, 10) : null;
  });

  useEffect(() => {
    const check = async (retries = 3) => {
      try {
        const res = await fetch('/api/resumes');
        if (res.ok) {
          const data = await res.json();
          const list = Array.isArray(data) ? data : data?.resumes || [];
          setResumeCount(list.length);
          localStorage.setItem('outreach_resumes_count', String(list.length));
          return;
        }
        if (res.status === 401 && retries > 0) {
          setTimeout(() => check(retries - 1), 800);
        }
      } catch (e) {
        if (retries > 0) setTimeout(() => check(retries - 1), 800);
      }
    };
    check();
    const handleUpdate = () => check();
    window.addEventListener('resumesUpdated', handleUpdate);
    return () => window.removeEventListener('resumesUpdated', handleUpdate);
  }, []);

  if (resumeCount === 0) {
    return <Navigate to="/resumes" replace />;
  }

  return <>{children}</>;
};

// Simple helper component to set document / header titles dynamically on load
interface PageWrapperProps {
  title: string;
  description?: string;
  setTitle: (title: string) => void;
  children: React.ReactNode;
}

const PageWrapper: React.FC<PageWrapperProps> = ({ title, description, setTitle, children }) => {
  useEffect(() => {
    setTitle(title);
    document.title = `${title} | ${APP_CONFIG.appName}`;
    
    try {
      // Update dynamic meta description for SEO
      let metaDescription = document.querySelector('meta[name="description"]');
      if (!metaDescription) {
        metaDescription = document.createElement('meta');
        metaDescription.setAttribute('name', 'description');
        document.head.appendChild(metaDescription);
      }
      metaDescription.setAttribute(
        'content', 
        description || `Automate personalized career outreach, build campaigns, and scale your job search with ${APP_CONFIG.appName}.`
      );
    } catch (err) {
      console.warn('Failed to update meta description', err);
    }
  }, [title, description, setTitle]);

  return <>{children}</>;
};

export default App;
