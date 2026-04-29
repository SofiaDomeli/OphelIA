import { Pool } from 'pg'

const pool = new Pool({
  connectionString: process.env.DATABASE_URL || 'postgres://lovelace:lovelace@localhost:5432/lovelace',
})

export default pool
