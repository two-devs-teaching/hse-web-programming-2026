import { sum } from '../scripts/sum';

test('складывает два числа', () => {
    expect(sum(1, 2)).toBe(3);
});
