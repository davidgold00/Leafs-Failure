import type { GoogleGenAI } from '@google/genai';
import { agentEvidence, replay, validateAgentDecision } from './replayPolicy.ts';

export async function requestReplayOpinion(ai: GoogleGenAI, model: string, input = replay) {
  const response = await ai.models.generateContent({
    model,
    contents: JSON.stringify(agentEvidence(input)),
    config: {
      responseMimeType: 'application/json',
      systemInstruction: [
        'Choose the first topic a hockey analyst should review, not the cause of the loss.',
        'Return exactly {"topic":"finishing"|"five"|"power"|null,"ids":[...]} and nothing else.',
        'Use only the supplied evidence; cite three different games, with one listed ID per game.',
        'For five or power, all IDs must be from that state. For finishing they may be mixed.',
        'A higher loss shows a larger deterioration; a negative loss indicates improvement.',
        'Avoid over-representing one game and inspect the omit-one sensitivity.',
        'Do not treat the goals-minus-expected gap as proof of skater or goalie effects.',
        'If the evidence is insufficient, return {"topic":null,"ids":[]}.',
      ].join(' '),
    },
  });
  return validateAgentDecision(JSON.parse(response.text || 'null'), input);
}
