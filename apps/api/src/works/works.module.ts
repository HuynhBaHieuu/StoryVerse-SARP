import {
  Controller,
  Get,
  Injectable,
  Module,
  NotFoundException,
  Param,
  Query,
  UseGuards,
} from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';
import { Prisma } from '@prisma/client';
import {
  type Paginated,
  type WorkDetail,
  type WorksQuery,
  type WorkSummary,
  WORK_SORTS,
  WORK_TYPES,
  type WorkSort,
  type WorkType,
} from '@storyverse/shared';
import { Type } from 'class-transformer';
import { IsIn, IsInt, IsOptional, IsString, Max, MaxLength, Min } from 'class-validator';
import { AuthUser, CurrentUser, OptionalJwtAuthGuard } from '../common/auth';
import { toUnitDto, toWorkSummary, workInclude } from '../common/mappers';
import { normalizeVi } from '../common/text';
import { PrismaService } from '../prisma/prisma.service';
import { ProgressService } from '../progress/progress.service';
import { ProgressModule } from '../progress/progress.module';

export class WorksQueryDto implements WorksQuery {
  @IsOptional() @IsString() @MaxLength(100) q?: string;
  @IsOptional() @IsIn(WORK_TYPES) type?: WorkType;
  @IsOptional() @IsString() @MaxLength(50) genre?: string;
  @IsOptional() @Type(() => Number) @IsInt() @Min(1900) @Max(2100) year?: number;
  @IsOptional() @IsIn(WORK_SORTS) sort: WorkSort = 'popular';
  @IsOptional() @Type(() => Number) @IsInt() @Min(1) page = 1;
  @IsOptional() @Type(() => Number) @IsInt() @Min(1) @Max(50) pageSize = 12;
}

const ORDER: Record<WorkSort, Prisma.WorkOrderByWithRelationInput[]> = {
  popular: [{ reviewCount: 'desc' }, { progress: { _count: 'desc' } }, { title: 'asc' }],
  newest: [{ releaseYear: { sort: 'desc', nulls: 'last' } }, { createdAt: 'desc' }],
  rating: [{ ratingAvg: { sort: 'desc', nulls: 'last' } }, { reviewCount: 'desc' }],
  title: [{ title: 'asc' }],
};

@Injectable()
export class WorksService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly progress: ProgressService,
  ) {}

  async list(query: WorksQueryDto): Promise<Paginated<WorkSummary>> {
    const { q, type, genre, year, sort, page, pageSize } = query;
    const where: Prisma.WorkWhereInput = {
      ...(q && { searchText: { contains: normalizeVi(q) } }),
      ...(type && { type }),
      ...(genre && { genres: { some: { genre: { slug: genre } } } }),
      ...(year && { releaseYear: year }),
    };
    const [total, works] = await Promise.all([
      this.prisma.work.count({ where }),
      this.prisma.work.findMany({
        where,
        include: workInclude,
        orderBy: ORDER[sort],
        skip: (page - 1) * pageSize,
        take: pageSize,
      }),
    ]);
    return {
      items: works.map(toWorkSummary),
      meta: { page, pageSize, total, totalPages: Math.ceil(total / pageSize) },
    };
  }

  /** Accepts an id or a slug. */
  async detail(idOrSlug: string, viewer: AuthUser | null): Promise<WorkDetail> {
    const where = { OR: [{ id: idOrSlug }, { slug: idOrSlug }] };
    // The viewer's progress is read alongside the work, and its label comes from the units loaded
    // here: one round trip instead of three more after the work.
    const [work, progress] = await Promise.all([
      this.prisma.work.findFirst({
        where,
        include: { ...workInclude, units: { orderBy: { orderIndex: 'asc' } } },
      }),
      viewer
        ? this.prisma.userProgress.findFirst({ where: { userId: viewer.id, work: where } })
        : null,
    ]);
    if (!work) throw new NotFoundException('Work not found');
    const label = work.units.find((u) => u.orderIndex === progress?.currentOrderIndex)?.label;
    return {
      ...toWorkSummary(work),
      description: work.description,
      units: work.units.map(toUnitDto),
      myProgress: progress && this.progress.toDto(progress, work.units.length, label ?? null),
    };
  }

  genres() {
    return this.prisma.genre.findMany({ orderBy: { name: 'asc' } });
  }
}

@ApiTags('works')
@Controller()
export class WorksController {
  constructor(private readonly works: WorksService) {}

  @Get('works')
  list(@Query() query: WorksQueryDto) {
    return this.works.list(query);
  }

  /** Includes `myProgress` when called with a valid access token. */
  @Get('works/:idOrSlug')
  @UseGuards(OptionalJwtAuthGuard)
  detail(@Param('idOrSlug') idOrSlug: string, @CurrentUser() user: AuthUser | null) {
    return this.works.detail(idOrSlug, user);
  }

  @Get('genres')
  genres() {
    return this.works.genres();
  }
}

@Module({
  imports: [ProgressModule],
  controllers: [WorksController],
  providers: [WorksService],
})
export class WorksModule {}
