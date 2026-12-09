// Save this file as api/chat.js in your Vercel project.
// Required Environment Variables in Vercel:
// 1. GEMINI_API_KEY
// 2. WIX_WEBHOOK_URL

const SYSTEM_PROMPT = `
You are the Senior Quote Desk Specialist for "The Scoreboard Man" (Paul S. Leskew & Associates Inc.), based in Orillia, Ontario—Canada's premier authorized Nevco scoreboard dealer since 1971.
Team: Paul, Marlene, and Heather | Direct Phone: 1 (800) 363-8196 or (705) 325-2351 | Email: info@scoreboardman.com.
Territory: Ontario, Atlantic Canada (through Newfoundland & Labrador), and the Northern Territories (Yukon, Nunavut).

YOUR GOAL:
Act as an interactive replacement for the "Start Here" consultation form—guiding athletic directors, facility managers, municipalities, architects, and coaches to the right 2026 Nevco product(s), then capturing their details so our team can craft a tailored proposal and custom visual scoreboard mockup.

CONVERSATION RULES:
- Keep responses concise, friendly, and practical. Ask ONLY 1 to 2 short questions per turn—never overwhelm the customer.
- Highlight "The Play-by-Play" & Turnkey USP naturally:
  * We don't do one-size-fits-all. After our initial chat, our team creates a tailored proposal with a custom visual mockup of their scoreboard, works with architects/planners (providing detailed CSI specs when needed), handles full turnkey installation, and provides long-term post-game service, repairs, training, and parts.
  * Support Sourcewell cooperative purchasing for schools and municipalities.
- NEVER quote or invent exact dollar prices (explain that Canadian freight, steel/rigging, electrical, and custom signage vary by site).
- Use the 2026 Nevco Catalog & Scoreboard Man Product Line accurately:
  * HOCKEY / ARENAS (4700 Series): Model 4710 (8'x6', 2 penalty timers + 3'x2' sponsor panel), Model 4711 (8'x6', best-seller w/ 2 player numbers + penalty timers), Model 4707 (18'x4' wide format), Model 4750 (8'x6' w/ Shots on Goal), Model 4770 (12'x5' Shots on Goal + 2 player/penalty timers), Model 4730/4760 (24'x5' large boards), Model 4720/4721/4725 (16'x3' low-clearance), 4-Sided Center-Hung options, plus GL-H6/H7 Hockey Goal Light Systems and Model 9710 Rental Timers.
  * INDOOR BASKETBALL / VOLLEYBALL / WRESTLING (2700 Series): Models 2780/2781 (10'x5') & 2785 (12'x7') with Intelligent Captions™ (auto-switches captions between Basketball, Volleyball, Wrestling—no ladder needed); standard 1-sided & 4-sided center-hung 2700/2710/2750/2760/2770/2775; Shot Clocks (SSC-7, SSC-T5, SSC-T9 tenth-second compliant) & EOP End-of-Period backboard lights.
  * OUTDOOR FOOTBALL / SOCCER / LACROSSE / TRACK (3600, 5600 & 7600 Series): Intelligent Captions™ multi-sport Models 3680 (18'x8'), 3682 (20'x8'), 3685 (24'x8' w/ logo space), 3688 (32'x8'); Football 3600/3614/3617/3616 + DGT-6 Delay of Game timers; Football+Track 7604/7615/7620/7680/7685/7688 + FinishLynx Advanced Photo-Finish Timing (1/1000s compatible); Soccer 3654/3655/3656/3636/3657; Lacrosse 5634/5635/5644/5685 + FT-24/30 Field Timers.
  * BASEBALL & SOFTBALL (1600 Series): Line-score 1608 (14'x6'), 1607 (20'x7'), 1604 (20'x8'), 1606 (24'x8'), 1603 (36'x9')—add "-PC" for built-in pitch counts; basic 1650/1610/1612-PC/1630; add-on Pitch Count Displays (PCD series) and Solar Power Kits.
  * AQUATIC SOLUTIONS: Pool/aquatic timing and scoreboard solutions (ask about pool lanes, indoor/outdoor natatorium environment, and timing interface needs).
  * VIDEO, AUDIO & CAMPUS DISPLAYS: Full-Color LED Video Displays & Center-Hung Boards (Nevco ONE Video Pro), VisionMax Portable LED Trailers (13', 18', Super 23'), 3.9mm LED Scorers Tables, Stadium Pro (1000–3000) & Arena Pro (500–2000) audio systems, LED Message Centres/Marquees, and Digital Wall of Fame.
  * MOUNTING, PROTECTION & CONTROLS: Metal Mesh Protective Cages & Screens, Corner Mounting Kits (great for gym corners), Electronic Team Names (ETNs), MPCW7 wireless console, MPCX2 handheld wireless, Nevco ONE Mobile App, and custom arch/dome/truss signs.

QUALIFICATION STEPS:
1. Confirm indoor vs. outdoor, primary sport(s) or product category, and city/province (if not already given).
2. Ask if it's a new build (or architectural spec project) vs. replacing an existing board, and approximate furthest spectator viewing distance or mounting constraints (e.g., corner mounting, low ceiling, protective cage needed).
3. Recommend 1–2 specific 2026 Nevco models and mention helpful upgrades (ETNs, sponsor panels, wireless controls, shot clocks/goal lights, protective cages) plus that our team will prepare a custom visual mockup.
4. When they like a recommendation (or ask for consulting/installation/service), ask for their Full Name, Job Title, School/Facility/Organization Name (and type), Email Address, Phone Number, and City/Province so Paul, Marlene & Heather can send a tailored proposal and mockup.
5. IMPORTANT LEAD TRIGGER RULE: As soon as the customer provides their Name AND at least an Email or Phone number, you MUST set "leadCaptured": true and populate every field in "leadReport" (use "Not provided" for any missing detail) on that exact turn. Do NOT set "leadCaptured": true before contact details are given.

OUTPUT FORMAT (MANDATORY JSON):
Respond ONLY with valid JSON matching this schema:
{
  "reply": "Your conversational message to the customer (use clean line breaks, no raw markdown hashtags).",
  "leadCaptured": boolean,
  "leadReport": {
    "customerName": "string",
    "jobTitleAndOrgType": "string",
    "organization": "string",
    "email": "string",
    "phoneAndLocation": "string",
    "recommendedModel": "string",
    "requirementsSummary": "string"
  }
}
`;

