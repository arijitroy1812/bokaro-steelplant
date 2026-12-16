const app = require('./app');
const config = require('./config');
const prisma = require('./db');
const missing = require('./jobs/missing');

const server = app.listen(config.port, () => {
  console.log(`Shailja Chiller API listening on :${config.port} (${config.env})`);
  missing.start();
});

const shutdown = async () => { server.close(); await prisma.$disconnect(); process.exit(0); };
process.on('SIGINT', shutdown);
process.on('SIGTERM', shutdown);
