import { config } from './config/index.js';
import { connectDatabase } from './config/database.js';
import { app } from './app.js';

async function startServer() {
  try {
    await connectDatabase(config.mongodbUri);
    const server = app.listen(config.port, () => {
      console.log(`Servidor escuchando en puerto ${config.port}`);
    });
    server.on('error', (error) => {
      console.error('Error del servidor HTTP:', error.message);
      process.exit(1);
    });
  } catch (error) {
    console.error('Error conectando a MongoDB:', error.message);
    process.exit(1);
  }
}

startServer();

export { startServer };