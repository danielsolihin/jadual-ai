// src/components/wizard/Step2TimeGrid.tsx
'use client';

import React, { useState, useMemo } from 'react';
import { 
  TimeGridConfigState, 
  SchoolType, 
  SchoolSession, 
  AcademicStage,
  StateGroup,
  SchoolProfileState,
  ClassCohortConfig
} from '@/types/timetable';
import styles from './Step2TimeGrid.module.css';
import { 
  Clock, 
  Coffee, 
  ShieldCheck, 
  ArrowRight, 
  ArrowLeft, 
  UserCheck, 
  Award, 
  Calendar, 
  Sliders, 
  Sparkles,
  Eraser,
  BookOpen,
  PowerOff,
  RotateCcw,
  Wand2,
  X,
  Copy,
  Users,
  CheckSquare,
  Square
} from 'lucide-react';

export type MatrixCellType = 'PDP' | 'R1' | 'R2' | 'KOKO' | 'TEMU' | 'OFF';

export interface MatrixCellData {
  type: MatrixCellType;
  label?: string;
}

export interface CustomFreeMatrixConfig {
  enabled: boolean;
  slotsPerDay: number;
  slotDurationMinutes: number;
  startTime: string;
  activeScope?: 'ALL' | 'CLASS';
  selectedMatrixClassId?: string;
  cells: Record<string, MatrixCellData>;
  classCells?: Record<string, Record<string, MatrixCellData>>;
}

export function getEffectiveMatrixCells(
  config: CustomFreeMatrixConfig | null | undefined,
  classId?: string
): Record<string, MatrixCellData> {
  if (!config) return {};
  if (classId && config.classCells && config.classCells[classId]) {
    return config.classCells[classId];
  }
  return config.cells || {};
}

interface Props {
  data: TimeGridConfigState;
  classes?: ClassCohortConfig[];
  schoolType: SchoolType;
  sessionStructure: SchoolSession;
  stateGroup?: StateGroup;
  onUpdateProfile?: (updated: Partial<SchoolProfileState>) => void;
  onChange: (updated: Partial<TimeGridConfigState>) => void;
  onNext: () => void;
  onBack: () => void;
}

const formatSlotTimeRange = (startTime: string, durationMins: number, slotIndexZeroBased: number): string => {
  try {
    const [hStr, mStr] = (startTime || '08:30').split(':');
    const baseMins = (parseInt(hStr, 10) || 8) * 60 + (parseInt(mStr, 10) || 30);
    const startMins = baseMins + slotIndexZeroBased * durationMins;
    const endMins = startMins + durationMins;

    const fmt = (totalM: number) => {
      const hh = Math.floor(totalM / 60) % 24;
      const mm = totalM % 60;
      return `${String(hh).padStart(2, '0')}:${String(mm).padStart(2, '0')}`;
    };

    return `${fmt(startMins)}-${fmt(endMins)}`;
  } catch {
    return `W${slotIndexZeroBased + 1}`;
  }
};

// Koordinat 20 Slot HQ (Hafazan Quran) berdasarkan jadual rujukan 1 Baidhawi
const DEFAULT_HQ_20W_CELLS: Record<string, MatrixCellData> = {
  '1_4': { type: 'TEMU', label: 'HQ' },
  '1_5': { type: 'TEMU', label: 'HQ' },
  '1_12': { type: 'TEMU', label: 'HQ' },
  '1_13': { type: 'TEMU', label: 'HQ' },
  '2_8': { type: 'TEMU', label: 'HQ' },
  '2_9': { type: 'TEMU', label: 'HQ' },
  '2_15': { type: 'TEMU', label: 'HQ' },
  '2_16': { type: 'TEMU', label: 'HQ' },
  '3_8': { type: 'TEMU', label: 'HQ' },
  '3_9': { type: 'TEMU', label: 'HQ' },
  '3_14': { type: 'TEMU', label: 'HQ' },
  '3_15': { type: 'TEMU', label: 'HQ' },
  '4_8': { type: 'TEMU', label: 'HQ' },
  '4_9': { type: 'TEMU', label: 'HQ' },
  '4_14': { type: 'TEMU', label: 'HQ' },
  '4_15': { type: 'TEMU', label: 'HQ' },
  '5_4': { type: 'TEMU', label: 'HQ' },
  '5_5': { type: 'TEMU', label: 'HQ' },
  '5_14': { type: 'TEMU', label: 'HQ' },
  '5_15': { type: 'TEMU', label: 'HQ' },
};

