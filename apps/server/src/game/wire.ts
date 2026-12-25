import { Injectable } from '@nestjs/common';
import type { Server } from 'socket.io';

/** Sends things to people, on whichever server their connection is. */
@Injectable()
export class Wire {
  io: Server | null = null;
  send(userId: string, event: string, data: unknown) { this.io?.to(`user:${userId}`).emit(event, data); }
  async online(userId: string): Promise<boolean> { return !!this.io && (await this.io.in(`user:${userId}`).fetchSockets()).length > 0; }
}
