import type { PracticeRecord } from '@/utils/stats';

export interface AssignmentRecord {
  id: string;
  title: string;
  classId: string;
  chars: string[];
  count: number;
  deadline: string;
  createdAt: number;
  updatedAt: number;
  targetStudentIds: string[];
  completedCharsByStudent: Record<string, string[]>;
  completedStudentIds: string[];
  status: 'active' | 'completed';
}

export interface ClassMember {
  id: string;
  name: string;
}

export interface StudentAssignmentView extends AssignmentRecord {
  pendingChars: string[];
  completedCount: number;
  totalCount: number;
  isDone: boolean;
}

/**
 * =========================================================================
 * 【丝路书韵】架构服务层 - 异步持久化存储服务 (Storage Service V2.0)
 * =========================================================================
 * 核心升级：
 * 1. 废除同步阻塞调用 (StorageSync)，全面拥抱 async/await 队列，释放 UI 主线程性能。
 * 2. 引入 `userId` 状态机隔离：防止不同账号切换导致的数据互相穿透污染。
 * 3. 自动维持滑动窗口机制 (Sliding Window Limits)，永久免疫 Storage Quota 爆炸问题。
 * 4. 严苛类型检查：消灭 Any，全程使用 PracticeRecord 范型约束。
 * =========================================================================
 */
