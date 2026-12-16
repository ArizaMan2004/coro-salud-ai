import { ArgumentsHost, Catch, ExceptionFilter, HttpException, HttpStatus, Logger } from '@nestjs/common';
interface RequestLike { url: string; }
interface ResponseLike {
  getHeader(name: string): string | number | undefined;
  status(code: number): ResponseLike;
  json(body: Record<string, unknown>): void;
}

@Catch()
export class HttpExceptionFilter implements ExceptionFilter {
  private readonly logger = new Logger(HttpExceptionFilter.name);

  catch(exception: unknown, host: ArgumentsHost) {
    const context = host.switchToHttp();
    const request = context.getRequest<RequestLike>();
    const response = context.getResponse<ResponseLike>();
    const status = exception instanceof HttpException ? exception.getStatus() : HttpStatus.INTERNAL_SERVER_ERROR;
    const requestId = response.getHeader('X-Request-ID')?.toString();

    if (status >= 500) {
      const detail = exception instanceof Error ? exception.stack ?? exception.message : String(exception);
      this.logger.error(`Unhandled request error (${requestId ?? 'no-request-id'}): ${detail}`);
    }
    const message = exception instanceof HttpException
      ? exception.getResponse()
      : 'Ocurrió un error interno. Intenta nuevamente.';
    const safeMessage = typeof message === 'string'
      ? message
      : (message as { message?: string | string[] }).message ?? 'Solicitud no válida.';

    response.status(status).json({
      statusCode: status,
      message: safeMessage,
      path: request.url,
      timestamp: new Date().toISOString(),
      requestId,
    });
  }
}
