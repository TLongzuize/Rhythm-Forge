const terminal = new Set(['completed', 'cancelled', 'failed']);
export const generationIsActive = job => !terminal.has(job.status);

export function createGenerationManager({ execute, commit, onChange, createId }) {
  const jobs = [];
  let running = false;

  function update(job, status, progress = job.progress) {
    job.status = status;
    job.progress = progress;
    onChange(job);
  }

  async function drain() {
    if (running) return;
    running = true;
    try {
      for (let job = jobs.find(item => item.status === 'queued'); job; job = jobs.find(item => item.status === 'queued')) {
        const { signal } = job.controller;
        try {
          update(job, 'decoding', 0);
          const result = await execute(job.snapshot, signal, (status, progress) => {
            if (!signal.aborted) update(job, status, progress);
          });
          signal.throwIfAborted();
          update(job, 'saving', 98);
          job.project = await commit(job.snapshot, result, signal);
          update(job, 'completed', 100);
          job.snapshot = Object.freeze({ ...job.snapshot, audio: null, sourceKey: null });
        } catch (error) {
          if (signal.aborted) update(job, 'cancelled');
          else {
            job.error = error?.message || 'Generation failed.';
            update(job, 'failed');
          }
        }
      }
    } finally {
      running = false;
    }
  }

  function enqueue(input) {
    if (jobs.filter(generationIsActive).length >= 8) throw Error('The generation queue is full.');
    for (const job of jobs.filter(item => !generationIsActive(item)).slice(0, -15)) jobs.splice(jobs.indexOf(job), 1);
    const snapshot = Object.freeze({ ...input, options: Object.freeze({ ...input.options }) });
    const job = { id: createId(), snapshot, controller: new AbortController(), status: 'queued', progress: 0 };
    jobs.push(job);
    update(job, 'queued');
    void drain();
    return job;
  }

  function cancel(id, accountId) {
    const job = jobs.find(item => item.id === id && item.snapshot.accountId === accountId);
    if (!job || !generationIsActive(job)) return false;
    job.controller.abort();
    if (job.status === 'queued') update(job, 'cancelled');
    return true;
  }

  return {
    enqueue,
    cancel,
    list: accountId => jobs.filter(job => job.snapshot.accountId === accountId),
    retry(id, accountId) {
      const job = jobs.find(item => item.id === id && item.snapshot.accountId === accountId);
      if (!job || !['failed', 'cancelled'].includes(job.status)) return null;
      return enqueue(job.snapshot);
    },
  };
}

export function projectRevision(project) {
  return project?.revision ?? project?.updatedAt ?? null;
}

export function checkGenerationDestination(project, snapshot) {
  if (!project || project.id !== snapshot.projectId ||
      (project.accountId ?? 'legacy-local') !== snapshot.accountId ||
      projectRevision(project) !== snapshot.projectRevision) {
    throw Error('The destination song changed or was deleted. Open the current song to generate again.');
  }
}
