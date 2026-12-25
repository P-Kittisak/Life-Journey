import { Injectable } from '@nestjs/common';
import { collectDefaultMetrics, Counter, Gauge, Histogram, Registry } from 'prom-client';

/** Numbers for Prometheus at /metrics. The web server in front does not pass that address on to the outside. */
@Injectable()
export class Metrics {
  readonly registry = new Registry();
  private readonly own = { registers: [this.registry] };
  readonly http = new Histogram({ ...this.own, name: 'lj_http_seconds', help: 'Time per request', labelNames: ['method', 'status'], buckets: [0.01, 0.05, 0.1, 0.3, 1, 3] });
  readonly step = new Histogram({ ...this.own, name: 'lj_step_seconds', help: 'Time per game step, database included', buckets: [0.01, 0.025, 0.05, 0.1, 0.25, 0.5, 1, 3] });
  readonly actions = new Counter({ ...this.own, name: 'lj_actions_total', help: 'Actions by people', labelNames: ['type', 'result'] });
  readonly sockets = new Gauge({ ...this.own, name: 'lj_sockets', help: 'Open connections' });
  readonly finished = new Counter({ ...this.own, name: 'lj_games_finished_total', help: 'Games played to the end' });
  constructor() { collectDefaultMetrics({ register: this.registry, prefix: 'lj_' }); }
}
