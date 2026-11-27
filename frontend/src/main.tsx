import React from 'react';
import ReactDOM from 'react-dom/client';
import { ClerkProvider } from '@clerk/clerk-react';
import App from './App';
import './index.css';

const nodeVal = (import.meta.env.NODE || import.meta.env.VITE_NODE || '').toLowerCase().trim();
const envVal = (import.meta.env.MODE || import.meta.env.VITE_NODE_ENV || '').toLowerCase().trim();

const isProd =
  nodeVal === 'prod' ||
  nodeVal === 'production' ||
  envVal === 'production' ||
  envVal === 'prod';

const PUBLISHABLE_KEY = (
  isProd
    ? import.meta.env.VITE_CLERK_PUBLISHABLE_KEY_LIVE ||
      import.meta.env.NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY_LIVE ||
      import.meta.env.VITE_CLERK_PUBLISHABLE_KEY
    : import.meta.env.VITE_CLERK_PUBLISHABLE_KEY_TEST ||
      import.meta.env.NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY_TEST ||
      import.meta.env.VITE_CLERK_PUBLISHABLE_KEY
)?.trim();

const hasValidClerkKey = Boolean(
  PUBLISHABLE_KEY && !PUBLISHABLE_KEY.includes('your_clerk_publishable_key')
);

if (import.meta.env.DEV && hasValidClerkKey && PUBLISHABLE_KEY) {
  console.log(
    `[Clerk Auth] Mode: ${isProd ? 'PRODUCTION (LIVE KEYS)' : 'DEVELOPMENT (TEST KEYS)'} | Key: ${PUBLISHABLE_KEY.slice(0, 10)}...`
  );
}

ReactDOM.createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    {hasValidClerkKey && PUBLISHABLE_KEY ? (
      <ClerkProvider publishableKey={PUBLISHABLE_KEY}>
        <App clerkEnabled={true} />
      </ClerkProvider>
    ) : (
      <App clerkEnabled={false} />
    )}
  </React.StrictMode>
);
