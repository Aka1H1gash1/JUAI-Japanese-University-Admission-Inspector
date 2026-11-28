import type { ApplicationTask, ProfessorContact } from './application-planning';
import type { ExamHistoryRecord } from './exam-history';
import type { MajorAdmissionFields } from './major-admissions';
import type { LabTimeline, TimelineEntry } from './timeline';

import { ref } from 'vue';

import { defineStore } from 'pinia';

import { planningError } from '../../../../../local-server/planning-fields.mjs';
import {
  contactTimelinePrefix,
  normalizedContact,
} from './application-planning';
import {
  normalizeExamRecord,
  prepareExamBatch,
  validExamHistory,
} from './exam-history';
import { geographyError } from './japan-geography';
import { jsonOptions, localApi, LocalApiError } from './local-api';
import { admissionRangeError, validAdmissionFields } from './major-admissions';
import { emptyTimeline, timelineError } from './timeline';
import {
  normalizeUniversityCategory,
  UNIVERSITY_BUDGET_FIELDS,
  universityFees,
  validYenAmount,
} from './university-fees';

export type EntityKind =
  | 'lab'
  | 'major'
  | 'professor'
  | 'school'
  | 'university';

export function professorInitials(name: string) {
  const value = name.trim();
  if (!value) return '师';
  if (/^[A-Za-z]/.test(value))
    return value
      .split(/\s+/)
      .slice(0, 2)
      .map((part) => part[0])
      .join('')
      .toUpperCase();
  return [...value][0];
}

export interface University {
  catalogId?: string;
  schoolCode?: string;
  id: string;
  name: string;
  japaneseName: string;
  location: string;
  category: string;
  region: string;
  prefecture?: string;
  qsRank: string;
  qsYear: string;
  japanRank?: string;
  japanRankYear?: string;
  japanRankSource?: string;
  admissionFee: string;
  annualTuition: string;
  feeNotes: string;
  monthlyRent: string;
  monthlyLivingExpenses: string;
  dormitoryStatus: string;
  dormitoryNotes: string;
  dormitoryWebsite: string;
  logoId: string;
  website: string;
  notes: string;
}

export interface GraduateSchool {
  id: string;
  universityId: string;
  name: string;
  japaneseName: string;
  research: string;
  website: string;
  notes: string;
}

export interface Major extends MajorAdmissionFields {
  id: string;
  schoolId: string;
  name: string;
  japaneseName: string;
  research: string;
  website: string;
  notes: string;
  examHistory: ExamHistoryRecord[];
  examHistoryVersion?: number; // 新增：考试历史版本号
  analysisHistory?: AnalysisRecord[]; // 新增：分析历史记录
}

// 新增：分析历史记录类型
export interface AnalysisRecord {
  id: string;
  documentId: string;
  documentTitle: string;
  analyzedAt: string;
  adopter: string;
  adoptedAt: string;
  fields: {
    applicationStart?: { value: string; pages: number[] };
    applicationEnd?: { value: string; pages: number[] };
    applicationMaterials?: { value: string; pages: number[] };
    languageRequirements?: { value: string; pages: number[] };
    examRecords?: Array<{
      recordId: string;
      year: string;
      pages: number[];
    }>;
  };
}

export interface ResearchLab {
  description?: string;
  location?: string;
  foreignStudentStatus?: '' | 'no' | 'unknown' | 'yes';
  foreignStudentSource?: string;
  foreignStudentNotes?: string;
  timeline?: LabTimeline;
  languageRequirements?: string;
  mainProfessorId?: string;
  tasks?: ApplicationTask[];
  tasksVersion?: number; // 新增：材料待办版本号
  id: string;
  majorId: string;
  name: string;
  japaneseName: string;
  research: string;
  website: string;
  notes: string;
  examNotes: string;
  applicationNotes: string;
  wantApply: boolean;
}

export interface Professor {
  contact?: ProfessorContact;
  contactHistory?: ProfessorContact[];
  labId?: string;
  id: string;
  majorId: string;
  name: string;
  japaneseName: string;
  title: string;
  research: string;
  laboratory: string;
  email: string;
  personalWebsite: string;
  laboratoryWebsite: string;
  notes: string;
  favorite: boolean;
}

export type EditorFields = Record<string, string>;

export interface QuickCreateLabInput {
  universityId?: string;
  catalogUniversity?: {
    address?: string;
    category: string;
    id: string;
    japaneseName: string;
    name: string;
    prefecture: string;
    region: string;
    schoolCode: string;
    website: string;
  };
  universityName?: string;
  universityCategory?: string;
  schoolId?: string;
  schoolName?: string;
  majorId?: string;
  majorName?: string;
  labName: string;
  research?: string;
  website?: string;
  professorName?: string;
  professorTitle?: string;
  professorEmail?: string;
  wantApply?: boolean;
}

interface ExplorerData {
  version: 2;
  labs?: ResearchLab[];
  universities: University[];
  schools: GraduateSchool[];
  majors: Major[];
  professors: Professor[];
}

interface LegacyProfessor extends Omit<
  Professor,
  'laboratoryWebsite' | 'majorId' | 'personalWebsite'
> {
  schoolId: string;
  website: string;
}

interface LegacyExplorerData {
  version: 1;
  universities: University[];
  schools: GraduateSchool[];
  professors: LegacyProfessor[];
}

// Keep the storage key stable so users retain their existing prototype records.
const STORAGE_KEY = 'japangrad-university-explorer-v1';
const LEGACY_BACKUP_KEY = `${STORAGE_KEY}-before-v2`;

export const titleOptions = ['助教', '讲师', '副教授', '教授'].map((title) => ({
  label: title,
  value: title,
}));

