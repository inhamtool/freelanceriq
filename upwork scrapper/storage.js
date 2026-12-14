import { DatabaseSync } from 'node:sqlite';
import {withSuggestionInputs} from './platforms/linkedin-inputs.js';
export function openStore(path) {
  const db = new DatabaseSync(path);
  db.exec('PRAGMA journal_mode=WAL; CREATE TABLE IF NOT EXISTS profiles (id INTEGER PRIMARY KEY, source_url TEXT NOT NULL, created_at TEXT NOT NULL, status TEXT NOT NULL, record TEXT NOT NULL, html TEXT);');
  return {
    save(record,html = null) { return Number(db.prepare('INSERT INTO profiles(source_url,created_at,status,record,html) VALUES(?,?,?,?,?)').run(record.sourceUrl,record.extractedAt,record.status,JSON.stringify(record),html).lastInsertRowid); },
    list() { return db.prepare('SELECT id, source_url AS sourceUrl, created_at AS extractedAt, status, json_extract(record, \'$.data.name\') AS name, COALESCE(json_extract(record, \'$.platform\'), \'upwork\') AS platform FROM profiles ORDER BY id DESC LIMIT 100').all(); },
    get(id) { const row = db.prepare('SELECT record FROM profiles WHERE id=?').get(id); return row ? withSuggestionInputs({id,...JSON.parse(row.record)}) : null; },
    // Reuse only an automatic capture of this exact URL. Never substitute a manual import.
    recent(sourceUrl, platform, now=Date.now()) {
      const rows = db.prepare(`SELECT id,record FROM profiles
        WHERE source_url=? AND status!='failed' AND created_at>=?
        ORDER BY id DESC LIMIT 10`).all(sourceUrl,new Date(now-86400000).toISOString());
      for (const {id,record} of rows) {
        const saved=withSuggestionInputs({...JSON.parse(record),id});
        const age=now-Date.parse(saved.extractedAt);
        if (saved.platform!==platform || saved.sourceUrl!==sourceUrl || !saved.data ||
            !['browser-extension','public-fetch','background-render'].includes(saved.method) ||
            !(age>=0 && age<86400000)) continue;
        if (platform==='linkedin' && saved.suggestionInputs.missingFields.includes('skills')) continue;
        if (platform==='upwork' && !(saved.data.title && (saved.data.overview || saved.data.skills?.length))) continue;
        return {...saved,captureSource:age<1800000?'recent':'fallback'};
      }
      return null;
    },
    capture(id) {return db.prepare('SELECT html FROM profiles WHERE id=?').get(id)?.html;},
    close() { db.close(); }
  };
}
