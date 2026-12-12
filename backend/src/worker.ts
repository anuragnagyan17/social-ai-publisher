import dotenv from 'dotenv';
import { createPublishWorker } from './jobs/publishWorker';

dotenv.config();

const { worker, connection } = createPublishWorker();

const shutdown = async () => {
  await worker.close();
  await connection.quit();
  process.exit(0);
};

process.on('SIGTERM', shutdown);
process.on('SIGINT', shutdown);