function hasStrings(value: unknown, fields: string[]): value is EditorFields {
  return (
    typeof value === 'object' &&
    value !== null &&
    fields.every((field) => typeof (value as EditorFields)[field] === 'string')
  );
}

function hasBaseData(
  value: unknown,
): value is ExplorerData | LegacyExplorerData {
  if (typeof value !== 'object' || value === null) return false;
  const data = value as ExplorerData | LegacyExplorerData;
  return (
    (data.version === 1 || data.version === 2) &&
    Array.isArray(data.universities) &&
    Array.isArray(data.schools) &&
    Array.isArray(data.professors) &&
    data.universities.every((item) =>
      hasStrings(item, [
        'id',
        'name',
        'japaneseName',
        'location',
        'category',
        'website',
        'notes',
      ]),
    ) &&
    data.universities.every(
      (item) =>
        UNIVERSITY_BUDGET_FIELDS.every((field) => {
          const value = item[field];
          return (
            value === undefined ||
            (typeof value === 'string' && validYenAmount(value))
          );
        }) &&
        (
          [
            'prefecture',
            'feeNotes',
            'dormitoryStatus',
            'dormitoryNotes',
            'dormitoryWebsite',
            'logoId',
          ] as const
        ).every(
          (field) =>
            item[field] === undefined || typeof item[field] === 'string',
        ),
    ) &&
    data.schools.every((item) =>
      hasStrings(item, [
        'id',
        'universityId',
        'name',
        'japaneseName',
        'research',
        'website',
        'notes',
      ]),
    ) &&
    data.schools.every((item) =>
      data.universities.some(
        (university) => university.id === item.universityId,
      ),
    )
  );
}

function uniqueIds(records: { id: string }[]) {
  const ids = records.map((item) => item.id);
  return ids.every(Boolean) && new Set(ids).size === ids.length;
}

function isLegacyData(value: unknown): value is LegacyExplorerData {
  return (
    hasBaseData(value) &&
    value.version === 1 &&
    value.professors.every(
      (item) =>
        hasStrings(item, [
          'id',
          'schoolId',
          'name',
          'japaneseName',
          'title',
          'research',
          'laboratory',
          'email',
          'website',
          'notes',
        ]) && typeof item.favorite === 'boolean',
    ) &&
    value.professors.every((item) =>
      value.schools.some((school) => school.id === item.schoolId),
    ) &&
    uniqueIds([...value.universities, ...value.schools, ...value.professors])
  );
}

function isExplorerData(value: unknown): value is ExplorerData {
  if (
    !hasBaseData(value) ||
    value.version !== 2 ||
    !Array.isArray(value.majors)
  )
    return false;
  return (
    (value.labs === undefined ||
      (Array.isArray(value.labs) &&
        value.labs.every(
          (lab) =>
            hasStrings(lab, [
              'id',
              'majorId',
              'name',
              'japaneseName',
              'research',
              'website',
              'notes',
              'examNotes',
              'applicationNotes',
            ]) &&
            typeof lab.wantApply === 'boolean' &&
            value.majors.some((major) => major.id === lab.majorId),
        ))) &&
    !planningError(value) &&
    (value.labs ?? []).every(
      (lab: ResearchLab) => !timelineError(lab.timeline),
    ) &&
    value.majors.every(
      (item) =>
        hasStrings(item, [
          'id',
          'schoolId',
          'name',
          'japaneseName',
          'research',
          'website',
          'notes',
        ]) &&
        (item.examHistory === undefined ||
          validExamHistory(item.examHistory)) &&
        validAdmissionFields(item),
    ) &&
    value.professors.every(
      (item) =>
        hasStrings(item, [
          'id',
          'majorId',
          'name',
          'japaneseName',
          'title',
          'research',
          'laboratory',
          'email',
          'personalWebsite',
          'laboratoryWebsite',
          'notes',
        ]) && typeof item.favorite === 'boolean',
    ) &&
    uniqueIds([
      ...value.universities,
      ...value.schools,
      ...value.majors,
      ...value.professors,
      ...(value.labs ?? []),
    ]) &&
    value.majors.every((major) =>
      value.schools.some((item) => item.id === major.schoolId),
    ) &&
    value.professors.every(
      (professor) =>
        value.majors.some((item) => item.id === professor.majorId) &&
        (value.labs === undefined ||
          value.labs.some(
            (item) =>
              item.id === professor.labId && item.majorId === professor.majorId,
          )),
    )
  );
}

function migrateLegacyData(value: LegacyExplorerData): ExplorerData {
  const majors: Major[] = [];
  const majorBySchool = new Map<string, Major>();
  const professors: Professor[] = value.professors.map((professor) => {
    let major = majorBySchool.get(professor.schoolId);
    if (!major) {
      major = {
        id: crypto.randomUUID(),
        schoolId: professor.schoolId,
        name: '未分类专攻',
        japaneseName: '',
        research: '',
        website: '',
        notes: '由旧版老师资料自动归类，可编辑为实际专攻。',
        examHistory: [],
        applicationStart: '',
        applicationEnd: '',
        applicationMaterials: '',
      };
      majorBySchool.set(professor.schoolId, major);
      majors.push(major);
    }
    const { schoolId: _schoolId, website, ...retained } = professor;
    return {
      ...retained,
      majorId: major.id,
      personalWebsite: website,
      laboratoryWebsite: '',
    };
  });
  return {
    version: 2,
    universities: value.universities,
    schools: value.schools,
    majors,
    professors,
  };
}

export function websiteUrl(value: string): string | undefined {
  if (!value.trim()) return undefined;
  try {
    const url = new URL(
      /^https?:\/\//i.test(value) ? value : `https://${value}`,
    );
    if (
      !['http:', 'https:'].includes(url.protocol) ||
      !url.hostname.includes('.')
    )
      return undefined;
    return url.href;
  } catch {
    return undefined;
  }
}

