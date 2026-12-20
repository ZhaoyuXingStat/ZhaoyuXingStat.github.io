import assert from 'node:assert/strict';
import { readdir, readFile, stat } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { comparePhotos, parsePhotoFilename } from './photo-filename.mjs';

const defaultRoot = fileURLToPath(new URL('..', import.meta.url));
const idPattern = /^[a-zA-Z0-9]+(?:-[a-zA-Z0-9]+)*$/;
const arxivPattern = /^(?:\d{4}\.\d{4,5}|[A-Za-z.-]+\/\d{7})(?:v[1-9]\d*)?$/;

export async function readJson(filename, fallback) {
  try { return JSON.parse(await readFile(filename, 'utf8')); }
  catch (error) {
    if (error.code === 'ENOENT' && fallback !== undefined) return fallback;
    throw new Error(`${filename}: ${error.message}`);
  }
}

export async function requireFile(filename, label = filename) {
  const info = await stat(filename).catch(() => null);
  assert.ok(info?.isFile() && info.size > 0, `Missing or empty file: ${label}`);
}

function object(value, label) {
  assert.ok(value && typeof value === 'object' && !Array.isArray(value), `${label} must be an object`);
}

function string(value, label, required = false) {
  assert.equal(typeof value, 'string', `${label} must be a string${required ? '' : '; use "" for an optional empty field'} (do not remove it or use null)`);
  assert.ok(!required || value.trim(), `${label} cannot be empty`);
}

function strings(value, label) {
  assert.ok(Array.isArray(value), `${label} must be an array (use [] when empty)`);
  value.forEach((item, index) => string(item, `${label}[${index}]`, true));
  assert.equal(new Set(value).size, value.length, `${label} contains duplicate entries`);
}

function records(value, label) {
  assert.ok(Array.isArray(value), `${label} must be an array`);
  const ids = new Set();
  value.forEach((item, index) => {
    object(item, `${label}[${index}]`);
    assert.ok(typeof item.id === 'string' && idPattern.test(item.id), `${label}[${index}].id must contain letters, digits, and single hyphens`);
    assert.ok(!ids.has(item.id), `${label} contains duplicate id "${item.id}"`);
    ids.add(item.id);
  });
  return ids;
}

