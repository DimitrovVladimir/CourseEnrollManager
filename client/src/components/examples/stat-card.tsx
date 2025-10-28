import { StatCard } from '../stat-card';
import { Users } from 'lucide-react';

export default function StatCardExample() {
  return <StatCard title="Общо Студенти" value={42} icon={Users} />;
}
