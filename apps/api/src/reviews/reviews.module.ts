import {
  BadRequestException,
  Body,
  Controller,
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
import type { Review, User } from '@prisma/client';
import type { CreateReviewInput, Paginated, ReviewDto } from '@storyverse/shared';
import { Type } from 'class-transformer';
import { IsInt, IsOptional, IsString, Max, MaxLength, Min, MinLength } from 'class-validator';
import { AuthUser, CurrentUser, JwtAuthGuard, OptionalJwtAuthGuard } from '../common/auth';
import { PrismaService } from '../prisma/prisma.service';
import { notBlockedWith } from '../social/social.module';
import { isReviewHidden, ViewerProgress } from './visibility';

class CreateReviewDto implements CreateReviewInput {
  @IsInt() @Min(1) @Max(10) rating: number;
  @IsString() @MinLength(10) @MaxLength(5000) content: string;
  @IsOptional() @IsInt() @Min(0) milestoneOrderIndex?: number;
}

class PageQuery {
  @IsOptional() @Type(() => Number) @IsInt() @Min(1) page = 1;
  @IsOptional() @Type(() => Number) @IsInt() @Min(1) @Max(50) pageSize = 10;
}

type ReviewWithUser = Review & { user: User };

@Injectable()
export class ReviewsService {
  constructor(private readonly prisma: PrismaService) {}

  async list(
    workId: string,
    viewer: AuthUser | null,
    { page, pageSize }: PageQuery,
  ): Promise<Paginated<ReviewDto>> {
    // Reviews between users who blocked each other are hidden both ways.
    const where = viewer ? { workId, user: notBlockedWith(viewer.id) } : { workId };
    const [total, reviews, labels, progress] = await Promise.all([
      this.prisma.review.count({ where }),
      this.prisma.review.findMany({
        where,
        include: { user: true },
        orderBy: { createdAt: 'desc' },
        skip: (page - 1) * pageSize,
        take: pageSize,
      }),
      this.unitLabels(workId),
      this.viewerProgress(viewer, workId),
    ]);
    return {
      items: reviews.map((r) => this.toDto(r, labels, viewer, progress)),
      meta: { page, pageSize, total, totalPages: Math.ceil(total / pageSize) },
    };
  }

  async create(workId: string, user: AuthUser, dto: CreateReviewDto): Promise<ReviewDto> {
    const [labels, progress] = await Promise.all([
      this.unitLabels(workId),
      this.viewerProgress(user, workId),
    ]);
    const total = labels.size;
    if (!(await this.prisma.work.findUnique({ where: { id: workId }, select: { id: true } }))) {
      throw new NotFoundException('Work not found');
    }
    // Defaults to the writer's own progress (everything, once they completed it).
    const milestone =
      dto.milestoneOrderIndex ??
      (progress?.status === 'COMPLETED' ? total : (progress?.currentOrderIndex ?? 0));
    if (milestone > total)
      throw new BadRequestException(`milestoneOrderIndex must be between 0 and ${total}`);

    const review = await this.prisma.$transaction(async (tx) => {
      const created = await tx.review.create({
        data: {
          workId,
          userId: user.id,
          rating: dto.rating,
          content: dto.content.trim(),
          milestoneOrderIndex: milestone,
        },
        include: { user: true },
      });
      const agg = await tx.review.aggregate({
        where: { workId },
        _avg: { rating: true },
        _count: true,
      });
      await tx.work.update({
        where: { id: workId },
        data: { ratingAvg: agg._avg.rating, reviewCount: agg._count },
      });
      return created;
    });
    return this.toDto(review, labels, user, progress);
  }

  /** Explicit opt-in: returns the content even if it is beyond the viewer's progress. */
  async reveal(id: string, viewer: AuthUser | null): Promise<ReviewDto> {
    const review = await this.prisma.review.findUnique({ where: { id }, include: { user: true } });
    if (!review) throw new NotFoundException('Review not found');
    const labels = await this.unitLabels(review.workId);
    return {
      ...this.toDto(review, labels, viewer, null),
      isHidden: false,
      content: review.content,
    };
  }

  private async unitLabels(workId: string) {
    const units = await this.prisma.workUnit.findMany({
      where: { workId },
      select: { orderIndex: true, label: true },
    });
    return new Map(units.map((u) => [u.orderIndex, u.label]));
  }

  private async viewerProgress(
    viewer: AuthUser | null,
    workId: string,
  ): Promise<ViewerProgress | null> {
    if (!viewer) return null;
    return this.prisma.userProgress.findUnique({
      where: { userId_workId: { userId: viewer.id, workId } },
      select: { currentOrderIndex: true, status: true },
    });
  }

  private toDto(
    r: ReviewWithUser,
    labels: Map<number, string>,
    viewer: AuthUser | null,
    progress: ViewerProgress | null,
  ): ReviewDto {
    const isOwn = viewer?.id === r.userId;
    const isHidden = isReviewHidden(r.milestoneOrderIndex, progress, isOwn);
    return {
      id: r.id,
      workId: r.workId,
      author: { id: r.user.id, displayName: r.user.displayName, avatarUrl: r.user.avatarUrl },
      rating: r.rating,
      milestoneOrderIndex: r.milestoneOrderIndex,
      milestoneLabel: labels.get(r.milestoneOrderIndex) ?? null,
      isHidden,
      content: isHidden ? null : r.content,
      isOwn,
      createdAt: r.createdAt.toISOString(),
    };
  }
}

@ApiTags('reviews')
@Controller()
export class ReviewsController {
  constructor(private readonly reviews: ReviewsService) {}

  /** Reviews beyond the caller's progress come back with isHidden=true and content=null. */
  @Get('works/:workId/reviews')
  @UseGuards(OptionalJwtAuthGuard)
  list(
    @Param('workId', ParseUUIDPipe) workId: string,
    @CurrentUser() user: AuthUser | null,
    @Query() query: PageQuery,
  ) {
    return this.reviews.list(workId, user, query);
  }

  @Post('works/:workId/reviews')
  @ApiBearerAuth()
  @UseGuards(JwtAuthGuard)
  create(
    @Param('workId', ParseUUIDPipe) workId: string,
    @CurrentUser() user: AuthUser,
    @Body() dto: CreateReviewDto,
  ) {
    return this.reviews.create(workId, user, dto);
  }

  @Post('reviews/:id/reveal')
  @HttpCode(200)
  @UseGuards(OptionalJwtAuthGuard)
  reveal(@Param('id', ParseUUIDPipe) id: string, @CurrentUser() user: AuthUser | null) {
    return this.reviews.reveal(id, user);
  }
}

@Module({ controllers: [ReviewsController], providers: [ReviewsService] })
export class ReviewsModule {}
