import { useEffect } from 'react';
import { Routes, Route, useLocation } from 'react-router-dom';
import Header from './components/Header';
import Footer from './components/Footer';
import BackToTop from './components/BackToTop';
import { scrollToTarget, startSmoothScroll } from './utils/smoothScroll';
import Home from './pages/Home';
import MovieDetail from './pages/MovieDetail';
import './App.css';

function ScrollToTop() {
  const { pathname } = useLocation();
  useEffect(() => {
    scrollToTarget(0, { immediate: true });
  }, [pathname]);
  return null;
}

function App() {
  useEffect(() => startSmoothScroll(), []);

  return (
    <>
      <ScrollToTop />
      <Header />
      <main className="main">
        <Routes>
          <Route path="/" element={<Home />} />
          <Route path="/movie/:id" element={<MovieDetail />} />
        </Routes>
      </main>
      <Footer />
      <BackToTop />
    </>
  );
}

export default App
