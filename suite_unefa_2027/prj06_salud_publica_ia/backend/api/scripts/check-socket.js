const { io } = require('../../web/node_modules/socket.io-client');

const socket = io('http://127.0.0.1:3001/radar', { transports: ['websocket'] });
let finished = false;

function finish(code) {
  if (finished) return;
  finished = true;
  socket.close();
  setTimeout(() => process.exit(code), 200);
}

socket.on('connect', async () => {
  console.log('socket conectado', socket.id);
  const text = 'tos y congestion nasal';
  for (let index = 1; index <= 5; index++) {
    const response = await fetch('http://127.0.0.1:3001/api/v1/reports', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({
        symptomCategory: 'respiratorio',
        text,
        coordinates: [-69.5668, 11.4621],
        parish: 'Municipio Colina',
      }),
    });
    const body = await response.json();
    console.log('reporte', index, response.status, 'cluster=', body.clusterCount, 'alert=', Boolean(body.alert));
  }
});

socket.on('epidemiological-alert', alert => {
  console.log('ALERTA RECIBIDA', JSON.stringify(alert));
  finish(0);
});

socket.on('connect_error', error => {
  console.error('connect_error', error.message);
  finish(1);
});

setTimeout(() => {
  console.error('timeout esperando alerta');
  finish(2);
}, 20000);
