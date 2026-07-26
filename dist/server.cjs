var __create = Object.create;
var __defProp = Object.defineProperty;
var __getOwnPropDesc = Object.getOwnPropertyDescriptor;
var __getOwnPropNames = Object.getOwnPropertyNames;
var __getProtoOf = Object.getPrototypeOf;
var __hasOwnProp = Object.prototype.hasOwnProperty;
var __copyProps = (to, from, except, desc) => {
  if (from && typeof from === "object" || typeof from === "function") {
    for (let key of __getOwnPropNames(from))
      if (!__hasOwnProp.call(to, key) && key !== except)
        __defProp(to, key, { get: () => from[key], enumerable: !(desc = __getOwnPropDesc(from, key)) || desc.enumerable });
  }
  return to;
};
var __toESM = (mod, isNodeMode, target) => (target = mod != null ? __create(__getProtoOf(mod)) : {}, __copyProps(
  // If the importer is in node compatibility mode or this is not an ESM
  // file that has been converted to a CommonJS file using a Babel-
  // compatible transform (i.e. "__esModule" has not been set), then set
  // "default" to the CommonJS "module.exports" for node compatibility.
  isNodeMode || !mod || !mod.__esModule ? __defProp(target, "default", { value: mod, enumerable: true }) : target,
  mod
));

// server.ts
var import_express = __toESM(require("express"), 1);
var import_path = __toESM(require("path"), 1);
var import_fs = __toESM(require("fs"), 1);
var import_url = require("url");
var import_vite = require("vite");
var import_config = require("dotenv/config");
var import_meta = {};
var __filename = (0, import_url.fileURLToPath)(import_meta.url);
var __dirname = import_path.default.dirname(__filename);
var contactMessages = [];
var serverPortfolioData = null;
var adminCredentials = {
  username: process.env.ADMIN_USERNAME || "admin_portfolio",
  password: process.env.ADMIN_PASSWORD || "Portfolio@2026!Secure"
};
async function startServer() {
  const app = (0, import_express.default)();
  const PORT = Number(process.env.PORT) || 3e3;
  app.use(import_express.default.json({ limit: "50mb" }));
  app.get("/api/health", (req, res) => {
    res.json({ status: "ok", serverTime: (/* @__PURE__ */ new Date()).toISOString() });
  });
  app.post("/api/admin/login", (req, res) => {
    try {
      const { username, password } = req.body;
      const userTrim = String(username || "").trim();
      const passTrim = String(password || "").trim();
      if (userTrim === adminCredentials.username && passTrim === adminCredentials.password) {
        return res.json({
          success: true,
          message: "Admin login verified on backend successfully.",
          username: adminCredentials.username
        });
      }
      return res.status(401).json({
        success: false,
        error: "Invalid admin username or password."
      });
    } catch (err) {
      return res.status(500).json({
        success: false,
        error: err?.message || "Login verification failed on backend."
      });
    }
  });
  app.post("/api/admin/credentials", (req, res) => {
    try {
      const { currentUsername, currentPassword, newUsername, newPassword } = req.body;
      const curUserTrim = String(currentUsername || "").trim();
      const curPassTrim = String(currentPassword || "").trim();
      const newUserTrim = String(newUsername || "").trim();
      const newPassTrim = String(newPassword || "").trim();
      if (curUserTrim !== adminCredentials.username || curPassTrim !== adminCredentials.password) {
        return res.status(401).json({
          success: false,
          error: "Current admin credentials are invalid. Cannot update."
        });
      }
      if (!newUserTrim || !newPassTrim) {
        return res.status(400).json({
          success: false,
          error: "New username and password cannot be empty."
        });
      }
      adminCredentials = {
        username: newUserTrim,
        password: newPassTrim
      };
      return res.json({
        success: true,
        message: "Admin credentials updated on backend successfully.",
        username: adminCredentials.username
      });
    } catch (err) {
      return res.status(500).json({
        success: false,
        error: err?.message || "Failed to update admin credentials on backend."
      });
    }
  });
  app.get("/api/portfolio", (req, res) => {
    res.json({ success: true, data: serverPortfolioData });
  });
  app.post("/api/portfolio", (req, res) => {
    try {
      serverPortfolioData = req.body;
      res.json({ success: true, message: "Portfolio data synchronized on backend server successfully." });
    } catch (err) {
      res.status(400).json({ success: false, error: err?.message || "Failed to sync data" });
    }
  });
  app.post("/api/contact", (req, res) => {
    const { name, email, subject, message } = req.body;
    if (!name || !email || !message) {
      return res.status(400).json({
        success: false,
        error: "Please provide all required fields: Name, Email, and Message."
      });
    }
    const newMessage = {
      id: "msg-" + Date.now(),
      name: String(name).trim(),
      email: String(email).trim(),
      subject: String(subject || "Portfolio Inquiry").trim(),
      message: String(message).trim(),
      timestamp: (/* @__PURE__ */ new Date()).toISOString()
    };
    contactMessages.unshift(newMessage);
    console.log("\u{1F4E9} New Portfolio Contact Message Received:", newMessage);
    return res.json({
      success: true,
      message: "Thank you! Your message has been sent directly to Sanaullah.",
      receivedMessage: newMessage
    });
  });
  app.get("/api/contact/messages", (req, res) => {
    res.json({ success: true, count: contactMessages.length, messages: contactMessages });
  });
  app.post("/api/upload", (req, res) => {
    const { fileData, fileName } = req.body;
    if (!fileData) {
      return res.status(400).json({ success: false, error: "No file data received." });
    }
    return res.json({ success: true, url: fileData, fileName: fileName || "uploaded_image" });
  });
  const distPath = import_path.default.join(process.cwd(), "dist");
  const distIndexHtml = import_path.default.join(distPath, "index.html");
  if (import_fs.default.existsSync(distPath) && import_fs.default.existsSync(distIndexHtml)) {
    console.log(`\u{1F4E6} Serving built frontend from ${distPath}`);
    app.use(import_express.default.static(distPath));
    app.get("*", (req, res) => {
      res.sendFile(distIndexHtml);
    });
  } else {
    console.log(`\u26A1 dist/ not found at ${distPath}, falling back to Vite dev middleware`);
    const vite = await (0, import_vite.createServer)({
      server: { middlewareMode: true },
      appType: "spa"
    });
    app.use(vite.middlewares);
  }
  const HOST = process.env.HOST || "0.0.0.0";
  const DISPLAY_HOST = HOST === "0.0.0.0" ? "localhost" : HOST;
  app.listen(PORT, HOST, () => {
    console.log(`\u{1F680} Unified Frontend & Backend Server running at http://${DISPLAY_HOST}:${PORT}`);
    if (HOST === "0.0.0.0") {
      console.log(`   (listening on all interfaces; also reachable via machine IP on port ${PORT})`);
    }
  });
}
startServer().catch((err) => {
  console.error("Failed to start server:", err);
});
//# sourceMappingURL=server.cjs.map
