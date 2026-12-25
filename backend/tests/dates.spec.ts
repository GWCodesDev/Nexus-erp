import { describe, expect, it } from 'vitest';
import { addDays, dayOf, endOfDay, startOfDay } from '../src/dates.js';

describe('dias no fuso da empresa', () => {
  // 22:52 do dia 24 em Rondônia já é dia 25 em UTC
  const venda = new Date('2026-12-25T02:52:00Z');

  it('conta a venda da noite no dia em que ela foi feita', () => {
    expect(dayOf(venda)).toBe('2026-12-24');
    expect(venda >= startOfDay('2026-12-24') && venda <= endOfDay('2026-12-24')).toBe(true);
    expect(venda >= startOfDay('2026-12-25')).toBe(false);
  });

  it('começa e termina o dia no horário local', () => {
    expect(startOfDay('2026-12-24').toISOString()).toBe('2026-12-24T04:00:00.000Z');
    expect(endOfDay('2026-12-24').toISOString()).toBe('2026-12-25T03:59:59.999Z');
  });

  it('soma dias na virada de mês e de ano', () => {
    expect(addDays('2026-12-31', 1)).toBe('2027-01-01');
    expect(addDays('2026-03-01', -1)).toBe('2026-02-28');
  });

  it('devolve data inválida quando o texto não é um dia', () => {
    expect(Number.isNaN(startOfDay('abc').getTime())).toBe(true);
    expect(Number.isNaN(endOfDay('abc').getTime())).toBe(true);
  });
});
