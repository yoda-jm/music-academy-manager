import {
  Course,
  Enrollment,
  FamilyDiscountRule,
  FamilyMember,
  Instrument,
  InstrumentCategoryDiscount,
} from '@prisma/client';

type RankedEnrollment = Pick<Enrollment, 'studentId' | 'paymentType'> & {
  student: {
    userId: string;
    createdAt: Date;
    user: { profile: { birthDate: Date | null } | null };
    family: { members: Pick<FamilyMember, 'userId' | 'relation'>[] } | null;
  };
};

/**
 * Rank of each enrolled child of a family, the eldest first (1, 2, 3…). Children without a birth date
 * come last, in the order they were registered. Parents and guardians who take lessons have no rank,
 * nor do students with free courses only, nor students without a family.
 */
export function childRanks(enrollments: RankedEnrollment[]): Map<string, number> {
  const children = new Map<string, RankedEnrollment['student']>();
  for (const { studentId, paymentType, student } of enrollments) {
    if (paymentType === 'FREE' || !student.family) continue;
    const relation = student.family.members.find((m) => m.userId === student.userId)?.relation;
    if (relation === 'PARENT' || relation === 'GUARDIAN') continue;
    children.set(studentId, student);
  }
  const born = (s: RankedEnrollment['student']) => s.user.profile?.birthDate?.getTime() ?? Infinity;
  const sorted = [...children].sort(([, a], [, b]) => {
    const [x, y] = [born(a), born(b)];
    return x === y ? a.createdAt.getTime() - b.createdAt.getTime() : x - y;
  });
  return new Map(sorted.map(([id], i) => [id, i + 1]));
}

/**
 * Discount on one invoice item: the instrument category's (private lessons only), then the family's
 * on what is left, from the rule with the highest rank the child reaches.
 */
export function discountItem(p: {
  amount: number;
  course: Pick<Course, 'type'> & { instrument: Pick<Instrument, 'category'> | null };
  childRank?: number;
  familyRules: FamilyDiscountRule[];
  categoryRules: InstrumentCategoryDiscount[];
}): { amount: number; names: string[] } {
  const { course, childRank = 0 } = p;
  const category =
    course.type === 'PRIVATE_LESSON'
      ? p.categoryRules.find((r) => r.category === course.instrument?.category)
      : undefined;
  const family = p.familyRules
    .filter((r) => r.minChildRank <= childRank)
    .sort((a, b) => b.minChildRank - a.minChildRank)[0];

  let left = p.amount;
  const names: string[] = [];
  for (const rule of [category, family]) {
    if (!rule) continue;
    left *= 1 - Number(rule.discountPercent) / 100;
    names.push(rule.name || `${category?.category} -${Number(rule.discountPercent)}%`);
  }
  return { amount: Math.round((p.amount - left) * 100) / 100, names };
}
