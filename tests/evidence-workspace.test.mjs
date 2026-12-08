import assert from 'node:assert/strict';
import { test } from 'node:test';
import ledger from '../src/data/officialPlayoffLedger.json' with { type: 'json' };
import { defaultReplayId, isReplayCaseId, replayCases } from '../src/data/replayCatalog.ts';
import { breakdownFor, scenarioDecision, topicFromBreakdown, validateAgentDecision } from '../src/data/replayPolicy.ts';

test('ledger covers every audited matchup and reconciles official game scores',()=>{
  const seen=new Set();
  const all=ledger.flatMap(s=>s.games);
  assert.equal(all.length,70);
  assert.equal(ledger.length,11);
  assert.deepEqual(ledger.filter(s=>s.wins>s.losses).map(s=>[s.year,s.team]),[[2023,'TBL'],[2025,'OTT']]);
  assert.equal(ledger.find(s=>s.year===2020).round,0);
  for(const s of ledger) {
    for(const game of s.games) {
      assert.ok(!seen.has(game.id));
      seen.add(game.id);
    }
    assert.equal(s.games.reduce((n,g)=>n+g.goals,0),s.goals);
    assert.equal(s.games.reduce((n,g)=>n+g.against,0),s.against);
    assert.equal(s.games.filter(g=>g.goals>g.against).length,s.wins);
    assert.equal(s.games.filter(g=>g.goals<g.against).length,s.losses);
  }
  for(const { packet } of Object.values(replayCases)) {
    const lookup=ledger.find(s=>s.games[0].id===packet.games[0].id);
    assert.deepEqual(packet.games.map(g=>[g.id,g.goals,g.against]),lookup.games.map(g=>[g.id,g.goals,g.against]));
  }
});

test('each what-if result recomputes correctly without an excluded game in its queue',()=>{
  for(const { packet } of Object.values(replayCases)) {
    const all=breakdownFor(packet);
    for(const k of Object.keys(all)) assert.ok(Math.abs(all[k]-packet.losses[k])<2e-6);
    for(const g of packet.games) {
      const changed=breakdownFor(packet,g.number);
      assert.equal(topicFromBreakdown(changed),packet.omitOne[g.number-1]);
      const scenario=scenarioDecision(packet,g.number);
      assert.ok(scenario.ids.every(id=>packet.moments.find(m=>m.id===id).game!==g.number));
    }
  }
});

test('Florida abstains while Boston has a shortlist; only the two named case IDs route',()=>{
  const florida=replayCases['florida-2025'].packet;
  const boston=replayCases[defaultReplayId].packet;
  assert.equal(scenarioDecision(boston).topic,'finishing');
  assert.deepEqual(scenarioDecision(florida),{topic:null,ids:[]});
  assert.equal(scenarioDecision(florida,2).topic,'finishing');
  assert.equal(scenarioDecision(florida,3).topic,'five');
  assert.equal(validateAgentDecision(scenarioDecision(boston),florida),null);
  for(const bad of [null,{},"__proto__","toString","BOS","florida-2024"]) assert.equal(isReplayCaseId(bad),false);
});
