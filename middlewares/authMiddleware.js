const jwt = require("jsonwebtoken");

module.exports = async (req, res, next) => {
  try {
    console.log("=== AUTH MIDDLEWARE ===");
    console.log("Request headers:", req.headers);
    console.log("Authorization header:", req.headers["authorization"]);
    
    // Check if authorization header exists
    if (!req.headers["authorization"]) {
      console.log("No authorization header found");
      return res.status(401).send({
        message: "No authorization header provided",
        success: false,
      });
    }
    
    const token = req.headers["authorization"].split(" ")[1];
    console.log("Auth middleware - Token:", token ? "Token exists" : "No token");
    
    if (!token) {
      console.log("No token found in authorization header");
      return res.status(401).send({
        message: "No token provided",
        success: false,
      });
    }
    
    jwt.verify(token, process.env.JWT_SECRET || "your-secret-key-here-please-change-this-in-production", (err, decoded) => {
      if (err) {
        console.log("Auth middleware - JWT verification error:", err);
        return res.status(401).send({
          message: "Auth failed: " + err.message,
          success: false,
        });
      } else {
        console.log("Auth middleware - Decoded token:", decoded);
        // Attach user id in a safe place for all HTTP methods
        req.userId = decoded.id;
        // Keep backward compatibility for existing POST handlers
        if (!req.body) req.body = {};
        if (!req.body.userId) req.body.userId = decoded.id;
        console.log("Auth middleware - Set userId:", req.body.userId);
        next();
      }
    });
  } catch (error) {
    console.log("Auth middleware - Catch error:", error);
    return res.status(401).send({
      message: "Auth failed",
      success: false,
    });
  }
};