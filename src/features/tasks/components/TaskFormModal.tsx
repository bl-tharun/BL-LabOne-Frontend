import React, { useState } from 'react';
import { Button } from '@/components/ui/Button';
import { Modal } from '@/components/ui/Modal';
import { tasksApi } from '@/services/api/tasksApi';
import type { TaskPriority, TaskResponse } from '@/types/tasks';
import { isApiError, isConflictError, mapProblemErrorsToFields } from '@/utils/problemErrors';
import { TASK_PRIORITY_LABELS } from '../utils/taskFormatters';

export interface TaskFormModalProps {
  projectId: string;
  projectName?: string;
  task?: TaskResponse | null;
  onSaved: (saved: TaskResponse) => void;
  onReloadRequested?: () => void;
  onClose: () => void;
}

type TaskField =
  | 'title'
  | 'description'
  | 'skills'
  | 'estimateHours'
  | 'priority'
  | 'startDate'
  | 'dueDate'
  | 'version';

const PRIORITY_OPTIONS: TaskPriority[] = ['HIGH', 'MEDIUM', 'LOW'];
const SKILL_SUGGESTIONS = [
  'Java',
  'Spring Boot',
  'DSA',
  'SQL',
  'Python',
  'React',
  'System Design',
  'Docker',
  'Kafka',
  'Public speaking',
];

function todayIso(): string {
  return new Date().toISOString().slice(0, 10);
}

function addDaysIso(days: number): string {
  return new Date(Date.now() + days * 86_400_000).toISOString().slice(0, 10);
}

