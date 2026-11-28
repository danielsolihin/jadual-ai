// src/components/wizard/Step4Curriculum.tsx
'use client';

import React, { useState, useMemo, useEffect } from 'react';
import { 
  ClassCohortConfig, 
  TeacherFormState, 
  RoomFormState, 
  SchoolType, 
  LockedSlot, 
  TeacherAllocation, 
  SubjectDemandFormItem, 
  RoomType,
  AcademicStage,
  TimeGridConfigState
} from '@/types/timetable';
import { supabase } from '@/lib/supabase';
import { getEffectiveMatrixCells, CustomFreeMatrixConfig } from './Step2TimeGrid';
import styles from './Step4Curriculum.module.css';
import { 
  BookOpen, 
  CheckCircle, 
  CheckCircle2, 
  AlertTriangle, 
  ArrowRight, 
  ArrowLeft, 
  Trash2, 
  Users, 
  UserPlus, 
  CheckSquare, 
  Square, 
  AlertCircle, 
  Layers, 
  Sparkles, 
  Library, 
  Copy, 
  Link2, 
  X, 
  DoorOpen, 
  Clock, 
  RotateCcw, 
  Sliders
} from 'lucide-react';

export type TimeBandPreference = 'ANY' | 'PRE_RECESS' | 'POST_RECESS' | 'AFTERNOON';

export interface PredefinedSubject {
  code: string;
  name: string;
  defaultSlots: number;
  category: 'CORE_ACADEMIC' | 'DINIYAH_RELIGIOUS' | 'ELECTIVE' | 'SPECIAL';
  requiredRoomType: RoomType | string;
  isParallel?: boolean;
  parallelSyncKey?: string;
  timeBandPreference?: TimeBandPreference;
}

export interface TemuSubjectAssignmentConfig {
  subjectLabel: string;
  totalMatrixSlots: number;
  isConcurrentHalaqah: boolean;
  roomId?: string;
  allocations: { teacherId: string; slots: number }[];
}

const INITIAL_SUBJECT_REGISTRY: PredefinedSubject[] = [
  { code: 'BM', name: 'Bahasa Melayu', defaultSlots: 10, category: 'CORE_ACADEMIC', requiredRoomType: 'CLASSROOM', timeBandPreference: 'ANY' },
  { code: 'BI', name: 'Bahasa Inggeris', defaultSlots: 8, category: 'CORE_ACADEMIC', requiredRoomType: 'CLASSROOM', timeBandPreference: 'ANY' },
  { code: 'MAT', name: 'Matematik', defaultSlots: 6, category: 'CORE_ACADEMIC', requiredRoomType: 'CLASSROOM', timeBandPreference: 'ANY' },
  { code: 'SN', name: 'Sains', defaultSlots: 4, category: 'CORE_ACADEMIC', requiredRoomType: 'SCIENCE_LAB', timeBandPreference: 'ANY' },
  { code: 'PI', name: 'Pendidikan Islam', defaultSlots: 5, category: 'DINIYAH_RELIGIOUS', requiredRoomType: 'SURAU', isParallel: true, parallelSyncKey: 'PI_PM', timeBandPreference: 'ANY' },
  { code: 'PM', name: 'Pendidikan Moral', defaultSlots: 5, category: 'CORE_ACADEMIC', requiredRoomType: 'CLASSROOM', isParallel: true, parallelSyncKey: 'PI_PM', timeBandPreference: 'ANY' },
  { code: 'PJK', name: 'Pendidikan Jasmani & Kesihatan', defaultSlots: 3, category: 'SPECIAL', requiredRoomType: 'FIELD', timeBandPreference: 'ANY' },
  { code: 'PSV', name: 'Pendidikan Seni Visual', defaultSlots: 2, category: 'ELECTIVE', requiredRoomType: 'CLASSROOM', timeBandPreference: 'ANY' },
  { code: 'MZ', name: 'Pendidikan Muzik', defaultSlots: 1, category: 'ELECTIVE', requiredRoomType: 'CLASSROOM', timeBandPreference: 'ANY' },
  { code: 'RBT', name: 'Reka Bentuk & Teknologi', defaultSlots: 2, category: 'ELECTIVE', requiredRoomType: 'RBT_WORKSHOP', timeBandPreference: 'ANY' },
  { code: 'SEJ', name: 'Sejarah', defaultSlots: 2, category: 'CORE_ACADEMIC', requiredRoomType: 'CLASSROOM', timeBandPreference: 'ANY' },
  { code: 'BA', name: 'Bahasa Arab', defaultSlots: 3, category: 'DINIYAH_RELIGIOUS', requiredRoomType: 'CLASSROOM', timeBandPreference: 'ANY' },
  { code: 'FEQ_S', name: "Fiqh Syafi'i", defaultSlots: 3, category: 'DINIYAH_RELIGIOUS', requiredRoomType: 'SURAU', isParallel: true, parallelSyncKey: 'FIQH_MAZHAB', timeBandPreference: 'ANY' },
  { code: 'FEQ_H', name: 'Fiqh Hanafi', defaultSlots: 3, category: 'DINIYAH_RELIGIOUS', requiredRoomType: 'CLASSROOM', isParallel: true, parallelSyncKey: 'FIQH_MAZHAB', timeBandPreference: 'ANY' },
  { code: 'TAH', name: 'Tauhid', defaultSlots: 2, category: 'DINIYAH_RELIGIOUS', requiredRoomType: 'CLASSROOM', timeBandPreference: 'ANY' },
  { code: 'SIR', name: 'Sirah', defaultSlots: 2, category: 'DINIYAH_RELIGIOUS', requiredRoomType: 'CLASSROOM', timeBandPreference: 'ANY' },
  { code: 'AKH', name: 'Akhlak', defaultSlots: 2, category: 'DINIYAH_RELIGIOUS', requiredRoomType: 'CLASSROOM', timeBandPreference: 'ANY' },
  { code: 'TAF', name: 'Tahfiz / Hafazan', defaultSlots: 3, category: 'DINIYAH_RELIGIOUS', requiredRoomType: 'SURAU', timeBandPreference: 'ANY' },
];

interface SlotLimitsConfig {
  stage1: number;
  stage2: number;
  other: number;
}

interface Props {
  classes?: ClassCohortConfig[];
  teachers?: TeacherFormState[];
  rooms?: RoomFormState[];
  schoolType?: SchoolType;
  timeGridConfig?: TimeGridConfigState;
  stateGroup?: string;
  lockedSlots?: LockedSlot[];
  onUpdateClasses?: (updatedClasses: ClassCohortConfig[]) => void;
  setClasses?: React.Dispatch<React.SetStateAction<ClassCohortConfig[]>> | ((classes: ClassCohortConfig[]) => void);
  onUpdateLockedSlots?: (slots: LockedSlot[]) => void;
  subjectRegistry?: PredefinedSubject[];
  setSubjectRegistry?: React.Dispatch<React.SetStateAction<PredefinedSubject[]>> | ((subs: PredefinedSubject[]) => void);
  onNext: () => void;
  onBack: () => void;
  [key: string]: any;
}

const isValidUUID = (str: any): boolean => {
  if (typeof str !== 'string') return false;
  return /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(str.trim());
};

const getSavedTimeBandMap = (): Record<string, string> => {
  if (typeof window === 'undefined') return {};
  try {
    return JSON.parse(localStorage.getItem('timetable_saved_timebands') || '{}');
  } catch (e) {
    return {};
  }
};

const resolveTimeBand = (
  classId: string | undefined, 
  className: string | undefined, 
  subjectCode: string | undefined, 
  demandId: string | undefined,
  currentVal: string | undefined,
  savedMap: Record<string, string>
): TimeBandPreference => {
  const code = (subjectCode || '').toUpperCase().trim();
  const keys = [
    className && code ? `${className}_${code}` : null,
    classId && code ? `${classId}_${code}` : null,
    demandId || null,
  ].filter(Boolean) as string[];

  for (const k of keys) {
    if (savedMap[k]) return savedMap[k] as TimeBandPreference;
  }

  if (currentVal && currentVal !== 'ANY') return currentVal as TimeBandPreference;
  return 'ANY';
};

const applySavedTimeBands = (classesList: ClassCohortConfig[]): ClassCohortConfig[] => {
  if (!classesList || classesList.length === 0) return classesList;
  const saved = getSavedTimeBandMap();
  return classesList.map(c => ({
    ...c,
    demands: (c.demands || []).map(d => {
      const pref = resolveTimeBand(c.id, c.name, d.code, d.id, d.timeBandPreference, saved);
      return {
        ...d,
        timeBandPreference: pref,
        isPrimeTimePriority: pref === 'PRE_RECESS'
      };
    })
  }));
};

