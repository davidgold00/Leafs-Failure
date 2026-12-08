export interface GroundingSource {
  title: string;
  url: string;
}

export interface AnalystResponse {
  text: string;
  sources: GroundingSource[];
  searchQueries: string[];
  grounded: boolean;
  model: string;
  timestamp: string;
}

export const PRESET_ANALYST_QUERIES = [
  {
    id: 'verify-roster-coach',
    label: 'Verify Current Leafs Head Coach & Roster (Real-Time)',
    category: 'Live Verification',
    prompt: 'Verify the current Toronto Maple Leafs head coach, coaching staff, active captain, and key roster forwards and defensemen using live Google Search.',
  },
  {
    id: 'current-standings-pace',
    label: 'Current Season Standings & Playoff Probability',
    category: 'Live Standings',
    prompt: 'What are the Toronto Maple Leafs current regular season standings, point pace, power play rank, and current playoff trajectory?',
  },
  {
    id: 'matthews-dropoff',
    label: 'Auston Matthews Playoff Scoring Paradox',
    category: 'Playoff Forensics',
    prompt: 'Why does Auston Matthews\' scoring rate collapse in playoff Games 5-7? Analyze his 5v5 shooting percentage, inner-slot shot share, and matchup shadowing.',
  },
  {
    id: 'marner-vegas-impact',
    label: 'Mitch Marner in Vegas vs Toronto Playoff Legacy',
    category: 'Roster & Cap',
    prompt: 'Evaluate Mitch Marner\'s departure to the Vegas Golden Knights ($12M AAV) and compare his elimination game scoring in Toronto (1 goal in 12 games) with Vegas\' championship cap allocation model.',
  },
  {
    id: 'recent-trades',
    label: 'Recent Leafs Transactions',
    category: 'Trade Intelligence',
    prompt: 'What Toronto Maple Leafs roster transactions can you verify from official NHL sources?',
  },
  {
    id: 'goaltending-vs-champions',
    label: 'Leafs Goaltending vs Stanley Cup Champions',
    category: 'Goaltending',
    prompt: 'Is Toronto playoff goaltending a genuine flaw or a scapegoat? Compare opposing goalies\' .938 SV% against Toronto with the 11.2% net-front screen rate.',
  },
];

/**
 * Queries the full-stack server-side Gemini 3.8 Flash agent equipped with Google Search Grounding.
 */
export async function askPlayoffAnalyst(
  prompt: string,
  history: Array<{ q: string; a: string }> = []
): Promise<AnalystResponse> {
  try {
    const res = await fetch('/api/analyst/query', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        prompt,
        history,
      }),
    });

    if (!res.ok) {
      throw new Error(`Server returned HTTP ${res.status}`);
    }

    const data: AnalystResponse = await res.json();
    return data;
  } catch (err: any) {
    console.warn('Network call to /api/analyst/query failed, utilizing resilient client fallback:', err);
    return {
      text: 'The analyst service could not be reached. No live answer was available.',
      sources: [],
      searchQueries: [],
      grounded: false,
      model: 'Unavailable',
      timestamp: new Date().toISOString(),
    };
  }
}