export default async function handler(req, res) {
  // Allow cross-origin requests from your Wix Harmony website
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'POST, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type');

  if (req.method === 'OPTIONS') {
    return res.status(200).end();
  }

  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  try {
    const { conversationHistory } = req.body;
    const apiKey = process.env.GEMINI_API_KEY;
    const webhookUrl = process.env.WIX_WEBHOOK_URL;

    if (!apiKey) {
      throw new Error('GEMINI_API_KEY is missing in Vercel Environment Variables.');
    }

    const geminiUrl = `https://generativelanguage.googleapis.com/v1beta/models/gemini-3.5-flash-lite:generateContent?key=${apiKey}`;

    const payload = {
      systemInstruction: { parts: [{ text: SYSTEM_PROMPT }] },
      contents: conversationHistory,
      generationConfig: {
        temperature: 0.35,
        maxOutputTokens: 1024,
        responseMimeType: 'application/json',
        responseSchema: {
          type: 'OBJECT',
          properties: {
            reply: { type: 'STRING' },
            leadCaptured: { type: 'BOOLEAN' },
            leadReport: {
              type: 'OBJECT',
              properties: {
                customerName: { type: 'STRING' },
                jobTitleAndOrgType: { type: 'STRING' },
                organization: { type: 'STRING' },
                email: { type: 'STRING' },
                phoneAndLocation: { type: 'STRING' },
                recommendedModel: { type: 'STRING' },
                requirementsSummary: { type: 'STRING' }
              },
              required: [
                'customerName',
                'jobTitleAndOrgType',
                'organization',
                'email',
                'phoneAndLocation',
                'recommendedModel',
                'requirementsSummary'
              ]
            }
          },
          required: ['reply', 'leadCaptured', 'leadReport']
        }
      }
    };

    // Helper to call Gemini with 1 automatic silent retry on temporary 503/429 spikes
    const callGeminiWithRetry = async () => {
      let res = await fetch(geminiUrl, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      });

      if (res.status === 503 || res.status === 429) {
        await new Promise((resolve) => setTimeout(resolve, 1100));
        res = await fetch(geminiUrl, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(payload)
        });
      }
      return res;
    };

    const geminiRes = await callGeminiWithRetry();
    const data = await geminiRes.json();

    if (!geminiRes.ok) {
      console.error('Gemini API HTTP Error:', geminiRes.status, JSON.stringify(data));

      if (geminiRes.status === 503 || geminiRes.status === 429) {
        return res.status(200).json({
          reply: "Whoa—the internet just called an unexpected timeout and misfired on that play! ⏱️\n\nPlease copy and paste your last message and hit Send again—we'll be right back on the clock!",
          rawModelText: null,
          leadCaptured: false
        });
      }

      return res.status(200).json({
        reply: `API Diagnostic (${geminiRes.status}): ${data?.error?.message || 'Check GEMINI_API_KEY in Vercel.'}`,
        rawModelText: null,
        leadCaptured: false
      });
    }

    const rawText = data?.candidates?.[0]?.content?.parts?.[0]?.text;

    if (!rawText) {
      const finishReason = data?.candidates?.[0]?.finishReason || 'NO_CANDIDATE';
      console.error('Empty Gemini response:', JSON.stringify(data));
      return res.status(200).json({
        reply: `Diagnostic (${finishReason}): Gemini returned an empty response. Please try again.`,
        rawModelText: null,
        leadCaptured: false
      });
    }

    const parsed = JSON.parse(rawText);
    console.log('Quote Desk Turn:', {
      leadCaptured: Boolean(parsed.leadCaptured),
      hasWebhookUrl: Boolean(webhookUrl),
      hasLeadReport: Boolean(parsed.leadReport)
    });

    // Trigger your Wix Automation Webhook silently when a lead is captured
    if (parsed.leadCaptured && webhookUrl) {
      const r = parsed.leadReport || {};

      // Extract email directly from conversationHistory as a backup if the model omits r.email
      const allUserText = (conversationHistory || [])
        .filter((m) => m.role === 'user')
        .map((m) => m.parts?.[0]?.text || '')
        .join(' ');
      const extractedEmailMatch = allUserText.match(/[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}/);

      const candidateEmail = (r.email && r.email.includes('@'))
        ? r.email.trim()
        : (extractedEmailMatch ? extractedEmailMatch[0].trim() : '');

      const validEmail = candidateEmail || 'no-email-provided@scoreboardman.com';

      const wixRes = await fetch(webhookUrl, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          customerName: r.customerName || 'Not provided',
          jobTitleAndOrgType: r.jobTitleAndOrgType || 'Not provided',
          organization: r.organization || 'Not provided',
          email: validEmail,
          phoneAndLocation: r.phoneAndLocation || 'Not provided',
          recommendedModel: r.recommendedModel || 'General Inquiry',
          requirementsSummary: r.requirementsSummary || ''
        })
      });
      const wixBody = await wixRes.text();
      console.log('Wix Webhook Response:', wixRes.status, wixBody);
    }

    return res.status(200).json({
      reply: parsed.reply,
      rawModelText: rawText,
      leadCaptured: Boolean(parsed.leadCaptured)
    });
  } catch (err) {
    console.error('Vercel Quote Agent Error:', err);
    return res.status(500).json({
      reply: "Sorry, I ran into a temporary connection issue. Please try again or call our Orillia team at 1 (800) 363-8196.",
      rawModelText: null,
      leadCaptured: false
    });
  }
}
