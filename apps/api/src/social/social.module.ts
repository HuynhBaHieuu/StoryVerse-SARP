import {
  BadRequestException,
  Controller,
  Delete,
  ForbiddenException,
  Get,
  HttpCode,
  Injectable,
  Module,
  NotFoundException,
  Param,
  ParseUUIDPipe,
  Post,
  Query,
  UseGuards,
} from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import type { Prisma } from '@prisma/client';
import type { Paginated, ReviewAuthor, UserRelationDto } from '@storyverse/shared';
import { Type } from 'class-transformer';
import { IsInt, IsOptional, Max, Min } from 'class-validator';
import { AuthUser, CurrentUser, JwtAuthGuard, OptionalJwtAuthGuard } from '../common/auth';
import { PrismaService } from '../prisma/prisma.service';

class PageQuery {
  @IsOptional() @Type(() => Number) @IsInt() @Min(1) page = 1;
  @IsOptional() @Type(() => Number) @IsInt() @Min(1) @Max(100) pageSize = 20;
}

const authorSelect = { id: true, displayName: true, avatarUrl: true } as const;

/** Where-clause on User: nobody who blocked `viewerId` or was blocked by them. */
export const notBlockedWith = (viewerId: string): Prisma.UserWhereInput => ({
  blocking: { none: { blockedId: viewerId } },
  blockedBy: { none: { blockerId: viewerId } },
});

@Injectable()
export class SocialService {
  constructor(private readonly prisma: PrismaService) {}

  async relation(viewer: AuthUser | null, id: string): Promise<UserRelationDto> {
    const user = await this.prisma.user.findUnique({
      where: { id },
      select: { _count: { select: { followers: true, following: true } } },
    });
    if (!user) throw new NotFoundException('User not found');
    const me = viewer?.id;
    const [isFollowing, isFollowedBy, isBlocked, hasBlockedMe] =
      me && me !== id
        ? await Promise.all([
            this.prisma.follow.count({ where: { followerId: me, followingId: id } }),
            this.prisma.follow.count({ where: { followerId: id, followingId: me } }),
            this.prisma.block.count({ where: { blockerId: me, blockedId: id } }),
            this.prisma.block.count({ where: { blockerId: id, blockedId: me } }),
          ])
        : [0, 0, 0, 0];
    return {
      userId: id,
      followers: user._count.followers,
      following: user._count.following,
      isFollowing: !!isFollowing,
      isFollowedBy: !!isFollowedBy,
      isBlocked: !!isBlocked,
      hasBlockedMe: !!hasBlockedMe,
    };
  }

  async follow(me: AuthUser, id: string) {
    await this.assertOther(me, id);
    const blocked = await this.prisma.block.count({
      where: {
        OR: [
          { blockerId: me.id, blockedId: id },
          { blockerId: id, blockedId: me.id },
        ],
      },
    });
    if (blocked)
      throw new ForbiddenException('Cannot follow a user you blocked or who blocked you');
    await this.prisma.follow.createMany({
      data: [{ followerId: me.id, followingId: id }],
      skipDuplicates: true,
    });
    return this.relation(me, id);
  }

  async unfollow(me: AuthUser, id: string) {
    await this.prisma.follow.deleteMany({ where: { followerId: me.id, followingId: id } });
    return this.relation(me, id);
  }

  async block(me: AuthUser, id: string) {
    await this.assertOther(me, id);
    await this.prisma.$transaction([
      this.prisma.block.createMany({
        data: [{ blockerId: me.id, blockedId: id }],
        skipDuplicates: true,
      }),
      this.prisma.follow.deleteMany({
        where: {
          OR: [
            { followerId: me.id, followingId: id },
            { followerId: id, followingId: me.id },
          ],
        },
      }),
    ]);
    return this.relation(me, id);
  }

  async unblock(me: AuthUser, id: string) {
    await this.prisma.block.deleteMany({ where: { blockerId: me.id, blockedId: id } });
    return this.relation(me, id);
  }

