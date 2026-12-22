import { useEffect, useLayoutEffect, useRef } from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate, useLocation, useNavigationType } from 'react-router-dom';
import { DataProvider } from './context/DataContext';
import Navbar from './components/layout/Navbar';
import Footer from './components/layout/Footer';
import Home from './pages/Home';
import About from './pages/About';
import Events from './pages/Events';
import Articles from './pages/Articles';
import ArticleDetail from './pages/ArticleDetail';
import Gallery from './pages/Gallery';
import Contact from './pages/Contact';
import SchoolDirectory from './pages/Schools';
import ErrorBoundary from './components/common/ErrorBoundary';
import GlassOptics from './components/GlassOptics';
import AmbientBackground from './components/AmbientBackground';

function PageContent({ children }) {
  const { pathname, hash } = useLocation();
  const navigationType = useNavigationType();
  const previousPath = useRef(pathname);
  const page = useRef(null);

  useLayoutEffect(() => {
    if (previousPath.current === pathname) return;
    const from = previousPath.current;
    previousPath.current = pathname;

    // Hash links and back/forward visits keep their existing scroll behavior.
    if (!hash && navigationType !== 'POP') window.scrollTo({ top: 0, behavior: 'instant' });
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

    const enteringDetail = pathname.startsWith(from + '/');
    const leavingDetail = from.startsWith(pathname + '/');
    const slide = enteringDetail || leavingDetail;
    const animation = page.current.animate?.([
      { opacity: .68, translate: slide ? (enteringDetail ? '18px 0' : '-18px 0') : '0 9px' },
      { opacity: 1, translate: 'none' },
    ], {
      duration: slide ? 440 : 400,
      easing: 'cubic-bezier(.22,.8,.25,1)',
    });
    return () => animation?.cancel();
  }, [pathname, hash, navigationType]);

  // Staggered one-by-one reveal for individual elements (both scroll down & scroll up).
  useEffect(() => {
    if (!window.matchMedia('(prefers-reduced-motion: no-preference)').matches) {
      return;
    }

    const root = page.current;
    if (!root) return;

    const selectors = [
      '.rk-welcome-heading',
      '.rk-welcome-people',
      '.rk-welcome-pane',
      '.rk-home-profile .rk-section-title',
      '.rk-profile-photo',
      '.rk-about-preview-copy .rk-lead-text',
      '.rk-about-preview-copy .rk-body-text',
      '.rk-mini-value-card',
      '.rk-profile-actions',
      '.rk-showcase-header',
      '.rk-carousel-stage',
      '.rk-home-explore-header',
      '.rk-home-explore-carousel',
      '.rk-visi-card-v3',
      '.rk-misi-card-v3',
      '.rk-division-heading',
      '.rk-division-toggle',
      '.rk-division-panel',
      '.rk-member-header',
      '.rk-member-card',
      '.rk-school-card-v3',
      '.rk-gallery-tile',
      '.rk-article-card-v3',
      '.rk-agenda-row',
      '.rk-agenda-detail-card',
      '.rk-contact-info-card',
      '.rk-contact-form-card',
    ].join(', ');

    const targets = Array.from(root.querySelectorAll(selectors));
    if (!targets.length) return;

    const observed = new Set();
    let batchQueue = [];
    let batchTimer = null;

    const flushBatch = () => {
      batchQueue
        .sort((a, b) => a.boundingClientRect.top - b.boundingClientRect.top)
        .forEach((entry, idx) => {
          const delay = Math.min(idx * 75, 450);
          entry.target.style.setProperty('--rk-reveal-delay', `${delay}ms`);
          entry.target.dataset.rkReveal = 'in';
        });
      batchQueue = [];
      batchTimer = null;
    };

    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) {
            batchQueue.push(entry);
          } else {
            // Only reset after the element fully leaves the viewport (no half-transparent reading).
            entry.target.style.setProperty('--rk-reveal-delay', '0ms');
            entry.target.dataset.rkReveal = 'out';
          }
        }
        if (batchQueue.length > 0 && !batchTimer) {
          batchTimer = requestAnimationFrame(flushBatch);
        }
      },
      { threshold: 0.08, rootMargin: '-13% 0px -13% 0px' }
    );

    const vh = window.innerHeight || 800;
    targets.forEach((el) => {
      if (observed.has(el)) return;
      observed.add(el);
      const rect = el.getBoundingClientRect();
      // Keep items already visible on initial load crisp immediately.
      if (rect.top < vh * 0.95 && rect.bottom > 0) {
        el.dataset.rkReveal = 'in';
      } else {
        el.dataset.rkReveal = 'out';
      }
      observer.observe(el);
    });

    return () => {
      if (batchTimer) cancelAnimationFrame(batchTimer);
      observer.disconnect();
      targets.forEach((el) => {
        el.style.removeProperty('--rk-reveal-delay');
        delete el.dataset.rkReveal;
      });
    };
  }, [pathname]);

  return <main id="main-content" ref={page} className="rk-page-content">{children}</main>;
}

export default function App() {
  return (
    <ErrorBoundary>
      <DataProvider>
        <Router>
          <div className="rk-site">
            <GlassOptics />
            <AmbientBackground />
            <div className="rk-board-shell">
              <Navbar />
              <PageContent>
                <Routes>
                  {/* Primary Routes */}
                  <Route path="/" element={<Home />} />
                  <Route path="/about" element={<About />} />
                  <Route path="/schools" element={<SchoolDirectory />} />
                  <Route path="/agenda" element={<Events />} />
                  <Route path="/articles" element={<Articles />} />
                  <Route path="/articles/:slug" element={<ArticleDetail />} />
                  <Route path="/gallery" element={<Gallery />} />
                  <Route path="/contact" element={<Contact />} />
                  <Route path="/consultation" element={<Navigate to="/contact" replace />} />
                  <Route path="/library" element={<Navigate to="/" replace />} />

                  {/* Backward-compatible URLs */}
                  <Route path="/berita/*" element={<Navigate to="/agenda" replace />} />
                  <Route path="/news/*" element={<Navigate to="/agenda" replace />} />
                  <Route path="/tentang" element={<Navigate to="/about" replace />} />
                  <Route path="/programs" element={<Navigate to="/about#program" replace />} />
                  <Route path="/program" element={<Navigate to="/about#program" replace />} />
                  <Route path="/events" element={<Navigate to="/agenda" replace />} />
                  <Route path="/artikel" element={<Articles />} />
                  <Route path="/artikel/:slug" element={<ArticleDetail />} />
                  <Route path="/anggota" element={<Navigate to="/schools" replace />} />
                  <Route path="/sekolah" element={<Navigate to="/schools" replace />} />
                  <Route path="/rohis-anggota" element={<Navigate to="/schools" replace />} />
                  <Route path="/galeri" element={<Gallery />} />
                  <Route path="/kontak" element={<Contact />} />
                  <Route path="/pendaftaran" element={<Contact />} />
                </Routes>
              </PageContent>
              <Footer />
            </div>
          </div>
        </Router>
      </DataProvider>
    </ErrorBoundary>
  );
}
