// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { AppUserResponse } from '@/types/people';
import type { CoeLabResponse } from '@/types/org';

const create = vi.fn();
const currentUser = {
  id: 'u-1',
  designation: { code: 'ENG_LEAD', rank: 60 },
  scope: { coeLabId: null as string | null },
};

vi.mock('@/context/auth', () => ({ useAuth: () => ({ currentUser }) }));
vi.mock('@/services/api/projectsApi', () => ({ projectsApi: { create } }));

const { ProjectFormModal } = await import('../components/ProjectFormModal');

const coeLabs = [
  { id: 'lab-1', name: 'Lab One' },
  { id: 'lab-2', name: 'Lab Two' },
] as CoeLabResponse[];
const users = [
  { id: 'u-1', fullName: 'Me', designationCode: 'ENG_LEAD', status: 'ACTIVE' },
] as AppUserResponse[];

const select = (name: string) => document.querySelector<HTMLSelectElement>(`[name="${name}"]`)!;
const show = (project?: React.ComponentProps<typeof ProjectFormModal>['project']) =>
  render(
    <ProjectFormModal
      project={project}
      coeLabs={coeLabs}
      users={users}
      onSaved={vi.fn()}
      onClose={vi.fn()}
    />
  );

describe('ProjectFormModal', () => {
  beforeEach(() => vi.resetAllMocks());
  afterEach(cleanup);

  it('offers only "No CoE" to a manager without a lab', () => {
    show();
    expect([...select('coeLabId').options].map((o) => o.text)).toEqual(['No CoE']);
  });

  it('shows the real lead and lab even when they are not in the lists', () => {
    show({
      id: 'p-1',
      name: 'Beta',
      type: 'INTERNAL',
      coeLabId: 'lab-2',
      coeLabName: 'Lab Two',
      leadId: 'u-9',
      leadName: 'Someone Else',
      status: 'ACTIVE',
      startDate: '2027-01-04',
      endDate: '2027-02-04',
      description: null,
      version: 1,
    });
    expect(select('leadId').selectedOptions[0].text).toBe('Someone Else');
    expect(select('coeLabId').selectedOptions[0].text).toBe('Lab Two');
  });

  it('refuses half hours for the lead', async () => {
    show();
    fireEvent.change(select('leadPlannedHoursWeek'), { target: { value: '7.5' } });
    fireEvent.submit(select('leadPlannedHoursWeek').closest('form')!);
    expect(await screen.findByText('Enter whole hours.')).toBeTruthy();
    expect(create).not.toHaveBeenCalled();
  });
});
