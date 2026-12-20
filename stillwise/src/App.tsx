import { Route, Routes } from 'react-router-dom';
import { AppProvider, useApp } from './context/AppContext';
import { ToastProvider } from './components/Toast';
import { Layout } from './components/Layout';
import { Discover } from './pages/Discover';
import { Favorites } from './pages/Favorites';
import { Settings } from './pages/Settings';
import { QuoteView } from './pages/QuoteView';
import { AuthorView } from './pages/AuthorView';
import { About } from './pages/About';
import { Privacy } from './pages/Privacy';
import { Login } from './pages/Login';
import { Admin } from './pages/Admin';
import { NotFound } from './pages/NotFound';

function Shell() {
  const { ready, error } = useApp();

  if (!ready) {
    return (
      <Layout>
        <div className="loading-state" role="status">
          Preparing a quiet moment…
        </div>
      </Layout>
    );
  }

  if (error) {
    return (
      <Layout>
        <div className="error-state">
          <h1>Timeless Wisdom Quotes could not open your library</h1>
          <p>{error}</p>
          <p>
            Timeless Wisdom Quotes keeps your reading history on this device. Private browsing or blocked site
            data can prevent that.
          </p>
        </div>
      </Layout>
    );
  }

  return (
    <Layout>
      <Routes>
        <Route path="/" element={<Discover />} />
        <Route path="/favorites" element={<Favorites />} />
        <Route path="/settings" element={<Settings />} />
        <Route path="/quote/:id" element={<QuoteView />} />
        <Route path="/author/:slug" element={<AuthorView />} />
        <Route path="/about" element={<About />} />
        <Route path="/privacy" element={<Privacy />} />
        <Route path="/login" element={<Login />} />
        <Route path="/admin" element={<Admin />} />
        <Route path="*" element={<NotFound />} />
      </Routes>
    </Layout>
  );
}

export default function App() {
  return (
    <ToastProvider>
      <AppProvider>
        <Shell />
      </AppProvider>
    </ToastProvider>
  );
}
