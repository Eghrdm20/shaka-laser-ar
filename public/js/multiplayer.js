/* WebSocket multiplayer client for private rooms (FFA max 4, Teams max 6) */
(function () {
  let ws = null;
  let listeners = {};
  let room = null;
  let playerId = null;

  function on(event, fn) {
    if (!listeners[event]) listeners[event] = [];
    listeners[event].push(fn);
  }

  function emit(event, data) {
    (listeners[event] || []).forEach((fn) => fn(data));
  }

  function connect() {
    return new Promise((resolve, reject) => {
      if (ws && ws.readyState === WebSocket.OPEN) {
        resolve(ws);
        return;
      }
      const proto = location.protocol === 'https:' ? 'wss:' : 'ws:';
      ws = new WebSocket(`${proto}//${location.host}/ws`);

      ws.onopen = () => {
        emit('connected', true);
        resolve(ws);
      };

      ws.onerror = (err) => {
        emit('error', { message: 'تعذر الاتصال بخادم اللعب الجماعي.' });
        reject(err);
      };

      ws.onclose = () => {
        emit('connected', false);
      };

      ws.onmessage = (event) => {
        let msg;
        try {
          msg = JSON.parse(event.data);
        } catch {
          return;
        }
        if (msg.room) room = msg.room;
        if (msg.playerId) playerId = msg.playerId;

        emit(msg.type, msg);
      };
    });
  }

  function send(payload) {
    if (ws && ws.readyState === WebSocket.OPEN) {
      ws.send(JSON.stringify(payload));
    }
  }

  async function createRoom({ mode, durationSec }) {
    await connect();
    const lo = SHAKA_STORE.getCurrentLoadout();
    send({
      type: 'create_room',
      mode,
      durationSec,
      name: SHAKA_STORE.state.playerName,
      tagCard: lo.tagCard.id,
      beamColor: lo.beam.color
    });
  }

  async function joinRoom(code) {
    await connect();
    const lo = SHAKA_STORE.getCurrentLoadout();
    send({
      type: 'join_room',
      code: String(code || '').trim().toUpperCase(),
      name: SHAKA_STORE.state.playerName,
      tagCard: lo.tagCard.id,
      beamColor: lo.beam.color
    });
  }

  function switchTeam() { send({ type: 'switch_team' }); }
  function addBot() { send({ type: 'add_bot' }); }
  function removeBots() { send({ type: 'remove_bots' }); }
  function startMatch() { send({ type: 'start_match' }); }
  function returnLobby() { send({ type: 'return_lobby' }); }
  function leaveRoom() {
    send({ type: 'leave_room' });
    room = null;
    playerId = null;
  }

  function sendOrientation(yaw, pitch) {
    send({ type: 'orientation', yaw, pitch });
  }

  function sendTagHit(targetId, damage, isCrit) {
    send({ type: 'tag_hit', targetId, damage, isCrit });
  }

  window.SHAKA_MP = {
    on,
    createRoom,
    joinRoom,
    switchTeam,
    addBot,
    removeBots,
    startMatch,
    returnLobby,
    leaveRoom,
    sendOrientation,
    sendTagHit,
    getRoom: () => room,
    getPlayerId: () => playerId
  };
})();
