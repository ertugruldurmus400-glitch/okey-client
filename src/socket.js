import { io } from 'socket.io-client';

const socket = io('https://okey-server-production-48512f3c.up.railway.app', {
  autoConnect: false,
});

export default socket;
