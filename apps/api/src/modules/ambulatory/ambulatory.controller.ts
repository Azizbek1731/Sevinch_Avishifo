import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  Patch,
  Post,
  Put,
  Query,
  Res,
  StreamableFile,
} from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';
import type { Response } from 'express';
import type { AmbulatoryCommissionReport, AmbulatoryRates, AuthUser } from '@avishifo/shared';
import { ActiveBranch, CurrentUser, RequirePermissions } from '../../common/decorators';
import type { PaginatedResult } from '../../common/pagination';
import { DoctorPayGateService } from '../auth/doctor-pay-gate.service';
import { XLSX_MIME_TYPE } from '../reports/xlsx.service';
import { AmbulatoryService } from './ambulatory.service';
import {
  AmbulatoryCaseQueryDto,
  AmbulatoryCommissionQueryDto,
  AmbulatoryLabOrderDto,
  AmbulatoryRatesDto,
  AmbulatoryServiceOrderDto,
  AmbulatoryUziOrderDto,
  OpenAmbulatoryCaseDto,
  UpdateAmbulatoryCaseDto,
} from './dto';

/** Doctors see and act on their own cards only — enforced in the service. */
@ApiTags('ambulatory')
@Controller('ambulatory')
export class AmbulatoryController {
  constructor(
    private readonly ambulatory: AmbulatoryService,
    private readonly doctorPayGate: DoctorPayGateService,
  ) {}

  @Get()
  @RequirePermissions('ambulatory.read')
  list(
    @Query() query: AmbulatoryCaseQueryDto,
    @CurrentUser() user: AuthUser,
    @ActiveBranch() branchId: string,
  ): Promise<PaginatedResult<Record<string, unknown>>> {
    return this.ambulatory.list(query, user, branchId);
  }

  @Get('commissions')
  @RequirePermissions('ambulatory.read')
  async commissions(
    @Query() query: AmbulatoryCommissionQueryDto,
    @CurrentUser() user: AuthUser,
    @ActiveBranch() branchId: string,
  ): Promise<AmbulatoryCommissionReport | StreamableFile> {
    // Assistants on a doctor's account must not pull share totals without OTP.
    await this.doctorPayGate.assertUnlocked(user);
    const report = await this.ambulatory.commissions(query, user, branchId);
    if (query.export !== 'xlsx') return report;
    return new StreamableFile(await this.ambulatory.exportCommissions(report, user), {
      type: XLSX_MIME_TYPE,
      disposition: `attachment; filename="ambulator-ulush_${query.from}_${query.to}.xlsx"`,
    });
  }

  @Get('rates')
  @RequirePermissions('ambulatory.rates.write')
  rates(@CurrentUser() user: AuthUser, @ActiveBranch() branchId: string): Promise<AmbulatoryRates> {
    return this.ambulatory.rates(user, branchId);
  }

  @Put('rates')
  @RequirePermissions('ambulatory.rates.write')
  saveRates(
    @Body() dto: AmbulatoryRatesDto,
    @CurrentUser() user: AuthUser,
    @ActiveBranch() branchId: string,
  ): Promise<AmbulatoryRates> {
    return this.ambulatory.saveRates(dto, user, branchId);
  }

  @Get(':id/visits/:visitId/pdf')
  @RequirePermissions('ambulatory.read')
  async visitPdf(
    @Param('id') id: string,
    @Param('visitId') visitId: string,
    @Query('mode') mode: string | undefined,
    @CurrentUser() user: AuthUser,
    @ActiveBranch() branchId: string,
    @Res() res: Response,
  ): Promise<void> {
    const reportMode = mode === 'prescription' ? 'prescription' : 'summary';
    const { buffer, disposition } = await this.ambulatory.visitPdf(
      id,
      visitId,
      reportMode,
      user,
      branchId,
    );
    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader('Content-Disposition', disposition);
    res.setHeader('Cache-Control', 'private, no-store');
    res.send(buffer);
  }

  @Get(':id')
  @RequirePermissions('ambulatory.read')
  get(
    @Param('id') id: string,
    @CurrentUser() user: AuthUser,
    @ActiveBranch() branchId: string,
  ): Promise<Record<string, unknown>> {
    return this.ambulatory.getById(id, user, branchId);
  }

  @Post()
  @RequirePermissions('ambulatory.write')
  open(
    @Body() dto: OpenAmbulatoryCaseDto,
    @CurrentUser() user: AuthUser,
    @ActiveBranch() branchId: string,
  ): Promise<Record<string, unknown>> {
    return this.ambulatory.open(dto, user, branchId);
  }

  @Patch(':id')
  @RequirePermissions('ambulatory.write')
  update(
    @Param('id') id: string,
    @Body() dto: UpdateAmbulatoryCaseDto,
    @CurrentUser() user: AuthUser,
    @ActiveBranch() branchId: string,
  ): Promise<Record<string, unknown>> {
    return this.ambulatory.update(id, dto, user, branchId);
  }

  @Post(':id/close')
  @RequirePermissions('ambulatory.write')
  close(
    @Param('id') id: string,
    @CurrentUser() user: AuthUser,
    @ActiveBranch() branchId: string,
  ): Promise<Record<string, unknown>> {
    return this.ambulatory.setStatus(id, 'CLOSED', user, branchId);
  }

  @Post(':id/reopen')
  @RequirePermissions('ambulatory.write')
  reopen(
    @Param('id') id: string,
    @CurrentUser() user: AuthUser,
    @ActiveBranch() branchId: string,
  ): Promise<Record<string, unknown>> {
    return this.ambulatory.setStatus(id, 'OPEN', user, branchId);
  }

  @Delete(':id')
  @RequirePermissions('ambulatory.write')
  remove(
    @Param('id') id: string,
    @CurrentUser() user: AuthUser,
    @ActiveBranch() branchId: string,
  ): Promise<{ id: string; invoicedKept: number }> {
    return this.ambulatory.remove(id, user, branchId);
  }

  @Post(':id/lab')
  @RequirePermissions('ambulatory.write')
  sendLab(
    @Param('id') id: string,
    @Body() dto: AmbulatoryLabOrderDto,
    @CurrentUser() user: AuthUser,
    @ActiveBranch() branchId: string,
  ): Promise<Record<string, unknown>> {
    return this.ambulatory.sendLab(id, dto, user, branchId);
  }

  @Post(':id/uzi')
  @RequirePermissions('ambulatory.write')
  sendUzi(
    @Param('id') id: string,
    @Body() dto: AmbulatoryUziOrderDto,
    @CurrentUser() user: AuthUser,
    @ActiveBranch() branchId: string,
  ): Promise<Record<string, unknown>> {
    return this.ambulatory.sendUzi(id, dto, user, branchId);
  }

  @Post(':id/services')
  @RequirePermissions('ambulatory.write')
  addServices(
    @Param('id') id: string,
    @Body() dto: AmbulatoryServiceOrderDto,
    @CurrentUser() user: AuthUser,
    @ActiveBranch() branchId: string,
  ): Promise<Record<string, unknown>> {
    return this.ambulatory.addServices(id, dto, user, branchId);
  }
}
