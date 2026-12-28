import React, { useState } from "react";
import axios from "axios";
import { Link, useNavigate } from "react-router-dom";
import { Eye, EyeOff } from "lucide-react";

const api = (
  import.meta.env.VITE_API_URL || "http://localhost:4001"
).replace(/\/$/, "");

function Signup() {
  const navigate = useNavigate();

  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");

  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const handleSignup = async (e) => {
    e.preventDefault();

    if (loading) return;

    setError("");

    if (!name.trim()) {
      setError("Please enter your name.");
      return;
    }

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      setError("Please enter a valid email address.");
      return;
    }

    if (password.length < 8) {
      setError("Password must contain at least 8 characters.");
      return;
    }

    if (password.length > 256) {
      setError("Password is too long.");
      return;
    }

    setLoading(true);

    try {
      await axios.post(
        `${api}/user/signup`,
        {
          name: name.trim(),
          email: email.trim(),
          password,
        },
        {
          timeout: 15000,
        }
      );

      navigate("/login", { replace: true });

    } catch (err) {
      setError(
        err.response?.data?.message ||
        "Unable to register. Please check your backend connection."
      );

    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="flex min-h-screen items-center justify-center bg-slate-100 px-4">

      <form
        onSubmit={handleSignup}
        noValidate
        className="w-full max-w-xs rounded-xl bg-white p-6 shadow-lg"
      >

        <h2 className="mb-5 text-center text-2xl font-bold text-gray-900">
          Create Account
        </h2>

        {/* NAME */}

        <input
          type="text"
          placeholder="Full name"
          aria-label="Full name"
          autoComplete="name"
          maxLength={100}
          required
          value={name}
          onChange={(e) => setName(e.target.value)}
          className="mb-4 w-full rounded-md border border-gray-200 p-2.5 focus:border-blue-500 focus:outline-none"
        />

        {/* EMAIL */}

        <input
          type="email"
          placeholder="Email"
          aria-label="Email"
          autoComplete="email"
          maxLength={254}
          required
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          className="mb-4 w-full rounded-md border border-gray-200 p-2.5 focus:border-blue-500 focus:outline-none"
        />

        {/* PASSWORD */}

        <div className="relative">

          <input
            type={showPassword ? "text" : "password"}
            placeholder="Password"
            aria-label="Password"
            aria-describedby="password-hint"
            autoComplete="new-password"
            minLength={8}
            maxLength={256}
            required
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            className="w-full rounded-md border border-gray-200 p-2.5 pr-11 focus:border-blue-500 focus:outline-none"
          />

          <button
            type="button"
            onClick={() => setShowPassword(!showPassword)}
            aria-label={
              showPassword ? "Hide password" : "Show password"
            }
            className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-500"
          >

            {showPassword ? (
              <EyeOff size={18} />
            ) : (
              <Eye size={18} />
            )}

          </button>

        </div>

        <p
          id="password-hint"
          className="mb-4 mt-1 text-xs text-gray-500"
        >
          At least 8 characters.
        </p>

        {/* ERROR MESSAGE */}

        {error && (
          <p
            role="alert"
            className="mb-3 rounded-md bg-red-50 p-2.5 text-sm text-red-600"
          >
            {error}
          </p>
        )}

        {/* SIGNUP BUTTON */}

        <button
          type="submit"
          disabled={loading}
          className="w-full rounded-md bg-blue-600 py-2.5 font-medium text-white transition hover:bg-blue-800 disabled:opacity-60"
        >
          {loading ? "Creating account..." : "Signup"}
        </button>

        {/* LOGIN LINK */}

        <p className="mt-4 text-center text-sm text-gray-700">
          Already have an account?{" "}
          <Link
            to="/login"
            className="font-medium text-blue-600 hover:underline"
          >
            Login
          </Link>
        </p>

      </form>

    </div>
  );
}

export default Signup;