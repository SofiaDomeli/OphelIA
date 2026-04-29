import { Pool } from 'pg'

const pool = new Pool({
  connectionString: process.env.DATABASE_URL || 'postgres://financehub:financehub@localhost:5432/financehub',
})

export default pool
