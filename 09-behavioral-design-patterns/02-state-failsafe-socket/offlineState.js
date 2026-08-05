import { createConnection } from 'node:net'

export class OfflineState {
  constructor(failsafeSocket) {
    this.failsafeSocket = failsafeSocket
    this._timer = null
  }

  send(data) {
    this.failsafeSocket.queue.push(data)
  }

  resetTimer() {
    if (this._timer) {
      clearTimeout(this._timer)
      this._timer = null
    }
  }

  activate() {
    const retry = () => {
      this.resetTimer()
      this._timer = setTimeout(() => {
        this.resetTimer()
        this.activate()
      }, 1000)
    }

    console.log(
      `Trying to connect (${this.failsafeSocket.queue.length} queued messages)`
    )
    this.failsafeSocket.socket = createConnection(
      this.failsafeSocket.options,
      () => {
        console.log('Connection established')
        this.failsafeSocket.socket.removeListener('error', retry)
        this.failsafeSocket.socket.on('error', retry)
        this.failsafeSocket.changeState('online')
      }
    )
    this.failsafeSocket.socket.once('error', retry)
  }
}
