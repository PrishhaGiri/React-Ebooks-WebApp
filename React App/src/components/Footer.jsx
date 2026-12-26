import React from "react";
import { Link } from "react-router-dom";
import { BookOpen } from "lucide-react";

function Footer() {
  const currentYear = new Date().getFullYear();

  const footerLinks = [
    { name: "About", path: "/about" },
    { name: "Contact", path: "/contact" },
    { name: "FAQ", path: "/faq" },
    { name: "Terms", path: "/terms" },
    { name: "Privacy", path: "/privacy" },
  ];

  return (
    <footer
      className="w-full border-t
      border-blue-100 bg-[#EAF3FF]"
    >

      <div className="page-container">

        <div
          className="flex flex-col
          items-center justify-between
          gap-5 py-5
          lg:flex-row lg:gap-6"
        >

          {/* LEFT SECTION */}

          <div
            className="flex flex-col
            items-center gap-5
            md:flex-row md:gap-7"
          >

            {/* BRAND LOGO */}

            <Link
              to="/"
              aria-label="Knowledge for All homepage"
              className="inline-flex shrink-0
              items-center gap-2.5
              transition-opacity duration-200
              hover:opacity-80"
            >

              <BookOpen
                size={34}
                strokeWidth={1.8}
                className="text-[#B38B32]"
                aria-hidden="true"
              />

              <span
                className="font-display
                text-[21px] font-bold
                tracking-tight text-heading
                whitespace-nowrap"
              >
                Knowledge for All
              </span>

            </Link>

            {/* VERTICAL DIVIDER */}

            <div
              className="hidden h-7 w-px
              bg-slate-300 md:block"
              aria-hidden="true"
            />

            {/* FOOTER NAVIGATION */}

            <nav
              aria-label="Footer navigation"
              className="flex flex-wrap
              items-center justify-center
              gap-x-6 gap-y-3"
            >

              {footerLinks.map((link) => (

                <Link
                  key={link.name}
                  to={link.path}
                  className="text-sm font-medium
                  text-slate-700
                  transition-colors duration-200
                  hover:text-primary
                  hover:underline
                  underline-offset-4"
                >
                  {link.name}
                </Link>

              ))}

            </nav>

          </div>

          {/* COPYRIGHT SECTION */}

          <p
            className="text-center text-[13px]
            leading-6 text-slate-600
            lg:text-right"
          >

            © {currentYear} Knowledge for All.
            All Rights Reserved.

          </p>

        </div>

      </div>

    </footer>
  );
}

export default Footer;