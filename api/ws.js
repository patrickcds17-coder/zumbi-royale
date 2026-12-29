const server = require('http').createServer((q, r) => { r.writeHead(426); r.end('WebSocket'); });
require('../rooms')(server);
module.exports = server;
