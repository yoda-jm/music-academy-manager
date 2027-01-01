import { childRanks, discountItem } from './discounts.util';

const family = (...parents: string[]) => ({
  members: parents.map((userId) => ({ userId, relation: 'PARENT' as const })),
});
const enrollment = (id: string, birthDate: string | null, over: any = {}) => ({
  studentId: id,
  paymentType: 'YEARLY' as const,
  student: {
    userId: `user-${id}`,
    createdAt: new Date('2025-01-01'),
    user: { profile: { birthDate: birthDate ? new Date(birthDate) : null } },
    family: family(),
  },
  ...over,
});

describe('childRanks', () => {
  it('ranks the children from the eldest, whatever the order and the number of courses', () => {
    const ranks = childRanks([
      enrollment('young', '2016-01-01'),
      enrollment('old', '2011-01-01'),
      enrollment('unknown', null),
      enrollment('middle', '2014-01-01'),
      enrollment('old', '2011-01-01'),
    ]);
    expect(Object.fromEntries(ranks)).toEqual({ old: 1, middle: 2, young: 3, unknown: 4 });
  });

  it('leaves out parents, free courses and students without a family', () => {
    const parent = enrollment('parent', '1980-01-01');
    parent.student.family = family('user-parent');
    const alone = enrollment('alone', '1990-01-01');
    alone.student.family = null as any;
    const ranks = childRanks([
      parent,
      alone,
      enrollment('free', '2009-01-01', { paymentType: 'FREE' }),
      enrollment('child', '2012-01-01'),
    ]);
    expect(Object.fromEntries(ranks)).toEqual({ child: 1 });
  });
});

describe('discountItem', () => {
  const familyRules: any[] = [
    { name: '2nd child', minChildRank: 2, discountPercent: 5 },
    { name: '3rd child and up', minChildRank: 3, discountPercent: 30 },
  ];
  const categoryRules: any[] = [{ name: 'Brass', category: 'Brass', discountPercent: 15 }];
  const item = (childRank: number | undefined, category: string, type: any = 'PRIVATE_LESSON') =>
    discountItem({
      amount: 680,
      course: { type, instrument: { category } },
      childRank,
      familyRules,
      categoryRules,
    });

  it('gives nothing to the first child, or without a rank', () => {
    expect(item(1, 'Keys')).toEqual({ amount: 0, names: [] });
    expect(item(undefined, 'Keys')).toEqual({ amount: 0, names: [] });
  });

  it('uses the highest family rule the child reaches', () => {
    expect(item(2, 'Keys')).toEqual({ amount: 34, names: ['2nd child'] });
    expect(item(4, 'Keys')).toEqual({ amount: 204, names: ['3rd child and up'] });
  });

  it('applies the category to private lessons only', () => {
    expect(item(1, 'Brass')).toEqual({ amount: 102, names: ['Brass'] });
    expect(item(1, 'Brass', 'GROUP_INSTRUMENT').amount).toBe(0);
  });

  it('applies the family discount to what the category discount leaves', () => {
    expect(item(2, 'Brass')).toEqual({ amount: 130.9, names: ['Brass', '2nd child'] });
  });
});
