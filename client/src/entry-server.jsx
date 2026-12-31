import { renderToString } from 'react-dom/server';
import { MemoryRouter } from 'react-router-dom';
import App from './App.jsx';
import { AuthProvider } from './context/AuthContext.jsx';
import { CategoryProvider } from './context/CategoryContext.jsx';
import { CurrencyProvider } from './context/CurrencyContext.jsx';
import { NotificationProvider } from './context/NotificationContext.jsx';
import { ToastProvider } from './context/ToastContext.jsx';

/**
 * Server-side render used at build time to prerender public pages. Crawlers
 * and link checker tools that do not run JavaScript then see the real page
 * content and navigation instead of an empty <div id="root">. The browser
 * bundle still boots normally and replaces this markup on mount.
 */
export function render(url) {
  return renderToString(
    <MemoryRouter initialEntries={[url]}>
      <AuthProvider>
        <CategoryProvider>
          <CurrencyProvider>
            <NotificationProvider>
              <ToastProvider>
                <App />
              </ToastProvider>
            </NotificationProvider>
          </CurrencyProvider>
        </CategoryProvider>
      </AuthProvider>
    </MemoryRouter>
  );
}
