import { createServer } from 'node:net';

export async function requireFreePorts(...ports) {
  for (const port of ports) {
    await new Promise((resolve, reject) => {
      const server = createServer();
      server.once('error', () => reject(new Error('Port ' + port + ' is unavailable')));
      server.listen(port, '127.0.0.1', () => server.close(resolve));
    });
  }
}
