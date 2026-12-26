import React, { useState, useEffect, useRef } from "react";

import {
  Link,
  NavLink,
  useNavigate,
} from "react-router-dom";

import {
  BookOpen,
  Bell,
  ShoppingCart,
  UserRound,
  ChevronDown,
  Library,
  ShoppingBag,
  Settings,
  LogOut,
  Heart,
  Menu,
  X,
} from "lucide-react";

import { useAuth } from "../context-api/AuthContext";

function Navbar() {
  const { token, logout } = useAuth();

  const navigate = useNavigate();

  const [profileOpen, setProfileOpen] = useState(false);

  const [mobileOpen, setMobileOpen] = useState(false);

  const profileRef = useRef(null);

  const profileButtonRef = useRef(null);

  // Close profile dropdown when clicking outside
  useEffect(() => {
    function handleOutsideClick(event) {
      if (
        profileRef.current &&
        !profileRef.current.contains(event.target)
      ) {
        setProfileOpen(false);
      }
    }

    function handleEscape(event) {
      if (event.key === "Escape") {
        if (profileOpen) {
          profileButtonRef.current?.focus();
        }

        setProfileOpen(false);
        setMobileOpen(false);
      }
    }

    document.addEventListener("mousedown", handleOutsideClick);
    document.addEventListener("keydown", handleEscape);

    return () => {
      document.removeEventListener(
        "mousedown",
        handleOutsideClick
      );

      document.removeEventListener(
        "keydown",
        handleEscape
      );
    };
  }, [profileOpen]);

  // Logout functionality
  function handleLogout() {
    logout();

    setProfileOpen(false);
    setMobileOpen(false);

    navigate("/login", { replace: true });
  }

  const navLinks = [
    {
      name: "Home",
      path: "/",
      available: true,
    },
    {
      name: "Explore Books",
      path: "/course",
      available: true,
    },
    {
      name: "Free E-books",
      path: "/free-books",
      available: false,
    },
    {
      name: "Compare Prices",
      path: "/compare",
      available: false,
    },
  ];

  const profileLinks = [
    {
      name: "My Library",
      icon: Library,
    },
    {
      name: "Orders",
      icon: ShoppingBag,
    },
    {
      name: "Wishlist",
      icon: Heart,
    },
    {
      name: "Settings",
      icon: Settings,
    },
  ];

  return (
    <header className="sticky top-0 z-50 border-b
      border-gray-100 bg-white shadow-navbar">

      <nav
        className="page-container flex h-20
          items-center justify-between"
        aria-label="Main navigation"
      >

        {/* BRAND LOGO */}

        <Link
          to="/"
          className="flex items-center gap-2"
        >
          <BookOpen
            size={38}
            strokeWidth={1.7}
            className="shrink-0 text-gold"
            aria-hidden="true"
          />

          <span
            className="font-display text-lg font-bold
              tracking-tight text-heading sm:text-2xl"
          >
            Knowledge for All
          </span>
        </Link>

        {/* DESKTOP NAVIGATION */}

        {/* DESKTOP NAVIGATION */}

        <div className="hidden items-center gap-7 lg:ml-auto lg:flex lg:mr-8">

          {navLinks.map((link) => (
            link.available ? (
              <NavLink
                key={link.name}
                to={link.path}
                end={link.path === "/"}
                className={({ isActive }) =>
                  `border-b-2 py-2 text-sm font-medium
                   transition-colors duration-200 ${
                    isActive
                      ? "border-primary text-primary"
                      : "border-transparent text-gray-700 hover:text-primary"
                  }`
                }
              >
                {link.name}
              </NavLink>
            ) : (
              <span
                key={link.name}
                aria-disabled="true"
                title="Coming soon"
                className="cursor-not-allowed border-b-2
                  border-transparent py-2 text-sm
                  font-medium text-gray-500"
              >
                {link.name}
              </span>
            )
          ))}

        </div>

        {/* RIGHT SECTION */}

        {/* RIGHT SECTION */}

        <div className="flex items-center gap-2 sm:gap-3">
          
          {/* NOTIFICATIONS */}

<button
  type="button"
  disabled
  aria-label="Notifications coming soon"
  title="Notifications coming soon"
  className="relative p-2 text-gray-700 disabled:!opacity-100"
>
  <Bell
    size={23}
    strokeWidth={1.8}
  />
</button>
          {/* SHOPPING CART */}

          <button
            type="button"
            disabled
            aria-label="Shopping cart coming soon"
            title="Shopping cart coming soon"
            className="relative p-2 text-gray-700"
          >
            <ShoppingCart
              size={23}
              strokeWidth={1.8}
            />
          </button>

          {/* PROFILE SECTION */}

          {token ? (
            <div
              className="relative"
              ref={profileRef}
            >

              <button
                ref={profileButtonRef}
                type="button"
                onClick={() =>
                  setProfileOpen(!profileOpen)
                }
                aria-expanded={profileOpen}
                aria-controls="profile-dropdown"
                aria-label="Profile"
                className="flex items-center gap-2
                  rounded-lg border border-gray-200
                  px-3 py-2 text-sm font-medium
                  text-gray-700 hover:bg-gray-50
                  hover:text-primary"
              >
                <UserRound size={20} />

                <span className="hidden sm:inline">
                  Profile
                </span>

                <ChevronDown
                  size={16}
                  className={`transition-transform ${
                    profileOpen ? "rotate-180" : ""
                  }`}
                />

              </button>

              {/* PROFILE DROPDOWN */}

              {profileOpen && (
                <div
                  id="profile-dropdown"
                  className="absolute right-0 mt-3
                    w-52 overflow-hidden rounded-xl
                    border border-gray-100
                    bg-white shadow-dropdown"
                >

                  <div className="py-2">

                    {profileLinks.map((item) => {
                      const Icon = item.icon;

                      return (
                        <button
                          type="button"
                          key={item.name}
                          disabled
                          title="Coming soon"
                          className="flex w-full
                            items-center gap-3
                            px-5 py-3 text-left
                            text-sm text-gray-700"
                        >
                          <Icon
                            size={18}
                            strokeWidth={1.7}
                          />

                          {item.name}

                        </button>
                      );
                    })}

                  </div>

                  <div className="border-t border-gray-100">

                    <button
                      type="button"
                      onClick={handleLogout}
                      className="flex w-full items-center
                        gap-3 px-5 py-3.5 text-sm
                        font-medium text-red-600
                        hover:bg-red-50"
                    >
                      <LogOut size={18} />

                      Logout

                    </button>

                  </div>

                </div>
              )}

            </div>
          ) : (
            <Link
              to="/login"
              className="rounded-lg bg-primary
                px-5 py-2 text-sm font-medium
                text-white hover:bg-primaryDark"
            >
              Login
            </Link>
          )}

          {/* MOBILE MENU BUTTON */}

          <button
            type="button"
            onClick={() => setMobileOpen(!mobileOpen)}
            aria-label="Toggle navigation"
            aria-expanded={mobileOpen}
            aria-controls="mobile-navigation"
            className="p-1 text-heading lg:hidden"
          >
            {mobileOpen ? (
              <X size={25} />
            ) : (
              <Menu size={25} />
            )}
          </button>

        </div>

      </nav>

      {/* MOBILE NAVIGATION */}

      {mobileOpen && (
        <div
          id="mobile-navigation"
          className="border-t border-gray-100
            bg-white px-6 py-4 lg:hidden"
        >

          {navLinks.map((link) => (
            link.available ? (
              <NavLink
                key={link.name}
                to={link.path}
                end={link.path === "/"}
                onClick={() => setMobileOpen(false)}
                className={({ isActive }) =>
                  `block rounded-lg px-4 py-3
                   text-sm font-medium ${
                    isActive
                      ? "bg-blue-50 text-primary"
                      : "text-gray-700 hover:bg-gray-50"
                  }`
                }
              >
                {link.name}
              </NavLink>
            ) : (
              <span
                key={link.name}
                aria-disabled="true"
                className="block px-4 py-3
                  text-sm text-gray-500"
              >
                {link.name} (Coming soon)
              </span>
            )
          ))}

        </div>
      )}

    </header>
  );
}

export default Navbar;
