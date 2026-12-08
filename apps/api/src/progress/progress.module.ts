import {
  Body,
  Controller,
  Get,
  Module,
  Param,
  ParseUUIDPipe,
  Post,
  Put,
  Query,
  UseGuards,
} from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import {
  PROGRESS_STATUSES,
  type ProgressStatus,
  type UpdateProgressInput,
} from '@storyverse/shared';
import { IsIn, IsInt, IsOptional, Min } from 'class-validator';
import { AuthUser, CurrentUser, JwtAuthGuard } from '../common/auth';
import { ProgressService } from './progress.service';

class UpdateProgressDto implements UpdateProgressInput {
  @IsOptional() @IsInt() @Min(0) currentOrderIndex?: number;
  @IsOptional() @IsIn(PROGRESS_STATUSES) status?: ProgressStatus;
}

class LibraryQuery {
  @IsOptional() @IsIn(PROGRESS_STATUSES) status?: ProgressStatus;
}

@ApiTags('progress')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard)
@Controller('progress')
export class ProgressController {
  constructor(private readonly progress: ProgressService) {}

  /** My library, optionally filtered by status. */
  @Get('me')
  library(@CurrentUser() user: AuthUser, @Query() { status }: LibraryQuery) {
    return this.progress.library(user.id, status);
  }

  @Get(':workId')
  get(@CurrentUser() user: AuthUser, @Param('workId', ParseUUIDPipe) workId: string) {
    return this.progress.get(user.id, workId);
  }

  /** Jump to any milestone and/or change status. */
  @Put(':workId')
  set(
    @CurrentUser() user: AuthUser,
    @Param('workId', ParseUUIDPipe) workId: string,
    @Body() dto: UpdateProgressDto,
  ) {
    return this.progress.set(user.id, workId, dto);
  }

  /** One-tap "+1". */
  @Post(':workId/increment')
  increment(@CurrentUser() user: AuthUser, @Param('workId', ParseUUIDPipe) workId: string) {
    return this.progress.increment(user.id, workId);
  }
}

@Module({
  controllers: [ProgressController],
  providers: [ProgressService],
  exports: [ProgressService],
})
export class ProgressModule {}
