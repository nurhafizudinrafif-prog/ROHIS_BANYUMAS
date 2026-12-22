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

  // Bidirectional scroll-reveal fallback for browsers without native CSS view-timeline.
  useEffect(() => {
    if (
      !window.matchMedia('(prefers-reduced-motion: no-preference)').matches ||
      CSS.supports('(animation-timeline: view()) and (animation-range: entry)')
    ) {
      return;
    }

    const targets = page.current?.querySelectorAll(
      '.rk-welcome-letter, .rk-home-profile, .rk-home-explore, .rk-showcase, ' +
      '.rk-mini-value-card, .rk-visi-card-v3, .rk-misi-card-v3, ' +
      '.rk-page > section:not(:first-child)'
    );
    if (!targets?.length) return;

    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) {
            entry.target.dataset.rkReveal = 'in';
          } else {
            entry.target.dataset.rkReveal = entry.boundingClientRect.top < 0 ? 'out-top' : 'out';
          }
        }
      },
      { threshold: [0, 0.08, 0.2], rootMargin: '0px 0px -6% 0px' }
    );

    targets.forEach((el) => {
      el.dataset.rkReveal = 'out';
      observer.observe(el);
    });

    return () => observer.disconnect();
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
