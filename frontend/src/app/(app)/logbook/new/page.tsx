'use client';
import LogbookForm from '@/components/LogbookForm';
import PlantPills from '@/components/PlantPills';
import { PageHeader } from '@/components/ui';

export default function NewLogbook() {
  return (
    <>
      <PageHeader title="Create logbook" subtitle="Pick the plant, then choose equipment, shift and date and enter the readings." />
      <PlantPills showAll={false} />
      <LogbookForm />
    </>
  );
}
