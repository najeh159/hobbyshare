import { useEffect } from 'react';
import { Route, Routes, useLocation } from 'react-router-dom';
import Navbar from './components/layout/Navbar.jsx';
import Footer from './components/layout/Footer.jsx';
import ScrollToTop from './components/layout/ScrollToTop.jsx';
import ErrorBoundary from './components/layout/ErrorBoundary.jsx';
import ProtectedRoute from './components/layout/ProtectedRoute.jsx';
import EmailVerificationBanner from './components/layout/EmailVerificationBanner.jsx';
import Landing from './pages/Landing.jsx';
import Explore from './pages/Explore.jsx';
import ItemDetail from './pages/ItemDetail.jsx';
import Login from './pages/Login.jsx';
import Signup from './pages/Signup.jsx';
import ForgotPassword from './pages/ForgotPassword.jsx';
import ResetPassword from './pages/ResetPassword.jsx';
import VerifyEmail from './pages/VerifyEmail.jsx';
import Dashboard from './pages/Dashboard.jsx';
import CreateListing from './pages/CreateListing.jsx';
import EditListing from './pages/EditListing.jsx';
import Profile from './pages/Profile.jsx';
import Notifications from './pages/Notifications.jsx';
import Guides from './pages/Guides.jsx';
import Info from './pages/Info.jsx';
import Contact from './pages/Contact.jsx';
import Admin from './pages/Admin.jsx';
import Legal from './pages/Legal.jsx';
import NotFound from './pages/NotFound.jsx';

const TITLES = {
  '/': 'HobbyShare - Rent Your Hobby Gear from Nearby People',
  '/explore': 'Browse Gear - HobbyShare',
  '/guides': 'Guides - HobbyShare',
  '/about': 'About HobbyShare - The Platform for Renting Hobby Gear',
  '/safety': 'Safety and Trust - HobbyShare',
  '/help': 'Help and FAQs - HobbyShare',
  '/contact': 'Contact HobbyShare - Get in Touch',
  '/login': 'Login - HobbyShare',
  '/signup': 'Join for Free - HobbyShare',
  '/forgot-password': 'Recover Password - HobbyShare',
  '/reset-password': 'Choose a New Password - HobbyShare',
  '/verify-email': 'Verify Your Email - HobbyShare',
  '/dashboard': 'My Dashboard - HobbyShare',
  '/notifications': 'Notifications - HobbyShare',
  '/admin': 'Admin Panel - HobbyShare',
  '/create-listing': 'Post Your Gear - HobbyShare',
  '/terms': 'Terms of Use - HobbyShare',
  '/privacy': 'Privacy Policy - HobbyShare',
  '/cookies': 'Cookie Policy - HobbyShare',
};

function TitleManager() {
  const { pathname } = useLocation();
  useEffect(() => {
    document.title = TITLES[pathname] || 'HobbyShare';
    document.documentElement.lang = 'en';
    document.documentElement.dir = 'ltr';
  }, [pathname]);
  return null;
}

export default function App() {
  return (
    <div className="flex min-h-screen flex-col">
      <ScrollToTop />
      <TitleManager />
      <Navbar />
      <EmailVerificationBanner />
      <main className="flex-1">
        <ErrorBoundary>
          <Routes>
            <Route path="/" element={<Landing />} />
            <Route path="/explore" element={<Explore />} />
            <Route path="/guides" element={<Guides />} />
            <Route path="/guides/:slug" element={<Guides />} />
            <Route path="/about" element={<Info />} />
            <Route path="/safety" element={<Info />} />
            <Route path="/help" element={<Info />} />
            <Route path="/contact" element={<Contact />} />
            <Route path="/item/:id" element={<ItemDetail />} />
            <Route path="/login" element={<Login />} />
            <Route path="/signup" element={<Signup />} />
            <Route path="/forgot-password" element={<ForgotPassword />} />
            <Route path="/reset-password" element={<ResetPassword />} />
            <Route path="/verify-email" element={<VerifyEmail />} />
            <Route path="/profile/:id" element={<Profile />} />
            <Route
              path="/dashboard"
              element={
                <ProtectedRoute>
                  <Dashboard />
                </ProtectedRoute>
              }
            />
            <Route
              path="/notifications"
              element={
                <ProtectedRoute>
                  <Notifications />
                </ProtectedRoute>
              }
            />
            <Route
              path="/admin"
              element={
                <ProtectedRoute>
                  <Admin />
                </ProtectedRoute>
              }
            />
            <Route
              path="/create-listing"
              element={
                <ProtectedRoute>
                  <CreateListing />
                </ProtectedRoute>
              }
            />
            <Route
              path="/listings/:id/edit"
              element={
                <ProtectedRoute>
                  <EditListing />
                </ProtectedRoute>
              }
            />
            <Route path="/terms" element={<Legal />} />
            <Route path="/privacy" element={<Legal />} />
            <Route path="/cookies" element={<Legal />} />
            <Route path="*" element={<NotFound />} />
          </Routes>
        </ErrorBoundary>
      </main>
      <Footer />
    </div>
  );
}
