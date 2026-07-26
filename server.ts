import express from 'express';
import path from 'path';
import { fileURLToPath } from 'url';
import { createServer as createViteServer } from 'vite';
import 'dotenv/config';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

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

async function startServer() {
  const app = express();
  const PORT = 3000;

  app.use(express.json({ limit: '50mb' }));

  // API Routes
  app.get('/api/health', (req, res) => {
    res.json({ status: 'ok', serverTime: new Date().toISOString() });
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
    // Return the base64 data url directly as asset URL
    return res.json({ success: true, url: fileData, fileName: fileName || 'uploaded_image' });
  });

  // Vite Middleware in Development vs Static Serve in Production
  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), 'dist');
    app.use(express.static(distPath));
    app.get('*', (req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  const HOST = process.env.HOST || 'localhost';
  app.listen(PORT, HOST, () => {
    console.log(`🚀 Unified Frontend & Backend Server running at http://${HOST}:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
});
