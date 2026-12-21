import 'dotenv/config'
import { z } from 'zod'
export const env = z
  .object({
    PORT: z.coerce.number().int().min(1).max(65535).default(4000),
    MONGODB_URI: z
      .string()
      .min(1)
      .default('mongodb://127.0.0.1:27017/changemap'),
    MONGODB_DB_NAME: z.string().trim().min(1).default('changemap'),
  })
  .parse(process.env)
