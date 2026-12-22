import { readFileSync } from 'node:fs';
import { createServer } from 'node:http';

const checklist = readFileSync(new URL('./checklist.json', import.meta.url));

createServer((request, response) => {
  if (request.method === 'GET' && request.url === '/checklist') {
    response.writeHead(200, { 'content-type': 'application/json' });
    response.end(checklist);
    return;
  }
  response.writeHead(404).end();
}).listen(8080, '0.0.0.0');
