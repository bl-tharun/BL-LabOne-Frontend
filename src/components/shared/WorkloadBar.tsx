import React from 'react';
import { ENGINEER_WORKLOAD } from '@/data/engineerMockData';

interface WorkloadBarProps {
  large?: boolean;
}

export const WorkloadBar: React.FC<WorkloadBarProps> = ({ large = false }) => {
  const { classesHours, projectsHours, responsibilitiesHours, capacityHours } = ENGINEER_WORKLOAD;
  const total = classesHours + projectsHours + responsibilitiesHours;
  const scale = Math.max(total, capacityHours);
  const w = (h: number) => `${((h / scale) * 100).toFixed(1)}%`;

  return (
    <div
      className={`bar${large ? ' lg' : ''}`}
      role="img"
      aria-label={`${total} of ${capacityHours} hours a week: ${classesHours} classes, ${projectsHours} projects, ${responsibilitiesHours} responsibilities`}
    >
      <span className="seg m" style={{ width: w(classesHours) }} />
      <span className="seg p" style={{ width: w(projectsHours) }} />
      <span className="seg o" style={{ width: w(responsibilitiesHours) }} />
      {total > capacityHours && <span className="cap" style={{ left: w(capacityHours) }} />}
    </div>
  );
};

export const WorkloadLegend: React.FC = () => (
  <div className="legend">
    <span>
      <i style={{ background: 'var(--ment)' }} />
      Classes
    </span>
    <span>
      <i style={{ background: 'var(--proj)' }} />
      Projects
    </span>
    <span>
      <i style={{ background: 'var(--oth)' }} />
      Responsibilities
    </span>
    <span>
      <i style={{ background: 'var(--bad)', width: 2 }} />
      Capacity line
    </span>
  </div>
);

export const WorkloadFlag: React.FC = () => {
  const { classesHours, projectsHours, responsibilitiesHours, capacityHours } = ENGINEER_WORKLOAD;
  const pct = Math.round(((classesHours + projectsHours + responsibilitiesHours) / capacityHours) * 100);
  if (pct > 100) return <span className="badge bad">Over capacity</span>;
  if (pct < 50) return <span className="badge warn">Under 50%</span>;
  return null;
};