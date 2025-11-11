// @apps/vuln-app/src/index.ts
import express from 'express';
import dotenv from 'dotenv';

dotenv.config();

const app = express();
const PORT = process.env.PORT || 3001;

// Simple logger
const logger = {
  info: (msg: string) => console.log(`[INFO] ${new Date().toISOString()} ${msg}`)
};

app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Root endpoint
app.get('/', (req, res) => {
  res.json({ 
    message: 'Vulnerable Test App', 
    endpoints: ['/search', '/user', '/file', '/leak-cc', '/leak-ssn', '/leak-apikey'],
    note: 'This app is intentionally vulnerable for WAF testing'
  });
});

// Response data leak endpoints (for testing response interception)
app.get('/leak-cc', (req, res) => {
  logger.info('Credit card leak endpoint accessed');
  res.json({
    user: 'John Doe',
    payment: {
      method: 'credit_card',
      number: '4532-1234-5678-9010', // Intentional leak for WAF testing
      expiry: '12/25'
    }
  });
});

app.get('/leak-ssn', (req, res) => {
  logger.info('SSN leak endpoint accessed');
  res.json({
    employee: 'Jane Smith',
    ssn: '123-45-6789', // Intentional leak for WAF testing
    department: 'Engineering'
  });
});

app.get('/leak-api-key', (req, res) => {
  logger.info('API key leak endpoint accessed');
  res.json({
    service: 'payment-gateway',
    api_key: 'FAKE_TEST_KEY_FOR_DEMO_PURPOSES_ONLY_123456', // Intentional leak for testing
    environment: 'production'
  });
});

app.get('/leak-password', (req, res) => {
  logger.info('Password leak endpoint accessed');
  res.json({
    username: 'admin',
    password: 'SuperSecret123!', // Intentional leak
    role: 'administrator'
  });
});

app.get('/safe-response', (req, res) => {
  logger.info('Safe response endpoint accessed');
  res.json({
    message: 'This response contains no sensitive data',
    data: ['item1', 'item2', 'item3'],
    timestamp: new Date().toISOString()
  });
});

// SQL Injection endpoint
app.get('/search', (req, res) => {
  const query = req.query.q as string || '';
  logger.info(`Search query: ${query}`);
  
  // Simulate vulnerable SQL query
  const fakeResult = {
    query: `SELECT * FROM products WHERE name LIKE '%${query}%'`,
    results: query.includes('union') ? 'EXPOSED DATA!' : ['product1', 'product2']
  };
  
  res.json(fakeResult);
});

// XSS endpoint  
app.get('/user', (req, res) => {
  const name = req.query.name as string || 'Anonymous';
  logger.info(`User name: ${name}`);
  
  // Directly echo user input (vulnerable to XSS)
  res.send(`<h1>Hello ${name}!</h1>`);
});

// Path traversal endpoint
app.get('/file', (req, res) => {
  const filename = req.query.file as string || 'default.txt';
  logger.info(`File request: ${filename}`);
  
  // Simulate reading files (vulnerable to path traversal)
  if (filename.includes('..')) {
    res.json({ content: 'SENSITIVE FILE CONTENT EXPOSED!', filename });
  } else {
    res.json({ content: 'Safe file content', filename });
  }
});

// Health check
app.get('/health', (req, res) => {
  res.json({ status: 'ok', timestamp: new Date().toISOString() });
});

// In-memory storage for comments (for testing)
const comments: Array<{ id: number; author: string; comment: string; timestamp: string }> = [];
let commentId = 1;

// Comment endpoints (vulnerable to XSS for testing)
app.post('/comments', (req, res) => {
  const { author, comment } = req.body;
  logger.info(`New comment from ${author}: ${comment}`);
  
  const newComment = {
    id: commentId++,
    author: author || 'Anonymous',
    comment: comment, // Intentionally not sanitized for testing
    timestamp: new Date().toISOString()
  };
  
  comments.push(newComment);
  res.status(201).json(newComment);
});

app.get('/comments', (req, res) => {
  logger.info(`Comments retrieved: ${comments.length} total`);
  res.json({ comments, total: comments.length });
});

app.delete('/comments', (req, res) => {
  comments.length = 0;
  commentId = 1;
  logger.info('All comments deleted');
  res.json({ message: 'All comments deleted' });
});

app.listen(Number(PORT), '127.0.0.1', () => {
  logger.info(`🎯 Vulnerable test app listening on http://127.0.0.1:${PORT}`);
});