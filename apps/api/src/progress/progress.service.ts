import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import type { UserProgress } from '@prisma/client';
import type {
  LibraryItem,
  ProgressDto,
  ProgressStatus,
  UpdateProgressInput,
} from '@storyverse/shared';
import { toWorkSummary, workInclude } from '../common/mappers';
import { PrismaService } from '../prisma/prisma.service';

@Injectable()
export class ProgressService {
  constructor(private readonly prisma: PrismaService) {}

  async get(userId: string, workId: string): Promise<ProgressDto | null> {
    const p = await this.prisma.userProgress.findUnique({
      where: { userId_workId: { userId, workId } },
    });
    return p ? this.toDto(p) : null;
  }

  /**
   * Sets progress to any milestone and/or status. Status follows the index unless given:
   * reaching the last unit completes the work, leaving 0 starts it.
   */
  async set(userId: string, workId: string, input: UpdateProgressInput): Promise<ProgressDto> {
    const total = await this.unitCount(workId);
    const existing = await this.prisma.userProgress.findUnique({
      where: { userId_workId: { userId, workId } },
    });

    let index = input.currentOrderIndex ?? existing?.currentOrderIndex ?? 0;
    if (index > total)
      throw new BadRequestException(`currentOrderIndex must be between 0 and ${total}`);
    let status: ProgressStatus | undefined = input.status;
    if (status === 'COMPLETED' && input.currentOrderIndex === undefined) index = total;
    if (!status) {
      if (total > 0 && index === total) status = 'COMPLETED';
      else if (index > 0) status = existing?.status === 'DROPPED' ? 'DROPPED' : 'IN_PROGRESS';
      else status = existing?.status ?? 'WANT';
    }

    const p = await this.prisma.userProgress.upsert({
      where: { userId_workId: { userId, workId } },
      create: { userId, workId, currentOrderIndex: index, status },
      update: { currentOrderIndex: index, status },
    });
    return this.toDto(p);
  }

  async increment(userId: string, workId: string): Promise<ProgressDto> {
    const total = await this.unitCount(workId);
    const current = (await this.get(userId, workId))?.currentOrderIndex ?? 0;
    return this.set(userId, workId, { currentOrderIndex: Math.min(current + 1, total) });
  }

  async library(userId: string, status?: ProgressStatus): Promise<LibraryItem[]> {
    const rows = await this.prisma.userProgress.findMany({
      where: { userId, ...(status && { status }) },
      orderBy: { updatedAt: 'desc' },
      include: { work: { include: workInclude } },
    });
    return Promise.all(
      rows.map(async (row) => ({ progress: await this.toDto(row), work: toWorkSummary(row.work) })),
    );
  }

  private async unitCount(workId: string) {
    const work = await this.prisma.work.findUnique({
      where: { id: workId },
      select: { _count: { select: { units: true } } },
    });
    if (!work) throw new NotFoundException('Work not found');
    return work._count.units;
  }

  private async toDto(p: UserProgress): Promise<ProgressDto> {
    const [unit, totalUnits] = await Promise.all([
      p.currentOrderIndex
        ? this.prisma.workUnit.findUnique({
            where: { workId_orderIndex: { workId: p.workId, orderIndex: p.currentOrderIndex } },
            select: { label: true },
          })
        : null,
      this.prisma.workUnit.count({ where: { workId: p.workId } }),
    ]);
    return {
      workId: p.workId,
      currentOrderIndex: p.currentOrderIndex,
      currentLabel: unit?.label ?? null,
      totalUnits,
      status: p.status,
      updatedAt: p.updatedAt.toISOString(),
    };
  }
}
