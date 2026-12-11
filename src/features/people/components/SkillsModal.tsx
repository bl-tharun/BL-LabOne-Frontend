import React, { useMemo, useState } from 'react';
import { Button } from '@/components/ui/Button';
import { Modal } from '@/components/ui/Modal';
import { usersApi } from '@/services/api/usersApi';
import type { AppUserResponse, UserSkillRequest } from '@/types/people';
import { mapProblemErrorsToFields } from '@/utils/problemErrors';

const DEFAULT_SKILLS = [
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

export interface SkillsModalProps {
  person: AppUserResponse;
  onSaved: (updated: AppUserResponse) => void;
  onClose: () => void;
}

export const SkillsModal: React.FC<SkillsModalProps> = ({ person, onSaved, onClose }) => {
  const [addedSkills, setAddedSkills] = useState<string[]>([]);
  const [newSkill, setNewSkill] = useState('');
  const allSkillNames = useMemo(() => {
    const names = new Set(DEFAULT_SKILLS);
    for (const s of person.skills) {
      names.add(s.skillName);
    }
    for (const name of addedSkills) {
      names.add(name);
    }
    return [...names];
  }, [person.skills, addedSkills]);

  const handleAddSkill = () => {
    const name = newSkill.trim();
    if (!name) return;
    const existing = allSkillNames.find((s) => s.toLowerCase() === name.toLowerCase());
    if (!existing) setAddedSkills((prev) => [...prev, name]);
    const key = existing ?? name;
    setLevels((prev) => ({ ...prev, [key]: prev[key] || 1 }));
    setNewSkill('');
  };

  const [levels, setLevels] = useState<Record<string, number>>(() => {
    const initial: Record<string, number> = {};
    for (const s of person.skills) {
      initial[s.skillName] = s.level;
    }
    return initial;
  });
  const [formError, setFormError] = useState<string | null>(null);
  const [isSaving, setIsSaving] = useState(false);

  const handleSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setFormError(null);
    setIsSaving(true);

    const payload: UserSkillRequest[] = Object.entries(levels)
      .filter(([, level]) => level >= 1 && level <= 5)
      .map(([skillName, level]) => ({ skillName, level }));

    try {
      const updated = await usersApi.updateSkills(person.id, payload);
      onSaved(updated);
    } catch (err) {
      const mapped = mapProblemErrorsToFields(err);
      setFormError(mapped.formError || mapped.summary || 'Could not update skills.');
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <Modal title={`Skills · ${person.fullName}`} wide onClose={onClose}>
      <form onSubmit={handleSubmit}>
        <p className="note" style={{ marginTop: -6 }}>
          Rate each skill from 1 to 5, or leave at — to omit it.
        </p>
        <div className="skillgrid">
          {allSkillNames.map((skillName) => (
            <label key={skillName}>
              <span>{skillName}</span>
              <select
                aria-label={`${skillName} level`}
                value={levels[skillName] ?? 0}
                disabled={isSaving}
                onChange={(event) =>
                  setLevels((prev) => ({ ...prev, [skillName]: Number(event.target.value) }))
                }
              >
                <option value={0}>—</option>
                {[1, 2, 3, 4, 5].map((lvl) => (
                  <option key={lvl} value={lvl}>
                    {lvl}
                  </option>
                ))}
              </select>
            </label>
          ))}
        </div>

        <div className="row" style={{ marginTop: 14 }}>
          <input
            aria-label="New skill name"
            placeholder="Add another skill"
            maxLength={80}
            value={newSkill}
            disabled={isSaving}
            onChange={(event) => setNewSkill(event.target.value)}
            onKeyDown={(event) => {
              if (event.key === 'Enter') {
                event.preventDefault();
                handleAddSkill();
              }
            }}
          />
          <Button onClick={handleAddSkill} disabled={isSaving || !newSkill.trim()}>
            Add skill
          </Button>
        </div>

        {formError && (
          <p className="err" role="alert" style={{ marginTop: 14 }}>
            {formError}
          </p>
        )}

        <div className="row end" style={{ marginTop: 16 }}>
          <Button onClick={onClose} disabled={isSaving}>
            Cancel
          </Button>
          <Button type="submit" variant="primary" disabled={isSaving}>
            {isSaving ? 'Saving…' : 'Save skills'}
          </Button>
        </div>
      </form>
    </Modal>
  );
};
