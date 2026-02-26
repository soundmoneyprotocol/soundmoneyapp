/**
 * Stub for rpc-websockets
 * This module is Node.js-only and not needed for mobile
 * We provide empty exports to prevent bundling errors
 */

class WebSocketClient {
  constructor() {
    console.warn('rpc-websockets stub: WebSocketClient is not available on mobile');
  }

  call() {
    return Promise.reject(new Error('rpc-websockets not available on mobile'));
  }

  notify() {
    return Promise.reject(new Error('rpc-websockets not available on mobile'));
  }

  subscribe() {
    return Promise.reject(new Error('rpc-websockets not available on mobile'));
  }

  unsubscribe() {
    return Promise.reject(new Error('rpc-websockets not available on mobile'));
  }

  connect() {
    return Promise.reject(new Error('rpc-websockets not available on mobile'));
  }

  disconnect() {
    return Promise.reject(new Error('rpc-websockets not available on mobile'));
  }
}

module.exports = WebSocketClient;
module.exports.default = WebSocketClient;