export const useExplorerStore = defineStore('japangrad-explorer', () => {
  const universities = ref<University[]>([]);
  const schools = ref<GraduateSchool[]>([]);
  const majors = ref<Major[]>([]);
  const professors = ref<Professor[]>([]);
  const labs = ref<ResearchLab[]>([]);
  const storageError = ref('');
  const loaded = ref(false);
  const loading = ref(false);
  const saving = ref(false);
  const workspacePath = ref('');
  const migrationNotice = ref('');
  let revision = 0;
  let labRevisions: Record<string, number> = {};
  let pending: Promise<unknown> = Promise.resolve();
  let loadPromise: Promise<void> | undefined;

  interface WorkspaceSnapshot {
    initialized: boolean;
    revision: number;
    data: ExplorerData;
    workspace: string;
    entityRevisions?: { labs: Record<string, number> };
  }
  function snapshot(): ExplorerData {
    return JSON.parse(
      JSON.stringify({
        version: 2,
        universities: universities.value,
        schools: schools.value,
        majors: majors.value,
        professors: professors.value,
        labs: labs.value,
      }),
    );
  }
  function apply(data: ExplorerData) {
    universities.value = data.universities.map((item) => ({
      ...item,
      region: item.region ?? '',
      qsRank: item.qsRank ?? '',
      qsYear: item.qsYear ?? '',
      japanRank: item.japanRank ?? '',
      japanRankYear: item.japanRankYear ?? '',
      japanRankSource: item.japanRankSource ?? '',
      category: normalizeUniversityCategory(item.category),
      ...universityFees(item),
      feeNotes: item.feeNotes ?? '',
      monthlyRent: item.monthlyRent ?? '',
      monthlyLivingExpenses: item.monthlyLivingExpenses ?? '',
      dormitoryStatus: item.dormitoryStatus || 'unknown',
      dormitoryNotes: item.dormitoryNotes ?? '',
      dormitoryWebsite: item.dormitoryWebsite ?? '',
      logoId: item.logoId ?? '',
    }));
    schools.value = data.schools;
    majors.value = data.majors.map((item) => ({
      ...item,
      examHistory: (item.examHistory ?? []).map((item) =>
        normalizeExamRecord(item),
      ),
      applicationStart: item.applicationStart ?? '',
      applicationEnd: item.applicationEnd ?? '',
      applicationMaterials: item.applicationMaterials ?? '',
      languageRequirements: item.languageRequirements ?? '',
    }));
    professors.value = data.professors.map((item) => ({
      ...item,
      contact: normalizedContact(item.contact),
      contactHistory: (item.contactHistory ?? []).map((item) =>
        normalizedContact(item),
      ),
    }));
    labs.value = (data.labs ?? []).map((item) => ({
      ...item,
      mainProfessorId: item.mainProfessorId ?? '',
      languageRequirements: item.languageRequirements ?? '',
      tasks: item.tasks ?? [],
      timeline: item.timeline ?? emptyTimeline(),
    }));
  }
  function load() {
    if (loadPromise) return loadPromise;
    loadPromise = (async () => {
      loading.value = true;
      storageError.value = '';
      try {
        let result = await localApi<WorkspaceSnapshot>('/workspace');
        if (!isExplorerData(result.data))
          throw new Error('工作区数据格式不合法，原始文件已保留。');
        if (!result.initialized && !(window as any).__JUAI_SERVER__) {
          const raw = localStorage.getItem(STORAGE_KEY);
          if (raw) {
            let old: unknown;
            try {
              old = JSON.parse(raw);
            } catch {
              throw new Error('旧浏览器数据无法读取，原有资料已保留。');
            }
            let data: ExplorerData | undefined;
            if (isExplorerData(old)) data = old;
            else if (isLegacyData(old)) data = migrateLegacyData(old);
            if (!data)
              throw new Error('旧浏览器数据格式不合法，原有资料已保留。');
            // Backup before migrating; never overwrite the original browser records.
            if (!localStorage.getItem(LEGACY_BACKUP_KEY))
              localStorage.setItem(LEGACY_BACKUP_KEY, raw);
            result = await localApi<WorkspaceSnapshot>(
              '/workspace',
              jsonOptions('PUT', { data, revision: result.revision }),
            );
            migrationNotice.value =
              '原浏览器资料已复制到本地工作区，原始浏览器资料仍保留。';
          }
        }
        apply(result.data);
        revision = result.revision;
        labRevisions = result.entityRevisions?.labs ?? {};
        workspacePath.value = (window as any).__JUAI_SERVER__
          ? '个人资料空间'
          : result.workspace;
        loaded.value = true;
      } catch (error) {
        storageError.value =
          error instanceof Error ? error.message : '本地工作区读取失败。';
        loadPromise = undefined;
      } finally {
        loading.value = false;
      }
    })();
    return loadPromise;
  }
  function mutate<T>(
    work: () => T,
    labPatch?: { id: string; fields: ('tasks' | 'timeline' | 'wantApply')[] },
  ): Promise<T> {
    const attempt = async (retriesLeft: number): Promise<T> => {
      if (!loaded.value)
        throw new Error('本地工作区尚未加载，请先连接本地服务。');
      const before = snapshot();
      try {
        const value = work();
        const changed = snapshot();
        const rowRevision = labPatch ? labRevisions[labPatch.id] : undefined;
        const lab = labPatch
          ? changed.labs?.find((item) => item.id === labPatch.id)
          : undefined;
        const usePatch = rowRevision !== undefined && labPatch && lab;
        const result = await localApi<WorkspaceSnapshot>(
          usePatch ? `/workspace/labs/${labPatch.id}` : '/workspace',
          usePatch
            ? jsonOptions('PATCH', {
                revision: rowRevision,
                patch: Object.fromEntries(
                  labPatch.fields.map((key) => [key, lab[key]]),
                ),
              })
            : jsonOptions('PUT', { data: changed, revision }),
        );
        apply(result.data);
        revision = result.revision;
        labRevisions = result.entityRevisions?.labs ?? {};
        storageError.value = '';
        return value;
      } catch (error) {
        apply(before);
        if (
          error instanceof LocalApiError &&
          error.status === 409 &&
          retriesLeft > 0
        ) {
          const latest = await localApi<WorkspaceSnapshot>('/workspace');
          if (!isExplorerData(latest.data))
            throw new Error('工作区数据格式错误。', { cause: error });
          apply(latest.data);
          revision = latest.revision;
          labRevisions = latest.entityRevisions?.labs ?? {};
          return attempt(retriesLeft - 1);
        }
        throw error;
      }
    };
    const task = pending.then(async () => {
      saving.value = true;
      try {
        return await attempt(1);
      } catch (error) {
        storageError.value =
          error instanceof Error ? error.message : '本地保存失败。';
        throw error;
      } finally {
        saving.value = false;
      }
    });
    pending = task.catch(() => {});
    return task;
  }

  function schoolsFor(universityId: string) {
    return schools.value.filter((item) => item.universityId === universityId);
  }
  function majorsFor(schoolId: string) {
    return majors.value.filter((item) => item.schoolId === schoolId);
  }
  function professorsFor(majorId: string) {
    return professors.value.filter((item) => item.majorId === majorId);
  }
  function labsFor(majorId: string) {
    return labs.value.filter((item) => item.majorId === majorId);
  }
  function professorsForLab(labId: string) {
    return professors.value.filter((item) => item.labId === labId);
  }
  function universityLabs(universityId: string) {
    const majorIds = new Set(
      universityMajors(universityId).map((item) => item.id),
    );
    return labs.value.filter((item) => majorIds.has(item.majorId));
  }
  function schoolLabs(schoolId: string) {
    const majorIds = new Set(majorsFor(schoolId).map((item) => item.id));
    return labs.value.filter((item) => majorIds.has(item.majorId));
  }
  function toggleWantApply(id: string) {
    return mutate(
      () => {
        const lab = labs.value.find((item) => item.id === id);
        if (!lab) throw new Error('研究室已不存在。');
        lab.wantApply = !lab.wantApply;
      },
      { id, fields: ['wantApply'] },
    );
  }
  function addJourneyLabs(ids: string[]) {
    return mutate(() => {
      const chosen = [...new Set(ids)].map((id) => {
        const lab = labs.value.find((item) => item.id === id);
        if (!lab) throw new Error('所选研究室已不存在，请重新选择。');
        return lab;
      });
      let count = 0;
      for (const lab of chosen) {
        if (lab.wantApply) continue;
        lab.wantApply = true;
        count++;
      }
      return count;
    });
  }
  function schoolProfessors(schoolId: string) {
    const majorIds = new Set(majorsFor(schoolId).map((item) => item.id));
    return professors.value.filter((item) => majorIds.has(item.majorId));
  }
  function universityMajors(universityId: string) {
    const schoolIds = new Set(schoolsFor(universityId).map((item) => item.id));
    return majors.value.filter((item) => schoolIds.has(item.schoolId));
  }
  function universityProfessors(universityId: string) {
    const majorIds = new Set(
      universityMajors(universityId).map((item) => item.id),
    );
    return professors.value.filter((item) => majorIds.has(item.majorId));
  }

  function saveEntity(
    kind: EntityKind,
    fields: EditorFields,
    parentId = '',
    id = '',
  ) {
    return mutate(() => {
      const entityId = id || crypto.randomUUID();
      const get = (key: string) => (fields[key] ?? '').trim();
      const common = {
        id: entityId,
        name: get('name'),
        japaneseName: get('japaneseName'),
        notes: get('notes'),
      };
      const website = get('website') ? (websiteUrl(get('website')) ?? '') : '';
      if (kind === 'university') {
        const locationError = geographyError(get('region'), get('prefecture'));
        if (locationError) throw new Error(locationError);
        const category = normalizeUniversityCategory(get('category'));
        const fees = universityFees({
          category,
          admissionFee: fields.admissionFee?.trim(),
          annualTuition: fields.annualTuition?.trim(),
        });
        if (
          !Object.values(fees).every((item) => validYenAmount(item)) ||
          !['monthlyRent', 'monthlyLivingExpenses'].every((field) =>
            validYenAmount(get(field)),
          )
        )
          throw new Error('费用请填写 0-999,999,999 之间的整数日元，或留空。');
        const previous = universities.value.find((item) => item.id === id);
        const value: University = {
          ...common,
          catalogId:
            fields.catalogId === undefined
              ? previous?.catalogId
              : get('catalogId'),
          schoolCode:
            fields.schoolCode === undefined
              ? previous?.schoolCode
              : get('schoolCode'),
          website,
          location: get('location'),
          category,
          region: get('region'),
          prefecture: get('prefecture'),
          qsRank: get('qsRank'),
          qsYear: get('qsYear'),
          japanRank: get('japanRank'),
          japanRankYear: get('japanRankYear'),
          japanRankSource: get('japanRankSource'),
          ...fees,
          feeNotes: get('feeNotes'),
          monthlyRent: get('monthlyRent'),
          monthlyLivingExpenses: get('monthlyLivingExpenses'),
          dormitoryStatus: get('dormitoryStatus') || 'unknown',
          dormitoryNotes: get('dormitoryNotes'),
          dormitoryWebsite: get('dormitoryWebsite')
            ? (websiteUrl(get('dormitoryWebsite')) ?? '')
            : '',
          logoId: get('logoId'),
        };
        const index = universities.value.findIndex((item) => item.id === id);
        if (index === -1) universities.value.push(value);
        else universities.value[index] = value;
      } else if (kind === 'school') {
        const value: GraduateSchool = {
          ...common,
          website,
          universityId: parentId,
          research: get('research'),
        };
        const index = schools.value.findIndex((item) => item.id === id);
        if (index === -1) schools.value.push(value);
        else schools.value[index] = value;
      } else if (kind === 'major') {
        const previous = majors.value.find((item) => item.id === id);
        const value: Major = {
          ...common,
          website,
          schoolId: parentId,
          research: get('research'),
          examHistory: previous?.examHistory ?? [],
          applicationStart: previous?.applicationStart ?? '',
          applicationEnd: previous?.applicationEnd ?? '',
          applicationMaterials: previous?.applicationMaterials ?? '',
          languageRequirements: previous?.languageRequirements ?? '',
        };
        const index = majors.value.findIndex((item) => item.id === id);
        if (index === -1) majors.value.push(value);
        else majors.value[index] = value;
      } else if (kind === 'lab') {
        if (!majors.value.some((item) => item.id === parentId))
          throw new Error('所属专攻不存在。');
        const previous = labs.value.find((item) => item.id === id);
        const value: ResearchLab = {
          ...common,
          website,
          majorId: parentId,
          description:
            fields.description === undefined
              ? previous?.description
              : get('description'),
          location:
            fields.location === undefined
              ? previous?.location
              : get('location'),
          research: get('research'),
          examNotes: get('examNotes'),
          applicationNotes: get('applicationNotes'),
          languageRequirements:
            fields.languageRequirements === undefined
              ? (previous?.languageRequirements ?? '')
              : get('languageRequirements'),
          foreignStudentStatus: (fields.foreignStudentStatus === undefined
            ? (previous?.foreignStudentStatus ?? 'unknown')
            : get(
                'foreignStudentStatus',
              )) as ResearchLab['foreignStudentStatus'],
          foreignStudentSource:
            fields.foreignStudentSource === undefined
              ? (previous?.foreignStudentSource ?? '')
              : get('foreignStudentSource'),
          foreignStudentNotes:
            fields.foreignStudentNotes === undefined
              ? (previous?.foreignStudentNotes ?? '')
              : get('foreignStudentNotes'),
          wantApply: previous?.wantApply ?? false,
          mainProfessorId: previous?.mainProfessorId ?? '',
          tasksVersion: previous?.tasksVersion,
          tasks: previous?.tasks ?? [],
          timeline: previous?.timeline ?? emptyTimeline(),
        };
        const index = labs.value.findIndex((item) => item.id === id);
        if (index === -1) labs.value.push(value);
        else labs.value[index] = value;
        for (const professor of professorsForLab(value.id))
          professor.laboratory = value.name;
      } else {
        const parent = labs.value.find((item) => item.id === parentId);
        const lab = labs.value.find(
          (item) => item.id === (get('labId') || parentId),
        );
        if (!lab || !parent || lab.majorId !== parent.majorId)
          throw new Error('请选择当前专攻下的研究室。');
        const previous = professors.value.find((item) => item.id === id);
        const value: Professor = {
          ...common,
          majorId: lab.majorId,
          labId: lab.id,
          title: get('title'),
          research: get('research'),
          laboratory: lab.name,
          email: get('email'),
          personalWebsite: get('personalWebsite')
            ? (websiteUrl(get('personalWebsite')) ?? '')
            : '',
          laboratoryWebsite: previous?.laboratoryWebsite ?? '',
          favorite: previous?.favorite ?? false,
          contactHistory: previous?.contactHistory ?? [],
          contact: normalizedContact(previous?.contact),
        };
        const index = professors.value.findIndex((item) => item.id === id);
        if (index === -1) professors.value.push(value);
        else professors.value[index] = value;
        for (const room of labs.value)
          if (room.mainProfessorId === value.id && room.id !== value.labId)
            room.mainProfessorId = '';
      }
      return entityId;
    });
  }

  function removeEntity(kind: EntityKind, id: string) {
    return mutate(() => {
      if (kind === 'professor') {
        professors.value = professors.value.filter((item) => item.id !== id);
        for (const lab of labs.value)
          if (lab.mainProfessorId === id) lab.mainProfessorId = '';
      } else if (kind === 'lab') {
        professors.value = professors.value.filter((item) => item.labId !== id);
        labs.value = labs.value.filter((item) => item.id !== id);
      } else if (kind === 'major') {
        labs.value = labs.value.filter((item) => item.majorId !== id);
        professors.value = professors.value.filter(
          (item) => item.majorId !== id,
        );
        majors.value = majors.value.filter((item) => item.id !== id);
      } else {
        const schoolIds = new Set(
          kind === 'university' ? schoolsFor(id).map((item) => item.id) : [id],
        );
        const majorIds = new Set(
          majors.value
            .filter((item) => schoolIds.has(item.schoolId))
            .map((item) => item.id),
        );
        professors.value = professors.value.filter(
          (item) => !majorIds.has(item.majorId),
        );
        labs.value = labs.value.filter((item) => !majorIds.has(item.majorId));
        majors.value = majors.value.filter((item) => !majorIds.has(item.id));
        schools.value = schools.value.filter((item) => !schoolIds.has(item.id));
        if (kind === 'university')
          universities.value = universities.value.filter(
            (item) => item.id !== id,
          );
      }
    });
  }
  function toggleFavorite(id: string) {
    return mutate(() => {
      const professor = professors.value.find((item) => item.id === id);
      if (professor) professor.favorite = !professor.favorite;
    }).catch(() => {});
  }
  function saveProfessorContact(
    professorId: string,
    contact: ProfessorContact,
    labId = '',
  ) {
    return mutate(() => {
      const person = professors.value.find((item) => item.id === professorId);
      if (!person) throw new Error('老师已不存在。');
      const lab = labId
        ? labs.value.find((item) => item.id === labId)
        : undefined;
      if (labId && (!lab || person.labId !== lab.id))
        throw new Error('请选择该研究室的老师。');
      const next = normalizedContact(contact);
      const error = planningError({
        professors: [{ ...person, contact: next }],
      });
      if (error) throw new Error(error);
      person.contact = next;
      if (lab) lab.mainProfessorId = person.id;
    });
  }
  function setTimelineAutoSync(labId: string, enabled: boolean) {
    return mutate(
      () => {
        const lab = labs.value.find((item) => item.id === labId);
        if (!lab) throw new Error('研究室已不存在。');
        lab.timeline = {
          ...(lab.timeline || emptyTimeline()),
          autoSyncExams: enabled,
        };
      },
      { id: labId, fields: ['timeline'] },
    );
  }
  function saveTimelineEvent(labId: string, entry: TimelineEntry) {
    return mutate(() => {
      const lab = labs.value.find((item) => item.id === labId);
      if (!lab) throw new Error('研究室已不存在。');
      const current = lab.timeline ?? emptyTimeline();
      const value = {
        ...entry,
        id: entry.id || crypto.randomUUID(),
        title: entry.title.trim(),
        notes: entry.notes.trim(),
      };
      if (value.linkContact) {
        const person = professors.value.find(
          (p) =>
            p.labId === labId &&
            value.replaces.startsWith(
              `${contactTimelinePrefix(p.id, p.contact?.experienceId || '')}-`,
            ),
        );
        if (!person) throw new Error('关联老师或经历已变化，请重新打开日程。');
        const contact = normalizedContact(person.contact);
        const prefix = contactTimelinePrefix(person.id, contact.experienceId);
        const suffix = value.replaces.slice(prefix.length + 1);
        if (suffix === 'planned' && value.kind === 'contact') {
          contact.plannedDate = value.start;
          if (value.complete) {
            contact.firstSentDate = value.start;
            if (
              ['first_sent', 'not_contacted', 'replied'].includes(
                contact.status,
              )
            )
              contact.status = 'first_sent';
            value.replaces = `${prefix}-sent`;
          }
        } else if (
          suffix === 'sent' &&
          ['contact', 'sent'].includes(value.kind) &&
          value.complete
        ) {
          contact.firstSentDate = value.start;
          if (contact.status === 'not_contacted') contact.status = 'first_sent';
        } else if (suffix === 'followup' && value.kind === 'followup')
          contact.followUpDate = value.start;
        else if (suffix === 'interview' && value.kind === 'teacher_interview') {
          if (value.complete) {
            contact.actualInterviewDate = value.start;
            contact.actualInterviewAt = value.at;
            if (!['closed', 'consent'].includes(contact.status))
              contact.status = 'interview_completed';
          } else {
            contact.interviewDate = value.start;
            contact.interviewAt = value.at;
            if (
              ['first_sent', 'not_contacted', 'replied'].includes(
                contact.status,
              )
            )
              contact.status = 'interview_scheduled';
            contact.actualInterviewDate = '';
            contact.actualInterviewAt = '';
            if (contact.status === 'interview_completed')
              contact.status = 'interview_scheduled';
          }
        } else if (
          suffix === 'consent' &&
          value.kind === 'consent' &&
          value.complete
        ) {
          contact.consentDate = value.start;
          if (contact.status !== 'closed') contact.status = 'consent';
        } else
          throw new Error(
            '此节点不能联动老师记录，请取消联动后保存为个人日程。',
          );
        person.contact = contact;
      }
      const timeline = {
        ...current,
        events: [
          ...current.events.filter(
            (item) =>
              item.id !== value.id &&
              (!value.replaces || item.replaces !== value.replaces),
          ),
          value,
        ],
        hiddenSources: current.hiddenSources.filter(
          (source) => source !== value.replaces,
        ),
      };
      const error = timelineError(timeline);
      if (error) throw new Error(error);
      lab.timeline = timeline;
    });
  }
  function removeTimelineEvent(labId: string, entryId = '', source = '') {
    return mutate(() => {
      const lab = labs.value.find((item) => item.id === labId);
      if (!lab) throw new Error('研究室已不存在。');
      const current = lab.timeline ?? emptyTimeline();
      const previous = current.events.find((item) => item.id === entryId);
      const hiddenSource = previous?.replaces || source;
      const next = {
        ...current,
        events: current.events.filter((item) => item.id !== entryId),
        hiddenSources: [
          ...new Set([
            ...current.hiddenSources,
            ...(hiddenSource ? [hiddenSource] : []),
          ]),
        ],
      };
      const error = timelineError(next);
      if (error) throw new Error(error);
      lab.timeline = next;
    });
  }
  function restoreTimelineSources(labId: string) {
    return mutate(() => {
      const lab = labs.value.find((item) => item.id === labId);
      if (!lab) throw new Error('研究室已不存在。');
      lab.timeline = {
        ...(lab.timeline ?? emptyTimeline()),
        hiddenSources: [],
      };
    });
  }
  function updateContactExperience(
    professorId: string,
    experienceId: string,
    patch: Partial<ProfessorContact>,
    base: ProfessorContact,
    labId = '',
  ) {
    return externalMutation<{ experience: ProfessorContact }>(
      `/professors/${professorId}/experiences/${experienceId}`,
      'PATCH',
      {
        patch,
        labId,
        version: base.version,
        base: Object.fromEntries(
          Object.keys(patch).map((key) => [
            key,
            base[key as keyof ProfessorContact],
          ]),
        ),
      },
    );
  }
  function createContactExperience(
    professorId: string,
    title: string,
    labId = '',
  ) {
    const person = professors.value.find((p) => p.id === professorId);
    if (!person?.contact?.experienceId)
      return Promise.reject(new Error('请先读取老师的考学记录。'));
    return externalMutation<{ experience: ProfessorContact }>(
      `/professors/${professorId}/experiences`,
      'POST',
      {
        title,
        labId,
        expectedExperienceId: person.contact.experienceId,
        version: person.contact.version,
      },
    );
  }
  function externalMutation<T>(
    route: string,
    method: string,
    input: unknown,
  ): Promise<T> {
    const task = pending.then(async () => {
      saving.value = true;
      try {
        const result = await localApi<T>(route, jsonOptions(method, input));
        const latest = await localApi<WorkspaceSnapshot>('/workspace');
        if (!isExplorerData(latest.data))
          throw new Error('工作区数据格式错误。');
        apply(latest.data);
        revision = latest.revision;
        labRevisions = latest.entityRevisions?.labs ?? {};
        return result;
      } finally {
        saving.value = false;
      }
    });
    pending = task.then(
      () => {},
      () => {},
    );
    return task;
  }
  async function refresh() {
    await pending;
    const result = await localApi<
      WorkspaceSnapshot | { unchanged: true; revision: number }
    >(`/workspace?since=${revision}`);
    await pending;
    if ('unchanged' in result || result.revision <= revision) return;
    if (!isExplorerData(result.data)) throw new Error('工作区数据格式错误。');
    apply(result.data);
    revision = result.revision;
    labRevisions = result.entityRevisions?.labs ?? {};
  }
  function saveLabTasks(labId: string, tasks: ApplicationTask[]) {
    return mutate(() => {
      const lab = labs.value.find((item) => item.id === labId);
      if (!lab) throw new Error('研究室已不存在。');
      const next = tasks.map((item) => ({
        ...item,
        title: item.title.trim(),
        notes: item.notes.trim(),
      }));
      const error = planningError({
        labs: [{ ...lab, tasks: next }],
        professors: professors.value,
      });
      if (error) throw new Error(error);
      lab.tasks = next;
    });
  }
  function saveLabTask(labId: string, task: ApplicationTask) {
    return mutate(
      () => {
        const lab = labs.value.find((item) => item.id === labId);
        if (!lab) throw new Error('研究室已不存在。');
        if (task.kind === 'todo' && !task.dueDate)
          throw new Error('请为待办选择日期。');
        const tasks = [...(lab.tasks ?? [])];
        const index = tasks.findIndex((item) => item.id === task.id);
        const value = {
          ...task,
          id: task.id || crypto.randomUUID(),
          title: task.title.trim(),
          notes: task.notes.trim(),
        };
        if (index === -1) tasks.push(value);
        else tasks[index] = value;
        const error = planningError({
          labs: [{ ...lab, tasks }],
          professors: professors.value,
        });
        if (error) throw new Error(error);
        lab.tasks = tasks;
      },
      { id: labId, fields: ['tasks'] },
    );
  }
  function removeLabTask(labId: string, id: string) {
    return mutate(
      () => {
        const lab = labs.value.find((item) => item.id === labId);
        if (!lab) throw new Error('研究室已不存在。');
        lab.tasks = (lab.tasks ?? []).filter((item) => item.id !== id);
      },
      { id: labId, fields: ['tasks'] },
    );
  }
  function saveExamRecord(
    majorId: string,
    fields: Omit<ExamHistoryRecord, 'id'>,
    id = '',
  ) {
    return mutate(() => {
      const major = majors.value.find((item) => item.id === majorId);
      if (!major) throw new Error('所属专攻已不存在，请返回上一级。');
      const record = { ...fields, id: id || crypto.randomUUID() };
      if (!validExamHistory([record]))
        throw new Error('请填写有效年度，并检查考试记录内容。');
      const index = major.examHistory.findIndex((item) => item.id === id);
      if (id && index === -1)
        throw new Error('该考试记录已不存在，请刷新后重试。');
      if (index === -1) major.examHistory.push(record);
      else major.examHistory[index] = record;
      return record.id;
    });
  }
  function removeExamRecord(majorId: string, id: string) {
    return mutate(() => {
      const major = majors.value.find((item) => item.id === majorId);
      if (!major) throw new Error('所属专攻已不存在。');
      major.examHistory = major.examHistory.filter((item) => item.id !== id);
    });
  }
  function saveMajorAdmission(majorId: string, fields: MajorAdmissionFields) {
    return mutate(() => {
      const major = majors.value.find((item) => item.id === majorId);
      if (!major) throw new Error('所属专攻已不存在。');
      const input = {
        applicationStart: fields.applicationStart.trim(),
        applicationEnd: fields.applicationEnd.trim(),
        applicationMaterials: fields.applicationMaterials.trim(),
        languageRequirements:
          fields.languageRequirements?.trim() ??
          major.languageRequirements ??
          '',
      };
      const error = admissionRangeError(input);
      if (error) throw new Error(error);
      Object.assign(major, input);
    });
  }
  function saveExamRecords(majorId: string, drafts: ExamHistoryRecord[]) {
    return mutate(() => {
      const major = majors.value.find((item) => item.id === majorId);
      if (!major) throw new Error('所属专攻已不存在。');
      const records = prepareExamBatch(drafts, major.examHistory).map(
        (record) => ({ ...record, id: crypto.randomUUID() }),
      );
      major.examHistory.push(...records);
      return records.length;
    });
  }
  function quickCreateLabTarget(input: QuickCreateLabInput) {
    return mutate(() => {
      let universityId = input.universityId || '';
      if (!universityId) {
        const cat = input.catalogUniversity;
        const name = (cat?.name || input.universityName || '').trim();
        if (!name) throw new Error('请填写大学名称。');
        const existing = universities.value.find(
          (u) =>
            (cat?.id && u.catalogId === cat.id) ||
            u.name === name ||
            (cat?.japaneseName && u.japaneseName === cat.japaneseName),
        );
        if (existing) {
          universityId = existing.id;
        } else {
          universityId = crypto.randomUUID();
          const category = normalizeUniversityCategory(
            cat?.category || input.universityCategory || '国立',
          );
          const fees = universityFees({ category });
          universities.value.push({
            id: universityId,
            catalogId: cat?.id || '',
            schoolCode: cat?.schoolCode || '',
            name,
            japaneseName: cat?.japaneseName || '',
            location: cat?.address || '',
            category,
            region: cat?.region || '',
            prefecture: cat?.prefecture || '',
            qsRank: '',
            qsYear: '',
            japanRank: '',
            japanRankYear: '',
            japanRankSource: '',
            ...fees,
            feeNotes: '',
            monthlyRent: '',
            monthlyLivingExpenses: '',
            dormitoryStatus: 'unknown',
            dormitoryNotes: '',
            dormitoryWebsite: '',
            logoId: '',
            website: cat?.website ? (websiteUrl(cat.website) ?? '') : '',
            notes: '',
          });
        }
      } else if (!universities.value.some((u) => u.id === universityId)) {
        throw new Error('所选大学已不存在，请重新选择。');
      }

      let schoolId = input.schoolId || '';
      if (!schoolId) {
        const sName = (input.schoolName || '').trim();
        if (!sName) throw new Error('请填写研究科名称。');
        const existingSchool = schools.value.find(
          (s) => s.universityId === universityId && s.name === sName,
        );
        if (existingSchool) {
          schoolId = existingSchool.id;
        } else {
          schoolId = crypto.randomUUID();
          schools.value.push({
            id: schoolId,
            universityId,
            name: sName,
            japaneseName: '',
            research: '',
            website: '',
            notes: '',
          });
        }
      } else if (!schools.value.some((s) => s.id === schoolId)) {
        throw new Error('所选研究科已不存在，请重新选择。');
      }

      let majorId = input.majorId || '';
      if (!majorId) {
        const mName = (input.majorName || '').trim();
        if (!mName) throw new Error('请填写专攻名称。');
        const existingMajor = majors.value.find(
          (m) => m.schoolId === schoolId && m.name === mName,
        );
        if (existingMajor) {
          majorId = existingMajor.id;
        } else {
          majorId = crypto.randomUUID();
          majors.value.push({
            id: majorId,
            schoolId,
            name: mName,
            japaneseName: '',
            research: '',
            website: '',
            notes: '',
            examHistory: [],
            applicationStart: '',
            applicationEnd: '',
            applicationMaterials: '',
            languageRequirements: '',
          });
        }
      } else if (!majors.value.some((m) => m.id === majorId)) {
        throw new Error('所选专攻已不存在，请重新选择。');
      }

      const lName = input.labName.trim();
      if (!lName) throw new Error('请填写研究室名称。');
      const labWebsite = (input.website || '').trim()
        ? (websiteUrl((input.website || '').trim()) ?? '')
        : '';
      const labId = crypto.randomUUID();
      let professorId = '';

      const pName = (input.professorName || '').trim();
      if (pName) {
        professorId = crypto.randomUUID();
        professors.value.push({
          id: professorId,
          majorId,
          labId,
          name: pName,
          japaneseName: '',
          title: (input.professorTitle || '教授').trim(),
          research: (input.research || '').trim(),
          laboratory: lName,
          email: (input.professorEmail || '').trim(),
          personalWebsite: '',
          laboratoryWebsite: labWebsite,
          notes: '',
          favorite: Boolean(input.wantApply),
          contactHistory: [],
          contact: normalizedContact(),
        });
      }

      labs.value.push({
        id: labId,
        majorId,
        name: lName,
        japaneseName: '',
        research: (input.research || '').trim(),
        website: labWebsite,
        notes: '',
        examNotes: '',
        applicationNotes: '',
        languageRequirements: '',
        foreignStudentStatus: 'unknown',
        foreignStudentSource: '',
        foreignStudentNotes: '',
        wantApply: input.wantApply ?? true,
        mainProfessorId: professorId,
        tasks: [],
        timeline: emptyTimeline(),
      });

      return { universityId, schoolId, majorId, labId, professorId };
    });
  }

  return {
    universities,
    labs,
    labsFor,
    professorsForLab,
    universityLabs,
    schoolLabs,
    toggleWantApply,
    addJourneyLabs,
    quickCreateLabTarget,
    saveProfessorContact,
    updateContactExperience,
    createContactExperience,
    saveTimelineEvent,
    setTimelineAutoSync,
    removeTimelineEvent,
    restoreTimelineSources,
    refresh,
    saveLabTasks,
    saveLabTask,
    removeLabTask,
    schools,
    majors,
    professors,
    storageError,
    loaded,
    loading,
    saving,
    workspacePath,
    migrationNotice,
    load,
    schoolsFor,
    majorsFor,
    professorsFor,
    schoolProfessors,
    universityMajors,
    universityProfessors,
    saveEntity,
    removeEntity,
    toggleFavorite,
    saveExamRecord,
    saveMajorAdmission,
    saveExamRecords,
    removeExamRecord,
  };
});
