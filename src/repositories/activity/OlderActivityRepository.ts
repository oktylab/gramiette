import { sql } from 'drizzle-orm'
import { Repository } from '@/core/Repository'
import type { Track } from '@/domain/activity'
import { activities, type DoneRow } from '@/models/activities'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
// The activities of 1.1, in the table only a phone from then has something in. Those without a way, such as the gym, stay
// there: nothing shows them any more, and nothing deletes them.
export class OlderActivityRepository extends Repository {
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  async ways(): Promise<{ id: string; track: Track }[]> {
    const { rows } = await this.db.execute<{ id: string; track: Track }>(
      sql`select id, track from older_activities where track is not null and finished_at is not null`,
    )
    return rows
  }

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  // Its times and figures stay as they were.
  async take(id: string, { kind, outline, bySlope }: Pick<DoneRow, 'kind' | 'outline' | 'bySlope'>): Promise<void> {
    await this.db.execute(sql`
      insert into ${activities} (id, user_id, date, started_at, finished_at, seconds, kind, distance_m, climb_m,
        outline, by_slope, track, created_at, updated_at)
      select id, user_id, date, started_at, finished_at, seconds, ${kind}, coalesce(distance_m, 0), climb_m,
        ${JSON.stringify(outline)}::jsonb, ${JSON.stringify(bySlope)}::jsonb, track, created_at, updated_at
      from older_activities where id = ${id}
      on conflict do nothing`)
    await this.db.execute(sql`delete from older_activities where id = ${id}`)
  }
}
