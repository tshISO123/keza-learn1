import { useCallback, useMemo, useState } from 'react';
import {
    getSubjectToolInventory,
    getCourseSubjectToolSelection,
    setCourseSubjectToolSelection,
} from '../registry';

export const useSubjectToolInventory = (subjectId: string, courseId?: string) => {
    const [version, setVersion] = useState(0);

    const inventory = useMemo(() => {
        return getSubjectToolInventory(subjectId, courseId);
    }, [subjectId, courseId, version]);

    const selectedToolIds = useMemo(() => {
        if (!courseId) {
            return inventory.filter((item) => item.enabled).map((item) => item.id);
        }
        return getCourseSubjectToolSelection(courseId, subjectId)
            ?? inventory.filter((item) => item.enabled).map((item) => item.id);
    }, [courseId, inventory, subjectId]);

    const assignTools = useCallback((toolIds: string[]) => {
        if (!courseId) return selectedToolIds;
        const saved = setCourseSubjectToolSelection(courseId, subjectId, toolIds);
        setVersion((value) => value + 1);
        return saved;
    }, [courseId, selectedToolIds, subjectId]);

    return {
        inventory,
        selectedToolIds,
        assignTools,
    };
};
