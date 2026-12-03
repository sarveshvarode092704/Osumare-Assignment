const { createApp } = require('./app');

const PORT = Number.parseInt(process.env.PORT || '3000', 10);
const app = createApp({ seed: true });

const server = app.listen(PORT, () => {
  console.log(`Task API listening on http://localhost:${PORT}`);
});

function shutdown(signal) {
  console.log(`Received ${signal}, shutting down server...`);
  server.close(() => {
    process.exit(0);
  });
}

process.on('SIGINT', () => shutdown('SIGINT'));
process.on('SIGTERM', () => shutdown('SIGTERM'));
