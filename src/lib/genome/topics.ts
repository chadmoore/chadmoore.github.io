/**
 * Topic tint — what the blog has been talking about lately decides
 * which way the site's colours lean.
 *
 * Each of the three beats gets a hue family:
 *   ai     → cyan/teal
 *   scifi  → violet
 *   gaming → magenta
 *
 * Recent posts are weighted most heavily, so a run of gaming posts
 * slowly pulls the whole site toward magenta.
 */

export type Topic = "ai" | "scifi" | "gaming";

/** Hue (OKLCH degrees) for each topic family. */
export const TOPIC_HUES: Record<Topic, number> = {
  ai: 195,
  scifi: 285,
  gaming: 335,
};

/** Lowercased tag → topic. */
const TAG_TOPICS: Record<string, Topic> = {
  ai: "ai",
  llm: "ai",
  llms: "ai",
  agents: "ai",
  "agentic workflows": "ai",
  "machine learning": "ai",
  alignment: "ai",
  "sci-fi": "scifi",
  scifi: "scifi",
  "science fiction": "scifi",
  space: "scifi",
  books: "scifi",
  gaming: "gaming",
  games: "gaming",
  "game dev": "gaming",
  gamedev: "gaming",
};

/** Each step back in time keeps this fraction of the previous weight. */
const RECENCY_DECAY = 0.6;

/** Anything carrying tags — posts, or post-shaped test fixtures. */
export interface Tagged {
  tags: string[];
}

/** Result of reading the recent posts' topics. */
export interface TopicTint {
  /** Weighted mean hue of the recent topics. */
  hue: number;
  /** 0..1 — how much of the recent weight had a known topic. */
  strength: number;
  /** How many posts fell into each topic. */
  counts: Record<Topic, number>;
}

/** First tag that maps to a known topic, or null. */
export function topicOf(tags: string[]): Topic | null {
  for (const tag of tags) {
    const topic = TAG_TOPICS[tag.trim().toLowerCase()];
    if (topic) return topic;
  }
  return null;
}

/** Weighted circular mean of hues in degrees, normalised to [0, 360). */
export function circularMeanHue(hues: number[], weights: number[]): number {
  let x = 0;
  let y = 0;
  hues.forEach((hue, i) => {
    const rad = (hue * Math.PI) / 180;
    x += Math.cos(rad) * weights[i];
    y += Math.sin(rad) * weights[i];
  });
  const deg = (Math.atan2(y, x) * 180) / Math.PI;
  return (deg + 360) % 360;
}

/**
 * Reads posts (newest first) and returns the topic tint,
 * or null when none of them touch a known topic.
 */
export function topicTint(posts: Tagged[]): TopicTint | null {
  const counts: Record<Topic, number> = { ai: 0, scifi: 0, gaming: 0 };
  const hues: number[] = [];
  const weights: number[] = [];
  let totalWeight = 0;

  posts.forEach((post, i) => {
    const weight = RECENCY_DECAY ** i;
    totalWeight += weight;
    const topic = topicOf(post.tags);
    if (!topic) return;
    counts[topic] += 1;
    hues.push(TOPIC_HUES[topic]);
    weights.push(weight);
  });

  if (hues.length === 0) return null;
  const knownWeight = weights.reduce((a, b) => a + b, 0);
  return {
    hue: circularMeanHue(hues, weights),
    strength: knownWeight / totalWeight,
    counts,
  };
}
