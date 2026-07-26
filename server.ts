import express from 'express';
import path from 'path';
import fs from 'fs';
import { createServer as createViteServer } from 'vite';
import 'dotenv/config';

// In-memory server store for contact messages & persistent portfolio state sync
let contactMessages: Array<{
  id: string;
  name: string;
  email: string;
  subject: string;
  message: string;
  timestamp: string;
}> = [];

let serverPortfolioData: any = null;

// Admin credentials (backend source of truth; initialized from env with defaults)
let adminCredentials = {
  username: process.env.ADMIN_USERNAME || 'admin_portfolio',
  password: process.env.ADMIN_PASSWORD || 'Portfolio@2026!Secure',
};

async function startServer() {
  const app = express();
  const PORT = Number(process.env.PORT) || 3000;

  app.use(express.json({ limit: '50mb' }));

  // API Routes
  app.get('/api/health', (req, res) => {
    res.json({ status: 'ok', serverTime: new Date().toISOString() });
  });

  // Admin Login Verification against backend credential store
  app.post('/api/admin/login', (req, res) => {
    try {
      const { username, password } = req.body;
      const userTrim = String(username || '').trim();
      const passTrim = String(password || '').trim();

      if (userTrim === adminCredentials.username && passTrim === adminCredentials.password) {
        return res.json({
          success: true,
          message: 'Admin login verified on backend successfully.',
          username: adminCredentials.username,
        });
      }

      return res.status(401).json({
        success: false,
        error: 'Invalid admin username or password.',
      });
    } catch (err: any) {
      return res.status(500).json({
        success: false,
        error: err?.message || 'Login verification failed on backend.',
      });
    }
  });

  // Admin Credentials Update (requires current credentials for security)
  app.post('/api/admin/credentials', (req, res) => {
    try {
      const { currentUsername, currentPassword, newUsername, newPassword } = req.body;

      const curUserTrim = String(currentUsername || '').trim();
      const curPassTrim = String(currentPassword || '').trim();
      const newUserTrim = String(newUsername || '').trim();
      const newPassTrim = String(newPassword || '').trim();

      if (curUserTrim !== adminCredentials.username || curPassTrim !== adminCredentials.password) {
        return res.status(401).json({
          success: false,
          error: 'Current admin credentials are invalid. Cannot update.',
        });
      }

      if (!newUserTrim || !newPassTrim) {
        return res.status(400).json({
          success: false,
          error: 'New username and password cannot be empty.',
        });
      }

      adminCredentials = {
        username: newUserTrim,
        password: newPassTrim,
      };

      return res.json({
        success: true,
        message: 'Admin credentials updated on backend successfully.',
        username: adminCredentials.username,
      });
    } catch (err: any) {
      return res.status(500).json({
        success: false,
        error: err?.message || 'Failed to update admin credentials on backend.',
      });
    }
  });

  // Get Server Portfolio Data
  app.get('/api/portfolio', (req, res) => {
    res.json({ success: true, data: serverPortfolioData });
  });

  // Sync / Save Server Portfolio Data
  app.post('/api/portfolio', (req, res) => {
    try {
      serverPortfolioData = req.body;
      res.json({ success: true, message: 'Portfolio data synchronized on backend server successfully.' });
    } catch (err: any) {
      res.status(400).json({ success: false, error: err?.message || 'Failed to sync data' });
    }
  });

  // Contact Form Submission API
  app.post('/api/contact', (req, res) => {
    const { name, email, subject, message } = req.body;

    if (!name || !email || !message) {
      return res.status(400).json({
        success: false,
        error: 'Please provide all required fields: Name, Email, and Message.',
      });
    }

    const newMessage = {
      id: 'msg-' + Date.now(),
      name: String(name).trim(),
      email: String(email).trim(),
      subject: String(subject || 'Portfolio Inquiry').trim(),
      message: String(message).trim(),
      timestamp: new Date().toISOString(),
    };

    contactMessages.unshift(newMessage);
    console.log('📩 New Portfolio Contact Message Received:', newMessage);

    return res.json({
      success: true,
      message: 'Thank you! Your message has been sent directly to Sanaullah.',
      receivedMessage: newMessage,
    });
  });

  // Fetch received messages (for admin monitoring)
  app.get('/api/contact/messages', (req, res) => {
    res.json({ success: true, count: contactMessages.length, messages: contactMessages });
  });

  // Image upload base64 proxy
  app.post('/api/upload', (req, res) => {
    const { fileData, fileName } = req.body;
    if (!fileData) {
      return res.status(400).json({ success: false, error: 'No file data received.' });
    }
    return res.json({ success: true, url: fileData, fileName: fileName || 'uploaded_image' });
  });

  // Frontend serving: use built dist if it exists, otherwise fall back to Vite middleware.
  // This is robust regardless of NODE_ENV or start command (dev vs start vs preview).
  const distPath = path.join(process.cwd(), 'dist');
  const distIndexHtml = path.join(distPath, 'index.html');
  if (fs.existsSync(distPath) && fs.existsSync(distIndexHtml)) {
    console.log(`📦 Serving built frontend from ${distPath}`);
    app.use(express.static(distPath));
    app.get('*', (req, res) => {
      res.sendFile(distIndexHtml);
    });
  } else {
    console.log(`⚡ dist/ not found at ${distPath}, falling back to Vite dev middleware`);
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  }

  // Bind to all network interfaces so Render (and other PaaS) port-detection works.
  const HOST = process.env.HOST || '0.0.0.0';
  const DISPLAY_HOST = HOST === '0.0.0.0' ? 'localhost' : HOST;
  app.listen(PORT, HOST, () => {
    console.log(`🚀 Unified Frontend & Backend Server running at http://${DISPLAY_HOST}:${PORT}`);
    if (HOST === '0.0.0.0') {
      console.log(`   (listening on all interfaces; also reachable via machine IP on port ${PORT})`);
    }
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
});
