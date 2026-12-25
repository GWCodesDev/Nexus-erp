import { beforeEach, describe, expect, it, vi } from 'vitest';
import { Prisma } from '@prisma/client';

const tx = vi.hoisted(() => ({
  product: { findMany: vi.fn(), updateMany: vi.fn() },
  sale: { create: vi.fn() },
  financialTransaction: { create: vi.fn() },
  stockMovement: { create: vi.fn() },
}));

vi.mock('../src/lib.js', () => ({
  prisma: { $transaction: (run: (client: typeof tx) => unknown) => run(tx) },
}));

import { completeSale } from '../src/services/sale.service.js';

const input = {
  customerId: 'cliente',
  paymentMethod: 'PIX',
  discount: 10,
  items: [{ productId: 'mouse', quantity: 2 }],
};

describe('completeSale', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.useFakeTimers({ now: new Date('2026-12-25T02:52:00Z') });
    tx.product.findMany.mockResolvedValue([{ id: 'mouse', price: new Prisma.Decimal(50) }]);
    tx.product.updateMany.mockResolvedValue({ count: 1 });
    tx.sale.create.mockResolvedValue({ id: 'abcdef12-3456' });
  });

  it('baixa o estoque e lança o total no financeiro', async () => {
    await completeSale('usuario', input);

    expect(tx.product.updateMany.mock.calls[0][0].data.stock).toEqual({ decrement: 2 });
    expect(tx.financialTransaction.create).toHaveBeenCalledTimes(1);

    const { data } = tx.financialTransaction.create.mock.calls[0][0];
    expect(data).toMatchObject({ type: 'INCOME', status: 'PAID', description: 'Venda abcdef12' });
    expect(Number(data.amount)).toBe(90);
    expect(data.dueDate.toISOString().slice(0, 10)).toBe('2026-12-24');
  });

  it('não registra venda nem receita quando falta estoque', async () => {
    tx.product.updateMany.mockResolvedValue({ count: 0 });

    await expect(completeSale('usuario', input)).rejects.toThrow('Estoque insuficiente');
    expect(tx.sale.create).not.toHaveBeenCalled();
    expect(tx.financialTransaction.create).not.toHaveBeenCalled();
  });
});
