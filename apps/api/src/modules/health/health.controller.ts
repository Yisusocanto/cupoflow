import { Controller, Get, ServiceUnavailableException } from '@nestjs/common';
import type { HealthResponse } from '@cupoflow/shared';
import { HealthService } from './health.service';

@Controller('health')
export class HealthController {
  constructor(private readonly healthService: HealthService) {}

  @Get()
  async check(): Promise<HealthResponse> {
    const report = await this.healthService.check();
    if (report.status === 'degraded') {
      throw new ServiceUnavailableException(report);
    }
    return report;
  }
}
