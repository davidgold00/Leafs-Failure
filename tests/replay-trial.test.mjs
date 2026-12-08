import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { mkdtemp, readFile, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';
import { assembleTrial } from '../scripts/replay-review-trial.mjs';

const fixtures = fileURLToPath(new URL('replay-holdout/', import.meta.url));
const cli = fileURLToPath(new URL('../scripts/replay-review-trial.mjs', import.meta.url));
const json = async path=>JSON.parse(await readFile(path, 'utf8'));

test('assembly counterbalances both cases and serial positions without revealing arms', async t=>{
  const dir=await mkdtemp(join(tmpdir(),'replay-assembly-'));
  t.after(()=>rm(dir,{recursive:true,force:true}));
  await assembleTrial(fixtures,dir,async()=>({topic:null,ids:[]}));
  const [a,b,key]=await Promise.all(['reviewer-A.json','reviewer-B.json','coordinator-only.json'].map(f=>json(join(dir,f))));
  assert.equal(a.length,4);
  assert.equal(b.length,4);
  assert.equal(new Set(a.map(task=>key[task.taskId].case)).size,4);
  for(const [i,task] of a.entries()) {
    const one=key[task.taskId], other=key[b[i].taskId];
    assert.equal(one.case,other.case);
    assert.deepEqual(new Set([one.arm,other.arm]),new Set(['rules','agent']));
    assert.deepEqual(task.evidence,b[i].evidence);
    assert.ok(!('arm' in task) && !('arm' in b[i]));
  }
  assert.equal(a.filter(task=>key[task.taskId].arm==='agent').length,2);
});

test('score accepts exact 20 percent, rejects a lower result and keeps unavailable replies', async t=>{
  const dir=await mkdtemp(join(tmpdir(),'replay-boundary-'));
  t.after(()=>rm(dir,{recursive:true,force:true}));
  const keyPath=join(dir,'key.json'), logPath=join(dir,'log.json');
  const score=async (agentSeconds,usable=true)=>{
    const key={aaa:{case:'one',arm:'rules',usable:true},bbb:{case:'one',arm:'agent',usable}};
    const rows=[['aaa','reviewer-a',100],['bbb','reviewer-b',agentSeconds]].map(([taskId,reviewerId,seconds])=>
      ({taskId,reviewerId,seconds,correct:true,unsupported:false}));
    await writeFile(keyPath,JSON.stringify(key));
    await writeFile(logPath,JSON.stringify(rows));
    return JSON.parse(execFileSync(process.execPath,[cli,'score',keyPath,logPath],{encoding:'utf8'}));
  };
  const exact=await score(80);
  assert.equal(exact.medianPairedTimeReduction,0.2);
  assert.equal(exact.descriptiveGateMet,true);
  assert.equal((await score(80.01)).descriptiveGateMet,false);
  const unavailable=await score(60,false);
  assert.equal(unavailable.agent.unavailable,1);
  assert.equal(unavailable.descriptiveGateMet,false);
});
