import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFile, readdir } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

// An optional root argument permits isolated checks without changing the project.
const root = path.resolve(process.argv[2] ?? fileURLToPath(new URL('..', import.meta.url)));
const legacy = path.join(root, 'content/legacy');
// Pin the audited manifest itself, so editing a source and its recorded hash does
// not silently redefine the baseline. Rebaselining requires a separate audit.
const baselineManifestHash = '639d88e0f934fe9266b81bbee11cac2f4c301521f888acd3e228639ccad696f8';
const sha256 = (value) => createHash('sha256').update(value).digest('hex');
const read = (relative) => readFile(path.join(legacy, relative), 'utf8');
let assertions = 0;
let richTextLinks = 0;

function equal(actual, expected, label) {
  assert.deepStrictEqual(actual, expected, label);
  assertions += 1;
}

function text(value) {
  assert.equal(typeof value, 'string', 'Content text must be a string');
  return value.replace(/\s+/gu, ' ').trim();
}

function decodeEntities(value) {
  const named = { amp: '&', quot: '"', apos: "'", lt: '<', gt: '>', nbsp: ' ', ndash: '–', mdash: '—', lsquo: '‘', rsquo: '’', ldquo: '“', rdquo: '”' };
  return value.replace(/&(#x[0-9a-f]+|#\d+|[a-z]+);/gi, (entity, key) => {
    if (key.startsWith('#')) return String.fromCodePoint(Number.parseInt(key.slice(key[1].toLowerCase() === 'x' ? 2 : 1), key[1].toLowerCase() === 'x' ? 16 : 10));
    assert.ok(Object.hasOwn(named, key), `Unsupported HTML entity ${entity}; review its visible text`);
    return named[key];
  });
}

function htmlText(value) {
  assert.equal(typeof value, 'string', 'HTML content must be a string');
  assert.ok(!/<\s*(script|style|iframe|object)\b/i.test(value), 'Executable or invisible document content is not allowed in copied text');
  return text(decodeEntities(value.replace(/<!--[^]*?-->/g, '').replace(/<br\s*\/?\s*>/gi, ' ').replace(/<[^>]*>/g, '')));
}

function markdownText(value) {
  return text(value.replace(/\[([^\]]+)\]\(([^)]+)\)/g, '$1').replace(/\*\*([^*]+)\*\*/g, '$1').replace(/\*([^*]+)\*/g, '$1'));
}

function markdownLinks(value) {
  return [...value.matchAll(/\[([^\]]+)\]\(([^)]+)\)/g)].map((match) => ({ label: markdownText(match[1]), href: match[2] }));
}