export const TaskFormModal: React.FC<TaskFormModalProps> = ({
  projectId,
  projectName,
  task,
  onSaved,
  onReloadRequested,
  onClose,
}) => {
  const isEditing = Boolean(task);

  const [title, setTitle] = useState(task?.title ?? '');
  const [description, setDescription] = useState(task?.description ?? '');
  const [skills, setSkills] = useState<string[]>(task?.skills ?? []);
  const [customSkill, setCustomSkill] = useState('');
  const [estimateHours, setEstimateHours] = useState<number>(task?.estimateHours ?? 4);
  const [priority, setPriority] = useState<TaskPriority>(task?.priority ?? 'MEDIUM');
  const [startDate, setStartDate] = useState(task?.startDate ?? todayIso());
  const [dueDate, setDueDate] = useState(task?.dueDate ?? addDaysIso(7));

  const [fieldErrors, setFieldErrors] = useState<Partial<Record<TaskField, string>>>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [isStaleConflict, setIsStaleConflict] = useState(false);
  const [isSaving, setIsSaving] = useState(false);

  const toggleSkill = (skill: string) => {
    setSkills((prev) =>
      prev.includes(skill) ? prev.filter((s) => s !== skill) : [...prev, skill]
    );
  };

  const addCustomSkill = () => {
    const trimmed = customSkill.trim();
    if (!trimmed) return;
    if (!skills.some((s) => s.toLowerCase() === trimmed.toLowerCase())) {
      setSkills((prev) => [...prev, trimmed]);
    }
    setCustomSkill('');
  };

  const handleSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const nextErrors: Partial<Record<TaskField, string>> = {};
    if (!title.trim() || title.trim().length < 3) {
      nextErrors.title = 'Title must be between 3 and 160 characters.';
    }
    if (!dueDate) {
      nextErrors.dueDate = 'Select a due date.';
    }
    if (startDate && dueDate && dueDate < startDate) {
      nextErrors.dueDate = 'Due date must be on or after the start date.';
    }
    if (estimateHours < 0.5 || estimateHours > 500) {
      nextErrors.estimateHours = 'Estimate must be between 0.5 and 500 hours.';
    }
    if (Object.keys(nextErrors).length > 0) {
      setFieldErrors(nextErrors);
      return;
    }

    setFieldErrors({});
    setFormError(null);
    setIsStaleConflict(false);
    setIsSaving(true);
    try {
      const payload = {
        title: title.trim(),
        description: description.trim() || null,
        skills,
        estimateHours,
        priority,
        startDate: startDate || null,
        dueDate,
      };
      const saved = task
        ? await tasksApi.update(task.id, { ...payload, version: task.version })
        : await tasksApi.create(projectId, payload);
      onSaved(saved);
    } catch (err) {
      if (isApiError(err) && isConflictError(err)) {
        const detail = err.message;
        setIsStaleConflict(detail.toLowerCase().includes('changed by someone else'));
        setFormError(detail);
        return;
      }
      const mapped = mapProblemErrorsToFields<TaskField>(err);
      setFieldErrors(mapped.fieldErrors);
      setFormError(mapped.formError);
    } finally {
      setIsSaving(false);
    }
  };

  const allSkillOptions = [...new Set([...SKILL_SUGGESTIONS, ...skills])];

  return (
    <Modal
      title={
        isEditing
          ? `Edit ${task?.title}`
          : `New task${projectName ? ` in ${projectName}` : ''}`
      }
      wide
      onClose={onClose}
    >
      <form onSubmit={handleSubmit} noValidate>
        <label className="f">
          <span>Task title</span>
          <input
            name="title"
            maxLength={160}
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="e.g. Implement wallet top-up API"
            required
          />
          {fieldErrors.title && <small className="bad-t">{fieldErrors.title}</small>}
        </label>

        <label className="f">
          <span>Description</span>
          <textarea
            name="description"
            maxLength={2000}
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="Acceptance criteria, links, or notes"
          />
          {fieldErrors.description && <small className="bad-t">{fieldErrors.description}</small>}
        </label>

        <div className="f2">
          <label className="f">
            <span>Priority</span>
            <select
              name="priority"
              value={priority}
              onChange={(e) => setPriority(e.target.value as TaskPriority)}
              required
            >
              {PRIORITY_OPTIONS.map((p) => (
                <option key={p} value={p}>
                  {TASK_PRIORITY_LABELS[p]}
                </option>
              ))}
            </select>
            {fieldErrors.priority && <small className="bad-t">{fieldErrors.priority}</small>}
          </label>

          <label className="f">
            <span>Estimate (hours)</span>
            <input
              name="estimateHours"
              type="number"
              min={0.5}
              max={500}
              step={0.5}
              value={estimateHours}
              onChange={(e) => setEstimateHours(Number(e.target.value))}
              required
            />
            {fieldErrors.estimateHours && (
              <small className="bad-t">{fieldErrors.estimateHours}</small>
            )}
          </label>

          <label className="f">
            <span>Start date</span>
            <input
              name="startDate"
              type="date"
              value={startDate}
              onChange={(e) => setStartDate(e.target.value)}
            />
            {fieldErrors.startDate && <small className="bad-t">{fieldErrors.startDate}</small>}
          </label>

          <label className="f">
            <span>Due date</span>
            <input
              name="dueDate"
              type="date"
              value={dueDate}
              onChange={(e) => setDueDate(e.target.value)}
              required
            />
            {fieldErrors.dueDate && <small className="bad-t">{fieldErrors.dueDate}</small>}
          </label>
        </div>

        <div className="f">
          <span style={{ display: 'block', marginBottom: 6 }}>Skills (optional)</span>
          <div className="chips" style={{ marginBottom: 8 }}>
            {allSkillOptions.map((skill) => {
              const selected = skills.includes(skill);
              return (
                <button
                  key={skill}
                  type="button"
                  className={`chip${selected ? ' on' : ''}`}
                  aria-pressed={selected}
                  onClick={() => toggleSkill(skill)}
                >
                  {skill}
                </button>
              );
            })}
          </div>
          <div className="row">
            <input
              type="text"
              value={customSkill}
              onChange={(e) => setCustomSkill(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter') {
                  e.preventDefault();
                  addCustomSkill();
                }
              }}
              placeholder="Add another skill"
              style={{ maxWidth: 220 }}
            />
            <Button size="small" onClick={addCustomSkill}>
              Add skill
            </Button>
          </div>
          {fieldErrors.skills && <small className="bad-t">{fieldErrors.skills}</small>}
        </div>

        {formError && (
          <div className="err" role="alert" style={{ marginBottom: 12 }}>
            <p style={{ margin: 0 }}>{formError}</p>
            {isStaleConflict && onReloadRequested && (
              <div style={{ marginTop: 8 }}>
                <Button
                  size="small"
                  onClick={() => {
                    onReloadRequested();
                    onClose();
                  }}
                >
                  Reload
                </Button>
              </div>
            )}
          </div>
        )}

        <div className="row end" style={{ marginTop: 12 }}>
          <Button onClick={onClose} disabled={isSaving}>
            Cancel
          </Button>
          <Button type="submit" variant="primary" disabled={isSaving || isStaleConflict}>
            {isSaving ? 'Saving…' : isEditing ? 'Save task' : 'Create task'}
          </Button>
        </div>
      </form>
    </Modal>
  );
};
