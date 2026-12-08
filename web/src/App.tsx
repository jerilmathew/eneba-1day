import { Route, Routes, useLocation } from 'react-router'
import Footer from './components/Footer'
import Header from './components/Header'
import { RequireAuth } from './lib/auth'
import { useIsBackNavigation, useScrollRestoration } from './lib/useScrollRestoration'
import AccountPage from './pages/AccountPage'
import AuthPage from './pages/AuthPage'
import CartPage from './pages/CartPage'
import CheckoutPage from './pages/CheckoutPage'
import HomePage from './pages/HomePage'
import OrderPage from './pages/OrderPage'
import OrdersPage from './pages/OrdersPage'
import ProductPage from './pages/ProductPage'
import StorePage from './pages/StorePage'
import WishlistPage from './pages/WishlistPage'

export default function App() {
  const location = useLocation()
  const isBack = useIsBackNavigation()
  useScrollRestoration()

  // The page fades in when you follow a normal link. Not when opening a game
  // from a card (the cover animation already does the work, and a fade on top
  // made the page blink) and not on Back/Forward, where the page should simply
  // be there again as you left it ("instant" also stops the cards and sections
  // from replaying their entry animations, see index.css).
  const fromCard = Boolean((location.state as { preview?: unknown } | null)?.preview)
  const pageClass = isBack ? 'instant' : fromCard ? '' : 'animate-fade-in'

  return (
    <div className="flex min-h-screen flex-col">
      {/* Moving colour blobs behind every page (styled in index.css). */}
      <div className="aurora" aria-hidden="true">
        <span style={{ width: '40rem', height: '40rem', left: '-10rem', top: '-14rem', background: '#8a2be2' }} />
        <span style={{ width: '34rem', height: '34rem', right: '-8rem', top: '-6rem', background: '#e2337f', animationDelay: '-6s' }} />
        <span style={{ width: '30rem', height: '30rem', left: '30%', top: '40%', background: '#4b1fa8', animationDelay: '-12s' }} />
      </div>
      <Header />
      {/* Keyed by path: a new page is a fresh element (filter changes on the same page aren't). */}
      <main key={location.pathname} className={`flex-1 ${pageClass}`}>
        <Routes>
          <Route path="/" element={<HomePage />} />
          <Route path="/store" element={<StorePage />} />
          <Route path="/search" element={<StorePage />} />
          <Route path="/product/:slug" element={<ProductPage />} />
          <Route path="/cart" element={<CartPage />} />
          <Route path="/wishlist" element={<WishlistPage />} />
          <Route path="/login" element={<AuthPage mode="login" />} />
          <Route path="/register" element={<AuthPage mode="register" />} />
          {/* Signed-in only: without an account these redirect to /login and back. */}
          <Route path="/checkout" element={<RequireAuth><CheckoutPage /></RequireAuth>} />
          <Route path="/orders" element={<RequireAuth><OrdersPage /></RequireAuth>} />
          <Route path="/orders/:id" element={<RequireAuth><OrderPage /></RequireAuth>} />
          <Route path="/account" element={<RequireAuth><AccountPage /></RequireAuth>} />
          <Route path="*" element={<p className="mx-auto max-w-6xl px-4 py-10 text-white/70">Page not found.</p>} />
        </Routes>
      </main>
      <Footer />
    </div>
  )
}
