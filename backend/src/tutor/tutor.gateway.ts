
import {
  WebSocketGateway,
  SubscribeMessage,
  MessageBody,
  ConnectedSocket,
  WebSocketServer,
} from '@nestjs/websockets';
import { Server, Socket } from 'socket.io';
import { TutorService } from './tutor.service';

@WebSocketGateway({ cors: true })
export class TutorGateway {
  @WebSocketServer()
  server: Server;

  constructor(private tutorService: TutorService) {}

  @SubscribeMessage('joinSession')
  handleJoinRoom(
    @MessageBody() data: { sessionId: string },
    @ConnectedSocket() client: Socket,
  ) {
    client.join(data.sessionId);
    return { event: 'joined', data: { sessionId: data.sessionId } };
  }

  @SubscribeMessage('leaveSession')
  handleLeaveRoom(
    @MessageBody() data: { sessionId: string },
    @ConnectedSocket() client: Socket,
  ) {
    client.leave(data.sessionId);
  }

  @SubscribeMessage('sendMessage')
  async handleMessage(
    @MessageBody() data: { userId: string; sessionId: string; content: string },
    @ConnectedSocket() client: Socket,
  ) {
    const response = await this.tutorService.processUserMessage(
      data.userId,
      data.sessionId,
      data.content,
    );
    this.server.to(data.sessionId).emit('tutorResponse', response);
  }

  @SubscribeMessage('peerMessage')
  handlePeerMessage(
    @MessageBody() data: { userId: string; username: string; sessionId: string; content: string },
    @ConnectedSocket() client: Socket,
  ) {
    // Broadcast to others in the room
    client.to(data.sessionId).emit('peerResponse', {
        sender: data.username,
        text: data.content,
        timestamp: Date.now()
    });
  }

  @SubscribeMessage('broadcastState')
  handleBroadcast(
    @MessageBody() data: { sessionId: string; canvasState: any },
    @ConnectedSocket() client: Socket,
  ) {
    // Broadcast to everyone in the room EXCEPT the sender
    client.to(data.sessionId).emit('visualUpdate', { 
        canvasState: data.canvasState,
        sessionId: data.sessionId 
    });
  }
}
