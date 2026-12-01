import { BadRequestException, ConflictException, Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { NotificationsService } from './notifications.service';

export interface FriendsOverview {
  friends: Array<{ id: string; username: string; since: Date }>;
  incoming: Array<{ id: string; username: string; createdAt: Date }>;
  outgoing: Array<{ id: string; username: string; createdAt: Date }>;
}

@Injectable()
export class FriendsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly notifications: NotificationsService,
  ) {}

  async overview(userId: string): Promise<FriendsOverview> {
    const rows = await this.prisma.friendship.findMany({
      where: { OR: [{ requesterId: userId }, { addresseeId: userId }] },
      include: { requester: { select: { username: true } }, addressee: { select: { username: true } } },
      orderBy: { createdAt: 'desc' },
      take: 500,
    });
    const out: FriendsOverview = { friends: [], incoming: [], outgoing: [] };
    for (const r of rows) {
      const mine = r.requesterId === userId;
      const username = mine ? r.addressee.username : r.requester.username;
      if (r.status === 'accepted') out.friends.push({ id: r.id, username, since: r.createdAt });
      else if (mine) out.outgoing.push({ id: r.id, username, createdAt: r.createdAt });
      else out.incoming.push({ id: r.id, username, createdAt: r.createdAt });
    }
    return out;
  }

  async request(userId: string, username: string): Promise<{ id: string; status: 'pending' | 'accepted' }> {
    const target = await this.prisma.user.findFirst({
      where: { username: { equals: username, mode: 'insensitive' }, disabledAt: null },
      select: { id: true, username: true },
    });
    if (!target) throw new NotFoundException('User not found');
    if (target.id === userId) throw new BadRequestException('You cannot add yourself');

    const existing = await this.prisma.friendship.findFirst({
      where: { OR: [{ requesterId: userId, addresseeId: target.id }, { requesterId: target.id, addresseeId: userId }] },
    });
    if (existing) {
      if (existing.status === 'accepted') throw new ConflictException('Already friends');
      // They already asked us: sending a request back accepts theirs.
      if (existing.requesterId === target.id) return this.accept(userId, existing.id);
      throw new ConflictException('Request already sent');
    }
    const row = await this.prisma.friendship.create({ data: { requesterId: userId, addresseeId: target.id } });
    const me = await this.prisma.user.findUnique({ where: { id: userId }, select: { username: true } });
    await this.notifications.notify(target.id, 'friend_request', 'New friend request', `${me?.username ?? 'Someone'} wants to be your friend.`);
    return { id: row.id, status: 'pending' };
  }

  async accept(userId: string, id: string): Promise<{ id: string; status: 'accepted' }> {
    const { count } = await this.prisma.friendship.updateMany({ where: { id, addresseeId: userId, status: 'pending' }, data: { status: 'accepted' } });
    if (count === 0) throw new NotFoundException('Request not found');
    const row = await this.prisma.friendship.findUnique({ where: { id }, include: { addressee: { select: { username: true } } } });
    if (row) await this.notifications.notify(row.requesterId, 'friend_accept', 'Friend request accepted', `${row.addressee.username} is now your friend.`);
    return { id, status: 'accepted' };
  }

  /** Decline, cancel or unfriend: any party may delete the row. */
  async remove(userId: string, id: string): Promise<void> {
    const { count } = await this.prisma.friendship.deleteMany({ where: { id, OR: [{ requesterId: userId }, { addresseeId: userId }] } });
    if (count === 0) throw new NotFoundException('Friendship not found');
  }
}
