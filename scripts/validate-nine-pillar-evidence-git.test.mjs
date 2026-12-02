import {test} from 'node:test';
import assert from 'node:assert/strict';
import {mkdtempSync, mkdirSync, writeFileSync, symlinkSync, rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {execFileSync} from 'node:child_process';
import {createHash} from 'node:crypto';
import {createGitEvidenceReader} from './validate-nine-pillar-evidence-git.mjs';

function fixture(t) {
  const repositoryPath = mkdtempSync(join(tmpdir(), 'academy-evidence-'));
  t.after(() => rmSync(repositoryPath, {recursive:true, force:true}));
  const git = (...args) => execFileSync('git', args, {cwd:repositoryPath, stdio:['ignore','pipe','pipe']}).toString().trim();
  git('init', '-q'); git('config', 'user.name', 'Synthetic'); git('config', 'user.email', 'synthetic@example.invalid');
  mkdirSync(join(repositoryPath, 'evidence', 'folder'), {recursive:true});
  writeFileSync(join(repositoryPath,'evidence','a.md'), 'original\r\n');
  writeFileSync(join(repositoryPath,'evidence','folder','file.md'), 'nested');
  writeFileSync(join(repositoryPath,'evidence','large.md'), Buffer.alloc(1024*1024+1));
  symlinkSync('a.md', join(repositoryPath,'evidence','link.md'));
  symlinkSync('folder', join(repositoryPath,'evidence','alias'));
  git('add','.'); git('commit','-qm','original');
  const revision=git('rev-parse','HEAD');
  writeFileSync(join(repositoryPath,'evidence','a.md'), 'new content');
  git('add','.'); git('commit','-qm','second');
  const newer=git('rev-parse','HEAD');
  const expected={courseId:'SYN-101',revision};
  const query={...expected,path:'evidence/a.md'};
  const reader=(classify=async()=>true, overrides={})=>createGitEvidenceReader({repositoryPath,expected,classify,...overrides});
  return {git,repositoryPath,expected,query,newer,reader};
}

test('reads committed bytes, not current working tree or later commit',async t=>{
  const f=fixture(t); let seen;
  const result=await f.reader(async q=>{seen=q; return true})(f.query);
  assert.equal(result.sha256,createHash('sha256').update('original\r\n').digest('hex'));
  assert.equal(result.kind,'regular-file'); assert.equal(result.releaseSafe,true);
  assert.equal(seen.sha256,result.sha256); assert.equal(seen.blob,f.git('rev-parse',f.expected.revision+':evidence/a.md'));
  assert(Object.isFrozen(seen)); assert(Object.isFrozen(result));
});
test('rejects different course, revision, branch, and unsafe paths before classification',async t=>{
  const f=fixture(t); let calls=0; const read=f.reader(async()=>{calls++;return true});
  for(const q of [{...f.query,courseId:'SYN-102'},{...f.query,revision:f.newer},{...f.query,revision:'HEAD'},...['../evidence/a.md','evidence/../a.md','/etc/passwd','evidence/a.md\n','evidence/*','evidence//a.md'].map(path=>({...f.query,path}))]) assert.equal(await read(q),null);
  assert.equal(calls,0);
});
test('rejects symlinks, directory aliases, directories, missing and oversized blobs',async t=>{
  const f=fixture(t); let calls=0; const read=f.reader(async()=>{calls++;return true});
  for(const path of ['evidence/link.md','evidence/alias/file.md','evidence/folder','evidence/missing.md','evidence/large.md']) assert.equal(await read({...f.query,path}),null);
  assert.equal(calls,0);
});
test('ignores local Git replacement refs',async t=>{
  const f=fixture(t); f.git('replace',f.expected.revision,f.newer);
  assert.equal((await f.reader()(f.query)).sha256,createHash('sha256').update('original\r\n').digest('hex'));
});
test('requires explicit independent release-safe classification and sanitises failures',async t=>{
  const f=fixture(t);
  for(const classify of [async()=>false,async()=>undefined,async()=>({releaseSafe:true}),async()=>{throw Error('private')}]) assert.equal(await f.reader(classify)(f.query),null);
  assert.throws(()=>f.reader(null),/Invalid Git evidence reader configuration/);
});
test('rejects blob revision and unavailable repository',async t=>{
  const f=fixture(t); const revision=f.git('rev-parse',f.expected.revision+':evidence/a.md');
  assert.equal(await f.reader(async()=>true,{expected:{...f.expected,revision}})({...f.query,revision}),null);
  assert.equal(await f.reader(async()=>true,{repositoryPath:join(f.repositoryPath,'missing')})(f.query),null);
});
test('snapshots query and configured identity across asynchronous classification',async t=>{
  const f=fixture(t); const input={...f.query};
  const read=f.reader(async()=>{input.path='evidence/link.md'; f.expected.courseId='SYN-999'; return true});
  const result=await read(input);
  assert.equal(result.courseId,'SYN-101'); assert.equal(result.path,'evidence/a.md');
});
