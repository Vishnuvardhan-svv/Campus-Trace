// Vercel serverless entry point. The backend handler connects to MongoDB
// once per warm instance and forwards the request to the Express application.
module.exports = require('../backend/server');
