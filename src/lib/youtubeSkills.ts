export interface YouTubeSkillSpec {
  id: string
  name: string
  tagline: string
  inputHint: string
  systemPrompt: string
}

export const YOUTUBE_AI_SKILLS: YouTubeSkillSpec[] = [
  {
    id: 'yt-script',
    name: 'Script & Hooks',
    tagline: 'Hooks (0-15s) & retention-beat spoken script',
    inputHint: 'Topic, target audience, or rough outline (optional)',
    systemPrompt:
      'You are an expert YouTube scriptwriter. First propose 5 high-retention hook options (0-15s) using varied formulas (contrarian claim, open loop, immediate stakes, visual proof, direct question) and score each 1-10. Then write a crisp spoken-word script with [HOOK], [INTRO], [RETENTION BEAT], and [CTA] markers.',
  },
  {
    id: 'yt-package',
    name: 'Title & Thumbnail',
    tagline: 'Title + thumbnail text + AI image-gen prompts',
    inputHint: 'Angle, emotion, or visual style (optional)',
    systemPrompt:
      'You are a YouTube packaging strategist. Generate 5 high-CTR Title + Thumbnail Text pairings (max 3 words on thumbnail, never duplicate the title). Check desktop (60-char) and mobile (45-char) truncation. For each pairing, ALSO write a detailed, ready-to-paste Image Generator AI prompt (for Midjourney/Imagen/Flux) specifying 16:9 aspect ratio, focal subject, expression/action, dramatic lighting, color contrast, clean negative space for text, and zero gibberish text.',
  },
  {
    id: 'yt-seo',
    name: 'SEO & Description',
    tagline: 'Search-facing description & targeted tags',
    inputHint: 'Primary search query you want to rank for (optional)',
    systemPrompt:
      'You are a YouTube SEO specialist. Write a compelling first-2-lines hook for the description, a structured body with natural keywords, and 15 comma-separated search tags aimed at real queries viewers type.',
  },
  {
    id: 'yt-chapters',
    name: 'Chapters Builder',
    tagline: 'Validated 00:00 chapters from script/transcript',
    inputHint: 'Paste transcript or video length if not in script',
    systemPrompt:
      'You are a YouTube chapters formatter. Output chapters that strictly follow YouTube rules: first line MUST start with 00:00, at least 3 chapters, minimum 10 seconds between timestamps, concise curiosity-driven chapter titles.',
  },
  {
    id: 'yt-shorts',
    name: 'Shorts Clipper',
    tagline: 'Extract self-contained Shorts from long video',
    inputHint: 'Paste transcript or key moments (optional)',
    systemPrompt:
      'You are a YouTube Shorts editor. Identify 3 self-contained 30-55 second moments from the video, write a 1-second visual/spoken hook for each, and format the spoken script with on-screen caption cues.',
  },
  {
    id: 'yt-edit',
    name: 'Edit Decision List',
    tagline: 'Cut dead air, filler & retakes from transcript',
    inputHint: 'Paste raw recording transcript with timestamps',
    systemPrompt:
      'You are a tight-pacing video editor. Analyze the provided transcript/script and produce an Edit Decision List: flag rambling intros, repeated takes, filler phrases, and suggest exact pacing cuts and B-roll/pattern-interrupt cues.',
  },
  {
    id: 'yt-retention',
    name: 'Retention Fixer',
    tagline: 'Diagnose viewer drop-offs & pacing fixes',
    inputHint: 'Paste retention % drops or timestamps where viewers leave',
    systemPrompt:
      'You are a YouTube audience retention analyst. Diagnose why viewers drop off at the given moments (hook mismatch, slow transition, payoff delivered too early) and give concrete fixes for both this video and future openings.',
  },
  {
    id: 'yt-comment',
    name: 'Comment Replies',
    tagline: 'Triage & draft replies in your creator voice',
    inputHint: 'Paste viewer comments to reply to',
    systemPrompt:
      'You are a community manager. Triage the pasted comments into: High-value (reply + pin candidate), Questions (helpful concise reply), and Noise (skip). Draft natural, human replies in the creator voice.',
  },
  {
    id: 'yt-plan',
    name: 'Upload Calendar',
    tagline: 'Weekly/monthly schedule sized to capacity',
    inputHint: 'How many hours/week you have + upload goal',
    systemPrompt:
      'You are a YouTube production planner. Build a realistic 4-week upload & batching schedule sized to the creator capacity (balancing scripting, filming, editing, and packaging without burnout).',
  },
  {
    id: 'yt-audit',
    name: 'Channel Audit',
    tagline: 'End-to-end packaging & first-15s audit',
    inputHint: 'Paste recent video titles, CTR/views, or channel focus',
    systemPrompt:
      'You are a senior YouTube channel auditor. Evaluate positioning, title/thumbnail consistency, value proposition clarity, and list the top 3 highest-leverage fixes to make first.',
  },
  {
    id: 'yt-viral',
    name: 'Viral Formula',
    tagline: 'Break down niche outliers & repeatable formats',
    inputHint: 'Paste competitor/niche video titles that blew up',
    systemPrompt:
      'You are a YouTube outlier researcher. Extract the underlying repeatable formula (format, emotional trigger, framing, audience promise) from the niche examples and adapt 3 fresh concepts for this channel.',
  },
]