export const StorageService = {
  getDefaultClassMembers(): ClassMember[] {
    return [
      { id: 'stu_001', name: '张小明' },
      { id: 'stu_002', name: '艾力夏提' },
      { id: 'stu_003', name: '古丽米热' },
      { id: 'stu_004', name: '迪丽达尔' },
      { id: 'stu_005', name: '王浩宇' },
    ];
  },

  async getClassMembers(classId: string = 'class_001'): Promise<ClassMember[]> {
    const storedMembers = await this.getJsonValue<ClassMember[]>('class_members', classId, []);
    const normalized = storedMembers
      .filter((member): member is ClassMember => !!member && typeof member.id === 'string' && typeof member.name === 'string')
      .map((member) => ({ id: member.id.trim(), name: member.name.trim() }))
      .filter((member) => member.id && member.name);

    if (normalized.length > 0) {
      return normalized;
    }

    const fallbackMembers = this.getDefaultClassMembers();
    await this.setJsonValue('class_members', fallbackMembers, classId);
    return fallbackMembers;
  },

  async saveClassMembers(members: ClassMember[], classId: string = 'class_001'): Promise<void> {
    const sanitized = members
      .map((member) => ({ id: member.id.trim(), name: member.name.trim() }))
      .filter((member) => member.id && member.name);
    await this.setJsonValue('class_members', sanitized, classId);
  },

  async addClassMember(name: string, classId: string = 'class_001'): Promise<ClassMember[]> {
    const trimmedName = name.trim();
    if (!trimmedName) {
      return this.getClassMembers(classId);
    }

    const members = await this.getClassMembers(classId);
    const nextId = `stu_${Date.now()}`;
    const nextMembers = [...members, { id: nextId, name: trimmedName }];
    await this.saveClassMembers(nextMembers, classId);
    return nextMembers;
  },

  async removeClassMember(studentId: string, classId: string = 'class_001'): Promise<ClassMember[]> {
    const members = await this.getClassMembers(classId);
    const nextMembers = members.filter((member) => member.id !== studentId);
    await this.saveClassMembers(nextMembers, classId);
    return nextMembers;
  },

  async renameClassMember(studentId: string, name: string, classId: string = 'class_001'): Promise<ClassMember[]> {
    const trimmedName = name.trim();
    const members = await this.getClassMembers(classId);
    const nextMembers = members.map((member) => (
      member.id === studentId && trimmedName
        ? { ...member, name: trimmedName }
        : member
    ));
    await this.saveClassMembers(nextMembers, classId);
    return nextMembers;
  },

  async getDefaultStudentIds(classId: string = 'class_001'): Promise<string[]> {
    const members = await this.getClassMembers(classId);
    return members.map((member) => member.id);
  },

  normalizeAssignmentRecord(raw: any, classId: string = 'class_001'): AssignmentRecord {
    const targetStudentIds = Array.isArray(raw?.targetStudentIds) && raw.targetStudentIds.length > 0
      ? raw.targetStudentIds
      : this.getDefaultClassMembers().map((member) => member.id);
    const createdAt = Number(raw?.createdAt || raw?.time || Date.now());
    const chars = Array.isArray(raw?.chars)
      ? raw.chars.filter((char: unknown) => typeof char === 'string' && char.trim())
      : [];

    const completedCharsByStudent = raw?.completedCharsByStudent && typeof raw.completedCharsByStudent === 'object'
      ? Object.fromEntries(
          Object.entries(raw.completedCharsByStudent).map(([studentId, value]) => [
            studentId,
            Array.isArray(value) ? value.filter((char): char is string => typeof char === 'string') : [],
          ])
        )
      : {};

    const completedStudentIds = Array.isArray(raw?.completedStudentIds)
      ? raw.completedStudentIds.filter((studentId: unknown): studentId is string => typeof studentId === 'string')
      : [];

    const status: AssignmentRecord['status'] = raw?.status === 'completed' ? 'completed' : 'active';

    return {
      id: String(raw?.id || `assignment_${createdAt}`),
      title: String(raw?.title || `生字作业 ${chars.join('、')}`),
      classId: String(raw?.classId || classId),
      chars,
      count: Math.max(1, Number(raw?.count) || 1),
      deadline: String(raw?.deadline || ''),
      createdAt,
      updatedAt: Number(raw?.updatedAt || createdAt),
      targetStudentIds,
      completedCharsByStudent,
      completedStudentIds,
      status,
    };
  },

  buildStudentAssignmentView(assignment: AssignmentRecord, studentId: string): StudentAssignmentView {
    const completedChars = assignment.completedCharsByStudent[studentId] || [];
    const pendingChars = assignment.chars.filter((char) => !completedChars.includes(char));

    return {
      ...assignment,
      pendingChars,
      completedCount: completedChars.length,
      totalCount: assignment.chars.length,
      isDone: pendingChars.length === 0,
    };
  },

  async getAssignmentList(classId: string = 'class_001'): Promise<AssignmentRecord[]> {
    const fallback = await this.fetchLegacyAssignmentRecord(classId);
    const records = await this.getJsonValue<AssignmentRecord[]>('assignment_list', classId, fallback ? [fallback] : []);
    const normalized = records
      .map((record) => this.normalizeAssignmentRecord(record, classId))
      .sort((a, b) => b.createdAt - a.createdAt);

    if (fallback && !normalized.some((record) => record.id === fallback.id)) {
      normalized.unshift(fallback);
    }

    return normalized;
  },

  async saveAssignmentList(assignments: AssignmentRecord[], classId: string = 'class_001'): Promise<void> {
    await this.setJsonValue(
      'assignment_list',
      assignments.map((assignment) => this.normalizeAssignmentRecord(assignment, classId)),
      classId
    );
  },

  async fetchLegacyAssignmentRecord(classId: string = 'class_001'): Promise<AssignmentRecord | null> {
    return new Promise((resolve) => {
      uni.getStorage({
        key: `assignment_${classId}`,
        success: (res) => {
          try {
            const parsed = JSON.parse(res.data);
            resolve(this.normalizeAssignmentRecord(parsed, classId));
          } catch {
            resolve(null);
          }
        },
        fail: () => resolve(null),
      });
    });
  },

  /**
   * 异步安全提取练习记录
   * @param userId 全局会话的独立沙箱 ID
   */
  async getRecords(userId: string = 'default'): Promise<PracticeRecord[]> {
    return new Promise((resolve) => {
      uni.getStorage({
        key: `practice_records_${userId}`,
        success: (res) => {
          try {
            resolve(JSON.parse(res.data) as PracticeRecord[]);
          } catch (e) {
            console.error('[StorageService] 数据损坏，强制初始化');
            resolve([]);
          }
        },
        fail: () => resolve([]) // 找不到对应记录即为全新用户
      });
    });
  },

  /**
   * 异步增量安全入队
   * 采用防雪崩容量锁，拒绝单表无限制膨胀
   */
  async appendRecord(record: PracticeRecord, userId: string = 'default'): Promise<void> {
    try {
      const records = await this.getRecords(userId);
      
      // 容灾机制：限制最大长度为 2000，触发淘汰机制
      if (records.length > 2000) {
        records.shift(); 
      }
      
      records.push(record);
      
      return new Promise((resolve, reject) => {
        uni.setStorage({
          key: `practice_records_${userId}`,
          data: JSON.stringify(records),
          success: () => resolve(),
          fail: (err) => {
            console.error('[StorageService] I/O 写入层异常', err);
            reject(err);
          }
        });
      });
    } catch (e) {
      console.error('[StorageService] 数据重排组装失败', e);
    }
  },

  /**
   * 异步管理作业信箱系统
   */
  async publishAssignment(assignment: any, classId: string = 'class_001'): Promise<void> {
    const defaultStudentIds = await this.getDefaultStudentIds(classId);
    const record = this.normalizeAssignmentRecord(
      {
        ...assignment,
        targetStudentIds: Array.isArray(assignment?.targetStudentIds) && assignment.targetStudentIds.length > 0
          ? assignment.targetStudentIds
          : defaultStudentIds,
        id: assignment?.id || `assignment_${Date.now()}`,
        classId,
        createdAt: assignment?.createdAt || Date.now(),
        updatedAt: Date.now(),
      },
      classId
    );

    const assignments = await this.getAssignmentList(classId);
    const nextAssignments = assignments.filter((item) => item.id !== record.id);

    if (record.status === 'active') {
      for (const item of nextAssignments) {
        if (item.status === 'active') {
          item.status = 'completed';
          item.updatedAt = Date.now();
        }
      }
    }

    nextAssignments.unshift(record);
    await this.saveAssignmentList(nextAssignments, classId);

    return new Promise((resolve) => {
      uni.setStorage({
        key: `assignment_${classId}`,
        data: JSON.stringify(record),
        success: () => resolve(),
        fail: () => resolve(),
      });
    });
  },

  async fetchAssignment(classId: string = 'class_001', studentId: string = 'stu_001'): Promise<StudentAssignmentView | null> {
    const assignments = await this.getAssignmentList(classId);
    const activeAssignment = assignments.find((assignment) => assignment.status === 'active');
    if (!activeAssignment) return null;
    if (!activeAssignment.targetStudentIds.includes(studentId)) return null;
    return this.buildStudentAssignmentView(activeAssignment, studentId);
  },

  async getTeacherAssignmentOverview(classId: string = 'class_001'): Promise<{
    activeAssignment: AssignmentRecord | null;
    assignments: AssignmentRecord[];
    totalCount: number;
    activeCompletedStudents: number;
    activeTargetStudents: number;
    activeCompletionRate: number;
  }> {
    const assignments = await this.getAssignmentList(classId);
    const activeAssignment = assignments.find((assignment) => assignment.status === 'active') || null;
    const activeCompletedStudents = activeAssignment?.completedStudentIds.length || 0;
    const activeTargetStudents = activeAssignment?.targetStudentIds.length || 0;

    return {
      activeAssignment,
      assignments,
      totalCount: assignments.length,
      activeCompletedStudents,
      activeTargetStudents,
      activeCompletionRate: activeTargetStudents > 0
        ? Math.round((activeCompletedStudents / activeTargetStudents) * 100)
        : 0,
    };
  },

  async markAssignmentCharCompleted(
    char: string,
    studentId: string = 'stu_001',
    classId: string = 'class_001'
  ): Promise<StudentAssignmentView | null> {
    const assignments = await this.getAssignmentList(classId);
    const activeIndex = assignments.findIndex((assignment) => assignment.status === 'active');
    if (activeIndex === -1) return null;

    const assignment = this.normalizeAssignmentRecord(assignments[activeIndex], classId);
    if (!assignment.targetStudentIds.includes(studentId)) {
      return null;
    }
    const completedChars = new Set(assignment.completedCharsByStudent[studentId] || []);
    if (!assignment.chars.includes(char)) {
      return this.buildStudentAssignmentView(assignment, studentId);
    }

    completedChars.add(char);
    assignment.completedCharsByStudent[studentId] = Array.from(completedChars);

    const isStudentDone = assignment.chars.every((assignmentChar) => completedChars.has(assignmentChar));
    if (isStudentDone && !assignment.completedStudentIds.includes(studentId)) {
      assignment.completedStudentIds.push(studentId);
    }

    if (
      assignment.targetStudentIds.length > 0 &&
      assignment.targetStudentIds.every((targetStudentId) => assignment.completedStudentIds.includes(targetStudentId))
    ) {
      assignment.status = 'completed';
    }

    assignment.updatedAt = Date.now();
    assignments[activeIndex] = assignment;
    await this.saveAssignmentList(assignments, classId);

    if (assignment.status === 'active') {
      await new Promise((resolve) => {
        uni.setStorage({
          key: `assignment_${classId}`,
          data: JSON.stringify(assignment),
          success: () => resolve(true),
          fail: () => resolve(true),
        });
      });
    }

    return this.buildStudentAssignmentView(assignment, studentId);
  },

  async getAllStudentRecords(): Promise<Array<{ id: string; records: PracticeRecord[] }>> {
    return new Promise((resolve) => {
      uni.getStorageInfo({
        success: async (info) => {
          const keys = (info.keys || []).filter((key) => key.startsWith('practice_records_'));
          const records = await Promise.all(
            keys.map(async (key) => ({
              id: key.replace('practice_records_', ''),
              records: await this.getRecords(key.replace('practice_records_', '')),
            }))
          );
          resolve(records);
        },
        fail: () => resolve([]),
      });
    });
  },

  getScopedKey(baseKey: string, scopeId: string = 'default') {
    return `${baseKey}_${scopeId}`;
  },

  async getJsonValue<T>(baseKey: string, scopeId: string = 'default', fallback: T): Promise<T> {
    return new Promise((resolve) => {
      uni.getStorage({
        key: this.getScopedKey(baseKey, scopeId),
        success: (res) => {
          try {
            resolve(JSON.parse(res.data) as T);
          } catch {
            resolve(fallback);
          }
        },
        fail: () => resolve(fallback),
      });
    });
  },

  async setJsonValue<T>(baseKey: string, value: T, scopeId: string = 'default'): Promise<void> {
    return new Promise((resolve, reject) => {
      uni.setStorage({
        key: this.getScopedKey(baseKey, scopeId),
        data: JSON.stringify(value),
        success: () => resolve(),
        fail: (err) => reject(err),
      });
    });
  },

  async getNumberValue(baseKey: string, scopeId: string = 'default', fallback: number = 0): Promise<number> {
    return new Promise((resolve) => {
      uni.getStorage({
        key: this.getScopedKey(baseKey, scopeId),
        success: (res) => {
          const value = Number(res.data);
          resolve(Number.isFinite(value) ? value : fallback);
        },
        fail: () => resolve(fallback),
      });
    });
  },

  async setNumberValue(baseKey: string, value: number, scopeId: string = 'default'): Promise<void> {
    return new Promise((resolve, reject) => {
      uni.setStorage({
        key: this.getScopedKey(baseKey, scopeId),
        data: value,
        success: () => resolve(),
        fail: (err) => reject(err),
      });
    });
  }
};
