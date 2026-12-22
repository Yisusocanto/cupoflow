import { Controller, Get, ServiceUnavailableException } from '@nestjs/common';
import { SkipThrottle } from '@nestjs/throttler';
import type { HealthResponse, LivenessResponse } from '@cupoflow/shared';
import { HealthService } from './health.service';

@Controller('health')
@SkipThrottle()
export class HealthController {
  constructor(private readonly healthService: HealthService) {}

  @Get('live')
  live(): LivenessResponse {
    return this.healthService.live();
  }

  @Get()
  async check(): Promise<HealthResponse> {
    const report = await this.healthService.check();
    if (report.status === 'degraded') {
      throw new ServiceUnavailableException(report);
    }
    return report;
  }
}