function htmlLinks(value) {
  const anchors = [...value.matchAll(/<a\b([^>]*?)>([^]*?)<\/a\s*>/gi)];
  equal(anchors.length, (value.match(/<a\b/gi) ?? []).length, 'All rich-text anchors must have a closing tag');
  return anchors.map((match) => {
    const href = match[1].match(/\bhref\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s"'=<>`]+))/i);
    assert.ok(href, 'A rich-text anchor is missing its href');
    return { label: htmlText(match[2]), href: decodeEntities(href[1] ?? href[2] ?? href[3]) };
  });
}

function compareRichText(actual, expectedMarkdown, label) {
  equal(htmlText(actual), markdownText(expectedMarkdown), `${label}: visible text differs (punctuation is significant)`);
  const expectedLinks = markdownLinks(expectedMarkdown);
  equal(htmlLinks(actual), expectedLinks, `${label}: link labels, order, or exact href values differ`);
  richTextLinks += expectedLinks.length;
}

// The audited YAML files only use single-line scalar values for these fields.
// This deliberately does not pretend to be a general YAML parser.
function scalar(source, key, indent = 0) {
  const escaped = key.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const match = source.match(new RegExp(`^${' '.repeat(indent)}${escaped}\\s*:\\s*([^\\n\\r]*)`, 'm'));
  assert.ok(match, `Missing legacy scalar ${key}`);
  let value = match[1].trim().replace(/^&[A-Za-z_][\w-]*\s+/, '');
  if (value.startsWith('"')) {
    const quoted = value.match(/^"(?:\\.|[^"\\])*"/);
    assert.ok(quoted, `Malformed quoted scalar ${key}`);
    value = JSON.parse(quoted[0]);
  } else if (value.startsWith("'")) {
    const quoted = value.match(/^'((?:''|[^'])*)'/);
    assert.ok(quoted, `Malformed quoted scalar ${key}`);
    value = quoted[1].replace(/''/g, "'");
  } else {
    value = value.replace(/\s+#.*$/, '').trim();
  }
  assert.ok(value && !/^[#|>]/.test(value), `Empty or unsupported scalar ${key}`);
  return value;
}

async function listFiles(directory, prefix = '') {
  const files = [];
  for (const entry of await readdir(directory, { withFileTypes: true })) {
    assert.ok(!entry.isSymbolicLink(), `Baseline cannot contain symlinks: ${prefix}${entry.name}`);
    if (entry.isDirectory()) files.push(...await listFiles(path.join(directory, entry.name), `${prefix}${entry.name}/`));
    else if (entry.isFile()) files.push(`${prefix}${entry.name}`);
  }
  return files.sort();
}

function bullets(section) {
  return section.split(/\r?\n/).filter((line) => /^\s*-\s+/.test(line)).map((line) => line.replace(/^\s*-\s+/, '').trim());
}

function authorHref(template, field, value) {
  const token = new RegExp(`\\{\\{\\s*(?:site\\.)?author\\.${field}\\s*\\}\\}`);
  const matches = [...template.matchAll(/\bhref="([^"]*)"/g)].map((match) => match[1]).filter((href) => token.test(href));
  equal(matches.length, 1, `One legacy ${field} hyperlink is expected in its source template`);
  return matches[0].replace(token, value);
}

try {
  const manifestBytes = await readFile(path.join(legacy, 'SHA256.json'));
  equal(sha256(manifestBytes), baselineManifestHash, 'Legacy SHA256.json was changed; the audited baseline must not be silently replaced');
  const hashes = JSON.parse(manifestBytes.toString('utf8'));
  const baselineFiles = Object.keys(hashes).sort();
  equal((await listFiles(legacy)).filter((file) => file !== 'SHA256.json'), baselineFiles, 'The baseline file inventory differs from SHA256.json');
  for (const relative of baselineFiles) {
    assert.ok(!path.isAbsolute(relative) && !relative.split('/').includes('..'), `Invalid baseline path ${relative}`);
    equal(sha256(await readFile(path.join(legacy, relative))), hashes[relative], `Legacy source changed: ${relative}`);
  }

  const [about, profileConfig, navigation, photoConfig, authorTemplate, footerTemplate, photoTemplate, site, photos] = await Promise.all([
    read('about.md'), read('profile-config.yml'), read('navigation.yml'), read('photography-config.yml'),
    read('author-profile.html'), read('footer.html'), read('photography-layout.html'),
    readFile(path.join(root, 'content/site.json'), 'utf8').then(JSON.parse),
    readFile(path.join(root, 'content/photos.json'), 'utf8').then(JSON.parse),
  ]);

  // Honors and memberships were explicitly hidden in the original homepage.
  const visibleAbout = about.replace(/^---\r?\n[^]*?\r?\n---\r?\n/, '').split(/<div\s+style="display:none">/)[0];
  const headingMatches = [...visibleAbout.matchAll(/^##\s+(.+?)\s*$/gm)];
  const sections = new Map(headingMatches.map((match, index) => [match[1], visibleAbout.slice(match.index + match[0].length, headingMatches[index + 1]?.index ?? visibleAbout.length)]));
  const preamble = visibleAbout.slice(0, headingMatches[0].index);
  const paragraphs = preamble.split(/\r?\n\s*\r?\n/).map((part) => part.trim()).filter((part) => part && !part.startsWith('>'));
  equal(paragraphs.length, 2, 'Legacy biography and research paragraph extraction must remain unambiguous');
  const keywords = preamble.match(/^>\s*(.+)$/m)?.[1];
  assert.ok(keywords, 'The legacy research keyword line is missing');
  equal(text(site.keywords), text(keywords), 'Research keywords differ');
  compareRichText(site.biographyHtml, paragraphs[0], 'Complete biography');
  compareRichText(site.researchHtml, paragraphs[1], 'Complete research paragraph');

  const sourcePublications = ['Working Papers', 'Publications'].flatMap((kind) => {
    assert.ok(sections.has(kind), `Missing legacy section ${kind}`);
    return bullets(sections.get(kind)).map((citation) => ({ kind, citation }));
  });
  equal(site.publications.length, sourcePublications.length, 'Publication count differs from the baseline');
  equal(new Set(site.publications.map((item) => item.id)).size, sourcePublications.length, 'Publication IDs must be unique');
  sourcePublications.forEach(({ kind, citation }, index) => {
    const item = site.publications[index];
    const label = `Publication ${index + 1} (${item.id})`;
    compareRichText(item.citationHtml, citation, `${label} complete citation`);
    equal(item.kind, kind, `${label}: section classification differs`);
    equal(item.year, citation.match(/\((\d{4}\+?)\)\./)?.[1], `${label}: year differs`);
    const title = kind === 'Working Papers' ? citation.match(/"([^"]+)"/)?.[1] : citation.match(/\(\d{4}\)\.\s+(.+?)\s+\*/)?.[1];
    assert.ok(title, `${label}: cannot derive the original title`);
    equal(text(item.title), text(title), `${label}: title differs`);
    equal(item.url, markdownLinks(citation).find((link) => link.label === 'Download')?.href, `${label}: exact Download URL differs`);
    equal(item.featured, kind === 'Working Papers', `${label}: working-paper visibility differs`);
  });

  for (const [field, heading] of [['teaching', 'Teaching Experience'], ['talks', 'Talks']]) {
    assert.ok(sections.has(heading), `Missing legacy section ${heading}`);
    const rows = bullets(sections.get(heading));
    equal(site[field].length, rows.length, `${heading}: item count differs from the baseline`);
    rows.forEach((row, index) => compareRichText(site[field][index], row, `${heading} ${index + 1}`));
  }

  const scholarSentence = sections.get('Publications').split(/\r?\n/).find((line) => line.startsWith('See my '));
  assert.ok(scholarSentence, 'The original Google Scholar sentence is missing');
  compareRichText(site.scholarHtml, scholarSentence, 'Google Scholar publication sentence');

  const authorValue = (key) => scalar(profileConfig, key, 2);
  const expectedProfile = {
    name: authorValue('name'), chineseName: scalar(profileConfig, 'title').split('/')[1].trim(),
    role: scalar(profileConfig, 'description'), bio: authorValue('bio'),
    department: paragraphs[0].match(/within the ([^.]+)\./)?.[1],
    university: authorValue('employer'), location: authorValue('location'), email: authorValue('email'),
    description: scalar(profileConfig, 'description'),
  };
  for (const [field, expected] of Object.entries(expectedProfile)) {
    assert.ok(expected, `Cannot derive profile.${field} from the legacy sources`);
    equal(text(site.profile[field]), text(expected), `profile.${field} differs`);
  }
  const expectedLinks = {
    website: authorHref(authorTemplate, 'uri', authorValue('uri')),
    scholar: authorHref(authorTemplate, 'googlescholar', authorValue('googlescholar')),
    scholarPublications: markdownLinks(scholarSentence)[0].href,
    github: authorHref(authorTemplate, 'github', authorValue('github')),
    githubFooter: authorHref(footerTemplate, 'github', authorValue('github')),
    orcid: authorHref(authorTemplate, 'orcid', authorValue('orcid')),
    researchGate: authorHref(authorTemplate, 'researchgate', authorValue('researchgate')),
    photography: scalar(navigation, 'url', 2),
  };
  equal(Object.keys(site.profile.links).sort(), Object.keys(expectedLinks).sort(), 'Profile link inventory differs');
  for (const [field, href] of Object.entries(expectedLinks)) equal(site.profile.links[field], href, `profile.links.${field}: exact href differs`);
  equal(`mailto:${site.profile.email}`, authorHref(authorTemplate, 'email', authorValue('email')), 'Email href differs');
  equal(scalar(photoConfig, 'author'), site.profile.name, 'Photography author differs from the profile');
  equal(scalar(photoConfig, 'email'), site.profile.email, 'Photography email differs from the profile');

  // Enumerate every baseline metadata file, including extensionless GoldCoast.
  const metadataFiles = baselineFiles.filter((file) => file.startsWith('photo-metadata/'));
  equal(Object.keys(photos).length, metadataFiles.length, 'Photo count differs from the baseline');
  const byStem = new Map();
  for (const [filename, photo] of Object.entries(photos)) {
    equal(path.basename(filename), filename, `Photo key must be a filename: ${filename}`);
    const stem = path.parse(filename).name;
    assert.ok(!byStem.has(stem), `Duplicate photo stem ${stem}`);
    byStem.set(stem, { filename, photo });
  }
  const originalPhotoTemplate = [...photoTemplate.matchAll(/\bhref="([^"]*)"/g)].map((match) => match[1]).find((href) => href.includes('image.path'));
  assert.ok(originalPhotoTemplate, 'Original photography full-image href template is missing');
  for (const metadataFile of metadataFiles) {
    const source = await read(metadataFile);
    assert.ok(source.startsWith('---'), `Photo metadata lacks frontmatter: ${metadataFile}`);
    const stem = path.basename(metadataFile).split('.')[0];
    const record = byStem.get(stem);
    assert.ok(record, `Missing migrated photo ${stem}`);
    equal(text(record.photo.title), text(scalar(source, 'title')), `${record.filename}: original title differs`);
    equal(text(record.photo.caption), text(scalar(source, 'caption')), `${record.filename}: original caption differs`);
    const originalHref = originalPhotoTemplate.replace(/{{\s*site\.baseurl\s*}}/g, scalar(photoConfig, 'baseurl')).replace(/{{\s*image\.path[^}]*}}/g, stem);
    assert.ok(!originalHref.includes('{{'), `Unresolved legacy photo href ${originalHref}`);
    equal(record.photo.originalHref, originalHref, `${record.filename}: exact original full-image href differs`);
  }

  console.log(`Content verified: ${baselineFiles.length} unchanged legacy files and their pinned SHA256 manifest.`);
  console.log(`Verified ${sourcePublications.length} complete citations, 2 complete biography/research paragraphs, research keywords, and the Scholar sentence.`);
  console.log(`Verified ${site.teaching.length} teaching entries, ${site.talks.length} talks, ${Object.keys(expectedProfile).length} profile fields, ${Object.keys(expectedLinks).length} positioned profile URLs, ${richTextLinks} rich-text links, and the email href.`);
  console.log(`Verified ${metadataFiles.length} photographs × title, caption, and exact originalHref, including extensionless metadata. ${assertions} explicit equality checks passed.`);
} catch (error) {
  console.error('Content verification FAILED. The legacy baseline and migrated content must agree.');
  console.error(error instanceof Error ? error.message : String(error));
  if (error && typeof error === 'object' && 'actual' in error && 'expected' in error) {
    console.error('Expected:', JSON.stringify(error.expected));
    console.error('Actual:  ', JSON.stringify(error.actual));
  }
  process.exitCode = 1;
}
