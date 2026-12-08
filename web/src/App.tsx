import { Route, Routes } from 'react-router'
import Header from './components/Header'
import HomePage from './pages/HomePage'
import ProductPage from './pages/ProductPage'
import StorePage from './pages/StorePage'

export default function App() {
  return (
    <div className="min-h-screen">
      <Header />
      <main>
        <Routes>
          <Route path="/" element={<HomePage />} />
          <Route path="/store" element={<StorePage />} />
          <Route path="/search" element={<StorePage />} />
          <Route path="/product/:slug" element={<ProductPage />} />
          <Route path="*" element={<p className="mx-auto max-w-6xl px-4 py-10 text-white/70">Page not found.</p>} />
        </Routes>
      </main>
    </div>
  )
}
