import React from "react";
import { useNavigate } from "react-router-dom";
import "./Authentication.css";

function RoleLoginLanding() {
  const navigate = useNavigate();

  return (
    <div className="authentication" style={{ minHeight: "100vh" }}>
      <div
        className="authentication-form"
        style={{ maxWidth: 520, textAlign: "center" }}
      >
        <h1 className="card-title" style={{ marginBottom: 12 }}>
          Choose Your Portal
        </h1>
        <p style={{ color: "#4b5563", marginBottom: 32 }}>
          Select how you would like to continue. You can always switch roles
          after logging in if you have access.
        </p>

        <div className="role-options">
          <button
            className="primary-button full-width-button"
            onClick={() => navigate("/login")}
          >
            Patient Login
          </button>
          <button
            className="primary-button full-width-button"
            style={{
              marginTop: 16,
              background: "linear-gradient(135deg, #f39c12, #f1c40f)",
            }}
            onClick={() => navigate("/login?next=/admin/dashboard")}
          >
            Admin Login
          </button>
          <button
            className="primary-button full-width-button"
            style={{
              marginTop: 16,
              background: "linear-gradient(135deg, #11998e, #38ef7d)",
            }}
            onClick={() => navigate("/register?next=/apply-doctor")}
          >
            Apply as Doctor
          </button>
        </div>

        <div style={{ marginTop: 28 }}>
          <button
            className="anchor"
            style={{ display: "inline-block" }}
            onClick={() => navigate("/")}
          >
            ← Back to home
          </button>
        </div>
      </div>
    </div>
  );
}

export default RoleLoginLanding;