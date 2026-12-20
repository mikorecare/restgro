"use client";

import { useState } from "react";

export default function AccountForms() {
  const [visible, setVisible] = useState(false);
  const [notice, setNotice] = useState("");

  const unavailable = () =>
    setNotice(
      "Account services are not available yet. Please check back later.",
    );

  return (
    <div className="rg-auth-page">
      <div className="rg-auth-grid">
        {/* Login */}
        <div className="rg-auth-column">
          <h1 className="rg-auth-heading">Login</h1>

          <form
            className="rg-auth-card"
            onSubmit={(e) => {
              e.preventDefault();
              unavailable();
            }}
          >
            <label htmlFor="rg-login">
              Username or email address <span>*</span>
            </label>

            <input id="rg-login" autoComplete="username" required />

            <label htmlFor="rg-password">
              Password <span>*</span>
            </label>

            <div className="rg-auth-password">
              <input
                id="rg-password"
                type={visible ? "text" : "password"}
                autoComplete="current-password"
                required
              />

              <button
                type="button"
                aria-label={visible ? "Hide password" : "Show password"}
                aria-pressed={visible}
                onClick={() => setVisible((v) => !v)}
              >
                <svg
                  width="17"
                  height="17"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                  aria-hidden="true"
                >
                  <path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12Z" />
                  <circle cx="12" cy="12" r="3" />
                  {visible && <path d="m3 3 18 18" />}
                </svg>
              </button>
            </div>

            <div className="rg-auth-login-actions">
              <button className="rg-auth-submit" type="submit">
                Log in
              </button>

              <label className="rg-auth-remember">
                <input type="checkbox" />
                Remember me
              </label>
            </div>

            <button
              className="rg-auth-link"
              type="button"
              onClick={unavailable}
            >
              Lost your password?
            </button>
          </form>
        </div>

        {/* Register */}
        <div className="rg-auth-column">
          <h2 className="rg-auth-heading">Register</h2>

          <form
            className="rg-auth-card"
            onSubmit={(e) => {
              e.preventDefault();
              unavailable();
            }}
          >
            <label htmlFor="rg-register">
              Email address <span>*</span>
            </label>

            <input
              id="rg-register"
              type="email"
              autoComplete="email"
              required
            />

            <p>
              Your personal data will be used to support your experience
              throughout this website, to manage access to your account, and for
              other purposes described in our{" "}
              <a href="/privacy-policy/">privacy policy</a>.
            </p>

            <button className="rg-auth-submit" type="submit">
              Register
            </button>
          </form>
        </div>
      </div>

      {notice && (
        <p className="rg-auth-notice" role="status">
          {notice}
        </p>
      )}
    </div>
  );
}
