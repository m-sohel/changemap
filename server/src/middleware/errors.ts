import type { ErrorRequestHandler } from 'express'
import mongoose from 'mongoose'
import { ZodError } from 'zod'
import { GraphValidationError } from '../domain/graph/dependencyGraph.js'

export class ApiError extends Error {
  constructor(
    public readonly status: number,
    public readonly code: string,
    message: string,
  ) {
    super(message)
    this.name = 'ApiError'
  }
}

export const errorHandler: ErrorRequestHandler = (
  error,
  _request,
  response,
  next,
) => {
  if (response.headersSent) {
    next(error)
    return
  }

  if (error instanceof ZodError) {
    response.status(400).json({
      success: false,
      error: {
        code: 'VALIDATION_ERROR',
        message: 'Invalid request.',
        details: error.issues,
      },
    })
    return
  }

  if (error instanceof GraphValidationError) {
    const status = error.code.startsWith('DUPLICATE_')
      ? 409
      : error.code === 'SERVICE_NOT_FOUND'
        ? 404
        : 400
    response.status(status).json({
      success: false,
      error: { code: error.code, message: error.message },
    })
    return
  }

  if (error instanceof ApiError) {
    response.status(error.status).json({
      success: false,
      error: { code: error.code, message: error.message },
    })
    return
  }

  if (
    error instanceof SyntaxError &&
    'type' in error &&
    error.type === 'entity.parse.failed'
  ) {
    response.status(400).json({
      success: false,
      error: {
        code: 'INVALID_JSON',
        message: 'Request body contains invalid JSON.',
      },
    })
    return
  }

  if (
    error instanceof Error &&
    'type' in error &&
    error.type === 'entity.too.large'
  ) {
    response.status(413).json({
      success: false,
      error: {
        code: 'PAYLOAD_TOO_LARGE',
        message: 'Request body is too large.',
      },
    })
    return
  }

  if (
    error instanceof Error &&
    (mongoose.connection.readyState !== 1 ||
      [
        'MongoNetworkError',
        'MongoServerSelectionError',
        'MongooseServerSelectionError',
        'MongoNetworkTimeoutError',
      ].includes(error.name))
  ) {
    response.status(503).json({
      success: false,
      error: {
        code: 'DATABASE_UNAVAILABLE',
        message: 'Database is unavailable. Try again later.',
      },
    })
    return
  }

  if (error instanceof mongoose.Error.ValidationError) {
    response.status(400).json({
      success: false,
      error: { code: 'VALIDATION_ERROR', message: 'Data is invalid.' },
    })
    return
  }

  console.error('Unexpected API error:', error)
  response.status(500).json({
    success: false,
    error: { code: 'INTERNAL_ERROR', message: 'Unexpected server error.' },
  })
}
