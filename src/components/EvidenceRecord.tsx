import React, {useEffect, useState} from 'react';

interface EvidenceRecordProps {
  courseId: string;
  courseTitle: string;
  tasks: string[];
  // Display aliases do not change stored/exported task identifiers.
  taskLabels?: Readonly<Record<string, string>>;
}

interface EvidenceEntry {
  task: string;
  evidenceUrl: string;
  notes: string;
  completed: boolean;
}

interface RestoredRecord {
  candidateName: string;
  candidateEmail: string;
  entries: EvidenceEntry[];
}

const recordSchema = 'skunkworks-academy/evidence-of-capability-record/v1';

function isObject(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function restoreRecord(raw: string, courseId: string, tasks: string[]): RestoredRecord | null {
  const record: unknown = JSON.parse(raw);
  if (!isObject(record)) return null;
  // Metadata-free legacy records remain supported. A versioned record must
  // identify this course and the supported schema; partial metadata is rejected.
  const legacy = record.schema === undefined && record.courseId === undefined;
  if (!legacy && (record.schema !== recordSchema || record.courseId !== courseId)) return null;
  for (const field of ['candidateName', 'candidateEmail', 'courseTitle']) {
    if (record[field] !== undefined && typeof record[field] !== 'string') return null;
  }
  if (!Array.isArray(record.entries) || record.entries.length !== tasks.length) return null;
  const expectedTasks = new Set(tasks);
  const entries = new Map<string, EvidenceEntry>();
  for (const entry of record.entries) {
    if (!isObject(entry) || typeof entry.task !== 'string' || !expectedTasks.has(entry.task) || entries.has(entry.task)
      || typeof entry.evidenceUrl !== 'string' || typeof entry.notes !== 'string' || typeof entry.completed !== 'boolean') return null;
    entries.set(entry.task, {task: entry.task, evidenceUrl: entry.evidenceUrl, notes: entry.notes, completed: entry.completed});
  }
  return {
    candidateName: (record.candidateName as string | undefined) ?? '',
    candidateEmail: (record.candidateEmail as string | undefined) ?? '',
    // Stable identifiers, rather than array position, bind evidence to tasks.
    entries: tasks.map(task => entries.get(task)!),
  };
}

function downloadText(filename: string, text: string, type: string) {
  const url = URL.createObjectURL(new Blob([text], {type}));
  try {
    const anchor = document.createElement('a');
    anchor.href = url;
    anchor.download = filename;
    anchor.click();
  } finally {
    URL.revokeObjectURL(url);
  }
}

export default function EvidenceRecord(props: EvidenceRecordProps) {
  // A new course or canonical task set starts an independent form lifecycle.
  return <EvidenceRecordForm key={JSON.stringify([props.courseId, props.tasks])} {...props} />;
}

function EvidenceRecordForm({courseId, courseTitle, tasks, taskLabels}: EvidenceRecordProps) {
  const storageKey = `skw-ecr-${courseId}`;
  const [emptyEntries] = useState<EvidenceEntry[]>(
    () => tasks.map((task) => ({task, evidenceUrl: '', notes: '', completed: false})),
  );
  const [entries, setEntries] = useState<EvidenceEntry[]>(emptyEntries);
  const [candidateName, setCandidateName] = useState('');
  const [candidateEmail, setCandidateEmail] = useState('');
  const [status, setStatus] = useState('Not yet saved.');
  const [recovery, setRecovery] = useState<{raw: string | null} | null>(null);

  useEffect(() => {
    let saved: string | null;
    try {
      saved = window.localStorage.getItem(storageKey);
    } catch {
      setRecovery({raw: null});
      setStatus('This browser could not read your saved data. Saving is paused to protect any existing record.');
      return;
    }
    if (saved === null) return;
    try {
      const record = restoreRecord(saved, courseId, emptyEntries.map(entry => entry.task));
      if (!record) throw new Error('Unrecognised saved evidence record');
      setCandidateName(record.candidateName);
      setCandidateEmail(record.candidateEmail);
      setEntries(record.entries);
      setStatus('Saved record restored from this browser.');
    } catch {
      setRecovery({raw: saved});
      setStatus('The saved data could not be restored safely. Its original contents are unchanged; saving is paused.');
    }
  }, [storageKey, courseId, emptyEntries]);

  function updateEntry(index: number, patch: Partial<EvidenceEntry>) {
    setEntries((current) => current.map((entry, entryIndex) => entryIndex === index ? {...entry, ...patch} : entry));
  }

  function createRecord() {
    return {
      schema: recordSchema,
      courseId,
      courseTitle,
      candidateName,
      candidateEmail,
      generatedAt: new Date().toISOString(),
      completion: {
        completedTasks: entries.filter((entry) => entry.completed).length,
        totalTasks: entries.length,
      },
      entries,
      declaration: 'I confirm that the evidence listed in this record represents work I completed or administered.',
    };
  }

  function saveRecord(replaceRejected = false) {
    if (recovery && (!replaceRejected || recovery.raw === null)) return;
    try {
      if (recovery) {
        const latest = window.localStorage.getItem(storageKey);
        if (latest !== null && latest !== recovery.raw) {
          setRecovery({raw: latest});
          setStatus('The saved data changed while this page was open. Download and review the latest original before replacing it.');
          return;
        }
      }
      window.localStorage.setItem(storageKey, JSON.stringify(createRecord()));
      setRecovery(null);
      setStatus(`Saved locally at ${new Date().toLocaleTimeString()}.`);
    } catch {
      setStatus('This browser could not save your record. Your entries are still on this page; export the record to keep your work.');
    }
  }

  function exportRecord() {
    try {
      downloadText(`${courseId.toLowerCase()}-evidence-record.json`, JSON.stringify(createRecord(), null, 2), 'application/json');
      setStatus('Evidence record exported. Submit the JSON file with the referenced artefacts.');
    } catch {
      setStatus('This browser could not export your record. Your entries are still on this page.');
    }
  }

  function exportOriginal() {
    if (recovery?.raw === null || recovery?.raw === undefined) return;
    try {
      downloadText(`${courseId.toLowerCase()}-saved-data-recovery.txt`, recovery.raw, 'text/plain;charset=utf-8');
      setStatus('Original saved data exported. The saved data is unchanged; saving remains paused.');
    } catch {
      setStatus('The original saved data could not be downloaded. It is unchanged in this browser; try again before replacing it.');
    }
  }

  return (
    <section className="evidenceRecord" aria-labelledby={`${courseId}-ecr-title`}>
      <p className="eyebrow">Evidence of capability record</p>
      <h2 id={`${courseId}-ecr-title`}>Build your assessment evidence pack</h2>
      <p>Record artefact links, implementation notes and completion status. Evidence remains in this browser until exported or submitted through the learner portal.</p>

      <div className="evidenceTask">
        <label htmlFor={`${courseId}-candidate-name`}>Candidate name</label>
        <input id={`${courseId}-candidate-name`} type="text" value={candidateName} onChange={(event) => setCandidateName(event.target.value)} autoComplete="name" />
      </div>
      <div className="evidenceTask">
        <label htmlFor={`${courseId}-candidate-email`}>Learner email</label>
        <input id={`${courseId}-candidate-email`} type="email" value={candidateEmail} onChange={(event) => setCandidateEmail(event.target.value)} autoComplete="email" />
      </div>

      {entries.map((entry, index) => (
        <div className="evidenceTask" key={entry.task}>
          <label htmlFor={`${courseId}-url-${index}`}>{index + 1}. {taskLabels && Object.prototype.hasOwnProperty.call(taskLabels, entry.task) ? taskLabels[entry.task] : entry.task}</label>
          <input
            id={`${courseId}-url-${index}`}
            type="url"
            value={entry.evidenceUrl}
            placeholder="Secure SharePoint, OneDrive, GitHub or approved evidence URL"
            onChange={(event) => updateEntry(index, {evidenceUrl: event.target.value})}
          />
          <label htmlFor={`${courseId}-notes-${index}`}>Implementation notes and assessor context</label>
          <textarea
            id={`${courseId}-notes-${index}`}
            value={entry.notes}
            placeholder="Explain what was configured, the decisions made, validation performed and any redactions applied."
            onChange={(event) => updateEntry(index, {notes: event.target.value})}
          />
          <label>
            <input type="checkbox" checked={entry.completed} onChange={(event) => updateEntry(index, {completed: event.target.checked})} />{' '}
            Evidence checked, sanitized and ready for assessment
          </label>
        </div>
      ))}

      {recovery && (
        <div className="evidenceTask">
          {recovery.raw === null ? (
            <p>Export your current entries before reloading this page to try reading the saved data again.</p>
          ) : (
            <>
              <p>Download the original saved data before replacing it. You can edit and export the current entries without changing the original.</p>
              <div className="recordActions">
                <button className="recordButton recordButtonSecondary" type="button" onClick={exportOriginal}>Download original saved data</button>
                <button className="recordButton recordButtonSecondary" type="button" onClick={() => saveRecord(true)}>Replace saved data with this record</button>
              </div>
            </>
          )}
        </div>
      )}

      <div className="recordActions">
        <button className="recordButton recordButtonPrimary" type="button" onClick={() => saveRecord()} disabled={recovery !== null}>Save in this browser</button>
        <button className="recordButton recordButtonSecondary" type="button" onClick={exportRecord}>Export capability record</button>
        <button className="recordButton recordButtonSecondary" type="button" onClick={() => window.print()}>Print review copy</button>
      </div>
      <p className="accessStatus" role="status" aria-live="polite">{status}</p>
    </section>
  );
}
