/** Build blinded paired trial packets and summarize reviewer logs. No model calls unless requested. */
import { readdir, readFile, writeFile, mkdir } from 'node:fs/promises';
import { createHash } from 'node:crypto';
import { join } from 'node:path';
import { agentEvidence, rulesDecision } from '../src/data/replayPolicy.ts';

const [action, input, output] = process.argv.slice(2);
const read = async path => JSON.parse(await readFile(path,'utf8'));
const writers = (file, data) => writeFile(file, JSON.stringify(data,null,2)+'\n');
export async function assembleTrial(input, output, getOpinion) {
  await mkdir(output, {recursive:true});
  const lists=[[],[]], key={};
  for (const [i,file] of (await readdir(input)).filter(f=>f.endsWith('.json')).sort().entries()) {
    const packet=await read(join(input,file));
    const base=rulesDecision(packet);
    let aiResult;
    // A failed or invalid reply is kept in the AI arm, never silently replaced by rules.
    try { aiResult=await getOpinion(packet); } catch { aiResult=null; }
    for (let r=0;r<2;r++) {
      const arm=(r+i)%2===0?'rules':'agent';
      const taskId=createHash('sha256').update(`${file}:${arm}`).digest('hex').slice(0,12);
      key[taskId]={case:file,arm,usable:arm==='rules'||aiResult!==null};
      lists[r].push({taskId,evidence:agentEvidence(packet),
        shortlist:arm==='rules'?base:aiResult, events:packet.moments.map(({id,source,eventId})=>({id,source,eventId}))});
    }
  }
  await writers(join(output,'reviewer-A.json'),lists[0]);
  // Keep the same case order; the two arms are complementary at every position.
  await writers(join(output,'reviewer-B.json'),lists[1]);
  await writers(join(output,'coordinator-only.json'),key);
}

if (import.meta.main && action === 'assemble') {
  if (!input || !output || !process.env.REPLAY_GEMINI_MODEL || !process.env.GEMINI_API_KEY) {
    throw Error('Usage: assemble CASE_DIR OUT_DIR; explicitly configure both replay provider variables.');
  }
  const { GoogleGenAI } = await import('@google/genai');
  const { requestReplayOpinion } = await import('../src/data/replayAgent.ts');
  const ai = new GoogleGenAI({apiKey:process.env.GEMINI_API_KEY});
  await assembleTrial(input, output, packet=>requestReplayOpinion(ai,process.env.REPLAY_GEMINI_MODEL,packet));
} else if (import.meta.main && action==='score') {
  if(!input||!output) throw Error('Usage: score COORDINATOR_KEY REVIEW_LOG');
  const key=await read(input), log=await read(output);
  const pairs=new Map(), seen=new Set();
  for(const row of log) {
    const info=key[row.taskId];
    if(!info || typeof row.reviewerId!=='string'||!row.reviewerId || !Number.isFinite(row.seconds)||row.seconds<=0 ||
      typeof row.correct!=='boolean' || typeof row.unsupported!=='boolean') throw Error('Invalid review record');
    const k=`${row.reviewerId}:${info.case}`;
    if(seen.has(k)) throw Error('A reviewer may see each case only once');
    seen.add(k);
    if(!pairs.has(info.case)) pairs.set(info.case,{rules:[],agent:[]});
    pairs.get(info.case)[info.arm].push({...row, usable:info.usable});
  }
  const median = a => { const s=[...a].sort((x,y)=>x-y); return(s[Math.floor(s.length/2)]+s[Math.floor((s.length-1)/2)])/2; };
  const cases=[...pairs.values()];
  const totalCases=new Set(Object.values(key).map(k=>k.case)).size;
  if(cases.length!==totalCases||cases.some(c=>!c.rules.length||!c.agent.length)) throw Error('Each case needs both trial arms');
  const all=arm=>cases.flatMap(c=>c[arm]);
  const summary=arm=>{
    const rows=all(arm);
    return { reviews:rows.length, accuracy:rows.filter(r=>r.correct).length/rows.length,
      unsupported:rows.filter(r=>r.unsupported).length, unavailable:rows.filter(r=>!r.usable).length };
  };
  const reduction=median(cases.map(c=>{
    const rulesTime=median(c.rules.map(r=>r.seconds));
    const agentTime=median(c.agent.map(r=>r.seconds));
    return (rulesTime-agentTime)/rulesTime;
  }));
  const rules=summary('rules'), agent=summary('agent');
  console.log(JSON.stringify({cases:cases.length,medianPairedTimeReduction:reduction,rules,agent,
    descriptiveGateMet:reduction>=0.2-1e-12&&agent.accuracy>=rules.accuracy&&agent.unsupported===0&&agent.unavailable===0},null,2));
} else if (import.meta.main) throw Error('Usage: replay-review-trial.mjs assemble CASE_DIR OUT_DIR | score COORDINATOR_KEY REVIEW_LOG');
