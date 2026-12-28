import React from "react";
import { Routes, Route, Navigate } from "react-router-dom";

import Home from "./components/Home";
import Login from "./components/Login";
import Signup from "./components/Signup";
import Course from "./components/Course";
import BookDetails from "./components/BookDetails";
import BookReader from "./components/BookReader";
import Cart from "./components/Cart";
import ComparePrices from "./components/ComparePrices";
import Profile from "./components/Profile";
import MyLibrary from "./components/MyLibrary";
import Wishlist from "./components/Wishlist";
import Orders from "./components/Orders";
import SponsoredAccess from "./components/SponsoredAccess";
import AccountSettings from "./components/AccountSettings";
import Notifications from "./components/Notifications";
import Checkout from "./components/Checkout";
import OrderConfirmation from "./components/OrderConfirmation";

import Bonus from "./components/Bonus";
import Now from "./components/Now";
import Event from "./components/Event";
import Farm from "./components/Farm";
import Liist from "./components/Liist";

import { useAuth } from "./context-api/AuthContext";
import { CartProvider } from "./context-api/CartContext";
import { LibraryProvider } from "./context-api/LibraryContext";
import { WishlistProvider } from "./context-api/WishlistContext";
import { SponsoredAccessProvider } from "./context-api/SponsoredAccessContext";
import { PreferencesProvider } from "./context-api/PreferencesContext";
import { NotificationsProvider } from "./context-api/NotificationsContext";
import AdminDashboard from "./components/AdminDashboard";

function App() {
  const { token } = useAuth();

  return (
    <CartProvider>
      <LibraryProvider>
        <WishlistProvider>
          <SponsoredAccessProvider>
            <PreferencesProvider>
              <NotificationsProvider>
                <Routes>
                  {/* PUBLIC ROUTES */}
                  <Route path="/" element={<Home />} />
                  <Route path="/course" element={<Course />} />
                  <Route path="/free-books" element={<Course freeOnly />} />
                  <Route path="/books/:id" element={<BookDetails />} />
                  <Route path="/books/:id/read" element={<BookReader />} />
                  <Route path="/list" element={<Liist />} />
                  <Route path="/cart" element={<Cart />} />
                  <Route path="/compare" element={<ComparePrices />} />
                  <Route path="/sponsored-access" element={<SponsoredAccess />} />
                  <Route path="/checkout" element={<Checkout />} />
                  <Route path="/order-confirmation" element={<OrderConfirmation />} />

                  {/* AUTHENTICATION ROUTES */}
                  <Route path="/login" element={token ? <Navigate to="/" replace /> : <Login />} />
                  <Route path="/signup" element={token ? <Navigate to="/" replace /> : <Signup />} />

                  {/* EXISTING GUEST PAGES */}
                  {!token && (
                    <>
                      <Route path="/bonus" element={<Bonus />} />
                      <Route path="/now" element={<Now />} />
                      <Route path="/event" element={<Event />} />
                      <Route path="/form" element={<Farm />} />
                    </>
                  )}

                  {/* ACCOUNT ROUTES — reading data is local to this browser. */}
                  <Route path="/profile" element={token ? <Profile /> : <Navigate to="/login" replace />} />
                  <Route path="/my-library" element={token ? <MyLibrary /> : <Navigate to="/login" replace />} />
                  <Route path="/wishlist" element={token ? <Wishlist /> : <Navigate to="/login" replace />} />
                  <Route path="/orders" element={token ? <Orders /> : <Navigate to="/login" replace />} />

                  <Route path="/settings" element={token ? <AccountSettings /> : <Navigate to="/login" replace />} />
                  <Route path="/notifications" element={token ? <Notifications /> : <Navigate to="/login" replace />} />
                  <Route path="/admin" element={<AdminDashboard />} />

                  <Route path="*" element={<Navigate to="/" replace />} />
                </Routes>
              </NotificationsProvider>
            </PreferencesProvider>
          </SponsoredAccessProvider>
        </WishlistProvider>
      </LibraryProvider>
    </CartProvider>
  );
}

export default App;
