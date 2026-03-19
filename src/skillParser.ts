import * as fs from 'fs';
import * as path from 'path';

export interface SkillInfo {
  name: string;
  description: string;
  argumentHint?: string;
  filePath: string;
}

const FRONTMATTER_RE = /^---\s*\n([\s\S]*?)\n---/;

function extractField(frontmatter: string, key: string): string | undefined {
  const re = new RegExp(`^${key}:\\s*(.+)$`, 'm');
  const m = frontmatter.match(re);
  if (!m) { return undefined; }
  return m[1].trim().replace(/^["']|["']$/g, '');
}

export function parseSkillFile(filePath: string): SkillInfo | undefined {
  let content: string;
  try {
    content = fs.readFileSync(filePath, 'utf-8');
  } catch {
    return undefined;
  }

  const match = content.match(FRONTMATTER_RE);
  if (!match) { return undefined; }

  const fm = match[1];
  const name = extractField(fm, 'name');
  const description = extractField(fm, 'description');
  if (!name) { return undefined; }

  return {
    name,
    description: description ?? '',
    argumentHint: extractField(fm, 'argument-hint'),
    filePath,
  };
}

// Scan a directory for subdirectories containing SKILL.md.
export function discoverSkills(dir: string): SkillInfo[] {
  if (!fs.existsSync(dir)) { return []; }

  let entries: fs.Dirent[];
  try {
    entries = fs.readdirSync(dir, { withFileTypes: true });
  } catch {
    return [];
  }

  const skills: SkillInfo[] = [];
  for (const entry of entries) {
    if (!entry.isDirectory()) { continue; }
    const skillFile = path.join(dir, entry.name, 'SKILL.md');
    const info = parseSkillFile(skillFile);
    if (info) { skills.push(info); }
  }

  return skills.sort((a, b) => a.name.localeCompare(b.name));
}