export default function Step2TimeGrid({
  data,
  classes = [],
  schoolType,
  stateGroup = 'GROUP_B',
  onChange,
  onNext,
  onBack,
}: Props) {
  const isPrimary = schoolType === 'PRIMARY_KSSR';
  const stage1Label = isPrimary ? 'Tahap 1 (Tahun 1, 2, 3)' : 'Menengah Rendah (Ting. 1, 2, 3)';
  const stage2Label = isPrimary ? 'Tahap 2 (Tahun 4, 5, 6)' : 'Menengah Atas (Ting. 4, 5)';
  const stage1Key: AcademicStage = isPrimary ? 'STAGE_1' : 'LOWER_SEC';
  const stage2Key: AcademicStage = isPrimary ? 'STAGE_2' : 'UPPER_SEC';

  const availableClasses: ClassCohortConfig[] = useMemo(() => {
    if (classes && classes.length > 0) return classes;
    if (typeof window !== 'undefined') {
      try {
        const cached = localStorage.getItem('timetable_saved_classes');
        if (cached) {
          const parsed = JSON.parse(cached);
          if (Array.isArray(parsed)) return parsed;
        }
      } catch {}
    }
    return [];
  }, [classes]);

  const activeStateGroup: StateGroup = data.stateGroup || stateGroup || 'GROUP_B';
  const isGroupA = activeStateGroup === 'GROUP_A';
  const dayNames = isGroupA
    ? ['Ahad', 'Isnin', 'Selasa', 'Rabu', 'Khamis']
    : ['Isnin', 'Selasa', 'Rabu', 'Khamis', 'Jumaat'];
  const dayShortNames = isGroupA
    ? ['AHD', 'ISN', 'SEL', 'RAB', 'KHA']
    : ['ISN', 'SEL', 'RAB', 'KHA', 'JUM'];
  const lastDayName = isGroupA ? 'Khamis' : 'Jumaat';

  const [isCustomSlotMode, setIsCustomSlotMode] = useState<boolean>(
    data.totalDailySlots !== 10 && data.totalDailySlots !== 13
  );

  // ============================================================================
  // LALUAN TERASING: STATE MOD TETAPAN BEBAS (MATRIKS HARIAN & SKOP KELAS)
  // ============================================================================
  const [isFreeMatrixMode, setIsFreeMatrixMode] = useState<boolean>(() => {
    if ((data as any)?.isFreeMatrixMode) return true;
    if (typeof window !== 'undefined') {
      try {
        const saved = localStorage.getItem('timetable_free_matrix_config');
        if (saved) {
          const parsed = JSON.parse(saved);
          return Boolean(parsed?.enabled);
        }
      } catch {}
    }
    return false;
  });

  const [matrixConfig, setMatrixConfig] = useState<CustomFreeMatrixConfig>(() => {
    if ((data as any)?.customMatrixConfig) {
      return (data as any).customMatrixConfig;
    }
    if (typeof window !== 'undefined') {
      try {
        const saved = localStorage.getItem('timetable_free_matrix_config');
        if (saved) return JSON.parse(saved);
      } catch {}
    }
    return {
      enabled: false,
      slotsPerDay: 16,
      slotDurationMinutes: 30,
      startTime: data.morningStartTime || '08:30',
      activeScope: 'ALL',
      selectedMatrixClassId: '',
      cells: {},
      classCells: {},
    };
  });

  const activeScope: 'ALL' | 'CLASS' = matrixConfig.activeScope || 'ALL';
  const selectedMatrixClassId: string = useMemo(() => {
    if (matrixConfig.selectedMatrixClassId && availableClasses.some(c => c.id === matrixConfig.selectedMatrixClassId)) {
      return matrixConfig.selectedMatrixClassId;
    }
    return availableClasses[0]?.id || '';
  }, [matrixConfig.selectedMatrixClassId, availableClasses]);

  const activeCells: Record<string, MatrixCellData> = useMemo(() => {
    if (activeScope === 'CLASS' && selectedMatrixClassId) {
      return getEffectiveMatrixCells(matrixConfig, selectedMatrixClassId);
    }
    return matrixConfig.cells || {};
  }, [activeScope, selectedMatrixClassId, matrixConfig]);

  const isSelectedClassCustomized = Boolean(
    activeScope === 'CLASS' &&
    selectedMatrixClassId &&
    matrixConfig.classCells &&
    matrixConfig.classCells[selectedMatrixClassId]
  );

  const [selectedBrush, setSelectedBrush] = useState<MatrixCellType>('TEMU');
  const [kokoCustomLabel, setKokoCustomLabel] = useState<string>('Kokurikulum');
  const [temuCustomLabel, setTemuCustomLabel] = useState<string>('HQ');
  const [isPainting, setIsPainting] = useState<boolean>(false);

  const [isCopyMatrixModalOpen, setIsCopyMatrixModalOpen] = useState(false);
  const [copyTargetClassIds, setCopyTargetClassIds] = useState<string[]>([]);

  const syncMatrixUpdate = (nextConfig: CustomFreeMatrixConfig) => {
    setMatrixConfig(nextConfig);
    if (typeof window !== 'undefined') {
      try {
        localStorage.setItem('timetable_free_matrix_config', JSON.stringify(nextConfig));
      } catch {}
    }
    onChange({
      ...(nextConfig.enabled ? { totalDailySlots: nextConfig.slotsPerDay, morningStartTime: nextConfig.startTime } : {}),
      isFreeMatrixMode: nextConfig.enabled,
      customMatrixConfig: nextConfig,
    } as any);
  };

  const writeCellsForActiveScope = (nextCellsMap: Record<string, MatrixCellData>) => {
    if (activeScope === 'CLASS' && selectedMatrixClassId) {
      syncMatrixUpdate({
        ...matrixConfig,
        classCells: {
          ...(matrixConfig.classCells || {}),
          [selectedMatrixClassId]: nextCellsMap,
        },
      });
    } else {
      syncMatrixUpdate({
        ...matrixConfig,
        cells: nextCellsMap,
      });
    }
  };

  const handleToggleFreeMatrixMode = (enableFree: boolean) => {
    setIsFreeMatrixMode(enableFree);
    syncMatrixUpdate({
      ...matrixConfig,
      enabled: enableFree,
    });
  };

  const removeSingleCell = (dayIdx: number, slotNum: number) => {
    const key = `${dayIdx}_${slotNum}`;
    const nextCells = { ...activeCells };
    delete nextCells[key];
    writeCellsForActiveScope(nextCells);
  };

  const resetCategoryCells = (targetType: MatrixCellType) => {
    const nextCells: Record<string, MatrixCellData> = {};
    Object.entries(activeCells).forEach(([key, val]) => {
      if (val && val.type !== targetType) {
        nextCells[key] = val;
      }
    });

    if (targetType === 'KOKO') {
      setKokoCustomLabel('Kokurikulum');
    } else if (targetType === 'TEMU') {
      setTemuCustomLabel('HQ');
    }

    writeCellsForActiveScope(nextCells);
  };

  // Butang pantas untuk mengisi 20 slot HQ tanpa memadam R1/R2/Kokurikulum
  const handleQuickFillHQ20W = () => {
    const nextCells = { ...activeCells, ...DEFAULT_HQ_20W_CELLS };
    setSelectedBrush('TEMU');
    setTemuCustomLabel('HQ');
    writeCellsForActiveScope(nextCells);
  };

  const applyBrushToCell = (dayIdx: number, slotNum: number, allowToggleOff = false) => {
    const key = `${dayIdx}_${slotNum}`;
    const existing = activeCells[key];
    const nextCells = { ...activeCells };

    if (allowToggleOff && existing && existing.type === selectedBrush) {
      const currentLabel =
        selectedBrush === 'KOKO'
          ? kokoCustomLabel.trim() || 'KOKO'
          : selectedBrush === 'TEMU'
          ? temuCustomLabel.trim() || 'TEMU'
          : existing.label;

      if (existing.label === currentLabel || selectedBrush === 'R1' || selectedBrush === 'R2' || selectedBrush === 'OFF') {
        delete nextCells[key];
        writeCellsForActiveScope(nextCells);
        return;
      }
    }

    if (selectedBrush === 'PDP') {
      delete nextCells[key];
    } else if (selectedBrush === 'R1') {
      nextCells[key] = { type: 'R1', label: 'R1' };
    } else if (selectedBrush === 'R2') {
      nextCells[key] = { type: 'R2', label: 'R2' };
    } else if (selectedBrush === 'KOKO') {
      nextCells[key] = { type: 'KOKO', label: kokoCustomLabel.trim() || 'KOKO' };
    } else if (selectedBrush === 'TEMU') {
      nextCells[key] = { type: 'TEMU', label: temuCustomLabel.trim() || 'TEMU' };
    } else if (selectedBrush === 'OFF') {
      nextCells[key] = { type: 'OFF', label: 'TAMAT' };
    }

    writeCellsForActiveScope(nextCells);
  };

  // Templat Lengkap 16 Slot (Termasuk R1, R2, Kokurikulum, PH & 20W HQ)
  const handleLoadIntegrationTemplate = () => {
    const templateCells: Record<string, MatrixCellData> = {
      '1_1': { type: 'TEMU', label: 'PH' },
      '1_2': { type: 'TEMU', label: 'PH' },
      '1_3': { type: 'R1', label: 'R1' },
      '1_10': { type: 'R2', label: 'R2' },
      '1_11': { type: 'R2', label: 'R2' },

      '2_1': { type: 'KOKO', label: 'Bakat Sukan' },
      '2_2': { type: 'KOKO', label: 'Bakat Sukan' },
      '2_3': { type: 'KOKO', label: 'Bakat Sukan' },
      '2_4': { type: 'KOKO', label: 'Bakat Sukan' },
      '2_5': { type: 'R1', label: 'R1' },
      '2_12': { type: 'R2', label: 'R2' },
      '2_13': { type: 'R2', label: 'R2' },

      '3_1': { type: 'R1', label: 'R1' },
      '3_2': { type: 'R1', label: 'R1' },
      '3_12': { type: 'R2', label: 'R2' },
      '3_13': { type: 'R2', label: 'R2' },

      '4_1': { type: 'R1', label: 'R1' },
      '4_2': { type: 'R1', label: 'R1' },
      '4_3': { type: 'KOKO', label: 'Bakat Seni' },
      '4_4': { type: 'KOKO', label: 'Bakat Seni' },
      '4_5': { type: 'KOKO', label: 'Bakat Seni' },
      '4_10': { type: 'R2', label: 'R2' },
      '4_11': { type: 'R2', label: 'R2' },

      '5_3': { type: 'R1', label: 'R1' },
      '5_10': { type: 'R2', label: 'R2' },
      '5_11': { type: 'R2', label: 'R2' },
      '5_16': { type: 'OFF', label: 'TAMAT' },

      // Sertakan 20 slot HQ secara automatik
      ...DEFAULT_HQ_20W_CELLS,
    };

    if (activeScope === 'CLASS' && selectedMatrixClassId) {
      syncMatrixUpdate({
        ...matrixConfig,
        enabled: true,
        slotsPerDay: 16,
        slotDurationMinutes: 30,
        startTime: '08:30',
        classCells: {
          ...(matrixConfig.classCells || {}),
          [selectedMatrixClassId]: templateCells,
        },
      });
    } else {
      syncMatrixUpdate({
        ...matrixConfig,
        enabled: true,
        slotsPerDay: 16,
        slotDurationMinutes: 30,
        startTime: '08:30',
        cells: templateCells,
      });
    }
  };

  const handleClearMatrix = () => {
    const targetName = activeScope === 'CLASS'
      ? (availableClasses.find(c => c.id === selectedMatrixClassId)?.name || 'kelas ini')
      : 'Templat Induk';

    if (confirm(`Kosongkan semua tanda Rehat, Kokurikulum dan Masa Temu pada ${targetName}?`)) {
      setKokoCustomLabel('Kokurikulum');
      setTemuCustomLabel('HQ');
      writeCellsForActiveScope({});
    }
  };

  const handleRevertClassToBaseTemplate = () => {
    if (!selectedMatrixClassId || !matrixConfig.classCells) return;
    const nextClassCells = { ...matrixConfig.classCells };
    delete nextClassCells[selectedMatrixClassId];
    syncMatrixUpdate({
      ...matrixConfig,
      classCells: nextClassCells,
    });
  };

  const handleOpenCopyModal = () => {
    const others = availableClasses
      .filter(c => !(activeScope === 'CLASS' && c.id === selectedMatrixClassId))
      .map(c => c.id);
    setCopyTargetClassIds(others);
    setIsCopyMatrixModalOpen(true);
  };

  const handleApplyCopyMatrix = () => {
    if (copyTargetClassIds.length === 0) {
      alert('Sila tandakan sekurang-kurangnya satu kelas sasaran.');
      return;
    }

    const clonedSource: Record<string, MatrixCellData> = JSON.parse(JSON.stringify(activeCells));
    const nextClassCells = { ...(matrixConfig.classCells || {}) };

    copyTargetClassIds.forEach(cid => {
      nextClassCells[cid] = JSON.parse(JSON.stringify(clonedSource));
    });

    syncMatrixUpdate({
      ...matrixConfig,
      classCells: nextClassCells,
    });

    setIsCopyMatrixModalOpen(false);
    alert(`Susunan matriks berjaya disalin ke ${copyTargetClassIds.length} kelas terpilih!`);
  };

  const matrixStats = useMemo(() => {
    let totalGrid = 5 * matrixConfig.slotsPerDay;
    let r1Count = 0;
    let r2Count = 0;
    let kokoCount = 0;
    let temuCount = 0;
    let offCount = 0;

    for (let d = 1; d <= 5; d++) {
      for (let s = 1; s <= matrixConfig.slotsPerDay; s++) {
        const cell = activeCells[`${d}_${s}`];
        if (!cell) continue;
        if (cell.type === 'R1') r1Count++;
        else if (cell.type === 'R2') r2Count++;
        else if (cell.type === 'KOKO') kokoCount++;
        else if (cell.type === 'TEMU') temuCount++;
        else if (cell.type === 'OFF') offCount++;
      }
    }

    const recessCount = r1Count + r2Count;
    const pdpAvailable = Math.max(0, totalGrid - recessCount - kokoCount - temuCount - offCount);
    return { r1Count, r2Count, recessCount, kokoCount, temuCount, offCount, pdpAvailable };
  }, [matrixConfig.slotsPerDay, activeCells]);

  // ============================================================================
  // LALUAN STANDARD (ALIRAN ASAL)
  // ============================================================================
  const kokuConfig = {
    enabled: false,
    day: 3,
    startSlot: 8,
    slotCount: 2,
    label: 'Kokurikulum',
    targetStages: ['STAGE_2'],
    ...(data.cocurricularConfig || {}),
  };

  const handleStageToggle = (group: 'recessGroup1' | 'recessGroup2', stage: AcademicStage) => {
    const currentStages = data[group]?.targetStages || [];
    const exists = currentStages.includes(stage);
    const updatedStages = exists
      ? currentStages.filter((s) => s !== stage)
      : [...currentStages, stage];

    onChange({
      [group]: {
        ...data[group],
        targetStages: updatedStages,
      },
    });
  };

  const handleKokuToggle = (enabled: boolean) => {
    onChange({
      cocurricularConfig: {
        ...kokuConfig,
        enabled,
        day: kokuConfig.day ?? 3,
        startSlot: kokuConfig.startSlot ?? 8,
        slotCount: kokuConfig.slotCount ?? 2,
      },
    });
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();

    if (!isFreeMatrixMode && data.recessMode === 'STAGGERED') {
      if (
        (data.recessGroup1?.targetStages?.length || 0) === 0 ||
        (data.recessGroup2?.targetStages?.length || 0) === 0
      ) {
        alert('Sila pilih sekurang-kurangnya satu tahap untuk setiap kumpulan rehat bertingkat.');
        return;
      }
    }

    onNext();
  };

  const currentConsecutive = data.maxConsecutiveSlots ?? 3;

  const getCellVisualStyle = (cell?: MatrixCellData) => {
    if (!cell || cell.type === 'PDP') {
      return {
        bg: '#ffffff',
        border: '#e2e8f0',
        color: '#94a3b8',
        text: 'PdP',
        fontWeight: 500,
      };
    }
    switch (cell.type) {
      case 'R1':
        return {
          bg: '#fef3c7',
          border: '#f59e0b',
          color: '#b45309',
          text: cell.label || 'R1',
          fontWeight: 800,
        };
      case 'R2':
        return {
          bg: '#ffedd5',
          border: '#ea580c',
          color: '#9a3412',
          text: cell.label || 'R2',
          fontWeight: 800,
        };
      case 'KOKO':
        return {
          bg: '#f3e8ff',
          border: '#9333ea',
          color: '#6b21a8',
          text: cell.label || 'KOKO',
          fontWeight: 800,
        };
      case 'TEMU':
        return {
          bg: '#dcfce7',
          border: '#16a34a',
          color: '#166534',
          text: cell.label || 'TEMU',
          fontWeight: 800,
        };
      case 'OFF':
        return {
          bg: '#e2e8f0',
          border: '#64748b',
          color: '#334155',
          text: cell.label || 'TAMAT',
          fontWeight: 800,
        };
    }
  };

  const customClassCount = Object.keys(matrixConfig.classCells || {}).length;

  return (
    <div
      onMouseUp={() => setIsPainting(false)}
      style={{
        background: '#f1f5f9',
        minHeight: '100vh',
        padding: '1.25rem',
        fontFamily: '-apple-system, BlinkMacSystemFont, "Plus Jakarta Sans", "Inter", sans-serif'
      }}
    >
      <form 
        onSubmit={handleSubmit}
        style={{
          backgroundColor: '#ffffff',
          borderRadius: '16px',
          border: '1px solid #cbd5e1',
          padding: '1.5rem 1.75rem',
          maxWidth: isFreeMatrixMode ? '1220px' : '980px',
          margin: '0 auto',
          transition: 'max-width 0.2s ease',
          boxShadow: '0 4px 6px -1px rgba(15, 23, 42, 0.03), 0 2px 4px -2px rgba(15, 23, 42, 0.02)'
        }}
      >
        {/* HEADER LANGKAH 2 */}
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
              Langkah 2 daripada 6
            </span>
            <span style={{ fontSize: '0.72rem', color: '#64748b', fontWeight: 600 }}>Struktur Grid & Polisi Waktu</span>
          </div>

          <h1 style={{ fontSize: '1.35rem', fontWeight: 800, color: '#0f172a', margin: '0 0 4px 0', letterSpacing: '-0.3px' }}>
            Struktur Masa, Polisi Waktu & Kokurikulum
          </h1>
          <p style={{ fontSize: '0.80rem', color: '#64748b', margin: 0, lineHeight: 1.4 }}>
            Pilih sama ada menggunakan grid seragam standard atau mengaktifkan <strong>Mod Tetapan Bebas</strong> bagi sekolah yang mempunyai waktu rehat dan slot aktiviti berbeza mengikut hari atau kelas.
          </p>
        </div>

        {/* PEMILIH LALUAN KONFIGURASI: MOD STANDARD VS TETAPAN BEBAS */}
        <div style={{
          background: isFreeMatrixMode ? '#faf5ff' : '#f8fafc',
          border: isFreeMatrixMode ? '1.5px solid #c084fc' : '1px solid #cbd5e1',
          borderRadius: '12px',
          padding: '0.9rem 1rem',
          marginBottom: '1.25rem',
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          flexWrap: 'wrap',
          gap: '0.75rem'
        }}>
          <div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '6px', marginBottom: '2px' }}>
              <Sparkles size={16} color={isFreeMatrixMode ? '#7e22ce' : '#2563eb'} />
              <strong style={{ fontSize: '0.84rem', color: '#0f172a' }}>
                Mod Laluan Grid Jadual:
              </strong>
            </div>
            <p style={{ fontSize: '0.73rem', color: '#475569', margin: 0 }}>
              {isFreeMatrixMode 
                ? 'Mod Tetapan Bebas Aktif — Aliran standard dikekalkan berasingan tanpa gangguan.' 
                : 'Mod Standard Aktif — Sesuai untuk jadual dengan waktu rehat dan slot harian yang seragam.'}
            </p>
          </div>

          <div style={{ display: 'inline-flex', background: '#e2e8f0', padding: '3px', borderRadius: '10px', gap: '4px' }}>
            <button
              type="button"
              onClick={() => handleToggleFreeMatrixMode(false)}
              style={{
                padding: '0.45rem 0.95rem',
                borderRadius: '8px',
                border: 'none',
                fontSize: '0.76rem',
                fontWeight: 700,
                cursor: 'pointer',
                background: !isFreeMatrixMode ? '#2563eb' : 'transparent',
                color: !isFreeMatrixMode ? '#ffffff' : '#475569',
                boxShadow: !isFreeMatrixMode ? '0 1px 3px rgba(37,99,235,0.3)' : 'none',
                transition: 'all 0.15s ease'
              }}
            >
              Mod Standard (Aliran Asal)
            </button>

            <button
              type="button"
              onClick={() => handleToggleFreeMatrixMode(true)}
              style={{
                padding: '0.45rem 1rem',
                borderRadius: '8px',
                border: 'none',
                fontSize: '0.76rem',
                fontWeight: 800,
                cursor: 'pointer',
                display: 'inline-flex',
                alignItems: 'center',
                gap: '5px',
                background: isFreeMatrixMode ? '#7e22ce' : 'transparent',
                color: isFreeMatrixMode ? '#ffffff' : '#475569',
                boxShadow: isFreeMatrixMode ? '0 1px 3px rgba(126,34,206,0.35)' : 'none',
                transition: 'all 0.15s ease'
              }}
            >
              <Wand2 size={14} />
              <span>Mod Tetapan Bebas (Matriks)</span>
            </button>
          </div>
        </div>

        {/* ========================================================================== */}
        {/* LALUAN A: MOD TETAPAN BEBAS (MATRIKS HARIAN & SKOP KELAS)                  */}
        {/* ========================================================================== */}
        {isFreeMatrixMode ? (
          <div style={{ marginBottom: '1.25rem' }}>
            {/* BAR PILIHAN SKOP: SEMUA KELAS VS MENGIKUT KELAS INDIVIDU */}
            <div style={{
              background: '#ffffff',
              border: '1.5px solid #d8b4fe',
              borderRadius: '12px',
              padding: '0.85rem 1rem',
              marginBottom: '1rem',
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              flexWrap: 'wrap',
              gap: '0.75rem'
            }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                  <Users size={16} color="#7e22ce" />
                  <strong style={{ fontSize: '0.78rem', color: '#4c1d95' }}>Skop Tetapan Matriks:</strong>
                </div>

                <div style={{ display: 'inline-flex', background: '#f3e8ff', padding: '3px', borderRadius: '8px', gap: '4px' }}>
                  <button
                    type="button"
                    onClick={() => syncMatrixUpdate({ ...matrixConfig, activeScope: 'ALL' })}
                    style={{
                      padding: '0.35rem 0.8rem',
                      borderRadius: '6px',
                      border: 'none',
                      fontSize: '0.74rem',
                      fontWeight: 700,
                      cursor: 'pointer',
                      background: activeScope === 'ALL' ? '#7e22ce' : 'transparent',
                      color: activeScope === 'ALL' ? '#ffffff' : '#6b21a8',
                    }}
                  >
                    Semua Kelas (Templat Induk)
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      if (availableClasses.length === 0) {
                        alert('Tiada kelas didaftarkan lagi. Sila daftar kelas di Langkah 3 terlebih dahulu untuk tetapan individu.');
                        return;
                      }
                      syncMatrixUpdate({
                        ...matrixConfig,
                        activeScope: 'CLASS',
                        selectedMatrixClassId: selectedMatrixClassId || availableClasses[0]?.id,
                      });
                    }}
                    style={{
                      padding: '0.35rem 0.8rem',
                      borderRadius: '6px',
                      border: 'none',
                      fontSize: '0.74rem',
                      fontWeight: 700,
                      cursor: 'pointer',
                      background: activeScope === 'CLASS' ? '#7e22ce' : 'transparent',
                      color: activeScope === 'CLASS' ? '#ffffff' : '#6b21a8',
                    }}
                  >
                    Mengikut Kelas Individu {customClassCount > 0 && `(${customClassCount})`}
                  </button>
                </div>

                {activeScope === 'CLASS' && availableClasses.length > 0 && (
                  <div style={{ display: 'inline-flex', alignItems: 'center', gap: '6px' }}>
                    <select
                      value={selectedMatrixClassId}
                      onChange={(e) => syncMatrixUpdate({ ...matrixConfig, selectedMatrixClassId: e.target.value })}
                      style={{
                        padding: '0.35rem 0.65rem',
                        borderRadius: '7px',
                        border: '1.5px solid #7e22ce',
                        fontSize: '0.76rem',
                        fontWeight: 800,
                        color: '#4c1d95',
                        backgroundColor: '#faf5ff'
                      }}
                    >
                      {availableClasses.map(c => {
                        const hasCustom = Boolean(matrixConfig.classCells?.[c.id]);
                        return (
                          <option key={c.id} value={c.id}>
                            {c.name} {hasCustom ? '★ (Tersuai)' : '(Templat Induk)'}
                          </option>
                        );
                      })}
                    </select>

                    {isSelectedClassCustomized && (
                      <button
                        type="button"
                        onClick={handleRevertClassToBaseTemplate}
                        style={{
                          background: '#fff7ed',
                          color: '#c2410c',
                          border: '1px solid #fed7aa',
                          padding: '0.32rem 0.6rem',
                          borderRadius: '6px',
                          fontSize: '0.70rem',
                          fontWeight: 700,
                          cursor: 'pointer'
                        }}
                      >
                        Ikut Templat Induk
                      </button>
                    )}
                  </div>
                )}
              </div>

              {availableClasses.length > 0 && (
                <button
                  type="button"
                  onClick={handleOpenCopyModal}
                  style={{
                    background: '#eff6ff',
                    color: '#1d4ed8',
                    border: '1px solid #bfdbfe',
                    padding: '0.4rem 0.8rem',
                    borderRadius: '8px',
                    fontSize: '0.74rem',
                    fontWeight: 700,
                    cursor: 'pointer',
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: '5px'
                  }}
                >
                  <Copy size={13} />
                  <span>Salin Susunan ke Kelas Lain</span>
                </button>
              )}
            </div>

            {/* Kawalan Asas Matriks */}
            <div style={{
              background: '#ffffff',
              border: '1px solid #cbd5e1',
              borderRadius: '12px',
              padding: '0.9rem 1rem',
              marginBottom: '1rem',
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))',
              gap: '0.85rem',
              alignItems: 'end'
            }}>
              <div>
                <label style={{ display: 'block', fontSize: '0.74rem', fontWeight: 700, color: '#334155', marginBottom: '4px' }}>
                  Jumlah Slot Sehari:
                </label>
                <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                  <input
                    type="number"
                    min={8}
                    max={20}
                    value={matrixConfig.slotsPerDay}
                    onChange={(e) => {
                      const val = Math.max(8, Math.min(20, Number(e.target.value) || 10));
                      syncMatrixUpdate({ ...matrixConfig, slotsPerDay: val });
                    }}
                    style={{ width: '75px', padding: '0.4rem 0.6rem', borderRadius: '7px', border: '1.5px solid #7e22ce', fontWeight: 800, fontSize: '0.88rem', textAlign: 'center' }}
                  />
                  <span style={{ fontSize: '0.75rem', fontWeight: 600, color: '#64748b' }}>Waktu / Hari</span>
                </div>
              </div>

              <div>
                <label style={{ display: 'block', fontSize: '0.74rem', fontWeight: 700, color: '#334155', marginBottom: '4px' }}>
                  Tempoh 1 Slot (Minit):
                </label>
                <select
                  value={matrixConfig.slotDurationMinutes}
                  onChange={(e) => syncMatrixUpdate({ ...matrixConfig, slotDurationMinutes: Number(e.target.value) })}
                  style={{ width: '100%', padding: '0.42rem 0.65rem', borderRadius: '7px', border: '1px solid #cbd5e1', fontSize: '0.78rem', fontWeight: 700, backgroundColor: '#ffffff' }}
                >
                  <option value={25}>25 Minit</option>
                  <option value={30}>30 Minit (Standard)</option>
                  <option value={35}>35 Minit</option>
                  <option value={40}>40 Minit</option>
                </select>
              </div>

              <div>
                <label style={{ display: 'block', fontSize: '0.74rem', fontWeight: 700, color: '#334155', marginBottom: '4px' }}>
                  Waktu Mula Slot 1:
                </label>
                <input
                  type="time"
                  value={matrixConfig.startTime}
                  onChange={(e) => syncMatrixUpdate({ ...matrixConfig, startTime: e.target.value })}
                  style={{ width: '100%', padding: '0.38rem 0.65rem', borderRadius: '7px', border: '1px solid #cbd5e1', fontSize: '0.78rem', fontWeight: 700, boxSizing: 'border-box' }}
                />
              </div>

              <div style={{ display: 'flex', gap: '6px', flexWrap: 'wrap' }}>
                <button
                  type="button"
                  onClick={handleLoadIntegrationTemplate}
                  style={{
                    background: '#f3e8ff',
                    color: '#6b21a8',
                    border: '1px solid #d8b4fe',
                    padding: '0.45rem 0.75rem',
                    borderRadius: '7px',
                    fontSize: '0.72rem',
                    fontWeight: 700,
                    cursor: 'pointer',
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: '4px'
                  }}
                >
                  <Wand2 size={13} />
                  <span>Templat Contoh (16 Slot + HQ)</span>
                </button>

                <button
                  type="button"
                  onClick={handleClearMatrix}
                  style={{
                    background: '#fff1f2',
                    color: '#be123c',
                    border: '1px solid #fecdd3',
                    padding: '0.45rem 0.75rem',
                    borderRadius: '7px',
                    fontSize: '0.72rem',
                    fontWeight: 700,
                    cursor: 'pointer',
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: '4px'
                  }}
                >
                  <RotateCcw size={13} />
                  <span>Reset Semua</span>
                </button>
              </div>
            </div>

            {/* Palet Alat Lukisan Slot + Butang Padam & Reset Khusus Setiap Kategori */}
            <div style={{
              background: '#f8fafc',
              border: '1px solid #cbd5e1',
              borderRadius: '12px',
              padding: '0.85rem 1rem',
              marginBottom: '1rem'
            }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '6px', marginBottom: '8px' }}>
                <span style={{ fontSize: '0.75rem', fontWeight: 800, color: '#1e293b' }}>
                  1. Pilih Alat Tetapan ({activeScope === 'CLASS' ? `Kelas: ${availableClasses.find(c => c.id === selectedMatrixClassId)?.name || ''}` : 'Semua Kelas'}):
                </span>
                <span style={{ fontSize: '0.68rem', color: '#64748b', fontWeight: 600 }}>
                  Tip: Penetapan guru untuk <strong>Masa Temu Subjek (HQ)</strong> dibuat di Langkah 4.
                </span>
              </div>

              <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.55rem', alignItems: 'center' }}>
                {/* R1 */}
                <div style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  borderRadius: '8px',
                  border: selectedBrush === 'R1' ? '2px solid #d97706' : '1px solid #fcd34d',
                  background: '#fef3c7',
                  overflow: 'hidden',
                }}>
                  <button
                    type="button"
                    onClick={() => setSelectedBrush('R1')}
                    style={{
                      padding: '0.4rem 0.7rem',
                      border: 'none',
                      background: 'transparent',
                      color: '#92400e',
                      fontSize: '0.74rem',
                      fontWeight: 800,
                      cursor: 'pointer',
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: '5px'
                    }}
                  >
                    <Coffee size={14} /> Rehat 1 (R1)
                  </button>
                  <button
                    type="button"
                    onClick={() => resetCategoryCells('R1')}
                    disabled={matrixStats.r1Count === 0}
                    style={{
                      padding: '0.4rem 0.55rem',
                      border: 'none',
                      borderLeft: '1px solid #fcd34d',
                      background: matrixStats.r1Count > 0 ? '#fde68a' : 'rgba(255,255,255,0.45)',
                      color: matrixStats.r1Count > 0 ? '#991b1b' : '#b45309',
                      opacity: matrixStats.r1Count > 0 ? 1 : 0.55,
                      fontSize: '0.68rem',
                      fontWeight: 800,
                      cursor: matrixStats.r1Count > 0 ? 'pointer' : 'not-allowed',
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: '3px'
                    }}
                  >
                    <RotateCcw size={11} /> Reset ({matrixStats.r1Count})
                  </button>
                </div>

                {/* R2 */}
                <div style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  borderRadius: '8px',
                  border: selectedBrush === 'R2' ? '2px solid #ea580c' : '1px solid #fdba74',
                  background: '#ffedd5',
                  overflow: 'hidden',
                }}>
                  <button
                    type="button"
                    onClick={() => setSelectedBrush('R2')}
                    style={{
                      padding: '0.4rem 0.7rem',
                      border: 'none',
                      background: 'transparent',
                      color: '#9a3412',
                      fontSize: '0.74rem',
                      fontWeight: 800,
                      cursor: 'pointer',
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: '5px'
                    }}
                  >
                    <Coffee size={14} /> Rehat 2 / Zohor (R2)
                  </button>
                  <button
                    type="button"
                    onClick={() => resetCategoryCells('R2')}
                    disabled={matrixStats.r2Count === 0}
                    style={{
                      padding: '0.4rem 0.55rem',
                      border: 'none',
                      borderLeft: '1px solid #fdba74',
                      background: matrixStats.r2Count > 0 ? '#fed7aa' : 'rgba(255,255,255,0.45)',
                      color: matrixStats.r2Count > 0 ? '#991b1b' : '#9a3412',
                      opacity: matrixStats.r2Count > 0 ? 1 : 0.55,
                      fontSize: '0.68rem',
                      fontWeight: 800,
                      cursor: matrixStats.r2Count > 0 ? 'pointer' : 'not-allowed',
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: '3px'
                    }}
                  >
                    <RotateCcw size={11} /> Reset ({matrixStats.r2Count})
                  </button>
                </div>

                {/* KOKURIKULUM */}
                <div style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '4px',
                  background: '#f3e8ff',
                  border: selectedBrush === 'KOKO' ? '2px solid #7e22ce' : '1px solid #d8b4fe',
                  padding: '2px 4px 2px 6px',
                  borderRadius: '8px',
                }}>
                  <button
                    type="button"
                    onClick={() => setSelectedBrush('KOKO')}
                    style={{
                      background: 'transparent',
                      border: 'none',
                      color: '#6b21a8',
                      fontSize: '0.74rem',
                      fontWeight: 800,
                      cursor: 'pointer',
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: '4px',
                      padding: '0.25rem 0.3rem'
                    }}
                  >
                    <Award size={14} /> Kokurikulum:
                  </button>
                  <input
                    type="text"
                    value={kokoCustomLabel}
                    onFocus={() => setSelectedBrush('KOKO')}
                    onChange={(e) => {
                      setSelectedBrush('KOKO');
                      setKokoCustomLabel(e.target.value);
                    }}
                    placeholder="Cth: Bakat Sukan"
                    style={{
                      width: '96px',
                      padding: '2px 6px',
                      fontSize: '0.72rem',
                      fontWeight: 700,
                      borderRadius: '5px',
                      border: '1px solid #c084fc',
                      color: '#581c87',
                      background: '#ffffff'
                    }}
                  />
                  <button
                    type="button"
                    onClick={() => resetCategoryCells('KOKO')}
                    style={{
                      padding: '0.28rem 0.5rem',
                      borderRadius: '5px',
                      border: '1px solid #d8b4fe',
                      background: matrixStats.kokoCount > 0 ? '#e9d5ff' : '#ffffff',
                      color: matrixStats.kokoCount > 0 ? '#991b1b' : '#6b21a8',
                      fontSize: '0.68rem',
                      fontWeight: 800,
                      cursor: 'pointer',
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: '3px'
                    }}
                  >
                    <RotateCcw size={11} /> Reset ({matrixStats.kokoCount})
                  </button>
                </div>

                {/* MASA TEMU SUBJEK (HQ) + AUTO-ISI 20W HQ */}
                <div style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '4px',
                  background: '#dcfce7',
                  border: selectedBrush === 'TEMU' ? '2px solid #15803d' : '1px solid #86efac',
                  padding: '2px 4px 2px 6px',
                  borderRadius: '8px',
                }}>
                  <button
                    type="button"
                    onClick={() => setSelectedBrush('TEMU')}
                    style={{
                      background: 'transparent',
                      border: 'none',
                      color: '#166534',
                      fontSize: '0.74rem',
                      fontWeight: 800,
                      cursor: 'pointer',
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: '4px',
                      padding: '0.25rem 0.3rem'
                    }}
                  >
                    <BookOpen size={14} /> Masa Temu Subjek:
                  </button>
                  <input
                    type="text"
                    value={temuCustomLabel}
                    onFocus={() => setSelectedBrush('TEMU')}
                    onChange={(e) => {
                      setSelectedBrush('TEMU');
                      setTemuCustomLabel(e.target.value);
                    }}
                    placeholder="Cth: HQ / PH"
                    style={{
                      width: '68px',
                      padding: '2px 6px',
                      fontSize: '0.72rem',
                      fontWeight: 700,
                      borderRadius: '5px',
                      border: '1px solid #4ade80',
                      color: '#14532d',
                      background: '#ffffff'
                    }}
                  />
                  <button
                    type="button"
                    onClick={handleQuickFillHQ20W}
                    title="Masukkan 20 slot HQ (Isnin–Jumaat) secara automatik"
                    style={{
                      padding: '0.28rem 0.5rem',
                      borderRadius: '5px',
                      border: '1px solid #16a34a',
                      background: '#16a34a',
                      color: '#ffffff',
                      fontSize: '0.68rem',
                      fontWeight: 800,
                      cursor: 'pointer',
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: '3px'
                    }}
                  >
                    + Isi 20W HQ
                  </button>
                  <button
                    type="button"
                    onClick={() => resetCategoryCells('TEMU')}
                    style={{
                      padding: '0.28rem 0.5rem',
                      borderRadius: '5px',
                      border: '1px solid #86efac',
                      background: matrixStats.temuCount > 0 ? '#bbf7d0' : '#ffffff',
                      color: matrixStats.temuCount > 0 ? '#991b1b' : '#166534',
                      fontSize: '0.68rem',
                      fontWeight: 800,
                      cursor: 'pointer',
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: '3px'
                    }}
                  >
                    <RotateCcw size={11} /> Reset ({matrixStats.temuCount})
                  </button>
                </div>

                {/* TAMAT AWAL */}
                <div style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  borderRadius: '8px',
                  border: selectedBrush === 'OFF' ? '2px solid #334155' : '1px solid #94a3b8',
                  background: '#e2e8f0',
                  overflow: 'hidden'
                }}>
                  <button
                    type="button"
                    onClick={() => setSelectedBrush('OFF')}
                    style={{
                      padding: '0.4rem 0.65rem',
                      border: 'none',
                      background: 'transparent',
                      color: '#1e293b',
                      fontSize: '0.74rem',
                      fontWeight: 800,
                      cursor: 'pointer',
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: '4px'
                    }}
                  >
                    <PowerOff size={13} /> Tamat Awal
                  </button>
                  {matrixStats.offCount > 0 && (
                    <button
                      type="button"
                      onClick={() => resetCategoryCells('OFF')}
                      style={{
                        padding: '0.4rem 0.5rem',
                        border: 'none',
                        borderLeft: '1px solid #94a3b8',
                        background: '#cbd5e1',
                        color: '#991b1b',
                        fontSize: '0.68rem',
                        fontWeight: 800,
                        cursor: 'pointer',
                        display: 'inline-flex',
                        alignItems: 'center',
                        gap: '2px'
                      }}
                    >
                      <RotateCcw size={11} /> ({matrixStats.offCount})
                    </button>
                  )}
                </div>

                {/* PADAM PETAK */}
                <button
                  type="button"
                  onClick={() => setSelectedBrush('PDP')}
                  style={{
                    padding: '0.4rem 0.75rem',
                    borderRadius: '8px',
                    border: selectedBrush === 'PDP' ? '2px solid #dc2626' : '1px solid #cbd5e1',
                    background: selectedBrush === 'PDP' ? '#fef2f2' : '#ffffff',
                    color: selectedBrush === 'PDP' ? '#b91c1c' : '#1e293b',
                    fontSize: '0.74rem',
                    fontWeight: 800,
                    cursor: 'pointer',
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: '4px'
                  }}
                >
                  <Eraser size={13} /> Padam Petak (PdP)
                </button>
              </div>
            </div>

            {/* Jadual Matriks Interaktif Hari × Slot */}
            <div style={{
              background: '#ffffff',
              border: '1.5px solid #cbd5e1',
              borderRadius: '12px',
              overflowX: 'auto',
              marginBottom: '0.85rem',
              userSelect: 'none'
            }}>
              <table style={{ width: '100%', minWidth: '960px', borderCollapse: 'collapse', fontSize: '0.72rem' }}>
                <thead>
                  <tr style={{ background: '#f1f5f9', borderBottom: '1.5px solid #cbd5e1' }}>
                    <th style={{ padding: '0.55rem 0.6rem', textAlign: 'left', fontWeight: 800, color: '#0f172a', width: '75px', position: 'sticky', left: 0, background: '#f1f5f9', zIndex: 2 }}>
                      Hari
                    </th>
                    {Array.from({ length: matrixConfig.slotsPerDay }).map((_, idx) => (
                      <th key={idx} style={{ padding: '0.4rem 0.25rem', textAlign: 'center', borderLeft: '1px solid #e2e8f0', minWidth: '58px' }}>
                        <div style={{ fontWeight: 800, color: '#0f172a', fontSize: '0.74rem' }}>W{idx + 1}</div>
                        <div style={{ fontSize: '0.58rem', color: '#64748b', fontWeight: 500, whiteSpace: 'nowrap' }}>
                          {formatSlotTimeRange(matrixConfig.startTime, matrixConfig.slotDurationMinutes, idx)}
                        </div>
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {dayNames.map((dayName, dIdx) => {
                    const dayNum = dIdx + 1;
                    return (
                      <tr key={dayNum} style={{ borderBottom: '1px solid #e2e8f0' }}>
                        <td style={{
                          padding: '0.55rem 0.6rem',
                          fontWeight: 800,
                          color: '#1e293b',
                          background: '#f8fafc',
                          position: 'sticky',
                          left: 0,
                          zIndex: 1,
                          borderRight: '1px solid #cbd5e1'
                        }}>
                          <div>{dayShortNames[dIdx]}</div>
                          <div style={{ fontSize: '0.62rem', color: '#64748b', fontWeight: 500 }}>{dayName}</div>
                        </td>

                        {Array.from({ length: matrixConfig.slotsPerDay }).map((_, sIdx) => {
                          const slotNum = sIdx + 1;
                          const cell = activeCells[`${dayNum}_${slotNum}`];
                          const isMarked = Boolean(cell && cell.type !== 'PDP');
                          const vStyle = getCellVisualStyle(cell);

                          return (
                            <td
                              key={slotNum}
                              onMouseDown={() => {
                                setIsPainting(true);
                                applyBrushToCell(dayNum, slotNum, true);
                              }}
                              onMouseEnter={() => {
                                if (isPainting) applyBrushToCell(dayNum, slotNum, false);
                              }}
                              style={{
                                padding: '3px',
                                borderLeft: '1px solid #e2e8f0',
                                cursor: 'pointer',
                                height: '48px',
                                verticalAlign: 'middle'
                              }}
                            >
                              <div style={{
                                position: 'relative',
                                height: '100%',
                                minHeight: '40px',
                                borderRadius: '6px',
                                backgroundColor: vStyle.bg,
                                border: `1.5px solid ${vStyle.border}`,
                                color: vStyle.color,
                                fontWeight: vStyle.fontWeight,
                                fontSize: vStyle.text.length > 6 ? '0.60rem' : '0.70rem',
                                display: 'flex',
                                alignItems: 'center',
                                justifyContent: 'center',
                                textAlign: 'center',
                                padding: '2px',
                                lineHeight: 1.15,
                              }}>
                                <span>{vStyle.text}</span>

                                {isMarked && (
                                  <button
                                    type="button"
                                    onMouseDown={(e) => {
                                      e.stopPropagation();
                                      removeSingleCell(dayNum, slotNum);
                                    }}
                                    title="Padam slot ini"
                                    style={{
                                      position: 'absolute',
                                      top: '1px',
                                      right: '1px',
                                      width: '14px',
                                      height: '14px',
                                      borderRadius: '50%',
                                      border: 'none',
                                      background: 'rgba(15, 23, 42, 0.16)',
                                      color: '#0f172a',
                                      padding: 0,
                                      display: 'flex',
                                      alignItems: 'center',
                                      justifyContent: 'center',
                                      cursor: 'pointer'
                                    }}
                                  >
                                    <X size={9} strokeWidth={3} />
                                  </button>
                                )}
                              </div>
                            </td>
                          );
                        })}
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>

            {/* Ringkasan Slot Automatik */}
            <div style={{
              background: '#eff6ff',
              border: '1px solid #bfdbfe',
              borderRadius: '10px',
              padding: '0.65rem 1rem',
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              flexWrap: 'wrap',
              gap: '0.75rem',
              fontSize: '0.75rem'
            }}>
              <div style={{ display: 'flex', gap: '12px', flexWrap: 'wrap', color: '#1e3a8a' }}>
                <span>☕ R1: <strong>{matrixStats.r1Count}W</strong></span>
                <span>🕌 R2: <strong>{matrixStats.r2Count}W</strong></span>
                <span>🏆 Kokurikulum: <strong>{matrixStats.kokoCount}W</strong></span>
                <span>📌 Masa Temu: <strong>{matrixStats.temuCount}W</strong></span>
                <span>⛔ Tamat Awal: <strong>{matrixStats.offCount}W</strong></span>
              </div>

              <div style={{
                background: '#1d4ed8',
                color: '#ffffff',
                padding: '4px 12px',
                borderRadius: '9999px',
                fontWeight: 800,
                fontSize: '0.76rem'
              }}>
                Baki Kapasiti PdP Seminggu: {matrixStats.pdpAvailable} Waktu
              </div>
            </div>
          </div>
        ) : (
          /* ========================================================================== */
          /* LALUAN B: MOD STANDARD (ALIRAN ASAL YANG LENGKAP - TANPA GANGGUAN)         */
          /* ========================================================================== */
          <>
            <div style={{ background: '#f8fafc', padding: '0.9rem', borderRadius: '12px', border: '1px solid #e2e8f0', marginBottom: '1.15rem' }}>
              <label style={{ fontSize: '0.76rem', fontWeight: 700, color: '#1e293b', marginBottom: '6px', display: 'flex', alignItems: 'center', gap: '6px' }}>
                <Sliders size={15} color="#2563eb" />
                Struktur Bilangan Waktu Persekolahan Sehari:
              </label>

              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: '0.65rem' }}>
                <div
                  onClick={() => {
                    setIsCustomSlotMode(false);
                    onChange({ totalDailySlots: 10 });
                  }}
                  style={{
                    background: data.totalDailySlots === 10 && !isCustomSlotMode ? '#eff6ff' : '#ffffff',
                    border: data.totalDailySlots === 10 && !isCustomSlotMode ? '2px solid #2563eb' : '1px solid #cbd5e1',
                    padding: '0.65rem 0.85rem',
                    borderRadius: '8px',
                    cursor: 'pointer',
                    display: 'flex',
                    alignItems: 'center',
                    gap: '8px',
                  }}
                >
                  <input
                    type="radio"
                    name="slotModeOption"
                    checked={data.totalDailySlots === 10 && !isCustomSlotMode}
                    onChange={() => {
                      setIsCustomSlotMode(false);
                      onChange({ totalDailySlots: 10 });
                    }}
                    style={{ accentColor: '#2563eb' }}
                  />
                  <div>
                    <strong style={{ fontSize: '0.78rem', color: data.totalDailySlots === 10 && !isCustomSlotMode ? '#1e40af' : '#0f172a' }}>
                      10 Waktu (Standard)
                    </strong>
                    <div style={{ fontSize: '0.66rem', color: '#64748b' }}>07:30 pg – 01:00 tgh</div>
                  </div>
                </div>

                <div
                  onClick={() => {
                    setIsCustomSlotMode(false);
                    onChange({ totalDailySlots: 13, lunchPrayerSlot: 11 });
                  }}
                  style={{
                    background: data.totalDailySlots === 13 && !isCustomSlotMode ? '#eff6ff' : '#ffffff',
                    border: data.totalDailySlots === 13 && !isCustomSlotMode ? '2px solid #2563eb' : '1px solid #cbd5e1',
                    padding: '0.65rem 0.85rem',
                    borderRadius: '8px',
                    cursor: 'pointer',
                    display: 'flex',
                    alignItems: 'center',
                    gap: '8px',
                  }}
                >
                  <input
                    type="radio"
                    name="slotModeOption"
                    checked={data.totalDailySlots === 13 && !isCustomSlotMode}
                    onChange={() => {
                      setIsCustomSlotMode(false);
                      onChange({ totalDailySlots: 13, lunchPrayerSlot: 11 });
                    }}
                    style={{ accentColor: '#2563eb' }}
                  />
                  <div>
                    <strong style={{ fontSize: '0.78rem', color: data.totalDailySlots === 13 && !isCustomSlotMode ? '#1e40af' : '#0f172a' }}>
                      13 Waktu (Integrasi/SRAI)
                    </strong>
                    <div style={{ fontSize: '0.66rem', color: '#64748b' }}>07:30 pg – 03:00 ptg</div>
                  </div>
                </div>

                <div
                  onClick={() => setIsCustomSlotMode(true)}
                  style={{
                    background: isCustomSlotMode ? '#eff6ff' : '#ffffff',
                    border: isCustomSlotMode ? '2px solid #2563eb' : '1px solid #cbd5e1',
                    padding: '0.65rem 0.85rem',
                    borderRadius: '8px',
                    cursor: 'pointer',
                    display: 'flex',
                    alignItems: 'center',
                    gap: '8px',
                  }}
                >
                  <input
                    type="radio"
                    name="slotModeOption"
                    checked={isCustomSlotMode}
                    onChange={() => setIsCustomSlotMode(true)}
                    style={{ accentColor: '#2563eb' }}
                  />
                  <div>
                    <strong style={{ fontSize: '0.78rem', color: isCustomSlotMode ? '#1e40af' : '#0f172a' }}>
                      Tetapkan Sendiri
                    </strong>
                    <div style={{ fontSize: '0.66rem', color: '#64748b' }}>Kustom pilihan admin</div>
                  </div>
                </div>
              </div>

              {isCustomSlotMode && (
                <div style={{ marginTop: '0.75rem', background: '#ffffff', padding: '0.75rem 1rem', borderRadius: '8px', border: '1px solid #cbd5e1', display: 'flex', alignItems: 'center', gap: '1rem', flexWrap: 'wrap' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                    <span style={{ fontSize: '0.76rem', fontWeight: 700, color: '#334155' }}>Jumlah Waktu Sehari:</span>
                    <input
                      type="number"
                      min={6}
                      max={20}
                      value={data.totalDailySlots || 10}
                      onChange={(e) => {
                        const val = Math.max(6, Math.min(20, Number(e.target.value)));
                        onChange({ totalDailySlots: val });
                      }}
                      style={{ width: '80px', fontWeight: 800, fontSize: '0.95rem', padding: '0.3rem 0.6rem', borderRadius: '6px', border: '1px solid #cbd5e1', textAlign: 'center' }}
                    />
                    <span style={{ fontSize: '0.75rem', color: '#64748b', fontWeight: 600 }}>Waktu Sehari</span>
                  </div>
                </div>
              )}
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))', gap: '0.85rem', marginBottom: '1.15rem' }}>
              <div style={{ background: '#f8fafc', padding: '0.85rem', borderRadius: '12px', border: '1px solid #e2e8f0' }}>
                <label style={{ display: 'block', fontSize: '0.76rem', fontWeight: 700, color: '#1e293b', marginBottom: '4px' }}>
                  <Clock size={14} style={{ display: 'inline', marginRight: '5px', verticalAlign: 'text-bottom' }} />
                  Waktu Mula Sesi Pagi:
                </label>
                <input
                  type="time"
                  value={data.morningStartTime || '07:30'}
                  onChange={(e) => onChange({ morningStartTime: e.target.value })}
                  style={{ width: '100%', padding: '0.45rem 0.75rem', borderRadius: '8px', border: '1px solid #cbd5e1', fontSize: '0.80rem', fontWeight: 700, backgroundColor: '#ffffff', boxSizing: 'border-box' }}
                  required
                />
              </div>

              <div style={{ background: '#f8fafc', padding: '0.85rem', borderRadius: '12px', border: '1px solid #e2e8f0' }}>
                <label style={{ display: 'block', fontSize: '0.76rem', fontWeight: 700, color: '#1e293b', marginBottom: '4px' }}>
                  <ShieldCheck size={14} color="#16a34a" style={{ display: 'inline', marginRight: '5px', verticalAlign: 'text-bottom' }} />
                  Maksimum Waktu Mengajar Hari {lastDayName}:
                </label>
                <select
                  value={data.fridayMaxSlots ?? 2}
                  onChange={(e) => onChange({ fridayMaxSlots: Number(e.target.value) })}
                  style={{ width: '100%', padding: '0.45rem 0.75rem', borderRadius: '8px', border: '1px solid #cbd5e1', fontSize: '0.80rem', fontWeight: 700, backgroundColor: '#ffffff', boxSizing: 'border-box' }}
                >
                  <option value={2}>Maksimum 2 Waktu (Khas Hari {lastDayName} - Disyorkan)</option>
                  <option value={3}>Maksimum 3 Waktu (Kelonggaran Sederhana)</option>
                  <option value={4}>Maksimum 4 Waktu (Standard Amalan KPM)</option>
                  <option value={5}>Maksimum 5 Waktu</option>
                  <option value={0}>Tiada Had Khas Hari {lastDayName}</option>
                </select>
              </div>
            </div>

            <div style={{
              backgroundColor: '#eff6ff',
              border: '1px solid #bfdbfe',
              borderRadius: '12px',
              padding: '0.9rem',
              marginBottom: '1.15rem'
            }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '0.5rem', marginBottom: '6px' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                  <Award size={16} color="#2563eb" />
                  <strong style={{ color: '#1e40af', fontSize: '0.82rem' }}>
                    Tetapan Waktu Kokurikulum Manual (Autonomi Admin)
                  </strong>
                </div>

                <label style={{ display: 'inline-flex', alignItems: 'center', gap: '6px', cursor: 'pointer', fontSize: '0.76rem', fontWeight: 700, color: '#1d4ed8' }}>
                  <input
                    type="checkbox"
                    checked={kokuConfig.enabled}
                    onChange={(e) => handleKokuToggle(e.target.checked)}
                    style={{ width: '16px', height: '16px', cursor: 'pointer', accentColor: '#2563eb' }}
                  />
                  <span>Aktifkan Kunci Slot Kokurikulum</span>
                </label>
              </div>

              {kokuConfig.enabled && (
                <div style={{ background: '#ffffff', padding: '0.85rem 1rem', borderRadius: '10px', border: '1px solid #dbeafe', marginTop: '0.5rem' }}>
                  <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: '0.75rem', marginBottom: '0.75rem' }}>
                    <div>
                      <label style={{ display: 'block', fontSize: '0.74rem', fontWeight: 700, color: '#334155', marginBottom: '3px' }}>
                        <Calendar size={13} style={{ display: 'inline', marginRight: '4px' }} />
                        Pilih Hari:
                      </label>
                      <select
                        value={kokuConfig.day}
                        onChange={(e) => onChange({
                          cocurricularConfig: { ...kokuConfig, day: Number(e.target.value) }
                        })}
                        style={{ width: '100%', padding: '0.35rem 0.65rem', borderRadius: '6px', border: '1px solid #cbd5e1', fontSize: '0.76rem', fontWeight: 700, backgroundColor: '#ffffff' }}
                      >
                        {dayNames.map((name, index) => (
                          <option key={index + 1} value={index + 1}>
                            {name} {index + 1 === 3 && '(Standard KPM)'}
                          </option>
                        ))}
                      </select>
                    </div>

                    <div>
                      <label style={{ display: 'block', fontSize: '0.74rem', fontWeight: 700, color: '#334155', marginBottom: '3px' }}>
                        <Clock size={13} style={{ display: 'inline', marginRight: '4px' }} />
                        Mula Pada Waktu:
                      </label>
                      <select
                        value={kokuConfig.startSlot}
                        onChange={(e) => onChange({
                          cocurricularConfig: { ...kokuConfig, startSlot: Number(e.target.value) }
                        })}
                        style={{ width: '100%', padding: '0.35rem 0.65rem', borderRadius: '6px', border: '1px solid #cbd5e1', fontSize: '0.76rem', fontWeight: 700, backgroundColor: '#ffffff' }}
                      >
                        <optgroup label="Sesi Pagi">
                          <option value={1}>Waktu 1 (07:30 - 08:00)</option>
                          <option value={2}>Waktu 2 (08:00 - 08:30)</option>
                          <option value={3}>Waktu 3 (08:30 - 09:00)</option>
                          <option value={4}>Waktu 4 (09:00 - 09:30)</option>
                        </optgroup>
                        <optgroup label="Sesi Tengah Hari / Petang">
                          <option value={7}>Waktu 7 (10:30 - 11:00)</option>
                          <option value={8}>Waktu 8 (11:00 - 11:30) [Disyorkan]</option>
                          <option value={9}>Waktu 9 (11:30 - 12:00)</option>
                          <option value={10}>Waktu 10 (12:00 - 12:30)</option>
                          <option value={11}>Waktu 11 (01:30 - 02:00)</option>
                          <option value={12}>Waktu 12 (02:00 - 02:30)</option>
                        </optgroup>
                      </select>
                    </div>

                    <div>
                      <label style={{ display: 'block', fontSize: '0.74rem', fontWeight: 700, color: '#334155', marginBottom: '3px' }}>
                        Tempoh Masa:
                      </label>
                      <select
                        value={kokuConfig.slotCount}
                        onChange={(e) => onChange({
                          cocurricularConfig: { ...kokuConfig, slotCount: Number(e.target.value) }
                        })}
                        style={{ width: '100%', padding: '0.35rem 0.65rem', borderRadius: '6px', border: '1px solid #cbd5e1', fontSize: '0.76rem', fontWeight: 700, backgroundColor: '#ffffff' }}
                      >
                        <option value={2}>2 Waktu (60 Minit / 1 Jam)</option>
                        <option value={3}>3 Waktu (90 Minit / 1.5 Jam)</option>
                        <option value={4}>4 Waktu (120 Minit / 2 Jam)</option>
                      </select>
                    </div>
                  </div>
                </div>
              )}
            </div>

            <div style={{ background: '#f8fafc', padding: '0.9rem', borderRadius: '12px', border: '1px solid #e2e8f0', marginBottom: '1.15rem' }}>
              <label style={{ fontSize: '0.76rem', fontWeight: 700, color: '#1e293b', marginBottom: '6px', display: 'flex', alignItems: 'center', gap: '6px' }}>
                <Coffee size={15} color="#2563eb" />
                Polisi Rehat Kantin Murid:
              </label>

              <div style={{ display: 'flex', gap: '1rem', marginBottom: '0.75rem', flexWrap: 'wrap' }}>
                <label style={{ display: 'inline-flex', alignItems: 'center', gap: '6px', cursor: 'pointer', fontSize: '0.76rem', fontWeight: 600 }}>
                  <input
                    type="radio"
                    name="recessMode"
                    checked={data.recessMode === 'STAGGERED'}
                    onChange={() => onChange({ recessMode: 'STAGGERED' })}
                    style={{ accentColor: '#2563eb' }}
                  />
                  <span>Rehat Bertingkat (Staggered - Disyorkan KPM)</span>
                </label>

                <label style={{ display: 'inline-flex', alignItems: 'center', gap: '6px', cursor: 'pointer', fontSize: '0.76rem', fontWeight: 600 }}>
                  <input
                    type="radio"
                    name="recessMode"
                    checked={data.recessMode === 'SINGLE'}
                    onChange={() => onChange({ recessMode: 'SINGLE' })}
                    style={{ accentColor: '#2563eb' }}
                  />
                  <span>Rehat Seragam</span>
                </label>
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))', gap: '0.75rem' }}>
                <div style={{ background: '#ffffff', padding: '0.75rem', borderRadius: '8px', border: '1px solid #cbd5e1' }}>
                  <strong style={{ fontSize: '0.76rem', color: '#0f172a', display: 'block', marginBottom: '6px' }}>
                    🥪 Kumpulan Rehat 1 (Rehat Awal - Slot W5)
                  </strong>
                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.5rem', marginBottom: '6px' }}>
                    <div>
                      <label style={{ fontSize: '0.68rem', color: '#64748b', display: 'block', marginBottom: '2px' }}>Masa Mula:</label>
                      <input
                        type="time"
                        value={data.recessGroup1?.startTime || '09:30'}
                        onChange={(e) => onChange({ recessGroup1: { ...data.recessGroup1, startTime: e.target.value } })}
                        style={{ width: '100%', padding: '0.3rem 0.5rem', borderRadius: '6px', border: '1px solid #cbd5e1', fontSize: '0.74rem', boxSizing: 'border-box' }}
                        required
                      />
                    </div>
                    <div>
                      <label style={{ fontSize: '0.68rem', color: '#64748b', display: 'block', marginBottom: '2px' }}>Masa Tamat:</label>
                      <input
                        type="time"
                        value={data.recessGroup1?.endTime || '10:00'}
                        onChange={(e) => onChange({ recessGroup1: { ...data.recessGroup1, endTime: e.target.value } })}
                        style={{ width: '100%', padding: '0.3rem 0.5rem', borderRadius: '6px', border: '1px solid #cbd5e1', fontSize: '0.74rem', boxSizing: 'border-box' }}
                        required
                      />
                    </div>
                  </div>

                  {data.recessMode === 'STAGGERED' && (
                    <div style={{ borderTop: '1px solid #f1f5f9', paddingTop: '6px' }}>
                      <label style={{ fontSize: '0.68rem', color: '#475569', fontWeight: 700, display: 'block', marginBottom: '4px' }}>Tahap Terlibat:</label>
                      <div style={{ display: 'flex', gap: '10px', flexWrap: 'wrap' }}>
                        <label style={{ display: 'inline-flex', alignItems: 'center', gap: '4px', fontSize: '0.72rem', cursor: 'pointer' }}>
                          <input
                            type="checkbox"
                            checked={data.recessGroup1?.targetStages?.includes(stage1Key)}
                            onChange={() => handleStageToggle('recessGroup1', stage1Key)}
                            style={{ accentColor: '#2563eb' }}
                          />
                          <span>{stage1Label}</span>
                        </label>
                        <label style={{ display: 'inline-flex', alignItems: 'center', gap: '4px', fontSize: '0.72rem', cursor: 'pointer' }}>
                          <input
                            type="checkbox"
                            checked={data.recessGroup1?.targetStages?.includes(stage2Key)}
                            onChange={() => handleStageToggle('recessGroup1', stage2Key)}
                            style={{ accentColor: '#2563eb' }}
                          />
                          <span>{stage2Label}</span>
                        </label>
                      </div>
                    </div>
                  )}
                </div>

                {data.recessMode === 'STAGGERED' && (
                  <div style={{ background: '#ffffff', padding: '0.75rem', borderRadius: '8px', border: '1px solid #cbd5e1' }}>
                    <strong style={{ fontSize: '0.76rem', color: '#0f172a', display: 'block', marginBottom: '6px' }}>
                      🥪 Kumpulan Rehat 2 (Rehat Lewat - Slot W6)
                    </strong>
                    <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.5rem', marginBottom: '6px' }}>
                      <div>
                        <label style={{ fontSize: '0.68rem', color: '#64748b', display: 'block', marginBottom: '2px' }}>Masa Mula:</label>
                        <input
                          type="time"
                          value={data.recessGroup2?.startTime || '10:00'}
                          onChange={(e) => onChange({ recessGroup2: { ...data.recessGroup2, startTime: e.target.value } })}
                          style={{ width: '100%', padding: '0.3rem 0.5rem', borderRadius: '6px', border: '1px solid #cbd5e1', fontSize: '0.74rem', boxSizing: 'border-box' }}
                          required
                        />
                      </div>
                      <div>
                        <label style={{ fontSize: '0.68rem', color: '#64748b', display: 'block', marginBottom: '2px' }}>Masa Tamat:</label>
                        <input
                          type="time"
                          value={data.recessGroup2?.endTime || '10:30'}
                          onChange={(e) => onChange({ recessGroup2: { ...data.recessGroup2, endTime: e.target.value } })}
                          style={{ width: '100%', padding: '0.3rem 0.5rem', borderRadius: '6px', border: '1px solid #cbd5e1', fontSize: '0.74rem', boxSizing: 'border-box' }}
                          required
                        />
                      </div>
                    </div>

                    <div style={{ borderTop: '1px solid #f1f5f9', paddingTop: '6px' }}>
                      <label style={{ fontSize: '0.68rem', color: '#475569', fontWeight: 700, display: 'block', marginBottom: '4px' }}>Tahap Terlibat:</label>
                      <div style={{ display: 'flex', gap: '10px', flexWrap: 'wrap' }}>
                        <label style={{ display: 'inline-flex', alignItems: 'center', gap: '4px', fontSize: '0.72rem', cursor: 'pointer' }}>
                          <input
                            type="checkbox"
                            checked={data.recessGroup2?.targetStages?.includes(stage1Key)}
                            onChange={() => handleStageToggle('recessGroup2', stage1Key)}
                            style={{ accentColor: '#2563eb' }}
                          />
                          <span>{stage1Label}</span>
                        </label>
                        <label style={{ display: 'inline-flex', alignItems: 'center', gap: '4px', fontSize: '0.72rem', cursor: 'pointer' }}>
                          <input
                            type="checkbox"
                            checked={data.recessGroup2?.targetStages?.includes(stage2Key)}
                            onChange={() => handleStageToggle('recessGroup2', stage2Key)}
                            style={{ accentColor: '#2563eb' }}
                          />
                          <span>{stage2Label}</span>
                        </label>
                      </div>
                    </div>
                  </div>
                )}
              </div>
            </div>
          </>
        )}

        {/* POLISI KELETIHAN GURU */}
        <div style={{
          backgroundColor: '#f0fdf4',
          border: '1px solid #bbf7d0',
          borderRadius: '12px',
          padding: '0.9rem',
          marginBottom: '1.25rem'
        }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '6px', marginBottom: '6px' }}>
            <UserCheck size={16} color="#16a34a" />
            <strong style={{ color: '#166534', fontSize: '0.82rem' }}>
              Polisi Keletihan Guru: Had Mengajar Berturut-turut
            </strong>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(190px, 1fr))', gap: '0.6rem' }}>
            {[
              { val: 2, title: '2 Waktu (60m)', sub: '– Ketat' },
              { val: 3, title: '3 Waktu (90m)', sub: '– Seimbang' },
              { val: 4, title: '4 Waktu (120m)', sub: '– Fleksibel' },
              { val: 0, title: 'Tiada Had', sub: '' },
            ].map(opt => (
              <div
                key={opt.val}
                onClick={() => onChange({ maxConsecutiveSlots: opt.val })}
                style={{
                  backgroundColor: currentConsecutive === opt.val ? '#dcfce7' : '#ffffff',
                  border: currentConsecutive === opt.val ? '2px solid #16a34a' : '1px solid #bbf7d0',
                  padding: '0.55rem 0.8rem',
                  borderRadius: '8px',
                  cursor: 'pointer',
                  display: 'flex',
                  alignItems: 'center',
                  gap: '8px',
                }}
              >
                <input
                  type="radio"
                  name="maxConsecutiveSlots"
                  checked={currentConsecutive === opt.val}
                  onChange={() => onChange({ maxConsecutiveSlots: opt.val })}
                  style={{ accentColor: '#16a34a' }}
                />
                <div>
                  <strong style={{ fontSize: '0.78rem', color: currentConsecutive === opt.val ? '#166534' : '#1e293b' }}>
                    {opt.title}
                  </strong>
                  {opt.sub && <span style={{ fontSize: '0.68rem', color: '#16a34a', fontWeight: 700, marginLeft: '4px' }}>{opt.sub}</span>}
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* FOOTER TINDAKAN */}
        <div style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          borderTop: '1px solid #f1f5f9',
          paddingTop: '1rem',
          flexWrap: 'wrap',
          gap: '0.5rem'
        }}>
          <button
            type="button"
            onClick={onBack}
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
            type="submit"
            style={{
              backgroundColor: isFreeMatrixMode ? '#7e22ce' : '#2563eb',
              color: '#ffffff',
              border: 'none',
              padding: '0.55rem 1.4rem',
              borderRadius: '8px',
              fontSize: '0.82rem',
              fontWeight: 700,
              cursor: 'pointer',
              display: 'inline-flex',
              alignItems: 'center',
              gap: '8px',
              boxShadow: isFreeMatrixMode ? '0 2px 6px rgba(126,34,206,0.3)' : '0 2px 6px rgba(37,99,235,0.3)',
            }}
          >
            <span>Seterusnya: Pangkalan Guru & Fasiliti</span>
            <ArrowRight size={16} />
          </button>
        </div>
      </form>

      {/* MODAL SALIN SUSUNAN MATRIKS KE KELAS LAIN */}
      {isCopyMatrixModalOpen && (
        <div style={{ position: 'fixed', inset: 0, background: 'rgba(15,23,42,0.5)', backdropFilter: 'blur(3px)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 200 }}>
          <div style={{ background: '#ffffff', padding: '1.5rem', borderRadius: '16px', maxWidth: '500px', width: '100%', boxShadow: '0 25px 50px -12px rgba(0,0,0,0.25)' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.75rem', borderBottom: '1px solid #f1f5f9', paddingBottom: '0.5rem' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                <Copy size={18} color="#7e22ce" />
                <h3 style={{ fontSize: '0.98rem', fontWeight: 800, margin: 0, color: '#0f172a' }}>
                  Salin Susunan Matriks ke Kelas Lain
                </h3>
              </div>
              <button type="button" onClick={() => setIsCopyMatrixModalOpen(false)} style={{ background: 'none', border: 'none', cursor: 'pointer' }}>
                <X size={16} color="#64748b" />
              </button>
            </div>

            <p style={{ fontSize: '0.76rem', color: '#64748b', marginBottom: '0.85rem', lineHeight: 1.4 }}>
              Pilih kelas yang akan menerima salinan susunan Rehat, Kokurikulum dan Masa Temu daripada{' '}
              <strong>
                {activeScope === 'CLASS'
                  ? (availableClasses.find(c => c.id === selectedMatrixClassId)?.name || 'Kelas Semasa')
                  : 'Templat Induk (Semua Kelas)'}
              </strong>:
            </p>

            <div style={{ display: 'flex', gap: '6px', marginBottom: '0.75rem', flexWrap: 'wrap' }}>
              <button
                type="button"
                onClick={() => setCopyTargetClassIds(availableClasses.map(c => c.id))}
                style={{ fontSize: '0.70rem', fontWeight: 700, padding: '3px 8px', borderRadius: '5px', border: '1px solid #cbd5e1', background: '#f8fafc', cursor: 'pointer' }}
              >
                Pilih Semua ({availableClasses.length})
              </button>
              <button
                type="button"
                onClick={() => setCopyTargetClassIds([])}
                style={{ fontSize: '0.70rem', fontWeight: 700, padding: '3px 8px', borderRadius: '5px', border: '1px solid #cbd5e1', background: '#f8fafc', cursor: 'pointer' }}
              >
                Nyahpilih Semua
              </button>
            </div>

            <div style={{ maxHeight: '230px', overflowY: 'auto', display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.45rem', marginBottom: '1rem' }}>
              {availableClasses.map(c => {
                const isChecked = copyTargetClassIds.includes(c.id);
                return (
                  <div
                    key={c.id}
                    onClick={() => {
                      setCopyTargetClassIds(prev =>
                        prev.includes(c.id) ? prev.filter(id => id !== c.id) : [...prev, c.id]
                      );
                    }}
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      gap: '6px',
                      padding: '0.45rem 0.65rem',
                      borderRadius: '7px',
                      border: isChecked ? '1.5px solid #7e22ce' : '1px solid #e2e8f0',
                      background: isChecked ? '#faf5ff' : '#ffffff',
                      cursor: 'pointer',
                      fontSize: '0.76rem',
                      fontWeight: isChecked ? 700 : 500,
                      color: isChecked ? '#581c87' : '#334155'
                    }}
                  >
                    {isChecked ? <CheckSquare size={14} color="#7e22ce" /> : <Square size={14} color="#cbd5e1" />}
                    <span>{c.name}</span>
                  </div>
                );
              })}
            </div>

            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.5rem', borderTop: '1px solid #f1f5f9', paddingTop: '0.75rem' }}>
              <button
                type="button"
                onClick={() => setIsCopyMatrixModalOpen(false)}
                style={{ padding: '0.4rem 0.9rem', borderRadius: '6px', border: '1px solid #cbd5e1', background: '#ffffff', color: '#475569', fontSize: '0.76rem', fontWeight: 700, cursor: 'pointer' }}
              >
                Batal
              </button>
              <button
                type="button"
                onClick={handleApplyCopyMatrix}
                style={{ padding: '0.4rem 1.1rem', borderRadius: '6px', border: 'none', background: '#7e22ce', color: '#ffffff', fontSize: '0.76rem', fontWeight: 700, cursor: 'pointer' }}
              >
                Salin ke {copyTargetClassIds.length} Kelas
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}