import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { handlePhotoStorage, PHOTO_KEY_PREFIX } from './photoStorage.js';

const directory = fileURLToPath(new URL('../../.rokaba-photos.local/', import.meta.url));
const storage = {
  async read(id) {
    try {
      return await readFile(join(directory, id), 'utf8');
    } catch (error) {
      if (error.code === 'ENOENT') return null;
      throw error;
    }
  },
  async write(id, image) {
    await mkdir(directory, { recursive: true });
    await writeFile(join(directory, id), image, { flag: 'wx' });
  },
};

export function localPhotoSync() {
  return {
    name: 'local-photo-sync',
    configureServer(server) {
      server.middlewares.use('/api/sync', (req, res, next) => {
        const params = new URL(req.url, 'http://localhost').searchParams;
        if (!params.has('photo')) {
          if (!params.get('key')?.startsWith(PHOTO_KEY_PREFIX)) return next();
          res.statusCode = 404;
          return res.end();
        }
        res.setHeader('Access-Control-Allow-Origin', '*');
        res.setHeader('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
        res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization');
        if (req.method === 'OPTIONS') {
          res.statusCode = 204;
          return res.end();
        }
        const authorization = req.headers.authorization || '';
        return handlePhotoStorage(req, res, {
          photo: params.get('photo'),
          authorized: authorization.startsWith('Bearer ') && authorization.length >= 10,
          storage,
        });
      });
    },
  };
}