  /** `followers` of a user, or who they are `following`. */
  async people(
    id: string,
    dir: 'followers' | 'following',
    { page, pageSize }: PageQuery,
  ): Promise<Paginated<ReviewAuthor>> {
    const where = dir === 'followers' ? { followingId: id } : { followerId: id };
    const [total, rows] = await Promise.all([
      this.prisma.follow.count({ where }),
      this.prisma.follow.findMany({
        where,
        orderBy: { createdAt: 'desc' },
        skip: (page - 1) * pageSize,
        take: pageSize,
        select: { follower: { select: authorSelect }, following: { select: authorSelect } },
      }),
    ]);
    return {
      items: rows.map((r) => (dir === 'followers' ? r.follower : r.following)),
      meta: { page, pageSize, total, totalPages: Math.ceil(total / pageSize) },
    };
  }

  async blocks(me: AuthUser, { page, pageSize }: PageQuery): Promise<Paginated<ReviewAuthor>> {
    const where = { blockerId: me.id };
    const [total, rows] = await Promise.all([
      this.prisma.block.count({ where }),
      this.prisma.block.findMany({
        where,
        orderBy: { createdAt: 'desc' },
        skip: (page - 1) * pageSize,
        take: pageSize,
        select: { blocked: { select: authorSelect } },
      }),
    ]);
    return {
      items: rows.map((r) => r.blocked),
      meta: { page, pageSize, total, totalPages: Math.ceil(total / pageSize) },
    };
  }

  private async assertOther(me: AuthUser, id: string) {
    if (me.id === id) throw new BadRequestException('Cannot target yourself');
    const exists = await this.prisma.user.count({ where: { id } });
    if (!exists) throw new NotFoundException('User not found');
  }
}

@ApiTags('social')
@Controller('users')
export class SocialController {
  constructor(private readonly social: SocialService) {}

  /** Users the caller has blocked. */
  @Get('me/blocks')
  @ApiBearerAuth()
  @UseGuards(JwtAuthGuard)
  blocks(@CurrentUser() user: AuthUser, @Query() q: PageQuery) {
    return this.social.blocks(user, q);
  }

  /** Follower/following counts, plus the caller's relation to this user when signed in. */
  @Get(':id/relation')
  @UseGuards(OptionalJwtAuthGuard)
  relation(@Param('id', ParseUUIDPipe) id: string, @CurrentUser() user: AuthUser | null) {
    return this.social.relation(user, id);
  }

  @Get(':id/followers')
  followers(@Param('id', ParseUUIDPipe) id: string, @Query() q: PageQuery) {
    return this.social.people(id, 'followers', q);
  }

  @Get(':id/following')
  following(@Param('id', ParseUUIDPipe) id: string, @Query() q: PageQuery) {
    return this.social.people(id, 'following', q);
  }

  @Post(':id/follow')
  @HttpCode(200)
  @ApiBearerAuth()
  @UseGuards(JwtAuthGuard)
  follow(@Param('id', ParseUUIDPipe) id: string, @CurrentUser() user: AuthUser) {
    return this.social.follow(user, id);
  }

  @Delete(':id/follow')
  @ApiBearerAuth()
  @UseGuards(JwtAuthGuard)
  unfollow(@Param('id', ParseUUIDPipe) id: string, @CurrentUser() user: AuthUser) {
    return this.social.unfollow(user, id);
  }

  @Post(':id/block')
  @HttpCode(200)
  @ApiBearerAuth()
  @UseGuards(JwtAuthGuard)
  block(@Param('id', ParseUUIDPipe) id: string, @CurrentUser() user: AuthUser) {
    return this.social.block(user, id);
  }

  @Delete(':id/block')
  @ApiBearerAuth()
  @UseGuards(JwtAuthGuard)
  unblock(@Param('id', ParseUUIDPipe) id: string, @CurrentUser() user: AuthUser) {
    return this.social.unblock(user, id);
  }
}

@Module({ controllers: [SocialController], providers: [SocialService] })
export class SocialModule {}