export function validateUrl(value, label, { optional = true, localOnly = false } = {}) {
  string(value, label, !optional);
  if (value === undefined || value === null || value === '') return;
  assert.ok(value === value.trim() && !/[\u0000-\u0020\\]/u.test(value), `${label} contains whitespace or an invalid separator; encode spaces as %20`);
  assert.ok(!value.startsWith('//'), `${label} must specify https://, http://, mailto:, or a local path`);
  const parsed = new URL(value, 'https://content-check.invalid/');
  assert.ok(['https:', 'http:', 'mailto:'].includes(parsed.protocol), `${label} uses unsupported protocol ${parsed.protocol}`);
  if (parsed.protocol === 'mailto:') assert.ok(/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(decodeURIComponent(parsed.pathname)), `${label} has an invalid email address`);
  else assert.ok(parsed.hostname && !parsed.username && !parsed.password, `${label} must have a host and no embedded credentials`);
  if (localOnly) assert.ok(value.startsWith('/') && !value.startsWith('//'), `${label} must be a local absolute path`);
  if (!/^[A-Za-z][A-Za-z0-9+.-]*:/.test(value)) {
    const pathname = decodeURIComponent(value.split(/[?#]/)[0]);
    assert.ok(!pathname.split('/').includes('..') && !pathname.includes('\\'), `${label} cannot contain parent path segments`);
  }
}

export function localFileFromUrl(directory, value) {
  validateUrl(value, 'Local resource URL', { optional: false, localOnly: true });
  const relative = decodeURIComponent(value.split(/[?#]/)[0]).replace(/^\/+/, '');
  const resolved = path.resolve(directory, relative);
  assert.ok(resolved === path.resolve(directory) || resolved.startsWith(`${path.resolve(directory)}${path.sep}`), `Resource escapes output directory: ${value}`);
  return resolved;
}

function richText(value, label, links) {
  string(value, label);
  if (!value) return;
  assert.ok(!/<\s*(?:script|style|iframe|object|embed)\b|\bon[a-z]+\s*=/i.test(value), `${label} contains unsupported executable markup`);
  [...value.matchAll(/<a\b([^>]*)>/gi)].forEach((match, index) => {
    const href = match[1].match(/\bhref\s*=\s*(?:"([^"]*)"|'([^']*)')/i);
    assert.ok(href, `${label} link ${index + 1} needs a quoted href`);
    const url = (href[1] ?? href[2]).replace(/&amp;/g, '&').replace(/&#(?:x([\da-f]+)|(\d+));/gi, (_m, hex, decimal) => String.fromCodePoint(Number.parseInt(hex ?? decimal, hex ? 16 : 10)));
    validateUrl(url, `${label} link ${index + 1}`, { optional: false });
    links.push({ label: `${label} link ${index + 1}`, url });
  });
}

/** Validate editable records, not an immutable snapshot or scholarly facts. */
export async function validateContent({ root = defaultRoot } = {}) {
  root = path.resolve(root);
  const content = path.join(root, 'content');
  const [profile, publications, research, teaching, talks, legacyPhotos] = await Promise.all(
    ['profile', 'publications', 'research', 'teaching', 'talks', 'photos-legacy-links'].map((name) => readJson(path.join(content, `${name}.json`), name === 'photos-legacy-links' ? {} : undefined)),
  );
  object(profile, 'profile.json'); object(research, 'research.json'); object(legacyPhotos, 'photos-legacy-links.json');
  string(profile.name, 'profile.name', true);
  for (const field of ['chineseName', 'role', 'bio', 'department', 'university', 'location', 'description', 'email']) string(profile[field], `profile.${field}`);
  string(profile.email, 'profile.email', true);
  validateUrl(`mailto:${profile.email}`, 'profile.email');
  strings(profile.interests, 'profile.interests');
  const links = [];
  object(profile.links, 'profile.links');
  for (const name of ['website', 'scholar', 'scholarPublications', 'github', 'githubFooter', 'orcid', 'photography']) string(profile.links[name], `profile.links.${name}`);
  assert.ok(/^https?:\/\//i.test(profile.links.website), 'profile.links.website must be the absolute website URL used for page metadata');
  for (const [name, url] of Object.entries(profile.links)) {
    validateUrl(url, `profile.links.${name}`);
    if (url) links.push({ label: `profile.links.${name}`, url });
  }
  richText(profile.biographyHtml, 'profile.biographyHtml', links);
  richText(profile.researchHtml, 'profile.researchHtml', links);
  const publicationIds = records(publications, 'publications.json');
  const areaIds = records(research.areas, 'research.areas');
  records(teaching, 'teaching.json'); records(talks, 'talks.json');
  const covers = new Set();
  const cover = (value, label) => {
    string(value, label);
    if (!value) return;
    assert.ok(/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(value), `${label} must be a lowercase image slug without an extension`);
    covers.add(value);
  };
  const link = (value, label) => { validateUrl(value, label); if (value) links.push({ label, url: value }); };
  for (const pub of publications) {
    const label = `publication "${pub.id}"`;
    for (const field of ['title', 'authors', 'type']) string(pub[field], `${label}.${field}`, true);
    assert.ok(['Journal', 'Preprint', 'Under Revision'].includes(pub.type), `${label}.type must be Journal, Preprint, or Under Revision`);
    for (const field of ['venue', 'year', 'abstract', 'arxivId']) string(pub[field], `${label}.${field}`);
    link(pub.url, `${label}.url`); cover(pub.cover, `${label}.cover`);
    strings(pub.topicIds, `${label}.topicIds`);
    for (const id of pub.topicIds) assert.ok(areaIds.has(id), `${label}.topicIds refers to missing research area "${id}"`);
    if (pub.arxivId) assert.ok(arxivPattern.test(pub.arxivId), `${label}.arxivId is invalid`);
    if (pub.type === 'Preprint') {
      assert.ok(pub.arxivId && arxivPattern.test(pub.arxivId), `${label}: Preprint requires an arxivId`);
      const match = pub.venue?.match(/^Preprint\s+(?:[·•]\s*)?arXiv:\s*(\S+)\s*$/);
      assert.equal(match?.[1], pub.arxivId, `${label}: use "Preprint arXiv: ${pub.arxivId}" as venue`);
    }
    if (pub.url) {
      const url = new URL(pub.url, 'https://content-check.invalid/');
      if (['arxiv.org', 'www.arxiv.org', 'export.arxiv.org'].includes(url.hostname)) {
        const linkedId = url.pathname.replace(/^\/(?:abs|pdf)\//, '').replace(/\.pdf$/, '');
        assert.ok(/^\/(?:abs|pdf)\//.test(url.pathname) && arxivPattern.test(linkedId), `${label}.url must address an arXiv abstract or PDF`);
        if (pub.arxivId) assert.equal(linkedId.replace(/v\d+$/, ''), pub.arxivId.replace(/v\d+$/, ''), `${label}: URL and arxivId identify different papers`);
      } else if (pub.type === 'Preprint') assert.fail(`${label}: Preprint URL must identify its arXiv paper (or be left empty)`);
    }
  }
  for (const area of research.areas) {
    const label = `research area "${area.id}"`;
    string(area.title, `${label}.title`, true); string(area.summary, `${label}.summary`);
    for (const match of area.summary.matchAll(/\{cite:([a-z0-9-]+)\}/g)) assert.ok(publicationIds.has(match[1]), `${label} cites missing publication "${match[1]}"`);
    strings(area.topics, `${label}.topics`);
    strings(area.publicationIds, `${label}.publicationIds`); cover(area.cover, `${label}.cover`);
    for (const id of area.publicationIds) {
      assert.ok(publicationIds.has(id), `${label} refers to missing publication "${id}"`);
      assert.ok(publications.find((pub) => pub.id === id).topicIds.includes(area.id), `${label} lists "${id}" but that publication's topicIds omit "${area.id}"`);
    }
  }
  for (const pub of publications) for (const id of pub.topicIds) assert.ok(research.areas.find((area) => area.id === id).publicationIds.includes(pub.id), `Publication "${pub.id}" uses topic "${id}" but the research area's publicationIds omit it`);
  for (const course of teaching) {
    const label = `teaching "${course.id}"`;
    string(course.title, `${label}.title`, true); string(course.kind, `${label}.kind`, true);
    assert.ok(['Course', 'Competition', 'Textbook'].includes(course.kind), `${label}.kind must be Course, Competition, or Textbook`);
    for (const field of ['term', 'institution', 'code', 'role', 'level', 'description']) string(course[field], `${label}.${field}`);
    link(course.url, `${label}.url`);
  }
  for (const talk of talks) {
    const label = `talk "${talk.id}"`; string(talk.event, `${label}.event`, true);
    for (const field of ['place', 'year']) string(talk[field], `${label}.${field}`);
    link(talk.url, `${label}.url`);
  }
  for (const slug of covers) await requireFile(path.join(content, 'research', `${slug}.png`), `content/research/${slug}.png`);
  await requireFile(path.join(content, 'profile/zhaoyu-xing.jpg'), 'content/profile/zhaoyu-xing.jpg');
  const photoEntries = [];
  const photoIds = new Set(), identities = new Set(), aliasOwners = new Map();
  for (const file of await readdir(path.join(content, 'photos'), { withFileTypes: true })) {
    if (file.name.startsWith('.')) continue;
    assert.ok(file.isFile(), `content/photos/${file.name} must be an image directly inside content/photos/`);
    await requireFile(path.join(content, 'photos', file.name), `content/photos/${file.name}`);
    const entry = parsePhotoFilename(file.name);
    assert.ok(!identities.has(entry.identity), `Duplicate photograph date, location, and sequence: ${file.name}`);
    identities.add(entry.identity);
    const legacy = legacyPhotos[file.name];
    if (legacy !== undefined) object(legacy, `Legacy photo entry ${file.name}`);
    entry.id = legacy?.id ?? entry.id;
    assert.ok(typeof entry.id === 'string' && idPattern.test(entry.id) && !photoIds.has(entry.id), `Duplicate or invalid photo id "${entry.id}"`);
    photoIds.add(entry.id);
    entry.originalHref = legacy?.fullHref ?? `/generated/photos/${entry.id}-full.jpg`;
    validateUrl(entry.originalHref, `${file.name}.originalHref`, { optional: false, localOnly: true });
    entry.aliases = [];
    if (legacy) {
      assert.ok(/^\/photography\/assets\/images\/fulls\/[^/?#]+\.(?:jpe?g|png)$/i.test(entry.originalHref), `Invalid legacy photo target: ${entry.originalHref}`);
      const names = new Set([path.posix.basename(entry.originalHref)]);
      if (legacy.sourceFilename) names.add(legacy.sourceFilename);
      for (const name of names) {
        assert.ok(path.basename(name) === name && !/[?#\\]/.test(name), `Invalid legacy photo alias: ${name}`);
        assert.ok(!aliasOwners.has(name) || aliasOwners.get(name) === entry.id, `Legacy photo alias "${name}" is shared by different photographs`);
        aliasOwners.set(name, entry.id);
        for (const kind of ['fulls', 'thumbs']) entry.aliases.push(`/photography/assets/images/${kind}/${name}`);
      }
    }
    photoEntries.push(entry);
  }
  const photography = await readJson(path.join(content, 'photography.json'));
  strings(photography.featuredIds, 'photography.featuredIds');
  assert.ok(photography.featuredIds.length <= 6, 'Choose at most six homepage photographs');
  for (const id of photography.featuredIds) assert.ok(photoIds.has(id), `Homepage photograph "${id}" does not exist; update content/photography.json when removing a featured photo`);
  if (photography.alt !== undefined) {
    object(photography.alt, 'photography.alt');
    for (const [id, description] of Object.entries(photography.alt)) {
      string(description, `photography.alt.${id}`, true);
    }
  }
  for (const entry of photoEntries) {
    entry.alt = photography.alt?.[entry.id] ?? `${entry.title}${entry.caption ? ` — ${entry.caption}` : ''}`;
  }
  photoEntries.sort(comparePhotos);
  return { root, profile, publications, research, teaching, talks, covers: [...covers], links, photoEntries };
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  try {
    const result = await validateContent({ root: process.argv[2] ?? defaultRoot });
    console.log(`Content verified: ${result.publications.length} publications, ${result.research.areas.length} research areas, ${result.teaching.length} teaching entries, ${result.talks.length} talks, ${result.photoEntries.length} photographs.`);
    console.log(`Verified IDs, reciprocal research references, ${result.links.length} URL fields/links, Preprint arXiv identifiers, and ${result.covers.length} cover sources. Optional empty fields and new records are supported.`);
  } catch (error) { console.error(`Content validation failed: ${error.message}`); process.exitCode = 1; }
}
