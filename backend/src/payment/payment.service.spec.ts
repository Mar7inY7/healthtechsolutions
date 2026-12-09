import { JwtService } from '@nestjs/jwt';
import { ConfigService } from '@nestjs/config';
import { PaymentService } from './payment.service';

const booking = {
  userId: 1,
  doctorId: 2,
  startDatetime: '2030-01-10T10:00:00.000Z',
  price: 9100,
};

const createService = (mode = 'demo') =>
  new PaymentService(
    {
      get: (key: string) =>
        ({ PAYMENT_MODE: mode, FRONTEND_URL: 'http://localhost:4200' }[key]),
    } as unknown as ConfigService,
    new JwtService({}),
  );

const checkoutToken = async (service: PaymentService) => {
  const { init } = await service.createCheckout({ ...booking, title: 'Turno' });
  return new URL(init).searchParams.get('token');
};

describe('PaymentService (modo demo)', () => {
  const service = createService();

  it('acepta un pago aprobado para ese mismo turno', async () => {
    const paymentId = await service.approveDemoCheckout(
      await checkoutToken(service),
      1,
    );
    await expect(service.assertPaid(paymentId, booking)).resolves.toMatch(
      /^demo:.+/,
    );
  });

  it('da una referencia distinta a cada pago', async () => {
    const pay = async () =>
      service.assertPaid(
        await service.approveDemoCheckout(await checkoutToken(service), 1),
        booking,
      );
    expect(await pay()).not.toBe(await pay());
  });

  it('rechaza un turno sin pago o con un comprobante inventado', async () => {
    await expect(service.assertPaid(undefined, booking)).rejects.toThrow();
    await expect(service.assertPaid('inventado', booking)).rejects.toThrow();
  });

  it('rechaza un checkout que todavia no se aprobo', async () => {
    await expect(
      service.assertPaid(await checkoutToken(service), booking),
    ).rejects.toThrow();
  });

  it('no deja que otro usuario apruebe el pago', async () => {
    await expect(
      service.approveDemoCheckout(await checkoutToken(service), 99),
    ).rejects.toThrow();
  });

  it.each([
    ['otro horario', { startDatetime: '2030-01-11T10:00:00.000Z' }],
    ['otro medico', { doctorId: 3 }],
    ['otro paciente', { userId: 5 }],
    ['otro precio', { price: 10000 }],
  ])('rechaza un pago de %s', async (_, change) => {
    const paymentId = await service.approveDemoCheckout(
      await checkoutToken(service),
      1,
    );
    await expect(
      service.assertPaid(paymentId, { ...booking, ...change }),
    ).rejects.toThrow();
  });
});

describe('PaymentService (modo real)', () => {
  it('no acepta comprobantes simulados', async () => {
    const token = await checkoutToken(createService());
    await expect(
      createService('mercadopago').approveDemoCheckout(token, 1),
    ).rejects.toThrow();
  });
});
