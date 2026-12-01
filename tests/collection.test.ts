import test from 'node:test';
import assert from 'node:assert/strict';
import {mkdtemp,rm,readFile} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {DatabaseSync} from 'node:sqlite';
import {openApplication} from '../src/application';
import {startApplication} from '../src/startup';
import {stageProfileArchive} from '../src/profile-archive';
import {writeProfileRelease,resolveProfileLocation} from '../src/profile-location';
import {archiveFixture,changeDatabase,writeArchive} from './fixtures/profile-archive';
const card='00000000-0000-4000-8000-000000000001';

test('collection quantities persist without hosted services and reject stale or invalid writes',async()=>{
  const root=await mkdtemp(join(tmpdir(),'neuroscape-collection-'));
  let app=openApplication({profileDirectory:root});
  try{
    assert.deepEqual(await app.execute({type:'collection.read'}),{ok:true,data:{entries:{},revision:0}});
    assert.deepEqual(await app.execute({type:'collection.save',entries:{[card]:4},expectedRevision:0}),{ok:true,data:{entries:{[card]:4},revision:1}});
    const conflict=await app.execute({type:'collection.save',entries:{[card]:99},expectedRevision:0});assert.ok(!conflict.ok);assert.equal(conflict.error.code,'REVISION_CONFLICT');
    for(const entries of [{[card]:-1},{[card]:1.5},{[card]:100000},{invalid:2}])assert.equal((await app.execute({type:'collection.save',entries,expectedRevision:1})).ok,false);
    await app.close();app=openApplication({profileDirectory:root});
    assert.deepEqual(await app.execute({type:'collection.read'}),{ok:true,data:{entries:{[card]:4},revision:1}});
    assert.equal((await app.execute({type:'collection.save',entries:{[card]:0},expectedRevision:1})).ok,true);
  }finally{await app.close();await rm(root,{recursive:true,force:true});}
});

test('collection backup and restore preserve counts and reject malformed saved quantities',async()=>{
 const root=await mkdtemp(join(tmpdir(),'neuroscape-collection-backup-'));
 try{
  const fixture=await archiveFixture(root);
  await changeDatabase(root,fixture.files,db=>{db.prepare('UPDATE collection SET entries=?,revision=4 WHERE id=1').run(JSON.stringify({[card]:7}));});
  const archive=join(root,'collection.zip');await writeArchive(archive,fixture.files);
  const staged=await stageProfileArchive(archive,join(root,'restore'),fixture.fixture.content),app=openApplication({profileDirectory:staged.directory,soloContent:fixture.fixture.content});
  try{assert.deepEqual(await app.execute({type:'collection.read'}),{ok:true,data:{entries:{[card]:7},revision:4}});assert.deepEqual(await app.execute({type:'match.read',id:fixture.id}),fixture.before);}finally{await app.close();}
  await changeDatabase(root,fixture.files,db=>db.prepare('UPDATE collection SET entries=? WHERE id=1').run(JSON.stringify({[card]:-1})));
  const invalid=join(root,'bad-collection.zip');await writeArchive(invalid,fixture.files);await assert.rejects(stageProfileArchive(invalid,join(root,'rejected'),fixture.fixture.content));
 }finally{await rm(root,{recursive:true,force:true});}
});

test('a schema-eight profile upgrades through a recovery copy while preserving saved decks and games',async()=>{
 const root=await mkdtemp(join(tmpdir(),'neuroscape-collection-upgrade-'));
 try{
  const fixture=await archiveFixture(root),profile=join(root,'source'),file=join(profile,'profile.sqlite');
  const db=new DatabaseSync(file);db.exec('DROP TABLE collection; PRAGMA user_version=8;');db.close();writeProfileRelease(profile,'0.2.2',8);
  const before=await readFile(file),app=await startApplication({profileDirectory:profile,soloContent:fixture.fixture.content});
  try{assert.deepEqual(await app.execute({type:'collection.read'}),{ok:true,data:{entries:{},revision:0}});assert.deepEqual(await app.execute({type:'match.read',id:fixture.id}),fixture.before);assert.deepEqual(await app.execute({type:'deck.list'}),{ok:true,data:[fixture.deck]});}finally{await app.close();}
  assert.deepEqual(await readFile(file),before);assert.notEqual(resolveProfileLocation(profile).directory,profile);
 }finally{await rm(root,{recursive:true,force:true});}
});