export default function Step4Curriculum(props: Props) {
  const {
    classes = [],
    teachers = [],
    rooms = [],
    timeGridConfig,
    stateGroup = 'GROUP_B',
    onUpdateClasses,
    setClasses,
    onNext,
    onBack,
  } = props;

  // =========================================================================
  // BACA KONFIGURASI MOD TETAPAN BEBAS (MATRIKS LANGKAH 2) & AGIHAN GURU TEMU
  // =========================================================================
  const freeMatrixConfig: CustomFreeMatrixConfig | null = useMemo(() => {
    const fromProps = (timeGridConfig as any)?.customMatrixConfig;
    if (fromProps && typeof fromProps === 'object') return fromProps;
    if (typeof window !== 'undefined') {
      try {
        const raw = localStorage.getItem('timetable_free_matrix_config');
        if (raw) return JSON.parse(raw);
      } catch {}
    }
    return null;
  }, [timeGridConfig]);

  const isFreeMatrixMode = Boolean(
    (timeGridConfig as any)?.isFreeMatrixMode || freeMatrixConfig?.enabled
  );

  const [temuAssignmentsMap, setTemuAssignmentsMap] = useState<Record<string, TemuSubjectAssignmentConfig>>(() => {
    if (typeof window !== 'undefined') {
      try {
        const raw = localStorage.getItem('timetable_temu_assignments');
        if (raw) return JSON.parse(raw);
      } catch {}
    }
    return {};
  });

  const saveTemuAssignments = (nextMap: Record<string, TemuSubjectAssignmentConfig>) => {
    setTemuAssignmentsMap(nextMap);
    if (typeof window !== 'undefined') {
      try {
        localStorage.setItem('timetable_temu_assignments', JSON.stringify(nextMap));
      } catch {}
    }
  };

  // KONFIGURASI HAD SLOT FLEKSIBEL
  const [slotLimits, setSlotLimits] = useState<SlotLimitsConfig>(() => {
    if (typeof window !== 'undefined') {
      try {
        const saved = localStorage.getItem('timetable_custom_slot_limits');
        if (saved) return JSON.parse(saved);
      } catch (e) {}
    }
    return { stage1: 44, stage2: 47, other: 54 };
  });

  const [isSlotConfigModalOpen, setIsSlotConfigModalOpen] = useState(false);
  const [tempSlotLimits, setTempSlotLimits] = useState<SlotLimitsConfig>(slotLimits);

  const [localClasses, setLocalClasses] = useState<ClassCohortConfig[]>(() => {
    if (typeof window !== 'undefined') {
      try {
        const cached = localStorage.getItem('timetable_saved_classes');
        if (cached) {
          const parsed = JSON.parse(cached);
          if (Array.isArray(parsed) && parsed.length > 0) {
            return applySavedTimeBands(parsed);
          }
        }
      } catch (e) {}
    }
    return applySavedTimeBands(classes || []);
  });

  const [selectedClassIndex, setSelectedClassIndex] = useState(0);
  const [stageFilter, setStageFilter] = useState<'ALL' | AcademicStage>('ALL');
  const [yearFilter, setYearFilter] = useState<number | 'ALL'>('ALL');

  const [overloadErrorModal, setOverloadErrorModal] = useState<{
    isOpen: boolean;
    errors: { className: string; demanded: number; maxAllowed: number; duplicates: string[] }[];
  }>({ isOpen: false, errors: [] });

  const [subjectRegistry, setSubjectRegistry] = useState<PredefinedSubject[]>(() => {
    let base = INITIAL_SUBJECT_REGISTRY;
    if (props.subjectRegistry && props.subjectRegistry.length > 0) {
      base = props.subjectRegistry;
    }
    if (typeof window !== 'undefined') {
      try {
        const cached = localStorage.getItem('timetable_custom_subjects');
        if (cached) {
          const parsed = JSON.parse(cached);
          if (Array.isArray(parsed) && parsed.length > 0) {
            const map = new Map<string, PredefinedSubject>();
            base.forEach(s => map.set(s.code, { ...s, timeBandPreference: 'ANY' }));
            parsed.forEach(s => map.set(s.code, { ...s, timeBandPreference: s.timeBandPreference || 'ANY' }));
            return Array.from(map.values());
          }
        }
      } catch (e) {}
    }
    return base;
  });

  const activeClassesList = localClasses.length > 0 ? localClasses : classes;

  // KIRAAN BEBAN GURU KESELURUHAN (TERMASUK TOLAKAN KUOTA MASA TEMU / HQ)
  const globalTeacherLoadMap = useMemo(() => {
    const map = new Map<string, number>();

    activeClassesList.forEach(cls => {
      (cls.demands || []).forEach(d => {
        if (d.teacherAllocations && d.teacherAllocations.length > 0) {
          d.teacherAllocations.forEach(a => {
            if (a.teacherId) {
              map.set(a.teacherId, (map.get(a.teacherId) || 0) + (Number(a.slots) || 0));
            }
          });
        } else if (d.assignedTeacherId && d.assignedTeacherId !== 'ALL_TEACHERS') {
          map.set(d.assignedTeacherId, (map.get(d.assignedTeacherId) || 0) + (Number(d.weeklySlots) || 0));
        }
      });
    });

    if (isFreeMatrixMode && freeMatrixConfig) {
      const concurrentMaxByTeacherAndLabel = new Map<string, number>();

      activeClassesList.forEach(cls => {
        const cells = getEffectiveMatrixCells(freeMatrixConfig, cls.id);
        const temuCounts = new Map<string, number>();
        Object.values(cells).forEach(c => {
          if (c?.type === 'TEMU') {
            const lbl = (c.label || 'TEMU').trim().toUpperCase();
            if (lbl !== 'PH' && lbl !== 'PERH') {
              temuCounts.set(lbl, (temuCounts.get(lbl) || 0) + 1);
            }
          }
        });

        temuCounts.forEach((slotCount, upperLabel) => {
          const cfg = temuAssignmentsMap[`${cls.id}__${upperLabel}`];
          if (!cfg || !cfg.allocations) return;

          cfg.allocations.forEach(alloc => {
            if (!alloc.teacherId || !alloc.slots) return;
            const w = Number(alloc.slots) || 0;
            if (cfg.isConcurrentHalaqah) {
              const key = `${alloc.teacherId}__${upperLabel}`;
              concurrentMaxByTeacherAndLabel.set(key, Math.max(concurrentMaxByTeacherAndLabel.get(key) || 0, w));
            } else {
              map.set(alloc.teacherId, (map.get(alloc.teacherId) || 0) + w);
            }
          });
        });
      });

      concurrentMaxByTeacherAndLabel.forEach((w, key) => {
        const teacherId = key.split('__')[0];
        map.set(teacherId, (map.get(teacherId) || 0) + w);
      });
    }

    return map;
  }, [activeClassesList, isFreeMatrixMode, freeMatrixConfig, temuAssignmentsMap]);

  const saveDemandsToDb = async (targetClsId: string, demandsList: SubjectDemandFormItem[]) => {
    if (!targetClsId || !demandsList || demandsList.length === 0) return;

    try {
      await supabase.from('class_subject_demands').delete().eq('class_id', targetClsId);

      const fullPayload = demandsList.map(d => {
        const isPerh = d.code === 'PERH';
        const teacherId = (!isPerh && d.assignedTeacherId && d.assignedTeacherId !== 'ALL_TEACHERS') ? d.assignedTeacherId : null;
        const validTeacherId = (teacherId && isValidUUID(teacherId)) ? teacherId : null;
        const validRoomId = (d.roomId && isValidUUID(d.roomId)) ? d.roomId : null;

        return {
          class_id: targetClsId,
          subject_code: d.code,
          subject_name: d.name,
          weekly_slots: Number(d.weeklySlots) || 0,
          required_room_type: d.requiredRoomType || 'CLASSROOM',
          room_id: validRoomId,
          time_band_preference: d.timeBandPreference || 'ANY',
          is_prime_time_priority: Boolean(d.timeBandPreference === 'PRE_RECESS'),
          is_parallel: Boolean(d.isParallel),
          parallel_sync_key: d.parallelSyncKey || null,
          assigned_teacher_id: validTeacherId,
          teacher_allocations: d.teacherAllocations || [],
          allowed_days: d.allowedDays || (isPerh ? [1] : [1, 2, 3, 4, 5]),
        };
      });

      const { error: fullError } = await supabase.from('class_subject_demands').insert(fullPayload);

      if (fullError) {
        const minimalPayload = demandsList.map(d => {
          const isPerh = d.code === 'PERH';
          const teacherId = (!isPerh && d.assignedTeacherId && d.assignedTeacherId !== 'ALL_TEACHERS') ? d.assignedTeacherId : null;
          return {
            class_id: targetClsId,
            subject_code: d.code,
            subject_name: d.name,
            weekly_slots: Number(d.weeklySlots) || 0,
            required_room_type: d.requiredRoomType || 'CLASSROOM',
            assigned_teacher_id: (teacherId && isValidUUID(teacherId)) ? teacherId : null,
          };
        });

        const { error: minError } = await supabase.from('class_subject_demands').insert(minimalPayload);
        if (minError) {
          console.warn('Nota Supabase: Data telah diselamatkan ke memori tempatan.', minError.message || minError);
        }
      }
    } catch (err) {
      console.warn('Ralat sambungan pangkalan data:', err);
    }
  };

  const notifyClassesUpdate = (updated: ClassCohortConfig[]) => {
    setLocalClasses(updated);
    if (typeof window !== 'undefined') {
      try {
        localStorage.setItem('timetable_saved_classes', JSON.stringify(updated));
      } catch (e) {}
    }
    if (typeof onUpdateClasses === 'function') onUpdateClasses(updated);
    if (typeof setClasses === 'function') (setClasses as any)(updated);
    if (typeof props.onUpdate === 'function') props.onUpdate({ classes: updated });
  };

  const handleBackNavigation = () => {
    if (typeof onBack === 'function') {
      onBack();
    }
  };

  useEffect(() => {
    if (classes && classes.length > 0) {
      setLocalClasses(prev => {
        const source = prev.length > 0 ? prev : classes;
        return applySavedTimeBands(source);
      });
    }
  }, [classes]);

  useEffect(() => {
    async function fetchAllDataFromSupabase() {
      try {
        const { data: dbSubjects } = await supabase
          .from('subjects')
          .select('*')
          .order('name', { ascending: true });

        let loadedFromDb: PredefinedSubject[] = [];
        if (dbSubjects && dbSubjects.length > 0) {
          loadedFromDb = dbSubjects.map((s: any) => ({
            code: s.code || s.subject_code,
            name: s.name || s.subject_name,
            defaultSlots: Number(s.default_slots ?? s.defaultSlots ?? 2),
            category: s.category || 'CORE_ACADEMIC',
            requiredRoomType: s.required_room_type || s.requiredRoomType || 'CLASSROOM',
            isParallel: Boolean(s.is_parallel ?? s.isParallel),
            parallelSyncKey: s.parallel_sync_key || s.parallelSyncKey || undefined,
            timeBandPreference: s.time_band_preference || 'ANY',
          }));
        }

        setSubjectRegistry(prev => {
          const map = new Map<string, PredefinedSubject>();
          INITIAL_SUBJECT_REGISTRY.forEach(s => map.set(s.code, s));
          prev.forEach(s => map.set(s.code, s));
          loadedFromDb.forEach(s => map.set(s.code, s));
          return Array.from(map.values());
        });
      } catch (err) {}

      try {
        const { data: dbClasses, error } = await supabase
          .from('classes')
          .select('*, class_subject_demands(*)')
          .order('year_level', { ascending: true });

        let cachedFallback: ClassCohortConfig[] = [];
        if (typeof window !== 'undefined') {
          try {
            const raw = localStorage.getItem('timetable_saved_classes');
            if (raw) cachedFallback = JSON.parse(raw);
          } catch (e) {}
        }

        if (!error && dbClasses && dbClasses.length > 0) {
          const savedBandsMap = getSavedTimeBandMap();

          const formatted: ClassCohortConfig[] = dbClasses.map((c: any) => {
            const dbDemands = c.class_subject_demands || [];
            const localMatch = cachedFallback.find(fb => fb.id === c.id || fb.name === c.name);

            let resolvedDemands: SubjectDemandFormItem[] = [];

            if (dbDemands.length > 0) {
              resolvedDemands = dbDemands.map((d: any) => {
                const persistentPreference = resolveTimeBand(
                  c.id, 
                  c.name, 
                  d.subject_code, 
                  d.id, 
                  d.time_band_preference, 
                  savedBandsMap
                );

                return {
                  id: d.id,
                  code: d.subject_code,
                  name: d.subject_name,
                  weeklySlots: Number(d.weekly_slots) || 0,
                  assignedTeacherId: d.subject_code === 'PERH' ? 'ALL_TEACHERS' : (d.assigned_teacher_id || ''),
                  requiredRoomType: d.required_room_type || 'CLASSROOM',
                  roomId: d.room_id || undefined,
                  timeBandPreference: persistentPreference,
                  isPrimeTimePriority: Boolean(persistentPreference === 'PRE_RECESS'),
                  isParallel: Boolean(d.is_parallel),
                  parallelSyncKey: d.parallelSyncKey || undefined,
                  teacherAllocations: d.teacher_allocations || [],
                  allowedDays: d.allowed_days || (d.subject_code === 'PERH' ? [1] : [1, 2, 3, 4, 5]),
                  hasNilamSlot: d.has_nilam_slot || d.subject_code === 'BM',
                };
              });
            } else if (localMatch && localMatch.demands && localMatch.demands.length > 0) {
              resolvedDemands = localMatch.demands;
              saveDemandsToDb(c.id, resolvedDemands);
            }

            return {
              id: c.id,
              name: c.name,
              gradeLevel: c.grade_level ?? c.year_level ?? 1,
              yearLevel: c.year_level ?? c.grade_level ?? 1,
              academicStage: c.academic_stage || ((c.grade_level || c.year_level || 1) <= 3 ? 'STAGE_1' : 'STAGE_2'),
              homeroomId: c.homeroom_id || undefined,
              demands: resolvedDemands,
            };
          });

          setLocalClasses(formatted);
          if (typeof setClasses === 'function') (setClasses as any)(formatted);
          if (typeof onUpdateClasses === 'function') onUpdateClasses(formatted);
        }
      } catch (err) {}
    }

    fetchAllDataFromSupabase();
  }, []);

  const [isBankModalOpen, setIsBankModalOpen] = useState(false);
  const [checkedBankCodes, setCheckedBankCodes] = useState<string[]>([]);
  const [syncBankToAllInGrade, setSyncBankToAllInGrade] = useState(true);

  const [selectedDemandIds, setSelectedDemandIds] = useState<string[]>([]);
  const [splittingDemandId, setSplittingDemandId] = useState<string | null>(null);
  const [modalAllocations, setModalAllocations] = useState<TeacherAllocation[]>([]);

  const isGroupA = stateGroup === 'GROUP_A' || timeGridConfig?.stateGroup === 'GROUP_A';
  const dayPills = isGroupA
    ? [{ day: 1, label: 'A', name: 'Ahad' }, { day: 2, label: 'I', name: 'Isnin' }, { day: 3, label: 'S', name: 'Selasa' }, { day: 4, label: 'R', name: 'Rabu' }, { day: 5, label: 'K', name: 'Khamis' }]
    : [{ day: 1, label: 'I', name: 'Isnin' }, { day: 2, label: 'S', name: 'Selasa' }, { day: 3, label: 'R', name: 'Rabu' }, { day: 4, label: 'K', name: 'Khamis' }, { day: 5, label: 'J', name: 'Jumaat' }];

  const availableYears = useMemo(() => {
    if (stageFilter === 'STAGE_1') return [1, 2, 3];
    if (stageFilter === 'STAGE_2') return [4, 5, 6];
    return [1, 2, 3, 4, 5, 6];
  }, [stageFilter]);

  const getNormalizedGrade = (c: ClassCohortConfig): number => {
    const val = c.gradeLevel ?? c.yearLevel;
    if (typeof val === 'number') return val;
    if (typeof val === 'string') {
      const parsed = parseInt(String(val).replace(/\D/g, ''), 10);
      return isNaN(parsed) ? 1 : parsed;
    }
    return 1;
  };

  const getNormalizedStage = (c: ClassCohortConfig): AcademicStage => {
    if (c.academicStage === 'STAGE_1' || c.academicStage === 'STAGE_2') return c.academicStage;
    const g = getNormalizedGrade(c);
    return g <= 3 ? 'STAGE_1' : 'STAGE_2';
  };

  const getTargetSlotsForClass = (cls: ClassCohortConfig): number => {
    const stage = getNormalizedStage(cls);
    if (stage === 'STAGE_1') return slotLimits.stage1;
    if (stage === 'STAGE_2') return slotLimits.stage2;
    return slotLimits.other;
  };

  const filteredClassesWithIndex = useMemo(() => {
    return activeClassesList
      .map((c, originalIdx) => ({ classData: c, originalIdx }))
      .filter(({ classData }) => {
        const grade = getNormalizedGrade(classData);
        const stage = getNormalizedStage(classData);

        if (stageFilter !== 'ALL' && stage !== stageFilter) return false;
        if (yearFilter !== 'ALL' && grade !== Number(yearFilter)) return false;
        return true;
      });
  }, [activeClassesList, stageFilter, yearFilter]);

  useEffect(() => {
    if (filteredClassesWithIndex.length > 0) {
      const isCurrentInFilter = filteredClassesWithIndex.some(f => f.originalIdx === selectedClassIndex);
      if (!isCurrentInFilter) {
        setSelectedClassIndex(filteredClassesWithIndex[0].originalIdx);
        setSelectedDemandIds([]);
      }
    }
  }, [filteredClassesWithIndex, selectedClassIndex]);

  const currentClass = activeClassesList[selectedClassIndex] || activeClassesList[0] || null;
  const currentGrade = currentClass ? getNormalizedGrade(currentClass) : 1;

  // Senarai Masa Temu Subjek (cth: HQ) daripada Matriks Langkah 2 bagi kelas semasa
  const currentClassTemuItems = useMemo(() => {
    if (!isFreeMatrixMode || !freeMatrixConfig || !currentClass) return [];
    const cells = getEffectiveMatrixCells(freeMatrixConfig, currentClass.id);
    const counts = new Map<string, { label: string; slots: number }>();

    Object.values(cells).forEach(c => {
      if (c?.type === 'TEMU') {
        const raw = (c.label || 'TEMU').trim();
        const upper = raw.toUpperCase();
        if (upper === 'PH' || upper === 'PERH') return;
        const prev = counts.get(upper);
        counts.set(upper, { label: raw, slots: (prev?.slots || 0) + 1 });
      }
    });

    return Array.from(counts.entries()).map(([upperKey, info]) => {
      const mapKey = `${currentClass.id}__${upperKey}`;
      const existing = temuAssignmentsMap[mapKey];
      return {
        upperKey,
        mapKey,
        label: info.label,
        slots: info.slots,
        config: existing || {
          subjectLabel: info.label,
          totalMatrixSlots: info.slots,
          isConcurrentHalaqah: true,
          roomId: '',
          allocations: [],
        },
      };
    });
  }, [isFreeMatrixMode, freeMatrixConfig, currentClass, temuAssignmentsMap]);

  // Semakan pertindihan bilik bagi Masa Temu (HQ) merentas kelas lain
  const temuRoomClashWarnings = useMemo(() => {
    const warnings: Record<string, string[]> = {};
    if (!isFreeMatrixMode || !freeMatrixConfig || !currentClass) return warnings;

    const myCells = getEffectiveMatrixCells(freeMatrixConfig, currentClass.id);

    currentClassTemuItems.forEach(item => {
      const myEffectiveRoom = item.config.roomId || currentClass.homeroomId || '';
      if (!myEffectiveRoom) return;

      const mySlots: string[] = [];
      Object.entries(myCells).forEach(([coord, c]) => {
        if (c?.type === 'TEMU' && (c.label || 'TEMU').trim().toUpperCase() === item.upperKey) {
          mySlots.push(coord);
        }
      });

      const clashes: string[] = [];
      activeClassesList.forEach(otherCls => {
        if (otherCls.id === currentClass.id) return;
        const otherCells = getEffectiveMatrixCells(freeMatrixConfig, otherCls.id);

        mySlots.forEach(coord => {
          const otherCell = otherCells[coord];
          if (!otherCell || otherCell.type !== 'TEMU') return;
          const otherUpper = (otherCell.label || 'TEMU').trim().toUpperCase();
          if (otherUpper === 'PH' || otherUpper === 'PERH') return;

          const otherCfg = temuAssignmentsMap[`${otherCls.id}__${otherUpper}`];
          const otherRoom = otherCfg?.roomId || otherCls.homeroomId || '';

          if (otherRoom === myEffectiveRoom) {
            const bothConcurrent =
              item.config.isConcurrentHalaqah &&
              otherCfg?.isConcurrentHalaqah &&
              otherUpper === item.upperKey;

            if (!bothConcurrent) {
              const roomObj = rooms.find(r => r.id === myEffectiveRoom);
              const msg = `Bertembung dengan kelas ${otherCls.name} (${otherUpper}) di ${roomObj?.name || 'bilik yang sama'}`;
              if (!clashes.includes(msg)) clashes.push(msg);
            }
          }
        });
      });

      if (clashes.length > 0) {
        warnings[item.upperKey] = clashes;
      }
    });

    return warnings;
  }, [isFreeMatrixMode, freeMatrixConfig, currentClass, currentClassTemuItems, activeClassesList, temuAssignmentsMap, rooms]);

  const handleUpdateTemuConfig = (
    mapKey: string,
    label: string,
    totalMatrixSlots: number,
    updater: (prev: TemuSubjectAssignmentConfig) => TemuSubjectAssignmentConfig
  ) => {
    const base: TemuSubjectAssignmentConfig = temuAssignmentsMap[mapKey] || {
      subjectLabel: label,
      totalMatrixSlots,
      isConcurrentHalaqah: true,
      roomId: '',
      allocations: [],
    };
    const next = updater({ ...base, subjectLabel: label, totalMatrixSlots });
    saveTemuAssignments({
      ...temuAssignmentsMap,
      [mapKey]: next,
    });
  };

  const handleCopyTemuToSameGrade = (sourceCfg: TemuSubjectAssignmentConfig, upperKey: string) => {
    if (!currentClass) return;
    const sameGradeClasses = activeClassesList.filter(c => getNormalizedGrade(c) === currentGrade);
    if (!confirm(`Salin agihan guru & bilik ${sourceCfg.subjectLabel} ke semua ${sameGradeClasses.length} kelas Tahun ${currentGrade}?`)) {
      return;
    }
    const nextMap = { ...temuAssignmentsMap };
    sameGradeClasses.forEach(cls => {
      nextMap[`${cls.id}__${upperKey}`] = JSON.parse(JSON.stringify(sourceCfg));
    });
    saveTemuAssignments(nextMap);
    alert(`Agihan guru & bilik ${sourceCfg.subjectLabel} berjaya disalin ke semua kelas Tahun ${currentGrade}!`);
  };

  const currentRoom = useMemo(() => {
    if (!currentClass?.homeroomId) return null;
    return rooms.find(r => r.id === currentClass.homeroomId || r.code === currentClass.homeroomId);
  }, [rooms, currentClass?.homeroomId]);

  const perhDemand = useMemo(() => {
    if (!currentClass?.demands) return null;
    return currentClass.demands.find(d => d.code === 'PERH') || null;
  }, [currentClass]);

  const getTeacherDisplayName = (t: TeacherFormState) => {
    let mark = '';
    if (t.role === 'ADMIN_GB' || t.role === 'ADMIN_PK') mark = ' (P)';
    else if (t.role === 'COUNSELOR') mark = ' (K)';
    else if (t.role === 'PREGNANT') mark = ' (M)';
    else if (t.role === 'MEDICAL_CHRONIC') mark = ' (S)';
    else if (t.role === 'MATERNITY_LEAVE' || (typeof t.role === 'string' && t.role.includes('LEAVE'))) mark = ' (C)';
    return `${t.code} - ${t.fullName}${mark}`;
  };

  const getCategoryBadgeStyle = (category?: string) => {
    switch (category) {
      case 'CORE_ACADEMIC':
        return { backgroundColor: '#eff6ff', color: '#1e40af', borderColor: '#bfdbfe' };
      case 'DINIYAH_RELIGIOUS':
        return { backgroundColor: '#f0fdf4', color: '#15803d', borderColor: '#bbf7d0' };
      case 'ELECTIVE':
        return { backgroundColor: '#faf5ff', color: '#7e22ce', borderColor: '#e9d5ff' };
      case 'SPECIAL':
        return { backgroundColor: '#fff7ed', color: '#c2410c', borderColor: '#fed7aa' };
      default:
        return { backgroundColor: '#f1f5f9', color: '#334155', borderColor: '#cbd5e1' };
    }
  };

  const checkIsClassComplete = (cls: ClassCohortConfig): boolean => {
    if (!cls || !cls.demands || cls.demands.length === 0) return false;
    for (const d of cls.demands) {
      if (d.code === 'PERH') continue;
      if (d.teacherAllocations && d.teacherAllocations.length > 1) {
        if (!d.teacherAllocations.every(a => Boolean(a.teacherId))) return false;
      } else {
        if (!d.assignedTeacherId) return false;
      }
    }
    return true;
  };

  const calculateTotalWeeklySlots = (clsDemands: SubjectDemandFormItem[]) => {
    if (!clsDemands) return 0;
    let total = 0;
    const countedParallelKeys = new Set<string>();

    for (const d of clsDemands) {
      if (d.isParallel && d.parallelSyncKey) {
        if (!countedParallelKeys.has(d.parallelSyncKey)) {
          total += Number(d.weeklySlots) || 0;
          countedParallelKeys.add(d.parallelSyncKey);
        }
      } else {
        total += Number(d.weeklySlots) || 0;
      }
    }
    return total;
  };

  const currentTotalSlots = currentClass ? calculateTotalWeeklySlots(currentClass.demands) : 0;
  const targetSlots = currentClass ? getTargetSlotsForClass(currentClass) : 44;
  const isQuotaMatched = currentTotalSlots <= targetSlots;
  const isOverQuota = currentTotalSlots > targetSlots;

  const getDuplicateSubjects = (clsDemands: SubjectDemandFormItem[]): string[] => {
    const counts = new Map<string, number>();
    clsDemands.forEach(d => {
      counts.set(d.code, (counts.get(d.code) || 0) + 1);
    });
    return Array.from(counts.entries()).filter(([_, cnt]) => cnt > 1).map(([cd]) => cd);
  };

  const duplicateSubjectsInCurrentClass = currentClass ? getDuplicateSubjects(currentClass.demands) : [];

  const updateCurrentClassDemands = (newDemands: SubjectDemandFormItem[]) => {
    const updated = activeClassesList.map((c, idx) =>
      idx === selectedClassIndex ? { ...c, demands: newDemands } : c
    );
    notifyClassesUpdate(updated);

    if (currentClass) {
      saveDemandsToDb(currentClass.id, newDemands);
    }
  };

  const handleSaveSlotLimits = () => {
    setSlotLimits(tempSlotLimits);
    if (typeof window !== 'undefined') {
      try {
        localStorage.setItem('timetable_custom_slot_limits', JSON.stringify(tempSlotLimits));
      } catch (e) {}
    }
    setIsSlotConfigModalOpen(false);
  };

  const handleTimeBandChange = async (demandId: string, preference: TimeBandPreference) => {
    if (!currentClass) return;
    const targetDemand = currentClass.demands.find(d => d.id === demandId);
    if (!targetDemand) return;

    const updatedDemands = currentClass.demands.map(d => {
      if (d.id === demandId) {
        return { ...d, timeBandPreference: preference, isPrimeTimePriority: preference === 'PRE_RECESS' };
      }
      return d;
    });
    updateCurrentClassDemands(updatedDemands);

    if (typeof window !== 'undefined') {
      try {
        const savedBands = JSON.parse(localStorage.getItem('timetable_saved_timebands') || '{}');
        const code = (targetDemand.code || '').toUpperCase().trim();
        if (currentClass.name && code) savedBands[`${currentClass.name}_${code}`] = preference;
        if (currentClass.id && code) savedBands[`${currentClass.id}_${code}`] = preference;
        if (demandId) savedBands[demandId] = preference;
        localStorage.setItem('timetable_saved_timebands', JSON.stringify(savedBands));
      } catch (e) {}
    }
  };

  const handlePerhDayChange = async (demandId: string, dayNum: number) => {
    if (!currentClass) return;
    const updatedDemands = currentClass.demands.map(d => {
      if (d.id === demandId || d.code === 'PERH') return { ...d, allowedDays: [dayNum] };
      return d;
    });
    updateCurrentClassDemands(updatedDemands);
  };

  const handlePerhSlotsChange = async (demandId: string, slotsCount: number) => {
    if (!currentClass) return;
    const val = Math.max(1, Math.min(4, Number(slotsCount) || 1));
    const updatedDemands = currentClass.demands.map(d => {
      if (d.id === demandId || d.code === 'PERH') {
        return {
          ...d,
          weeklySlots: val,
          annualHours: val * 32,
          blockSize: (val >= 2 ? 'DOUBLE' : 'SINGLE') as 'DOUBLE' | 'SINGLE',
        };
      }
      return d;
    });
    updateCurrentClassDemands(updatedDemands);
  };

  const handlePerhLocationChange = async (demandId: string, locationVal: string) => {
    if (!currentClass) return;
    const isStandardType = locationVal === 'HALL' || locationVal === 'FIELD' || locationVal === 'CLASSROOM';
    const updatedDemands = currentClass.demands.map(d => {
      if (d.id === demandId || d.code === 'PERH') {
        return { 
          ...d, 
          roomId: isStandardType ? undefined : locationVal,
          requiredRoomType: isStandardType ? (locationVal as RoomType) : 'HALL'
        };
      }
      return d;
    });
    updateCurrentClassDemands(updatedDemands);
  };

  const handleSyncPerhToAllClasses = async () => {
    if (!currentClass) return;
    const perh = currentClass.demands.find(d => d.code === 'PERH');
    if (!perh) return;
    const day = perh.allowedDays?.[0] || 1;
    const slots = Math.max(1, Number(perh.weeklySlots) || 1);
    const loc = perh.roomId || perh.requiredRoomType || 'HALL';
    const dayName = dayPills.find(p => p.day === day)?.name || 'Isnin';

    if (confirm(`Seragamkan ketetapan Perhimpunan Rasmi (${dayName}, ${slots} Waktu, Lokasi: ${loc}) ke SEMUA kelas?`)) {
      const isStandardType = loc === 'HALL' || loc === 'FIELD' || loc === 'CLASSROOM';
      const updated = activeClassesList.map(c => ({
        ...c,
        demands: (c.demands || []).map(d => {
          if (d.code === 'PERH') {
            return {
              ...d,
              weeklySlots: slots,
              annualHours: slots * 32,
              blockSize: (slots >= 2 ? 'DOUBLE' : 'SINGLE') as 'DOUBLE' | 'SINGLE',
              allowedDays: [day],
              roomId: isStandardType ? undefined : loc,
              requiredRoomType: isStandardType ? (loc as RoomType) : 'HALL'
            };
          }
          return d;
        })
      }));
      notifyClassesUpdate(updated);

      for (const cls of updated) {
        await saveDemandsToDb(cls.id, cls.demands);
      }
      alert('Tetapan hari, masa dan lokasi perhimpunan berjaya diseragamkan ke semua kelas!');
    }
  };

  const handleWeeklySlotsChange = (demandId: string, rawVal: string) => {
    if (!currentClass) return;
    const num = parseInt(rawVal, 10);
    const val = isNaN(num) ? 0 : Math.max(0, Math.min(30, num));
    const targetDemand = currentClass.demands.find(d => d.id === demandId);

    const updatedDemands = currentClass.demands.map(d => {
      const isTargetOrPartner = d.id === demandId || (
        targetDemand?.isParallel && targetDemand?.parallelSyncKey && 
        d.isParallel && d.parallelSyncKey === targetDemand.parallelSyncKey
      );

      if (isTargetOrPartner) {
        const isSplit = d.teacherAllocations && d.teacherAllocations.length > 1;
        return {
          ...d,
          weeklySlots: val,
          annualHours: val * 32,
          blockSize: (val >= 2 ? 'DOUBLE' : 'SINGLE') as 'DOUBLE' | 'SINGLE',
          teacherAllocations: isSplit ? d.teacherAllocations : (d.assignedTeacherId ? [{ teacherId: d.assignedTeacherId, slots: val }] : [])
        };
      }
      return d;
    });

    updateCurrentClassDemands(updatedDemands);
  };

  const handleToggleParallel = (demandId: string, enabled: boolean) => {
    if (!currentClass) return;
    const targetDemand = currentClass.demands.find(d => d.id === demandId);
    if (!targetDemand) return;
    const defaultKey = targetDemand.parallelSyncKey || `${targetDemand.code}_GROUP`;
    const updated = currentClass.demands.map(d => d.id === demandId ? { ...d, isParallel: enabled, parallelSyncKey: enabled ? defaultKey : undefined } : d);
    updateCurrentClassDemands(updated);
  };

  const handleUpdateParallelKey = (demandId: string, newKey: string) => {
    if (!currentClass) return;
    const cleanKey = newKey.trim().toUpperCase().replace(/\s+/g, '_');
    const updated = currentClass.demands.map(d => d.id === demandId ? { ...d, parallelSyncKey: cleanKey } : d);
    updateCurrentClassDemands(updated);
  };

  const handleToggleAllowedDay = (demandId: string, dayNum: number) => {
    if (!currentClass) return;
    const demand = currentClass.demands.find(d => d.id === demandId);
    if (!demand) return;
    const currentDays = Array.isArray(demand.allowedDays) && demand.allowedDays.length > 0 ? demand.allowedDays : [1, 2, 3, 4, 5];
    let nextDays: number[];
    if (currentDays.includes(dayNum)) {
      if (currentDays.length === 1) { alert('Sekurang-kurangnya satu hari persekolahan wajib dibenarkan.'); return; }
      nextDays = currentDays.filter(d => d !== dayNum);
    } else {
      nextDays = [...currentDays, dayNum].sort((a, b) => a - b);
    }
    const updated = currentClass.demands.map(d => d.id === demandId ? { ...d, allowedDays: nextDays } : d);
    updateCurrentClassDemands(updated);
  };

  const handleToggleNilam = (demandId: string, enabled: boolean) => {
    if (!currentClass) return;
    const updated = currentClass.demands.map(d => d.id === demandId ? { ...d, hasNilamSlot: enabled } : d);
    updateCurrentClassDemands(updated);
  };

  const handleOpenBankModal = () => {
    if (!currentClass) return;
    const existingCodes = currentClass.demands.map(d => d.code);
    setCheckedBankCodes(existingCodes);
    setIsBankModalOpen(true);
  };

  const handleToggleBankSubjectCode = (code: string) => {
    if (code === 'PERH') return;
    if (checkedBankCodes.includes(code)) {
      setCheckedBankCodes(checkedBankCodes.filter(c => c !== code));
    } else {
      setCheckedBankCodes([...checkedBankCodes, code]);
    }
  };

  const handleApplyBankSubjects = async () => {
    if (!currentClass) return;
    const savedBandsMap = getSavedTimeBandMap();

    const makeDemandsList = (clsTarget: ClassCohortConfig) => {
      const perh = clsTarget.demands.find(d => d.code === 'PERH') || {
        id: `d_perh_${clsTarget.id}`, 
        code: 'PERH', 
        name: 'Perhimpunan Rasmi', 
        category: 'SPECIAL', 
        annualHours: 32, 
        weeklySlots: 1, 
        blockSize: 'SINGLE', 
        distributionProfile: 'OPTION_A', 
        assignedTeacherId: 'ALL_TEACHERS', 
        requiredRoomType: 'HALL', 
        isParallel: false, 
        allowedDays: [1],
      };
      const newDemands: SubjectDemandFormItem[] = [perh];

      checkedBankCodes.forEach(code => {
        if (code === 'PERH') return;
        const reg = subjectRegistry.find(s => s.code === code);
        if (!reg) return;

        const existing = clsTarget.demands.find(d => d.code === code);
        const persistentPref = resolveTimeBand(clsTarget.id, clsTarget.name, code, existing?.id, existing?.timeBandPreference, savedBandsMap);

        if (existing) {
          newDemands.push({ ...existing, timeBandPreference: persistentPref, isPrimeTimePriority: persistentPref === 'PRE_RECESS' });
        } else {
          newDemands.push({
            id: `d_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`,
            code: reg.code, 
            name: reg.name, 
            category: reg.category, 
            annualHours: reg.defaultSlots * 32, 
            weeklySlots: reg.defaultSlots, 
            blockSize: reg.defaultSlots >= 2 ? 'DOUBLE' : 'SINGLE', 
            distributionProfile: 'OPTION_A', 
            assignedTeacherId: '', 
            teacherAllocations: [], 
            requiredRoomType: reg.requiredRoomType as RoomType, 
            isParallel: Boolean(reg.isParallel), 
            parallelSyncKey: reg.parallelSyncKey, 
            timeBandPreference: persistentPref, 
            isPrimeTimePriority: persistentPref === 'PRE_RECESS', 
            hasNilamSlot: reg.code === 'BM', 
            allowedDays: [1, 2, 3, 4, 5],
          });
        }
      });
      return newDemands;
    };

    const targetClasses = syncBankToAllInGrade ? activeClassesList.filter(c => getNormalizedGrade(c) === currentGrade) : [currentClass];

    for (const targetCls of targetClasses) {
      const dList = makeDemandsList(targetCls);
      await saveDemandsToDb(targetCls.id, dList);
    }

    if (syncBankToAllInGrade) {
      const updatedClasses = activeClassesList.map(c => {
        if (getNormalizedGrade(c) === currentGrade) return { ...c, demands: makeDemandsList(c) };
        return c;
      });
      notifyClassesUpdate(updatedClasses);
    } else {
      updateCurrentClassDemands(makeDemandsList(currentClass));
    }
    setIsBankModalOpen(false);
  };

  const handleCopyPackageToSameGrade = async () => {
    if (!currentClass) return;
    if (confirm(`Salin senarai pakej subjek dari ${currentClass.name} ke SEMUA kelas Tahun ${currentGrade}?`)) {
      const updatedClasses = activeClassesList.map(c => {
        if (getNormalizedGrade(c) === currentGrade && c.id !== currentClass.id) {
          const clonedDemands = currentClass.demands.map(d => ({ 
            ...d, 
            id: `d_${c.id}_${d.code}_${Date.now()}`, 
            assignedTeacherId: d.code === 'PERH' ? 'ALL_TEACHERS' : '', 
            teacherAllocations: [] 
          }));
          return { ...c, demands: clonedDemands };
        }
        return c;
      });
      notifyClassesUpdate(updatedClasses);

      for (const c of updatedClasses) {
        if (getNormalizedGrade(c) === currentGrade && c.id !== currentClass.id) {
          await saveDemandsToDb(c.id, c.demands);
        }
      }

      alert(`Pakej subjek berjaya diseragamkan dan disimpan ke semua kelas Tahun ${currentGrade}.`);
    }
  };

  const handleSubjectDropdownChange = (demandId: string, chosenCode: string) => {
    if (!currentClass) return;
    const regItem = subjectRegistry.find(s => s.code === chosenCode);
    if (!regItem) return;
    const savedBandsMap = getSavedTimeBandMap();
    const persistentPref = resolveTimeBand(currentClass.id, currentClass.name, chosenCode, demandId, 'ANY', savedBandsMap);

    const updatedDemands = currentClass.demands.map(d => {
      if (d.id === demandId) {
        return {
          ...d, 
          code: regItem.code, 
          name: regItem.name, 
          weeklySlots: regItem.defaultSlots, 
          category: regItem.category, 
          requiredRoomType: regItem.requiredRoomType as RoomType, 
          isParallel: Boolean(regItem.isParallel), 
          parallelSyncKey: regItem.parallelSyncKey, 
          timeBandPreference: persistentPref, 
          isPrimeTimePriority: persistentPref === 'PRE_RECESS', 
          teacherAllocations: d.assignedTeacherId ? [{ teacherId: d.assignedTeacherId, slots: regItem.defaultSlots }] : [],
        };
      }
      return d;
    });
    updateCurrentClassDemands(updatedDemands);
  };

  const handleTeacherAssignment = (demandId: string, teacherId: string) => {
    if (!currentClass) return;
    const updatedDemands = currentClass.demands.map((d) => {
      if (d.id === demandId) {
        return { ...d, assignedTeacherId: teacherId, teacherAllocations: teacherId ? [{ teacherId, slots: d.weeklySlots }] : [] };
      }
      return d;
    });
    updateCurrentClassDemands(updatedDemands);
  };

  const handleToggleSelectAll = () => {
    if (!currentClass) return;
    const nonPerhDemands = currentClass.demands.filter(d => d.code !== 'PERH').map(d => d.id);
    if (selectedDemandIds.length === nonPerhDemands.length) {
      setSelectedDemandIds([]);
    } else {
      setSelectedDemandIds(nonPerhDemands);
    }
  };

  const handleToggleSelectDemand = (id: string) => {
    setSelectedDemandIds(prev => prev.includes(id) ? prev.filter(i => i !== id) : [...prev, id]);
  };

  const handleBulkDelete = () => {
    if (!currentClass || selectedDemandIds.length === 0) return;
    if (confirm(`Padam ${selectedDemandIds.length} subjek yang ditanda?`)) {
      const updatedDemands = currentClass.demands.filter(d => !selectedDemandIds.includes(d.id));
      updateCurrentClassDemands(updatedDemands);
      setSelectedDemandIds([]);
    }
  };

  const activeSplittingDemand = currentClass?.demands?.find(d => d.id === splittingDemandId) || null;

  const handleOpenSplitModal = (demand: SubjectDemandFormItem) => {
    setSplittingDemandId(demand.id);
    if (demand.teacherAllocations && demand.teacherAllocations.length > 1) {
      setModalAllocations([...demand.teacherAllocations]);
    } else {
      const initTeacher = demand.assignedTeacherId || teachers[0]?.id || '';
      const half = Math.floor(demand.weeklySlots / 2);
      const otherTeacher = teachers.find(t => t.id !== initTeacher)?.id || teachers[1]?.id || initTeacher;
      setModalAllocations([{ teacherId: initTeacher, slots: demand.weeklySlots - half }, { teacherId: otherTeacher, slots: half }]);
    }
  };

  const handleUpdateSplitSlot = (index: number, newSlotsVal: number) => {
    if (!activeSplittingDemand) return;
    const totalWeekly = activeSplittingDemand.weeklySlots;
    const newAlloc = [...modalAllocations];
    newAlloc[index].slots = newSlotsVal;
    if (newAlloc.length === 2) {
      const otherIdx = index === 0 ? 1 : 0;
      newAlloc[otherIdx].slots = Math.max(0, totalWeekly - newSlotsVal);
    }
    setModalAllocations(newAlloc);
  };

  const handleUpdateSplitTeacher = (index: number, teacherId: string) => {
    const newAlloc = [...modalAllocations];
    newAlloc[index].teacherId = teacherId;
    setModalAllocations(newAlloc);
  };

  const handleAddSplitRow = () => {
    if (!activeSplittingDemand) return;
    const used = modalAllocations.reduce((s, a) => s + (Number(a.slots) || 0), 0);
    const remaining = Math.max(0, activeSplittingDemand.weeklySlots - used);
    const nextTeacher = teachers.find(t => !modalAllocations.some(m => m.teacherId === t.id))?.id || teachers[0]?.id || '';
    setModalAllocations([...modalAllocations, { teacherId: nextTeacher, slots: remaining }]);
  };

  const handleDeleteSplitRow = (index: number) => {
    const newAlloc = modalAllocations.filter((_, i) => i !== index);
    if (newAlloc.length === 1 && activeSplittingDemand) newAlloc[0].slots = activeSplittingDemand.weeklySlots;
    else if (newAlloc.length === 2 && activeSplittingDemand) newAlloc[1].slots = Math.max(0, activeSplittingDemand.weeklySlots - newAlloc[0].slots);
    setModalAllocations(newAlloc);
  };

  const handleResetToSingleTeacher = () => {
    if (!activeSplittingDemand || !currentClass) return;
    const initTeacher = modalAllocations[0]?.teacherId || activeSplittingDemand.assignedTeacherId || teachers[0]?.id || '';
    const updatedDemands = currentClass.demands.map(d => {
      if (d.id === activeSplittingDemand.id) return { ...d, teacherAllocations: [], assignedTeacherId: initTeacher };
      return d;
    });
    updateCurrentClassDemands(updatedDemands);
    setSplittingDemandId(null);
  };

  const modalAllocatedTotal = modalAllocations.reduce((s, a) => s + (Number(a.slots) || 0), 0);
  const isModalAllocationValid = activeSplittingDemand && modalAllocatedTotal === activeSplittingDemand.weeklySlots;

  const handleSaveSplitModal = () => {
    if (!isModalAllocationValid || !activeSplittingDemand || !currentClass) return;
    const isSingleNow = modalAllocations.length <= 1;
    const updatedDemands = currentClass.demands.map(d => {
      if (d.id === activeSplittingDemand.id) {
        return { ...d, teacherAllocations: isSingleNow ? [] : modalAllocations, assignedTeacherId: modalAllocations[0]?.teacherId || d.assignedTeacherId };
      }
      return d;
    });
    updateCurrentClassDemands(updatedDemands);
    setSplittingDemandId(null);
  };

  const handleProceedToNext = async (forceBypass = false) => {
    const errorList: { className: string; demanded: number; maxAllowed: number; duplicates: string[] }[] = [];

    activeClassesList.forEach(cls => {
      const maxAllowed = getTargetSlotsForClass(cls);
      const demanded = calculateTotalWeeklySlots(cls.demands);
      
      if (demanded > maxAllowed) {
        errorList.push({
          className: cls.name,
          demanded,
          maxAllowed,
          duplicates: getDuplicateSubjects(cls.demands)
        });
      }
    });

    if (errorList.length > 0 && !forceBypass) {
      setOverloadErrorModal({ isOpen: true, errors: errorList });
      return;
    }

    for (const cls of activeClassesList) {
      if (cls.demands && cls.demands.length > 0) {
        await saveDemandsToDb(cls.id, cls.demands);
      }
    }

    if (typeof onNext === 'function') {
      onNext();
    }
  };

  const currentPerhSlots = Math.max(1, Number(perhDemand?.weeklySlots) || 1);

  return (
    <div style={{
      background: '#f1f5f9',
      minHeight: '100vh',
      padding: '1.25rem',
      fontFamily: '-apple-system, BlinkMacSystemFont, "Plus Jakarta Sans", "Inter", sans-serif'
    }}>
      <div style={{
        backgroundColor: '#ffffff',
        borderRadius: '16px',
        border: '1px solid #cbd5e1',
        padding: '1.5rem 1.75rem',
        maxWidth: '1280px',
        margin: '0 auto',
        boxShadow: '0 4px 6px -1px rgba(15, 23, 42, 0.03), 0 2px 4px -2px rgba(15, 23, 42, 0.02)'
      }}>

        {/* HEADER */}
        <div style={{ marginBottom: '1.25rem', borderBottom: '1px solid #f1f5f9', paddingBottom: '1rem' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '6px' }}>
            <span style={{
              fontSize: '0.72rem',
              fontWeight: 800,
              backgroundColor: '#eff6ff',
              color: '#1d4ed8',
              border: '1px solid #bfdbfe',
              padding: '2px 8px',
              borderRadius: '9999px',
              textTransform: 'uppercase',
              letterSpacing: '0.5px'
            }}>
              Langkah 4 daripada 6
            </span>
            <span style={{ fontSize: '0.72rem', color: '#64748b', fontWeight: 600 }}>Pengurusan Kurikulum & Subjek Berkongsi Masa</span>
          </div>

          <h1 style={{ fontSize: '1.35rem', fontWeight: 800, color: '#0f172a', margin: '0 0 4px 0', letterSpacing: '-0.3px' }}>
            Pengurusan Kurikulum, Bank Subjek & Subjek Selari
          </h1>
          <p style={{ fontSize: '0.80rem', color: '#64748b', margin: 0, lineHeight: 1.4 }}>
            Tetapkan waktu subjek, ubah had slot mengikut ketetapan sekolah, pilih zon masa PdP, serta agihkan guru.
          </p>
        </div>

        {/* SEKSYEN 1: NAVIGASI TAHAP & TAHUN */}
        <div style={{
          background: '#ffffff',
          border: '1px solid #cbd5e1',
          borderRadius: '12px',
          padding: '0.85rem 1rem',
          marginBottom: '1rem'
        }}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '0.65rem', marginBottom: '0.75rem' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
              <Layers size={15} color="#2563eb" />
              <span style={{ fontWeight: 800, fontSize: '0.82rem', color: '#0f172a' }}>Peringkat 1: Tahap Persekolahan:</span>
            </div>

            <div style={{ display: 'inline-flex', background: '#f1f5f9', padding: '2px', borderRadius: '8px', border: '1px solid #e2e8f0' }}>
              {[
                { key: 'ALL', label: 'Semua Tahap' },
                { key: 'STAGE_1', label: `Tahap 1 (Maks ${slotLimits.stage1}W)` },
                { key: 'STAGE_2', label: `Tahap 2 (Maks ${slotLimits.stage2}W)` },
              ].map(tab => (
                <button
                  key={tab.key}
                  type="button"
                  onClick={() => {
                    setStageFilter(tab.key as any);
                    setYearFilter('ALL');
                  }}
                  style={{
                    padding: '0.3rem 0.85rem',
                    fontSize: '0.74rem',
                    borderRadius: '6px',
                    fontWeight: 700,
                    cursor: 'pointer',
                    border: 'none',
                    background: stageFilter === tab.key ? '#2563eb' : 'transparent',
                    color: stageFilter === tab.key ? '#ffffff' : '#475569',
                    boxShadow: stageFilter === tab.key ? '0 1px 3px rgba(37,99,235,0.3)' : 'none',
                    transition: 'all 0.15s ease'
                  }}
                >
                  {tab.label}
                </button>
              ))}
            </div>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem', marginBottom: '0.75rem', background: '#f8fafc', padding: '0.5rem 0.75rem', borderRadius: '8px', border: '1px solid #e2e8f0' }}>
            <span style={{ fontSize: '0.75rem', fontWeight: 700, color: '#64748b' }}>Peringkat 2: Tahun:</span>
            <div style={{ display: 'flex', gap: '4px', flexWrap: 'wrap' }}>
              <button
                type="button"
                onClick={() => setYearFilter('ALL')}
                style={{
                  padding: '0.25rem 0.75rem',
                  fontSize: '0.74rem',
                  borderRadius: '6px',
                  fontWeight: 700,
                  cursor: 'pointer',
                  border: yearFilter === 'ALL' ? 'none' : '1px solid #cbd5e1',
                  background: yearFilter === 'ALL' ? '#2563eb' : '#ffffff',
                  color: yearFilter === 'ALL' ? '#ffffff' : '#334155',
                  boxShadow: yearFilter === 'ALL' ? '0 1px 3px rgba(37,99,235,0.25)' : 'none'
                }}
              >
                Semua Tahun
              </button>
              {availableYears.map(yr => (
                <button
                  key={yr}
                  type="button"
                  onClick={() => setYearFilter(yr)}
                  style={{
                    padding: '0.25rem 0.75rem',
                    fontSize: '0.74rem',
                    borderRadius: '6px',
                    fontWeight: 700,
                    cursor: 'pointer',
                    border: yearFilter === yr ? 'none' : '1px solid #cbd5e1',
                    background: yearFilter === yr ? '#2563eb' : '#ffffff',
                    color: yearFilter === yr ? '#ffffff' : '#334155',
                    boxShadow: yearFilter === yr ? '0 1px 3px rgba(37,99,235,0.25)' : 'none'
                  }}
                >
                  Tahun {yr}
                </button>
              ))}
            </div>
          </div>

          <div>
            <div style={{ fontSize: '0.72rem', color: '#64748b', marginBottom: '0.4rem', fontWeight: 600 }}>
              Peringkat 3: Klik Kelas untuk Pengurusan Subjek (Hijau = Lengkap Selesai, Merah = Melebihi Kuota):
            </div>

            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.5rem' }}>
              {filteredClassesWithIndex.length === 0 ? (
                <div style={{ fontSize: '0.76rem', color: '#dc2626', background: '#fef2f2', padding: '0.65rem 1rem', borderRadius: '8px', border: '1px solid #fecaca', display: 'flex', alignItems: 'center', gap: '8px' }}>
                  <AlertCircle size={15} color="#dc2626" />
                  <span>Tiada kelas pengajian bagi tapisan ini.</span>
                </div>
              ) : (
                filteredClassesWithIndex.map(({ classData, originalIdx }) => {
                  const isSelected = selectedClassIndex === originalIdx;
                  const isComplete = checkIsClassComplete(classData);
                  const totalW = calculateTotalWeeklySlots(classData.demands);
                  const maxAllowed = getTargetSlotsForClass(classData);
                  const isOverload = totalW > maxAllowed;

                  const bgCol = isOverload ? (isSelected ? '#dc2626' : '#fef2f2') : (isComplete ? (isSelected ? '#16a34a' : '#dcfce7') : (isSelected ? '#2563eb' : '#f1f5f9'));
                  const txtCol = isOverload ? (isSelected ? '#ffffff' : '#b91c1c') : (isComplete ? (isSelected ? '#ffffff' : '#15803d') : (isSelected ? '#ffffff' : '#1e293b'));
                  const brCol = isOverload ? (isSelected ? '1.5px solid #991b1b' : '1px solid #fca5a5') : (isComplete ? (isSelected ? '1.5px solid #15803d' : '1px solid #86efac') : (isSelected ? '1.5px solid #1d4ed8' : '1px solid #cbd5e1'));

                  return (
                    <button
                      key={classData.id || originalIdx}
                      type="button"
                      onClick={() => {
                        setSelectedClassIndex(originalIdx);
                        setSelectedDemandIds([]);
                      }}
                      style={{
                        padding: '0.4rem 0.85rem',
                        borderRadius: '8px',
                        fontSize: '0.78rem',
                        fontWeight: 700,
                        cursor: 'pointer',
                        display: 'inline-flex',
                        alignItems: 'center',
                        gap: '5px',
                        transition: 'all 0.15s ease',
                        background: bgCol,
                        color: txtCol,
                        border: brCol,
                        boxShadow: isSelected ? '0 2px 4px rgba(0,0,0,0.1)' : 'none',
                      }}
                    >
                      {isOverload ? (
                        <AlertTriangle size={13} color={isSelected ? '#ffffff' : '#dc2626'} />
                      ) : isComplete ? (
                        <CheckCircle2 size={13} color={isSelected ? '#ffffff' : '#16a34a'} />
                      ) : (
                        <BookOpen size={13} color={isSelected ? '#ffffff' : '#64748b'} />
                      )}
                      <span>{classData.name}</span>
                      {isOverload ? (
                        <span style={{ fontSize: '0.60rem', background: isSelected ? 'rgba(255,255,255,0.25)' : '#fecaca', padding: '1px 4px', borderRadius: '3px', marginLeft: '2px', color: isSelected ? '#ffffff' : '#991b1b' }}>
                          Terlebih!
                        </span>
                      ) : isComplete && (
                        <span style={{ fontSize: '0.60rem', background: isSelected ? 'rgba(255,255,255,0.25)' : '#bbf7d0', padding: '1px 4px', borderRadius: '3px', marginLeft: '2px' }}>
                          Selesai
                        </span>
                      )}
                    </button>
                  );
                })
              )}
            </div>
          </div>
        </div>

        {/* JADUAL SUBJEK KELAS */}
        {currentClass ? (
          <>
            <div style={{
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              flexWrap: 'wrap',
              gap: '0.65rem',
              backgroundColor: isOverQuota ? '#fef2f2' : '#f8fafc',
              border: `1px solid ${isOverQuota ? '#fca5a5' : '#cbd5e1'}`,
              borderRadius: '10px',
              padding: '0.65rem 1rem',
              marginBottom: '0.75rem'
            }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '10px', flexWrap: 'wrap' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                  <Sparkles size={16} color={isOverQuota ? '#dc2626' : '#2563eb'} />
                  <span style={{ fontWeight: 800, fontSize: '0.85rem', color: isOverQuota ? '#b91c1c' : '#0f172a' }}>
                    Kelas Semasa: {currentClass.name} (Tahun {currentGrade})
                  </span>
                </div>

                <div style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '5px',
                  fontSize: '0.74rem',
                  color: '#334155',
                  backgroundColor: '#ffffff',
                  border: '1px solid #cbd5e1',
                  padding: '2px 8px',
                  borderRadius: '6px'
                }}>
                  <DoorOpen size={13} color="#64748b" />
                  <span>Bilik Asas: <strong>{currentRoom ? `${currentRoom.name} (${currentRoom.code})` : 'Belum Ditetapkan'}</strong></span>
                </div>
              </div>

              <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', flexWrap: 'wrap' }}>
                <button
                  type="button"
                  onClick={handleOpenBankModal}
                  style={{ background: '#f0fdf4', color: '#166534', border: '1px solid #bbf7d0', padding: '0.35rem 0.75rem', borderRadius: '6px', fontSize: '0.76rem', fontWeight: 700, display: 'inline-flex', alignItems: 'center', gap: '5px', cursor: 'pointer' }}
                >
                  <Library size={13} /> Ambil dari Bank Subjek
                </button>

                <button
                  type="button"
                  onClick={handleCopyPackageToSameGrade}
                  style={{ background: '#eff6ff', color: '#1e40af', border: '1px solid #bfdbfe', padding: '0.35rem 0.75rem', borderRadius: '6px', fontSize: '0.76rem', fontWeight: 700, display: 'inline-flex', alignItems: 'center', gap: '5px', cursor: 'pointer' }}
                >
                  <Copy size={13} /> Salin Pakej Tahun {currentGrade}
                </button>

                {selectedDemandIds.length > 0 && (
                  <button
                    type="button"
                    onClick={handleBulkDelete}
                    style={{ background: '#fef2f2', color: '#b91c1c', border: '1px solid #fecaca', padding: '0.35rem 0.75rem', borderRadius: '6px', fontSize: '0.76rem', fontWeight: 700, display: 'inline-flex', alignItems: 'center', gap: '4px', cursor: 'pointer' }}
                  >
                    <Trash2 size={13} /> Padam ({selectedDemandIds.length})
                  </button>
                )}

                <div style={{ display: 'inline-flex', alignItems: 'center', gap: '4px' }}>
                  <div style={{
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: '6px',
                    padding: '0.35rem 0.75rem',
                    borderRadius: '9999px',
                    fontSize: '0.76rem',
                    fontWeight: 800,
                    backgroundColor: isQuotaMatched ? '#f0fdf4' : '#fef2f2',
                    color: isQuotaMatched ? '#166534' : '#dc2626',
                    border: `1.5px solid ${isQuotaMatched ? '#86efac' : '#fca5a5'}`
                  }}>
                    {isQuotaMatched ? <CheckCircle size={14} /> : <AlertTriangle size={14} />}
                    <span>Jumlah Slot: {currentTotalSlots} / {targetSlots} Waktu</span>
                  </div>

                  <button
                    type="button"
                    onClick={() => {
                      setTempSlotLimits(slotLimits);
                      setIsSlotConfigModalOpen(true);
                    }}
                    style={{
                      background: '#ffffff',
                      border: '1px solid #cbd5e1',
                      color: '#2563eb',
                      padding: '0.35rem 0.6rem',
                      borderRadius: '8px',
                      fontSize: '0.72rem',
                      fontWeight: 700,
                      cursor: 'pointer',
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: '4px',
                      boxShadow: '0 1px 2px rgba(0,0,0,0.05)'
                    }}
                  >
                    <Sliders size={13} />
                    <span>Ubah Had Slot</span>
                  </button>
                </div>
              </div>
            </div>

            {/* PERHIMPUNAN RASMI */}
            {perhDemand && (
              <div style={{
                background: '#f0fdf4',
                border: '1.5px solid #bbf7d0',
                borderRadius: '10px',
                padding: '0.75rem 1rem',
                marginBottom: '0.75rem',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                flexWrap: 'wrap',
                gap: '0.75rem'
              }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                  <span style={{
                    fontSize: '0.72rem',
                    fontWeight: 800,
                    background: '#16a34a',
                    color: '#ffffff',
                    padding: '2px 7px',
                    borderRadius: '4px'
                  }}>
                    PERH
                  </span>
                  <div>
                    <strong style={{ fontSize: '0.84rem', color: '#166534' }}>
                      Perhimpunan Rasmi [{currentPerhSlots} Waktu - {currentPerhSlots > 1 ? `W1–W${currentPerhSlots}` : 'W1'}]
                    </strong>
                    <span style={{ fontSize: '0.72rem', color: '#15803d', marginLeft: '6px', fontWeight: 600 }}>
                      ✓ Wajib Semua Guru Terlibat
                    </span>
                  </div>
                </div>

                <div style={{ display: 'flex', alignItems: 'center', gap: '14px', flexWrap: 'wrap' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                    <span style={{ fontSize: '0.74rem', fontWeight: 700, color: '#166534' }}>Hari:</span>
                    <div style={{ display: 'inline-flex', alignItems: 'center', gap: '3px', background: '#ffffff', padding: '2px 5px', borderRadius: '6px', border: '1px solid #86efac' }}>
                      {dayPills.map(p => {
                        const perhDays = Array.isArray(perhDemand.allowedDays) && perhDemand.allowedDays.length > 0
                          ? perhDemand.allowedDays
                          : [1];
                        const isSelected = perhDays.includes(p.day);
                        return (
                          <button
                            key={p.day}
                            type="button"
                            onClick={() => handlePerhDayChange(perhDemand.id, p.day)}
                            style={{
                              width: '22px',
                              height: '22px',
                              fontSize: '0.68rem',
                              fontWeight: isSelected ? 800 : 400,
                              borderRadius: '4px',
                              border: isSelected ? '1.5px solid #16a34a' : '1px dashed #cbd5e1',
                              background: isSelected ? '#16a34a' : '#ffffff',
                              color: isSelected ? '#ffffff' : '#64748b',
                              cursor: 'pointer',
                              padding: 0,
                              display: 'flex',
                              alignItems: 'center',
                              justifyContent: 'center',
                            }}
                          >
                            {p.label}
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                    <Clock size={14} color="#166534" />
                    <span style={{ fontSize: '0.74rem', fontWeight: 700, color: '#166534' }}>Masa:</span>
                    <select
                      value={currentPerhSlots}
                      onChange={(e) => handlePerhSlotsChange(perhDemand.id, Number(e.target.value))}
                      style={{
                        padding: '0.3rem 0.5rem',
                        borderRadius: '6px',
                        border: '1px solid #86efac',
                        fontSize: '0.74rem',
                        backgroundColor: '#ffffff',
                        color: '#1e293b',
                        fontWeight: 600
                      }}
                    >
                      <option value={1}>1 Masa (30 Minit)</option>
                      <option value={2}>2 Masa (1 Jam)</option>
                    </select>
                  </div>

                  <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                    <DoorOpen size={14} color="#166534" />
                    <span style={{ fontSize: '0.74rem', fontWeight: 700, color: '#166534' }}>Tempat:</span>
                    <select
                      value={perhDemand.roomId || perhDemand.requiredRoomType || 'HALL'}
                      onChange={(e) => handlePerhLocationChange(perhDemand.id, e.target.value)}
                      style={{
                        padding: '0.3rem 0.5rem',
                        borderRadius: '6px',
                        border: '1px solid #86efac',
                        fontSize: '0.74rem',
                        backgroundColor: '#ffffff',
                        color: '#1e293b',
                        fontWeight: 600
                      }}
                    >
                      <option value="HALL">🏛️ Dewan Utama Sekolah</option>
                      <option value="FIELD">⛳ Dataran / Padang Utama</option>
                      <option value="CLASSROOM">🚪 Bilik Darjah Asas (Kelas)</option>
                      {rooms.map(r => (
                        <option key={r.id} value={r.id}>
                          {r.name} ({r.code})
                        </option>
                      ))}
                    </select>
                  </div>

                  <button
                    type="button"
                    onClick={handleSyncPerhToAllClasses}
                    style={{
                      background: '#ffffff',
                      color: '#166534',
                      border: '1px solid #86efac',
                      padding: '0.32rem 0.65rem',
                      borderRadius: '6px',
                      fontSize: '0.72rem',
                      fontWeight: 700,
                      cursor: 'pointer',
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: '4px',
                    }}
                  >
                    <Copy size={12} />
                    <span>Seragamkan ke Semua Kelas</span>
                  </button>
                </div>
              </div>
            )}

            {/* ======================================================================== */}
            {/* PENETAPAN GURU, BILIK & TOLAKAN KUOTA MASA TEMU SUBJEK (HQ)              */}
            {/* ======================================================================== */}
            {isFreeMatrixMode && currentClassTemuItems.length > 0 && (
              <div style={{
                background: '#faf5ff',
                border: '1.5px solid #c084fc',
                borderRadius: '10px',
                padding: '0.85rem 1rem',
                marginBottom: '0.75rem',
              }}>
                {currentClassTemuItems.map(tItem => {
                  const cfg = tItem.config;
                  const clashList = temuRoomClashWarnings[tItem.upperKey] || [];

                  return (
                    <div key={tItem.mapKey} style={{ marginBottom: '0.5rem' }}>
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '8px', marginBottom: '0.6rem' }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
                          <span style={{ fontSize: '0.72rem', fontWeight: 800, background: '#7e22ce', color: '#ffffff', padding: '2px 8px', borderRadius: '4px' }}>
                            {tItem.label}
                          </span>
                          <strong style={{ fontSize: '0.84rem', color: '#4c1d95' }}>
                            Masa Temu Subjek: {tItem.label} [{tItem.slots} Waktu dari Matriks Langkah 2]
                          </strong>

                          {/* PILIHAN BILIK / LOKASI UNTUK HQ */}
                          <div style={{
                            display: 'inline-flex',
                            alignItems: 'center',
                            gap: '5px',
                            background: '#ffffff',
                            border: clashList.length > 0 ? '1.5px solid #ef4444' : '1px solid #d8b4fe',
                            padding: '2px 8px',
                            borderRadius: '6px'
                          }}>
                            <DoorOpen size={13} color={clashList.length > 0 ? '#dc2626' : '#6b21a8'} />
                            <span style={{ fontSize: '0.72rem', fontWeight: 700, color: clashList.length > 0 ? '#dc2626' : '#6b21a8' }}>Bilik:</span>
                            <select
                              value={cfg.roomId || ''}
                              onChange={(e) =>
                                handleUpdateTemuConfig(tItem.mapKey, tItem.label, tItem.slots, prev => ({
                                  ...prev,
                                  roomId: e.target.value,
                                }))
                              }
                              style={{
                                border: 'none',
                                background: 'transparent',
                                fontSize: '0.72rem',
                                fontWeight: 700,
                                color: '#4c1d95',
                                cursor: 'pointer',
                                outline: 'none'
                              }}
                            >
                              <option value="">🚪 Bilik Darjah Asas ({currentRoom ? currentRoom.name : 'Kelas'})</option>
                              {rooms.map(r => (
                                <option key={r.id} value={r.id}>
                                  {r.name} ({r.code})
                                </option>
                              ))}
                            </select>
                          </div>

                          <label style={{
                            display: 'inline-flex',
                            alignItems: 'center',
                            gap: '5px',
                            fontSize: '0.72rem',
                            fontWeight: 700,
                            color: '#6b21a8',
                            background: '#ffffff',
                            border: '1px solid #d8b4fe',
                            padding: '2px 8px',
                            borderRadius: '6px',
                            cursor: 'pointer'
                          }}>
                            <input
                              type="checkbox"
                              checked={cfg.isConcurrentHalaqah}
                              onChange={(e) =>
                                handleUpdateTemuConfig(tItem.mapKey, tItem.label, tItem.slots, prev => ({
                                  ...prev,
                                  isConcurrentHalaqah: e.target.checked,
                                }))
                              }
                              style={{ accentColor: '#7e22ce' }}
                            />
                            <span>🔗 Halaqah Serentak (Gabung Kelas — Kuota Ditulis Sekali)</span>
                          </label>
                        </div>

                        <div style={{ display: 'flex', gap: '6px', flexWrap: 'wrap' }}>
                          <button
                            type="button"
                            onClick={() =>
                              handleUpdateTemuConfig(tItem.mapKey, tItem.label, tItem.slots, prev => ({
                                ...prev,
                                allocations: [
                                  ...prev.allocations,
                                  { teacherId: teachers[0]?.id || '', slots: Math.min(6, tItem.slots) },
                                ],
                              }))
                            }
                            style={{
                              background: '#7e22ce',
                              color: '#ffffff',
                              border: 'none',
                              padding: '0.32rem 0.7rem',
                              borderRadius: '6px',
                              fontSize: '0.72rem',
                              fontWeight: 700,
                              cursor: 'pointer',
                              display: 'inline-flex',
                              alignItems: 'center',
                              gap: '4px'
                            }}
                          >
                            <UserPlus size={12} />
                            <span>Tambah Guru {tItem.label}</span>
                          </button>

                          {(cfg.allocations.length > 0 || cfg.roomId) && (
                            <button
                              type="button"
                              onClick={() => handleCopyTemuToSameGrade(cfg, tItem.upperKey)}
                              style={{
                                background: '#ffffff',
                                color: '#6b21a8',
                                border: '1px solid #d8b4fe',
                                padding: '0.32rem 0.65rem',
                                borderRadius: '6px',
                                fontSize: '0.72rem',
                                fontWeight: 700,
                                cursor: 'pointer',
                                display: 'inline-flex',
                                alignItems: 'center',
                                gap: '4px'
                              }}
                            >
                              <Copy size={12} />
                              <span>Salin Guru & Bilik ke Semua Tahun {currentGrade}</span>
                            </button>
                          )}
                        </div>
                      </div>

                      {/* AMARAN PERTINDIHAN BILIK HQ */}
                      {clashList.length > 0 && (
                        <div style={{
                          background: '#fef2f2',
                          border: '1px solid #fca5a5',
                          color: '#b91c1c',
                          padding: '0.45rem 0.75rem',
                          borderRadius: '6px',
                          fontSize: '0.72rem',
                          fontWeight: 700,
                          marginBottom: '0.5rem',
                          display: 'flex',
                          alignItems: 'center',
                          gap: '6px'
                        }}>
                          <AlertTriangle size={14} color="#dc2626" />
                          <span>Amaran Bilik: {clashList.join(' | ')}. Sila tukar bilik lain atau tandakan "Halaqah Serentak" jika berkongsi ruang.</span>
                        </div>
                      )}

                      {cfg.allocations.length === 0 ? (
                        <div style={{ fontSize: '0.74rem', color: '#6b21a8', background: '#ffffff', padding: '0.5rem 0.75rem', borderRadius: '6px', border: '1px dashed #d8b4fe' }}>
                          Tiada guru ditetapkan lagi untuk <strong>{tItem.label}</strong>. Klik <strong>"+ Tambah Guru {tItem.label}"</strong> supaya masa mengajar guru ditolak daripada kuota mingguan mereka.
                        </div>
                      ) : (
                        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(340px, 1fr))', gap: '0.5rem' }}>
                          {cfg.allocations.map((alloc, aIdx) => {
                            const tObj = teachers.find(tc => tc.id === alloc.teacherId);
                            const totalUsed = globalTeacherLoadMap.get(alloc.teacherId) || 0;
                            const maxW = tObj?.maxWeeklySlots ?? 26;
                            const remainingW = maxW - totalUsed;

                            return (
                              <div
                                key={aIdx}
                                style={{
                                  background: '#ffffff',
                                  border: remainingW < 0 ? '1.5px solid #ef4444' : '1px solid #d8b4fe',
                                  borderRadius: '8px',
                                  padding: '0.45rem 0.65rem',
                                  display: 'flex',
                                  alignItems: 'center',
                                  gap: '6px',
                                  flexWrap: 'wrap'
                                }}
                              >
                                <select
                                  value={alloc.teacherId}
                                  onChange={(e) =>
                                    handleUpdateTemuConfig(tItem.mapKey, tItem.label, tItem.slots, prev => {
                                      const nextAllocs = [...prev.allocations];
                                      nextAllocs[aIdx] = { ...nextAllocs[aIdx], teacherId: e.target.value };
                                      return { ...prev, allocations: nextAllocs };
                                    })
                                  }
                                  style={{
                                    flex: 1,
                                    minWidth: '170px',
                                    padding: '0.3rem 0.45rem',
                                    borderRadius: '6px',
                                    border: '1px solid #cbd5e1',
                                    fontSize: '0.74rem',
                                    backgroundColor: '#ffffff'
                                  }}
                                >
                                  {teachers.map(tc => (
                                    <option key={tc.id} value={tc.id}>
                                      {getTeacherDisplayName(tc)}
                                    </option>
                                  ))}
                                </select>

                                <div style={{ display: 'inline-flex', alignItems: 'center', gap: '3px' }}>
                                  <input
                                    type="number"
                                    min={1}
                                    max={tItem.slots}
                                    value={alloc.slots}
                                    onChange={(e) =>
                                      handleUpdateTemuConfig(tItem.mapKey, tItem.label, tItem.slots, prev => {
                                        const nextAllocs = [...prev.allocations];
                                        nextAllocs[aIdx] = {
                                          ...nextAllocs[aIdx],
                                          slots: Math.max(1, Math.min(tItem.slots, Number(e.target.value) || 1)),
                                        };
                                        return { ...prev, allocations: nextAllocs };
                                      })
                                    }
                                    style={{
                                      width: '46px',
                                      padding: '0.28rem',
                                      borderRadius: '5px',
                                      border: '1.5px solid #7e22ce',
                                      textAlign: 'center',
                                      fontWeight: 800,
                                      fontSize: '0.76rem'
                                    }}
                                  />
                                  <span style={{ fontSize: '0.72rem', fontWeight: 700, color: '#4c1d95' }}>W</span>
                                </div>

                                <span
                                  style={{
                                    fontSize: '0.68rem',
                                    fontWeight: 700,
                                    padding: '2px 6px',
                                    borderRadius: '4px',
                                    background: remainingW < 0 ? '#fef2f2' : '#f0fdf4',
                                    color: remainingW < 0 ? '#dc2626' : '#15803d',
                                    border: `1px solid ${remainingW < 0 ? '#fecaca' : '#bbf7d0'}`
                                  }}
                                >
                                  {remainingW < 0 ? `Lebih ${Math.abs(remainingW)}W` : `Baki: ${remainingW}W`}
                                </span>

                                <button
                                  type="button"
                                  onClick={() =>
                                    handleUpdateTemuConfig(tItem.mapKey, tItem.label, tItem.slots, prev => ({
                                      ...prev,
                                      allocations: prev.allocations.filter((_, idx) => idx !== aIdx),
                                    }))
                                  }
                                  style={{
                                    background: '#fef2f2',
                                    border: '1px solid #fecaca',
                                    color: '#dc2626',
                                    padding: '4px',
                                    borderRadius: '5px',
                                    cursor: 'pointer',
                                    display: 'inline-flex'
                                  }}
                                >
                                  <Trash2 size={12} />
                                </button>
                              </div>
                            );
                          })}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            )}

            {/* JADUAL MATA PELAJARAN */}
            <div style={{
              background: '#ffffff',
              border: '1px solid #cbd5e1',
              borderRadius: '10px',
              overflow: 'hidden',
              boxShadow: '0 1px 3px rgba(0,0,0,0.03)'
            }}>
              <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.78rem' }}>
                <thead>
                  <tr style={{ background: '#f8fafc', borderBottom: '1.5px solid #cbd5e1' }}>
                    <th style={{ width: '35px', textAlign: 'center', padding: '0.55rem 0.4rem' }}>
                      <span onClick={handleToggleSelectAll} style={{ cursor: 'pointer', display: 'inline-flex', alignItems: 'center' }}>
                        {selectedDemandIds.length > 0 && selectedDemandIds.length === currentClass.demands.filter(d => d.code !== 'PERH').length ? (
                          <CheckSquare size={15} color="#2563eb" />
                        ) : (
                          <Square size={15} color="#94a3b8" />
                        )}
                      </span>
                    </th>
                    <th style={{ width: '35px', textAlign: 'center', padding: '0.55rem 0.4rem', fontWeight: 700, color: '#334155' }}>Bil.</th>
                    <th style={{ width: '80px', textAlign: 'center', padding: '0.55rem 0.4rem', fontWeight: 700, color: '#334155' }}>Kod</th>
                    <th style={{ minWidth: '170px', textAlign: 'left', padding: '0.55rem 0.6rem', fontWeight: 700, color: '#334155' }}>Mata Pelajaran</th>
                    <th style={{ width: '85px', textAlign: 'center', padding: '0.55rem 0.4rem', fontWeight: 700, color: '#334155' }}>Slot (W)</th>
                    <th style={{ minWidth: '190px', textAlign: 'left', padding: '0.55rem 0.6rem', fontWeight: 700, color: '#334155' }}>Guru Pengajar & Agihan</th>
                    <th style={{ width: '240px', textAlign: 'left', padding: '0.55rem 0.6rem', fontWeight: 700, color: '#334155' }}>Zon Waktu, Lokasi & Selari</th>
                    <th style={{ width: '160px', textAlign: 'center', padding: '0.55rem 0.4rem', fontWeight: 700, color: '#334155' }}>Hari Dibenarkan</th>
                    <th style={{ textAlign: 'center', width: '100px', padding: '0.55rem 0.4rem', fontWeight: 700, color: '#334155' }}>Tindakan</th>
                  </tr>
                </thead>
                <tbody>
                  {currentClass.demands
                    .filter(d => d.code !== 'PERH')
                    .map((demand, index) => {
                      const isSelected = selectedDemandIds.includes(demand.id);
                      const isSplit = demand.teacherAllocations && demand.teacherAllocations.length > 1;
                      const badgeStyle = getCategoryBadgeStyle(demand.category);
                      const isDuplicate = duplicateSubjectsInCurrentClass.includes(demand.code);

                      const currentDays = Array.isArray(demand.allowedDays) && demand.allowedDays.length > 0 
                        ? demand.allowedDays 
                        : [1, 2, 3, 4, 5];

                      const isParallelSub = Boolean(demand.isParallel);
                      const isDayOverCapacity = demand.weeklySlots > (currentDays.length * 3);
                      const blockedDaysNames = dayPills.filter(p => !currentDays.includes(p.day)).map(p => p.name);

                      return (
                        <tr key={demand.id} style={{ borderBottom: '1px solid #e2e8f0', backgroundColor: isSelected ? '#f8fafc' : (isDuplicate ? '#fff1f2' : undefined) }}>
                          <td style={{ textAlign: 'center', padding: '0.45rem 0.4rem' }}>
                            <span onClick={() => handleToggleSelectDemand(demand.id)} style={{ cursor: 'pointer', display: 'inline-flex' }}>
                              {isSelected ? <CheckSquare size={15} color="#2563eb" /> : <Square size={15} color="#cbd5e1" />}
                            </span>
                          </td>

                          <td style={{ textAlign: 'center', fontWeight: 400, color: '#64748b', padding: '0.45rem 0.4rem' }}>
                            {index + 1}.
                          </td>

                          <td style={{ textAlign: 'center', padding: '0.45rem 0.4rem' }}>
                            <div style={{ display: 'inline-flex', flexDirection: 'column', alignItems: 'center', gap: '2px' }}>
                              <span 
                                style={{ 
                                  fontWeight: 400,
                                  fontSize: '0.72rem',
                                  padding: '2px 6px', 
                                  borderRadius: '4px', 
                                  border: `1px solid ${isDuplicate ? '#fca5a5' : badgeStyle.borderColor}`,
                                  backgroundColor: isDuplicate ? '#fee2e2' : badgeStyle.backgroundColor,
                                  color: isDuplicate ? '#991b1b' : badgeStyle.color,
                                  display: 'inline-block'
                                }}
                              >
                                {demand.code}
                              </span>
                              {isParallelSub && (
                                <span 
                                  style={{ 
                                    fontSize: '0.56rem', 
                                    backgroundColor: '#ede9fe', 
                                    color: '#6d28d9', 
                                    border: '1px solid #ddd6fe', 
                                    padding: '1px 4px', 
                                    borderRadius: '3px', 
                                    display: 'inline-flex', 
                                    alignItems: 'center', 
                                    gap: '2px', 
                                    fontWeight: 700
                                  }}
                                >
                                  <Link2 size={8} /> {demand.parallelSyncKey || 'SELARI'}
                                </span>
                              )}
                            </div>
                          </td>

                          <td style={{ padding: '0.45rem 0.6rem' }}>
                            <select
                              value={demand.code}
                              onChange={(e) => handleSubjectDropdownChange(demand.id, e.target.value)}
                              style={{ width: '100%', padding: '0.35rem 0.5rem', borderRadius: '6px', border: '1px solid #cbd5e1', fontSize: '0.76rem', fontWeight: 400, backgroundColor: '#ffffff', color: '#1e293b' }}
                            >
                              {subjectRegistry.map((reg) => (
                                <option key={reg.code} value={reg.code}>
                                  {reg.name} ({reg.code}) {reg.isParallel ? `[Selari: ${reg.parallelSyncKey}]` : ''}
                                </option>
                              ))}
                            </select>
                          </td>

                          <td style={{ textAlign: 'center', padding: '0.45rem 0.4rem' }}>
                            <div style={{ display: 'inline-flex', alignItems: 'center', justifyContent: 'center', gap: '3px' }}>
                              <input
                                type="number"
                                min={1}
                                max={40}
                                value={demand.weeklySlots ?? ''}
                                onChange={(e) => handleWeeklySlotsChange(demand.id, e.target.value)}
                                style={{
                                  width: '48px',
                                  padding: '0.3rem 0.35rem',
                                  borderRadius: '6px',
                                  border: isParallelSub ? '1.5px solid #a78bfa' : '1.5px solid #cbd5e1',
                                  fontSize: '0.78rem',
                                  fontWeight: 400,
                                  textAlign: 'center',
                                  color: '#0f172a',
                                  backgroundColor: isParallelSub ? '#faf5ff' : '#ffffff',
                                  boxSizing: 'border-box'
                                }}
                              />
                              <span style={{ fontSize: '0.72rem', fontWeight: 400, color: '#64748b' }}>W</span>
                            </div>
                          </td>

                          <td style={{ padding: '0.45rem 0.6rem' }}>
                            {isSplit ? (
                              <div style={{ fontSize: '0.74rem', background: '#eff6ff', padding: '0.35rem 0.6rem', borderRadius: '6px', border: '1px solid #bfdbfe' }}>
                                <div style={{ color: '#1e40af', display: 'flex', alignItems: 'center', gap: '4px', marginBottom: '2px', fontWeight: 400 }}>
                                  <Users size={12} /> Kongsi Pengajaran ({demand.teacherAllocations?.length} Guru):
                                </div>
                                {demand.teacherAllocations?.map((a, i) => {
                                  const t = teachers.find(tc => tc.id === a.teacherId);
                                  return (
                                    <div key={i} style={{ color: '#1e3a8a', fontSize: '0.70rem', fontWeight: 400 }}>
                                      • {t ? getTeacherDisplayName(t) : 'Guru'}: {a.slots}W
                                    </div>
                                  );
                                })}
                              </div>
                            ) : (
                              <div style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>
                                <select
                                  value={demand.assignedTeacherId || ''}
                                  onChange={(e) => handleTeacherAssignment(demand.id, e.target.value)}
                                  style={{ width: '100%', padding: '0.35rem 0.5rem', borderRadius: '6px', border: '1px solid #cbd5e1', fontSize: '0.76rem', fontWeight: 400, backgroundColor: '#ffffff', color: '#1e293b' }}
                                >
                                  <option value="">-- Pilih Guru Tunggal --</option>
                                  {teachers.map((t) => (
                                    <option key={t.id} value={t.id}>
                                      {getTeacherDisplayName(t)}
                                    </option>
                                  ))}
                                </select>
                                
                                {demand.assignedTeacherId && (
                                  <button
                                    type="button"
                                    onClick={() => handleTeacherAssignment(demand.id, '')}
                                    style={{
                                      background: '#fef2f2',
                                      border: '1px solid #fecaca',
                                      color: '#dc2626',
                                      padding: '0.32rem 0.45rem',
                                      borderRadius: '5px',
                                      cursor: 'pointer',
                                      display: 'inline-flex',
                                      alignItems: 'center',
                                      justifyContent: 'center',
                                      flexShrink: 0,
                                    }}
                                  >
                                    <Trash2 size={13} />
                                  </button>
                                )}
                              </div>
                            )}
                          </td>

                          <td style={{ padding: '0.45rem 0.6rem' }}>
                            <div style={{ display: 'flex', flexDirection: 'column', gap: '4px', alignItems: 'flex-start' }}>
                              <div style={{ width: '100%' }}>
                                <select
                                  value={demand.timeBandPreference || 'ANY'}
                                  onChange={(e) => handleTimeBandChange(demand.id, e.target.value as TimeBandPreference)}
                                  style={{
                                    width: '100%',
                                    fontSize: '0.70rem',
                                    padding: '2px 5px',
                                    borderRadius: '5px',
                                    border: '1px solid #cbd5e1',
                                    backgroundColor: 
                                      demand.timeBandPreference === 'PRE_RECESS' ? '#fefce8' : 
                                      demand.timeBandPreference === 'POST_RECESS' ? '#eff6ff' : '#ffffff',
                                    color: 
                                      demand.timeBandPreference === 'PRE_RECESS' ? '#854d0e' : 
                                      demand.timeBandPreference === 'POST_RECESS' ? '#1e40af' : '#334155',
                                    fontWeight: 600,
                                    cursor: 'pointer'
                                  }}
                                >
                                  <option value="ANY">🌐 Zon: Bebas (W1–W10)</option>
                                  <option value="PRE_RECESS">☀️ Zon Pagi: Pra-Rehat (W1–W4)</option>
                                  <option value="POST_RECESS">🌤️ Zon Tengah Hari: Pasca-Rehat (W6–W9)</option>
                                  <option value="AFTERNOON">⛅ Zon Petang: (W10+)</option>
                                </select>
                              </div>

                              <div style={{ width: '100%' }}>
                                <label 
                                  style={{ 
                                    display: 'inline-flex', 
                                    alignItems: 'center', 
                                    gap: '4px', 
                                    fontSize: '0.70rem', 
                                    cursor: 'pointer', 
                                    padding: '2px 5px', 
                                    borderRadius: '4px',
                                    background: isParallelSub ? '#f5f3ff' : 'transparent',
                                    border: isParallelSub ? '1px solid #ddd6fe' : '1px solid transparent'
                                  }}
                                >
                                  <input
                                    type="checkbox"
                                    checked={isParallelSub}
                                    onChange={(e) => handleToggleParallel(demand.id, e.target.checked)}
                                    style={{ cursor: 'pointer', accentColor: '#7c3aed' }}
                                  />
                                  <span style={{ fontWeight: isParallelSub ? 700 : 400, color: isParallelSub ? '#6d28d9' : '#64748b' }}>
                                    🔗 Kongsi Masa (Selari)
                                  </span>
                                </label>

                                {isParallelSub && (
                                  <div style={{ display: 'flex', alignItems: 'center', gap: '3px', marginTop: '2px', paddingLeft: '6px' }}>
                                    <span style={{ fontSize: '0.62rem', color: '#6d28d9', fontWeight: 600 }}>Kumpulan:</span>
                                    <input
                                      type="text"
                                      placeholder="Cth: PI_PM, FIQH"
                                      value={demand.parallelSyncKey || ''}
                                      onChange={(e) => handleUpdateParallelKey(demand.id, e.target.value)}
                                      style={{
                                        width: '90px',
                                        padding: '1px 5px',
                                        fontSize: '0.66rem',
                                        borderRadius: '4px',
                                        border: '1px solid #c4b5fd',
                                        fontWeight: 700,
                                        color: '#6d28d9',
                                        backgroundColor: '#faf5ff'
                                      }}
                                    />
                                  </div>
                                )}
                              </div>

                              <label 
                                style={{ 
                                  display: 'inline-flex', 
                                  alignItems: 'center', 
                                  gap: '4px', 
                                  fontSize: '0.70rem', 
                                  cursor: 'pointer', 
                                  padding: '2px 5px', 
                                  borderRadius: '4px',
                                  background: demand.hasNilamSlot ? '#f0fdf4' : 'transparent',
                                  border: demand.hasNilamSlot ? '1px solid #bbf7d0' : '1px solid transparent'
                                }}
                              >
                                <input
                                  type="checkbox"
                                  checked={Boolean(demand.hasNilamSlot)}
                                  onChange={(e) => handleToggleNilam(demand.id, e.target.checked)}
                                  style={{ cursor: 'pointer', accentColor: '#16a34a' }}
                                />
                                <span style={{ fontWeight: 400, color: demand.hasNilamSlot ? '#15803d' : '#64748b' }}>
                                  📖 1W NILAM
                                </span>
                              </label>
                            </div>
                          </td>

                          <td style={{ textAlign: 'center', padding: '0.45rem 0.4rem' }}>
                            <div>
                              <div style={{ display: 'inline-flex', alignItems: 'center', gap: '3px', background: '#f8fafc', padding: '2px 5px', borderRadius: '6px', border: '1px solid #cbd5e1' }}>
                                {dayPills.map(p => {
                                  const isAllowed = currentDays.includes(p.day);
                                  return (
                                    <button
                                      key={p.day}
                                      type="button"
                                      onClick={() => handleToggleAllowedDay(demand.id, p.day)}
                                      style={{
                                        width: '22px',
                                        height: '22px',
                                        fontSize: '0.68rem',
                                        fontWeight: isAllowed ? 700 : 400,
                                        borderRadius: '4px',
                                        border: isAllowed ? '1.5px solid #2563eb' : '1px dashed #cbd5e1',
                                        background: isAllowed ? '#2563eb' : '#f1f5f9',
                                        color: isAllowed ? '#ffffff' : '#94a3b8',
                                        cursor: 'pointer',
                                        padding: 0,
                                        display: 'flex',
                                        alignItems: 'center',
                                        justifyContent: 'center',
                                      }}
                                    >
                                      {p.label}
                                    </button>
                                  );
                                })}
                              </div>

                              <div style={{ fontSize: '0.62rem', marginTop: '3px' }}>
                                {blockedDaysNames.length === 0 ? (
                                  <span style={{ color: '#166534', fontWeight: 500 }}>Semua Hari Aktif</span>
                                ) : (
                                  <span style={{ color: '#dc2626', fontWeight: 600 }}>
                                    Disekat: {blockedDaysNames.join(', ')}
                                  </span>
                                )}
                              </div>

                              {isDayOverCapacity && (
                                <div style={{ fontSize: '0.60rem', color: '#dc2626', marginTop: '1px', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '2px' }}>
                                  <AlertCircle size={10} /> Padat ({demand.weeklySlots}W / {currentDays.length} Hari)
                                </div>
                              )}
                            </div>
                          </td>

                          <td style={{ textAlign: 'center', padding: '0.45rem 0.4rem' }}>
                            <button
                              type="button"
                              style={{
                                background: isSplit ? '#eff6ff' : '#ffffff',
                                color: isSplit ? '#1d4ed8' : '#334155',
                                border: isSplit ? '1px solid #bfdbfe' : '1px solid #cbd5e1',
                                padding: '0.3rem 0.65rem',
                                borderRadius: '5px',
                                fontSize: '0.72rem',
                                fontWeight: 400,
                                cursor: 'pointer',
                                display: 'inline-flex',
                                alignItems: 'center',
                                gap: '4px'
                              }}
                              onClick={() => handleOpenSplitModal(demand)}
                            >
                              <Users size={12} />
                              <span>{isSplit ? 'Ubah Pecahan' : 'Pecah Guru'}</span>
                            </button>
                          </td>
                        </tr>
                      );
                    })}
                </tbody>
              </table>
            </div>
          </>
        ) : (
          <div style={{ background: '#ffffff', borderRadius: '12px', border: '1px dashed #cbd5e1', padding: '3rem', textAlign: 'center', color: '#64748b' }}>
            <Users size={36} color="#94a3b8" style={{ marginBottom: '12px' }} />
            <h4 style={{ margin: 0, fontWeight: 700, color: '#334155' }}>Tiada Kelas Pengajian Didaftarkan</h4>
            <p style={{ fontSize: '0.82rem', margin: '6px 0 16px' }}>Sila kembali ke Langkah 3 untuk mendaftar kelas pengajian dan menetapkan bilik asas.</p>
            <button
              type="button"
              onClick={handleBackNavigation}
              style={{
                backgroundColor: '#2563eb',
                color: '#ffffff',
                border: 'none',
                padding: '0.5rem 1.25rem',
                borderRadius: '8px',
                fontSize: '0.80rem',
                fontWeight: 700,
                cursor: 'pointer'
              }}
            >
              ← Kembali ke Langkah 3 (Pusat Sumber Induk)
            </button>
          </div>
        )}

        {/* BAR NAVIGASI BAWAH */}
        <div style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          marginTop: '1.5rem',
          paddingTop: '1rem',
          borderTop: '1px solid #f1f5f9'
        }}>
          <button
            type="button"
            onClick={handleBackNavigation}
            style={{
              backgroundColor: '#ffffff',
              border: '1px solid #cbd5e1',
              color: '#475569',
              padding: '0.55rem 1.25rem',
              borderRadius: '8px',
              fontSize: '0.80rem',
              fontWeight: 700,
              cursor: 'pointer',
              display: 'inline-flex',
              alignItems: 'center',
              gap: '6px',
            }}
          >
            <ArrowLeft size={16} />
            <span>Kembali</span>
          </button>

          <button
            type="button"
            onClick={() => handleProceedToNext(false)}
            disabled={activeClassesList.length === 0}
            style={{
              backgroundColor: activeClassesList.length === 0 ? '#94a3b8' : '#2563eb',
              color: '#ffffff',
              border: 'none',
              padding: '0.55rem 1.4rem',
              borderRadius: '8px',
              fontSize: '0.82rem',
              fontWeight: 700,
              cursor: activeClassesList.length === 0 ? 'not-allowed' : 'pointer',
              display: 'inline-flex',
              alignItems: 'center',
              gap: '8px',
              boxShadow: activeClassesList.length === 0 ? 'none' : '0 2px 6px rgba(37,99,235,0.3)',
            }}
          >
            <span>Seterusnya: Analisa Pra-Penjanaan AI</span>
            <ArrowRight size={16} />
          </button>
        </div>

      </div>

      {/* MODAL KETETAPAN HAD SLOT WAKTU SEKOLAH */}
      {isSlotConfigModalOpen && (
        <div style={{ position: 'fixed', inset: 0, background: 'rgba(15,23,42,0.5)', backdropFilter: 'blur(3px)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 120 }}>
          <div style={{ background: '#ffffff', padding: '1.5rem', borderRadius: '16px', maxWidth: '480px', width: '100%', boxShadow: '0 20px 25px -5px rgba(0,0,0,0.2)' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem', borderBottom: '1px solid #f1f5f9', paddingBottom: '0.5rem' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                <Sliders size={18} color="#2563eb" />
                <h3 style={{ fontSize: '1rem', fontWeight: 800, margin: 0, color: '#0f172a' }}>
                  Ketetapan Had Waktu Mingguan
                </h3>
              </div>
              <button type="button" onClick={() => setIsSlotConfigModalOpen(false)} style={{ background: 'none', border: 'none', cursor: 'pointer', padding: '4px' }}>
                <X size={16} color="#64748b" />
              </button>
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.85rem', marginBottom: '1.5rem' }}>
              <div style={{ background: '#f8fafc', padding: '0.75rem', borderRadius: '8px', border: '1px solid #e2e8f0' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <div>
                    <strong style={{ fontSize: '0.82rem', color: '#1e293b' }}>Tahap 1 (Tahun 1 - 3)</strong>
                    <div style={{ fontSize: '0.70rem', color: '#64748b' }}>Asal: 44 Waktu</div>
                  </div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>
                    <input
                      type="number"
                      min={30}
                      max={70}
                      value={tempSlotLimits.stage1}
                      onChange={(e) => setTempSlotLimits({ ...tempSlotLimits, stage1: Number(e.target.value) || 0 })}
                      style={{ width: '65px', padding: '0.35rem', textAlign: 'center', fontWeight: 800, fontSize: '0.85rem', border: '1.5px solid #2563eb', borderRadius: '6px' }}
                    />
                    <span style={{ fontSize: '0.75rem', fontWeight: 700, color: '#475569' }}>W</span>
                  </div>
                </div>
              </div>

              <div style={{ background: '#f8fafc', padding: '0.75rem', borderRadius: '8px', border: '1px solid #e2e8f0' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <div>
                    <strong style={{ fontSize: '0.82rem', color: '#1e293b' }}>Tahap 2 (Tahun 4 - 6)</strong>
                    <div style={{ fontSize: '0.70rem', color: '#64748b' }}>Asal: 47 Waktu</div>
                  </div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>
                    <input
                      type="number"
                      min={30}
                      max={70}
                      value={tempSlotLimits.stage2}
                      onChange={(e) => setTempSlotLimits({ ...tempSlotLimits, stage2: Number(e.target.value) || 0 })}
                      style={{ width: '65px', padding: '0.35rem', textAlign: 'center', fontWeight: 800, fontSize: '0.85rem', border: '1.5px solid #2563eb', borderRadius: '6px' }}
                    />
                    <span style={{ fontSize: '0.75rem', fontWeight: 700, color: '#475569' }}>W</span>
                  </div>
                </div>
              </div>

              <div style={{ background: '#f8fafc', padding: '0.75rem', borderRadius: '8px', border: '1px solid #e2e8f0' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <div>
                    <strong style={{ fontSize: '0.82rem', color: '#1e293b' }}>Menengah / Sesi Khas</strong>
                    <div style={{ fontSize: '0.70rem', color: '#64748b' }}>Asal: 54 Waktu</div>
                  </div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>
                    <input
                      type="number"
                      min={30}
                      max={80}
                      value={tempSlotLimits.other}
                      onChange={(e) => setTempSlotLimits({ ...tempSlotLimits, other: Number(e.target.value) || 0 })}
                      style={{ width: '65px', padding: '0.35rem', textAlign: 'center', fontWeight: 800, fontSize: '0.85rem', border: '1.5px solid #cbd5e1', borderRadius: '6px' }}
                    />
                    <span style={{ fontSize: '0.75rem', fontWeight: 700, color: '#475569' }}>W</span>
                  </div>
                </div>
              </div>
            </div>

            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.5rem', borderTop: '1px solid #f1f5f9', paddingTop: '0.75rem' }}>
              <button type="button" onClick={() => setIsSlotConfigModalOpen(false)} style={{ padding: '0.45rem 1rem', borderRadius: '6px', border: '1px solid #cbd5e1', background: '#ffffff', color: '#475569', fontSize: '0.78rem', fontWeight: 700, cursor: 'pointer' }}>
                Batal
              </button>
              <button type="button" onClick={handleSaveSlotLimits} style={{ padding: '0.45rem 1.25rem', borderRadius: '6px', border: 'none', background: '#2563eb', color: '#ffffff', fontSize: '0.78rem', fontWeight: 700, cursor: 'pointer' }}>
                Simpan Ketetapan
              </button>
            </div>
          </div>
        </div>
      )}

      {/* MODAL RALAT LEBIHAN WAKTU */}
      {overloadErrorModal.isOpen && (
        <div style={{ position: 'fixed', inset: 0, background: 'rgba(15,23,42,0.65)', backdropFilter: 'blur(4px)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 1000 }}>
          <div style={{ background: '#ffffff', padding: '1.75rem', borderRadius: '16px', maxWidth: '640px', width: '100%', boxShadow: '0 25px 50px -12px rgba(0,0,0,0.25)' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '10px', marginBottom: '1rem', borderBottom: '1px solid #fecaca', paddingBottom: '0.75rem' }}>
              <div style={{ background: '#fef2f2', padding: '10px', borderRadius: '50%' }}>
                <AlertTriangle size={26} color="#dc2626" />
              </div>
              <div>
                <h3 style={{ fontSize: '1.1rem', fontWeight: 800, margin: 0, color: '#991b1b' }}>AMARAN: Waktu Subjek Melebihi Had Ditetapkan</h3>
              </div>
            </div>

            <div style={{ maxHeight: '280px', overflowY: 'auto', paddingRight: '8px', display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
              {overloadErrorModal.errors.map((err, idx) => (
                <div key={idx} style={{ background: '#fef2f2', border: '1px solid #fca5a5', padding: '0.75rem', borderRadius: '8px' }}>
                  <div style={{ fontSize: '0.82rem', color: '#7f1d1d', fontWeight: 600, display: 'flex', justifyContent: 'space-between' }}>
                    <span>Kelas {err.className}:</span>
                    <span style={{ color: '#dc2626', fontWeight: 800 }}>Terlebih {err.demanded - err.maxAllowed} Waktu!</span>
                  </div>
                  <div style={{ fontSize: '0.78rem', color: '#991b1b', marginTop: '4px' }}>
                    Menuntut: <strong>{err.demanded} Waktu</strong> &nbsp; | &nbsp; Had Semasa: <strong>{err.maxAllowed} Waktu</strong>
                  </div>
                </div>
              ))}
            </div>

            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: '1.5rem', flexWrap: 'wrap', gap: '0.5rem' }}>
              <button
                type="button"
                onClick={() => {
                  setOverloadErrorModal({ isOpen: false, errors: [] });
                  setTempSlotLimits(slotLimits);
                  setIsSlotConfigModalOpen(true);
                }}
                style={{ background: '#eff6ff', color: '#1e40af', border: '1px solid #bfdbfe', padding: '0.55rem 1rem', borderRadius: '8px', fontSize: '0.80rem', fontWeight: 700, cursor: 'pointer' }}
              >
                ⚙️ Ubah Had Kuota Sekolah
              </button>

              <div style={{ display: 'flex', gap: '0.5rem' }}>
                <button
                  type="button"
                  onClick={() => setOverloadErrorModal({ isOpen: false, errors: [] })}
                  style={{ background: '#ffffff', color: '#475569', border: '1px solid #cbd5e1', padding: '0.55rem 1rem', borderRadius: '8px', fontSize: '0.80rem', fontWeight: 700, cursor: 'pointer' }}
                >
                  Semak Semula Subjek
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setOverloadErrorModal({ isOpen: false, errors: [] });
                    handleProceedToNext(true);
                  }}
                  style={{ background: '#dc2626', color: '#ffffff', border: 'none', padding: '0.55rem 1.25rem', borderRadius: '8px', fontSize: '0.80rem', fontWeight: 700, cursor: 'pointer' }}
                >
                  Abaikan & Teruskan Juga →
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* MODAL BANK SUBJEK */}
      {isBankModalOpen && currentClass && (
        <div style={{ position: 'fixed', inset: 0, background: 'rgba(15,23,42,0.45)', backdropFilter: 'blur(3px)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 100 }}>
          <div style={{ background: '#ffffff', padding: '1.5rem', borderRadius: '16px', maxWidth: '640px', width: '100%', boxShadow: '0 25px 50px -12px rgba(0,0,0,0.25)' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.75rem', borderBottom: '1px solid #f1f5f9', paddingBottom: '0.5rem' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                <Library size={18} color="#2563eb" />
                <h3 style={{ fontSize: '1rem', fontWeight: 800, margin: 0, color: '#0f172a' }}>
                  Bank Subjek: Pakej Tahun {currentGrade}
                </h3>
              </div>
              <button type="button" onClick={() => setIsBankModalOpen(false)} style={{ background: 'none', border: 'none', cursor: 'pointer', padding: '4px' }}>
                <X size={16} color="#64748b" />
              </button>
            </div>

            <div style={{ maxHeight: '280px', overflowY: 'auto', marginBottom: '1rem', display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(250px, 1fr))', gap: '0.5rem' }}>
              {subjectRegistry.map((reg) => {
                const isChecked = checkedBankCodes.includes(reg.code);
                const badgeStyle = getCategoryBadgeStyle(reg.category);

                return (
                  <div
                    key={reg.code}
                    onClick={() => handleToggleBankSubjectCode(reg.code)}
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      gap: '8px',
                      padding: '0.45rem 0.75rem',
                      borderRadius: '8px',
                      border: isChecked ? '1.5px solid #2563eb' : '1px solid #e2e8f0',
                      background: isChecked ? '#eff6ff' : '#ffffff',
                      cursor: 'pointer',
                    }}
                  >
                    {isChecked ? <CheckSquare size={15} color="#2563eb" /> : <Square size={15} color="#cbd5e1" />}
                    <span style={{ fontSize: '0.72rem', fontWeight: 400, padding: '1px 5px', borderRadius: '4px', backgroundColor: badgeStyle.backgroundColor, color: badgeStyle.color, border: `1px solid ${badgeStyle.borderColor}` }}>
                      {reg.code}
                    </span>
                    <span style={{ fontSize: '0.78rem', fontWeight: 400, color: '#1e293b' }}>
                      {reg.name} ({reg.defaultSlots}W)
                    </span>
                  </div>
                );
              })}
            </div>

            <div style={{ background: '#f8fafc', padding: '0.65rem 0.85rem', borderRadius: '8px', border: '1px solid #e2e8f0', marginBottom: '1rem' }}>
              <label style={{ display: 'flex', alignItems: 'center', gap: '8px', fontSize: '0.78rem', fontWeight: 700, color: '#1e40af', cursor: 'pointer' }}>
                <input
                  type="checkbox"
                  checked={syncBankToAllInGrade}
                  onChange={(e) => setSyncBankToAllInGrade(e.target.checked)}
                  style={{ accentColor: '#2563eb' }}
                />
                <span>Terapkan pilihan subjek ini ke SEMUA kelas Tahun {currentGrade} serentak</span>
              </label>
            </div>

            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.5rem', borderTop: '1px solid #f1f5f9', paddingTop: '0.75rem' }}>
              <button type="button" onClick={() => setIsBankModalOpen(false)} style={{ padding: '0.4rem 0.9rem', borderRadius: '6px', border: '1px solid #cbd5e1', background: '#ffffff', color: '#475569', fontSize: '0.78rem', fontWeight: 600, cursor: 'pointer' }}>
                Batal
              </button>
              <button type="button" onClick={handleApplyBankSubjects} style={{ padding: '0.4rem 1.15rem', borderRadius: '6px', border: 'none', background: '#2563eb', color: '#ffffff', fontSize: '0.78rem', fontWeight: 700, cursor: 'pointer' }}>
                Masukkan Subjek Terpilih
              </button>
            </div>
          </div>
        </div>
      )}

      {/* MODAL PECAH GURU */}
      {activeSplittingDemand && (
        <div style={{ position: 'fixed', inset: 0, background: 'rgba(15,23,42,0.45)', backdropFilter: 'blur(3px)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 100 }}>
          <div style={{ background: '#ffffff', padding: '1.5rem', borderRadius: '16px', maxWidth: '560px', width: '100%', boxShadow: '0 25px 50px -12px rgba(0,0,0,0.25)' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.75rem', borderBottom: '1px solid #f1f5f9', paddingBottom: '0.5rem' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                <Users size={17} color="#2563eb" />
                <h3 style={{ fontSize: '1rem', fontWeight: 800, margin: 0, color: '#0f172a' }}>
                  Pecah Agihan Guru: {activeSplittingDemand.name} ({activeSplittingDemand.weeklySlots} Waktu)
                </h3>
              </div>
              <button type="button" onClick={() => setSplittingDemandId(null)} style={{ background: 'none', border: 'none', cursor: 'pointer', padding: '4px' }}>
                <X size={16} color="#64748b" />
              </button>
            </div>

            <div style={{ maxHeight: '220px', overflowY: 'auto', marginBottom: '1rem', paddingRight: '4px' }}>
              {modalAllocations.map((alloc, idx) => {
                const assignedTeacher = teachers.find(t => t.id === alloc.teacherId);
                const currentGlobalSlots = (globalTeacherLoadMap.get(alloc.teacherId) || 0);
                const isOverQuota = assignedTeacher && (currentGlobalSlots > assignedTeacher.maxWeeklySlots);

                return (
                  <div key={idx} style={{ background: '#f8fafc', padding: '0.6rem', borderRadius: '8px', border: '1px solid #e2e8f0', marginBottom: '0.5rem' }}>
                    <div style={{ display: 'grid', gridTemplateColumns: modalAllocations.length > 1 ? '1fr 90px 36px' : '1fr 90px', gap: '0.5rem', alignItems: 'center' }}>
                      <select
                        value={alloc.teacherId || ''}
                        onChange={(e) => handleUpdateSplitTeacher(idx, e.target.value)}
                        style={{ width: '100%', padding: '0.35rem 0.5rem', borderRadius: '6px', border: '1px solid #cbd5e1', fontSize: '0.76rem', backgroundColor: '#ffffff' }}
                      >
                        {teachers.map(t => (
                          <option key={t.id} value={t.id}>
                            {getTeacherDisplayName(t)}
                          </option>
                        ))}
                      </select>

                      <div style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>
                        <input
                          type="number"
                          min={0}
                          max={activeSplittingDemand.weeklySlots}
                          value={alloc.slots}
                          onChange={(e) => handleUpdateSplitSlot(idx, Number(e.target.value))}
                          style={{ width: '60px', padding: '0.3rem', borderRadius: '6px', border: '1px solid #cbd5e1', fontSize: '0.76rem', textAlign: 'center', backgroundColor: '#ffffff' }}
                        />
                        <span style={{ fontSize: '0.76rem', color: '#334155' }}>W</span>
                      </div>

                      {modalAllocations.length > 1 && (
                        <button
                          type="button"
                          onClick={() => handleDeleteSplitRow(idx)}
                          style={{ background: '#fef2f2', border: '1px solid #fecaca', color: '#dc2626', cursor: 'pointer', padding: '5px', borderRadius: '6px', display: 'flex', alignItems: 'center', justifyContent: 'center' }}
                        >
                          <Trash2 size={14} />
                        </button>
                      )}
                    </div>

                    {isOverQuota && (
                      <div style={{ fontSize: '0.70rem', color: '#b91c1c', marginTop: '4px', display: 'flex', alignItems: 'center', gap: '4px' }}>
                        <AlertCircle size={12} />
                        <span>Peringatan: {assignedTeacher?.fullName} telah menerima {currentGlobalSlots}W (Had: {assignedTeacher?.maxWeeklySlots}W)</span>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>

            <div style={{
              padding: '0.75rem 1rem',
              borderRadius: '8px',
              marginBottom: '1rem',
              border: `1.5px solid ${isModalAllocationValid ? '#86efac' : '#fecaca'}`,
              background: isModalAllocationValid ? '#f0fdf4' : '#fef2f2',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between'
            }}>
              <div>
                <strong style={{ fontSize: '0.78rem', color: isModalAllocationValid ? '#166534' : '#b91c1c' }}>
                  {isModalAllocationValid ? '✓ Agihan Slot Lengkap & Tepat:' : '❌ Agihan Slot Tidak Seimbang:'}
                </strong>
                <div style={{ fontSize: '1.05rem', fontWeight: 800, color: isModalAllocationValid ? '#15803d' : '#b91c1c' }}>
                  {modalAllocatedTotal} / {activeSplittingDemand.weeklySlots} Waktu
                </div>
              </div>
            </div>

            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', borderTop: '1px solid #f1f5f9', paddingTop: '0.75rem', flexWrap: 'wrap', gap: '0.5rem' }}>
              <div style={{ display: 'flex', gap: '6px' }}>
                <button type="button" onClick={handleAddSplitRow} style={{ fontSize: '0.74rem', background: '#f8fafc', border: '1px solid #cbd5e1', padding: '0.35rem 0.75rem', borderRadius: '6px', cursor: 'pointer', display: 'inline-flex', alignItems: 'center', gap: '4px', fontWeight: 700, color: '#334155' }}>
                  <UserPlus size={13} /> Tambah Guru
                </button>
                {modalAllocations.length > 1 && (
                  <button type="button" onClick={handleResetToSingleTeacher} style={{ fontSize: '0.74rem', background: '#fff7ed', border: '1px solid #fed7aa', padding: '0.35rem 0.65rem', borderRadius: '6px', cursor: 'pointer', display: 'inline-flex', alignItems: 'center', gap: '4px', fontWeight: 700, color: '#c2410c' }}>
                    <RotateCcw size={13} /> Reset Guru Tunggal
                  </button>
                )}
              </div>

              <div style={{ display: 'flex', gap: '0.45rem' }}>
                <button type="button" onClick={() => setSplittingDemandId(null)} style={{ padding: '0.4rem 0.9rem', borderRadius: '6px', border: '1px solid #cbd5e1', background: '#ffffff', color: '#475569', fontSize: '0.78rem', fontWeight: 600, cursor: 'pointer' }}>
                  Batal
                </button>
                <button
                  type="button"
                  disabled={!isModalAllocationValid}
                  onClick={handleSaveSplitModal}
                  style={{
                    padding: '0.4rem 1.15rem',
                    borderRadius: '6px',
                    border: 'none',
                    background: '#2563eb',
                    color: '#ffffff',
                    fontSize: '0.78rem',
                    fontWeight: 700,
                    cursor: isModalAllocationValid ? 'pointer' : 'not-allowed',
                    opacity: isModalAllocationValid ? 1 : 0.5,
                  }}
                >
                  Simpan Agihan
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}