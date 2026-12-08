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

/** Independent queries run in parallel: the DB may be a remote round trip away. */
@Injectable()
export class ProgressService {
  constructor(private readonly prisma: PrismaService) {}

  async get(userId: string, workId: string): Promise<ProgressDto | null> {
    const [p, total] = await Promise.all([this.find(userId, workId), this.unitCount(workId)]);
    return p ? this.toDto(p, total, await this.label(workId, p.currentOrderIndex)) : null;
  }

  /**
   * Sets progress to any milestone and/or status. Status follows the index unless given:
   * reaching the last unit completes the work, leaving 0 starts it.
   */
  async set(userId: string, workId: string, input: UpdateProgressInput): Promise<ProgressDto> {
    const [total, existing] = await Promise.all([
      this.unitCount(workId),
      this.find(userId, workId),
    ]);
    return this.write(userId, workId, input, total, existing);
  }

  async increment(userId: string, workId: string): Promise<ProgressDto> {
    const [total, existing] = await Promise.all([
      this.unitCount(workId),
      this.find(userId, workId),
    ]);
    const next = Math.min((existing?.currentOrderIndex ?? 0) + 1, total);
    return this.write(userId, workId, { currentOrderIndex: next }, total, existing);
  }

  async library(userId: string, status?: ProgressStatus): Promise<LibraryItem[]> {
    const rows = await this.prisma.userProgress.findMany({
      where: { userId, ...(status && { status }) },
      orderBy: { updatedAt: 'desc' },
      include: { work: { include: workInclude } },
    });
    const labels = await this.prisma.workUnit.findMany({
      where: { OR: rows.map((r) => ({ workId: r.workId, orderIndex: r.currentOrderIndex })) },
      select: { workId: true, orderIndex: true, label: true },
    });
    const labelOf = (r: UserProgress) =>
      labels.find((l) => l.workId === r.workId && l.orderIndex === r.currentOrderIndex)?.label ??
      null;
    return rows.map((row) => ({
      progress: this.toDto(row, row.work._count.units, labelOf(row)),
      work: toWorkSummary(row.work),
    }));
  }

  private async write(
    userId: string,
    workId: string,
    input: UpdateProgressInput,
    total: number,
    existing: UserProgress | null,
  ): Promise<ProgressDto> {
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
    const [p, label] = await Promise.all([
      this.prisma.userProgress.upsert({
        where: { userId_workId: { userId, workId } },
        create: { userId, workId, currentOrderIndex: index, status },
        update: { currentOrderIndex: index, status },
      }),
      this.label(workId, index),
    ]);
    return this.toDto(p, total, label);
  }

  private find(userId: string, workId: string) {
    return this.prisma.userProgress.findUnique({ where: { userId_workId: { userId, workId } } });
  }

  private async unitCount(workId: string) {
    const work = await this.prisma.work.findUnique({
      where: { id: workId },
      select: { _count: { select: { units: true } } },
    });
    if (!work) throw new NotFoundException('Work not found');
    return work._count.units;
  }

  private async label(workId: string, orderIndex: number) {
    if (!orderIndex) return null;
    const unit = await this.prisma.workUnit.findUnique({
      where: { workId_orderIndex: { workId, orderIndex } },
      select: { label: true },
    });
    return unit?.label ?? null;
  }

  private toDto(p: UserProgress, totalUnits: number, currentLabel: string | null): ProgressDto {
    return {
      workId: p.workId,
      currentOrderIndex: p.currentOrderIndex,
      currentLabel,
      totalUnits,
      status: p.status,
      updatedAt: p.updatedAt.toISOString(),
    };
  }
}
