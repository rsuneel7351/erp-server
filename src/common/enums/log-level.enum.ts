/**
 * Log level enum — defined locally to avoid dependency on Prisma client
 * generation state. Values must match the LogLevel enum in schema.prisma.
 */
export enum LogLevel {
  DEBUG = 'DEBUG',
  INFO = 'INFO',
  WARN = 'WARN',
  ERROR = 'ERROR',
  FATAL = 'FATAL' }
