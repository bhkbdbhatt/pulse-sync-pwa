import express from 'express';
import { createServer } from 'http';
import { WebSocketServer, WebSocket } from 'ws';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
const server = createServer(app);
const wss = new WebSocketServer({ server, maxPayload: 65536 });

const PORT = process.env.PORT || 3000;

app.use(express.static(__dirname));

// Room management
const rooms = new Map(); // roomId -> Set<WebSocket>

wss.on('connection', (ws) => {
  let currentRoom = null;

  ws.on('message', (message) => {
    try {
      const data = JSON.parse(message.toString());
      
      if (data.type === 'join-room') {
        if (currentRoom || typeof data.roomId !== 'string' || !/^[\w-]{1,64}$/.test(data.roomId)) {
          return ws.close(1008, 'Invalid room');
        }
        if (rooms.get(data.roomId)?.size >= 2) return ws.close(1008, 'Room full');
        currentRoom = data.roomId;
        if (!rooms.has(currentRoom)) {
          rooms.set(currentRoom, new Set());
        }
        rooms.get(currentRoom).add(ws);
        ws.send(JSON.stringify({ type: 'joined', roomId: currentRoom, count: rooms.get(currentRoom).size }));
        broadcastToRoom(currentRoom, { type: 'peer-update', count: rooms.get(currentRoom).size }, ws);
      } else if (data.type === 'signal' && currentRoom && rooms.get(currentRoom).size === 2) {
        const { type, sdp } = data.description;
        if (['offer', 'answer'].includes(type) && typeof sdp === 'string'
            && typeof data.tag === 'string' && data.tag.length === 44) {
          broadcastToRoom(currentRoom, { type: 'signal', description: { type, sdp }, tag: data.tag }, ws);
        }
      }
    } catch {
      ws.close(1008, 'Invalid message');
    }
  });
  ws.on('error', () => ws.terminate());

  ws.on('close', () => {
    if (currentRoom && rooms.has(currentRoom)) {
      rooms.get(currentRoom).delete(ws);
      const count = rooms.get(currentRoom).size;
      if (count === 0) {
        rooms.delete(currentRoom);
      } else {
        broadcastToRoom(currentRoom, { type: 'peer-update', count });
      }
    }
  });
});

function broadcastToRoom(roomId, data, sender = null) {
  const room = rooms.get(roomId);
  if (!room) return;
  const payload = JSON.stringify(data);
  for (const client of room) {
    if (client !== sender && client.readyState === WebSocket.OPEN) {
      client.send(payload);
    }
  }
}

server.listen(PORT, process.env.HOST || '0.0.0.0', () => {
  console.log(`Pulse Sync server running on http://localhost:${server.address().port}`);
});
