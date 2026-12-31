#!/usr/bin/env node
// Read-only comparison: the source manifest, deployed legacy discovery manifest
// and actual server publication response are different authority domains.
import { readFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';

function index(rows, label) {
  if (!Array.isArray(rows)) throw new Error(label + ' must contain a courses array');
  const map = new Map();
  for (const record of rows) {
    const id = record?.courseId;
    if (typeof id !== 'string' || !id.trim() || map.has(id)) {
      throw new Error(label + ': missing or duplicate courseId');
    }
    map.set(id, record);
  }
  return map;
}

export function reconcile(source, legacy, portal) {
  if (source.schema !== 'skunkworks-academy/course-manifest/v1' ||
      legacy.schema !== source.schema ||
      portal.schema !== 'skunkworks-academy/course-publication/v1' ||
      portal.policy !== 'default-deny') throw new Error('Unexpected source or publication policy');
  const s = index(source.courses, 'source');
  const l = index(legacy.courses, 'legacy');
  const p = index(portal.courses, 'portal');
  return [...new Set([...s.keys(), ...l.keys(), ...p.keys()])].sort().map(courseId => {
    const src = s.get(courseId);
    const old = l.get(courseId);
    const api = p.get(courseId);
    const path = src?.path;
    const validCanonicalPath = typeof path === 'string' &&
      /^\/courses\/[a-zA-Z0-9][a-zA-Z0-9/_-]*$/.test(path) &&
      !path.includes('//');
    const canonicalUrl = validCanonicalPath ? 'https://www.skunkworksacademy.com' + path : null;
    // A redirect candidate is informational only; the owning publisher must
    // verify HTTP status, canonical route and release approval independently.
    const legacyPathMismatch = Boolean(old?.path && src?.path && old.path !== src.path);
    return {
      courseId, sourcePresent: Boolean(src), legacyPresent: Boolean(old), portalPresent: Boolean(api),
      sourceReleaseState: src?.releaseState ?? null,
      sourceContentAccess: src?.contentAccess ?? null,
      portalPublicationStatus: api?.publicationStatus ?? null,
      portalEnrolmentStatus: api?.enrolmentStatus ?? null,
      legacyPath: old?.path ?? null,
      canonicalCandidate: canonicalUrl, legacyPathMismatch,
      requiresReview: !src || !old || !api || legacyPathMismatch ||
        !src?.releaseState || !src?.contentAccess ||
        (src?.releaseState === 'published' && api?.publicationStatus !== 'published'),
    };
  });
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const files = process.argv.slice(2);
  if (files.length !== 3) {
    console.error('Usage: node scripts/reconcile-course-catalogues.mjs static/course-manifest.json <captured legacy manifest> <captured portal publication JSON>');
    process.exitCode = 2;
  } else {
    const [source, legacy, portal] = files.map(file => JSON.parse(readFileSync(file, 'utf8')));
    console.log(JSON.stringify(reconcile(source, legacy, portal), null, 2));
  }
}
