import { z } from 'zod';
import type { DatabaseSync } from 'node:sqlite';
import type { AppResult, Collection } from './contract';

export const collectionEntriesSchema = z.record(z.uuid(), z.number().int().min(0).max(99999)).refine(entries => Object.keys(entries).length <= 20000);
export const collectionSchema = z.object({ entries: collectionEntriesSchema, revision: z.number().int().nonnegative() }).strict();
const commandSchema = z.discriminatedUnion('type', [
  z.object({ type: z.literal('collection.read') }).strict(),
  z.object({ type: z.literal('collection.save'), entries: collectionEntriesSchema, expectedRevision: z.number().int().nonnegative() }).strict(),
]);
export function migrateCollectionSchema(db: DatabaseSync) {
  if (Number(db.prepare('PRAGMA user_version').get()?.user_version) < 9)
    db.exec(`BEGIN IMMEDIATE;
      CREATE TABLE collection (id INTEGER PRIMARY KEY CHECK(id=1), revision INTEGER NOT NULL, entries TEXT NOT NULL);
      INSERT INTO collection VALUES(1,0,'{}');
      PRAGMA user_version=9; COMMIT;`);
}
export function createCollection(db: DatabaseSync) {
  migrateCollectionSchema(db);
  function read(): Collection {
    const row=db.prepare('SELECT revision,entries FROM collection WHERE id=1').get();
    return collectionSchema.parse({ revision: row?.revision, entries: JSON.parse(String(row?.entries)) });
  }
  return { execute(input: unknown): AppResult<Collection> {
    const parsed=commandSchema.safeParse(input);
    if(!parsed.success)return {ok:false,error:{code:'INVALID_REQUEST',message:'The collection edit is invalid.'}};
    if(parsed.data.type==='collection.read')return {ok:true,data:read()};
    const {entries,expectedRevision}=parsed.data;
    const updated=db.prepare('UPDATE collection SET entries=?,revision=revision+1 WHERE id=1 AND revision=?').run(JSON.stringify(entries),expectedRevision);
    if(!updated.changes)return {ok:false,error:{code:'REVISION_CONFLICT',message:'The collection changed elsewhere. Your edits are kept. Choose Reload saved collection to load the saved version before editing again.'}};
    return {ok:true,data:read()};
  } };
}
