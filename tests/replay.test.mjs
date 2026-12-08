import assert from 'node:assert/strict';
import { test } from 'node:test';
import { replay, rulesDecision, validateAgentDecision } from '../src/data/replayPolicy.ts';

test('Boston scores, signed decomposition and sensitivity agree with the frozen packet', () => {
  assert.deepEqual(replay.games.map(g => [g.goals, g.against]), [[1,5],[3,2],[2,4],[1,3],[2,1],[2,1],[1,2]]);
  assert.equal(replay.regular.games, 82);
  const inScopeGoals = row => row.offense.five.goals + row.offense.power.goals;
  const actualDrop = inScopeGoals(replay.regular)/82 - replay.games.reduce((sum,g) => sum+inScopeGoals(g),0)/7;
  assert.ok(Math.abs(Object.values(replay.losses).reduce((a,b)=>a+b,0)-actualDrop)<2e-6);
  assert.deepEqual(replay.omitOne, Array(7).fill('finishing'));
  assert.equal(rulesDecision().topic, 'finishing');
  assert.deepEqual(rulesDecision().ids, ['g1-751','g5-1005','g2-202']);
});

test('every moment points to a real game in the packet and a unique event ID', () => {
  assert.equal(new Set(replay.moments.map(m=>m.id)).size,replay.moments.length);
  for (const m of replay.moments) {
    assert.equal(m.gameId,replay.games[m.game-1].id);
    assert.equal(m.source,`https://api-web.nhle.com/v1/gamecenter/${m.gameId}/play-by-play`);
    assert.equal(m.id,`g${m.game}-${m.eventId}`);
  }
});

test('agent may choose verified moments or abstain, but cannot invent evidence', () => {
  const decision = rulesDecision();
  assert.deepEqual(validateAgentDecision(decision), decision);
  assert.deepEqual(validateAgentDecision({topic:null,ids:[]}),{topic:null,ids:[]});
  assert.equal(validateAgentDecision({...decision,text:'false claim'}), null);
  assert.equal(validateAgentDecision({topic:'power',ids: decision.ids}),null);
  assert.equal(validateAgentDecision({topic:'finishing',ids:['g1-751','g1-168','g2-202']}),null);
  assert.equal(validateAgentDecision({topic:'finishing',ids:['g99-99','g5-1005','g2-202']}),null);
  assert.equal(validateAgentDecision({topic:'finishing',ids:Array(3).fill('g1-751')}),null);
  assert.equal(validateAgentDecision({topic:'five',ids:decision.ids}),null);
  assert.equal(validateAgentDecision({topic:null,ids:decision.ids}),null);
});

test('model adapter sends the fixed evidence and gates its response without a live API', async () => {
  const { requestReplayOpinion } = await import('../src/data/replayAgent.ts');
  const fake = (value) => ({models:{generateContent:async cfg=>{
    const sent=JSON.parse(cfg.contents);
    assert.equal(sent.series,'2023–24: TOR vs. BOS');
    assert.equal(sent.moments.length,14);
    assert.equal(cfg.config.responseMimeType,'application/json');
    return {text:JSON.stringify(value)};
  }}});
  const decision=rulesDecision();
  assert.deepEqual(await requestReplayOpinion(fake(decision),'mock-model'),decision);
  assert.equal(await requestReplayOpinion(fake({...decision,claim:'unsourced'}),'mock-model'),null);
});

test('four held-out series use the same packet shape and never substitute a repeat game', async () => {
  const { readFile, readdir } = await import('node:fs/promises');
  const dir = new URL('replay-holdout/',import.meta.url);
  const names = (await readdir(dir)).filter(f=>f.endsWith('.json'));
  assert.equal(names.length,4);
  for(const name of names) {
    const packet=JSON.parse(await readFile(new URL(name,dir),'utf-8'));
    assert.notEqual(packet.team,'TOR');
    assert.equal(packet.regular.games,82);
    assert.equal(packet.games.length,packet.omitOne.length);
    const decision=rulesDecision(packet);
    if (decision.topic && decision.ids.length===3) assert.deepEqual(validateAgentDecision(decision,packet),decision);
  }
});
