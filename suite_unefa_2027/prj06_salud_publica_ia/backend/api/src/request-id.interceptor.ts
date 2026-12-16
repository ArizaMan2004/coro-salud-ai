import { CallHandler, ExecutionContext, Injectable, NestInterceptor } from '@nestjs/common';
import { randomUUID } from 'node:crypto';
import { Observable } from 'rxjs';

interface HeaderRequest {
  headers: Record<string, string | string[] | undefined>;
}

interface HeaderResponse {
  setHeader(name: string, value: string): void;
}

@Injectable()
export class RequestIdInterceptor implements NestInterceptor {
  intercept(context: ExecutionContext, next: CallHandler): Observable<unknown> {
    const http = context.switchToHttp();
    const response = http.getResponse<HeaderResponse>();
    const request = http.getRequest<HeaderRequest>();
    const incoming = request.headers?.['x-request-id'];
    const requestId = typeof incoming === 'string' && incoming.trim() && incoming.length <= 200 ? incoming.trim() : randomUUID();
    response.setHeader('X-Request-ID', requestId);
    return next.handle();
  }
}
