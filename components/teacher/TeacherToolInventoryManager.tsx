import React, { useEffect, useMemo, useState } from 'react';
import { Button, Typography } from '../common/DesignSystem';
import { Icons } from '../common/Icons';
import { useSubjectToolInventory } from '../../hooks/useSubjectToolInventory';
import { toast } from '../../services/toast';

interface TeacherToolInventoryManagerProps {
  courseId: string;
  subject: string;
  onClose: () => void;
}

const normalizeSubjectId = (subject: string) =>
  subject.toLowerCase().trim().replace(/\s+/g, '-');

export const TeacherToolInventoryManager: React.FC<TeacherToolInventoryManagerProps> = ({
  courseId,
  subject,
  onClose,
}) => {
  const subjectId = useMemo(() => normalizeSubjectId(subject), [subject]);
  const { inventory, selectedToolIds, assignTools } = useSubjectToolInventory(subjectId, courseId);

  const [localSelection, setLocalSelection] = useState<string[]>(selectedToolIds);

  useEffect(() => {
    setLocalSelection(selectedToolIds);
  }, [selectedToolIds]);

  const toggleTool = (toolId: string) => {
    setLocalSelection((current) =>
      current.includes(toolId)
        ? current.filter((id) => id !== toolId)
        : [...current, toolId]
    );
  };

  const handleSave = () => {
    const saved = assignTools(localSelection);
    toast.success('Tool Access Updated', `${saved.length} tools assigned to ${subject}.`);
  };

  return (
    <div className="rounded-3xl border border-slate-200 dark:border-white/10 bg-white dark:bg-slate-900 p-6">
      <div className="flex items-start justify-between gap-4 mb-6">
        <div>
          <Typography.H3>Subject Tool Access</Typography.H3>
          <Typography.Body className="text-slate-500 dark:text-slate-400">
            Tools here only apply to this course subject: <span className="font-bold">{subject}</span>
          </Typography.Body>
        </div>
        <button
          onClick={onClose}
          className="text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white transition-colors"
          title="Close"
        >
          <Icons.X className="text-2xl" />
        </button>
      </div>

      {inventory.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-slate-300 dark:border-white/10 p-6 text-center">
          <p className="text-sm font-bold text-slate-500 dark:text-slate-400">
            No tool inventory configured for this subject yet.
          </p>
        </div>
      ) : (
        <div className="space-y-3">
          {inventory.map((tool) => {
            const enabled = localSelection.includes(tool.id);
            return (
              <div
                key={tool.id}
                className="rounded-2xl border border-slate-200 dark:border-white/10 bg-slate-50/70 dark:bg-white/5 p-4"
              >
                <div className="flex items-start justify-between gap-4">
                  <div>
                    <p className="text-sm font-black text-slate-900 dark:text-white">{tool.label}</p>
                    <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">{tool.description}</p>
                    <p className="text-[10px] uppercase tracking-widest text-slate-400 mt-2">ID: {tool.id}</p>
                  </div>
                  <button
                    onClick={() => toggleTool(tool.id)}
                    className={`px-3 py-2 rounded-xl text-xs font-black uppercase tracking-widest transition-colors ${enabled
                      ? 'bg-emerald-100 text-emerald-700 border border-emerald-300'
                      : 'bg-slate-100 text-slate-600 border border-slate-300 dark:bg-slate-800 dark:text-slate-300 dark:border-slate-700'}`}
                  >
                    {enabled ? 'Enabled' : 'Disabled'}
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}

      <div className="flex justify-end mt-6">
        <Button onClick={handleSave} icon={<Icons.Check />}>
          Save Tool Access
        </Button>
      </div>
    </div>
  );
};
