import { MeetingService } from './meeting.service';

const HOUR = 60 * 60 * 1000;
const patient = { id: 1, role: 'user' };
const doctor = { id: 2, role: 'doctor' };
const stranger = { id: 9, role: 'user' };
const admin = { id: 3, role: 'admin' };

const createMeeting = (changes = {}) => ({
  userId: 1,
  doctorId: 7,
  startDatetime: new Date(Date.now() + 48 * HOUR),
  status: 'Pagada',
  price: '9100.00',
  tpc: 'sesion',
  user: { id: 1, password: 'hash', healthInsurances: [] },
  doctor: { id: 7, durationMeeting: 30, user: { id: 2, password: 'hash' } },
  ...changes,
});

const setup = (meeting: any) => {
  const repository = {
    findOne: jest.fn().mockResolvedValue(meeting),
    find: jest.fn().mockResolvedValue(meeting ? [meeting] : []),
    update: jest.fn(),
    save: jest.fn((value) => value),
  };
  const service = new MeetingService(
    repository as any,
    {} as any,
    {} as any,
    {} as any,
    { isDemo: true } as any,
  );
  return { service, repository };
};

const createResponse = () => {
  const res: any = { json: jest.fn() };
  res.status = jest.fn(() => res);
  return res;
};

const tokenRole = (res: any) => {
  const { tokenMeeting } = res.json.mock.calls[0][0];
  return JSON.parse(
    Buffer.from(tokenMeeting.split('.')[1], 'base64').toString(),
  ).role_type;
};

describe('MeetingService', () => {
  beforeAll(() => {
    process.env.ZOOM_VIDEO_SDK_KEY = 'clave-de-test';
    process.env.ZOOM_VIDEO_SDK_SECRET = 'secreto-de-test';
  });

  describe('permisos', () => {
    it.each([
      ['el paciente', patient],
      ['el medico', doctor],
      ['un admin', admin],
    ])('deja ver el turno a %s', async (_, user) => {
      const { service } = setup(createMeeting());
      await expect(
        service.findOneFor(user, 1, new Date()),
      ).resolves.toBeDefined();
    });

    it('no deja ver, finalizar ni cancelar un turno ajeno', async () => {
      const { service, repository } = setup(createMeeting());
      const date = new Date();
      await expect(service.findOneFor(stranger, 1, date)).rejects.toThrow();
      await expect(service.finish(stranger, 1, date)).rejects.toThrow();
      await expect(service.cancel(stranger, 1, date)).rejects.toThrow();
      expect(repository.update).not.toHaveBeenCalled();
      expect(repository.save).not.toHaveBeenCalled();
    });

    it('nunca devuelve contraseñas', async () => {
      const { service } = setup(createMeeting());
      const found = await service.findOne(1, new Date());
      expect(JSON.stringify(found)).not.toContain('hash');
    });
  });

  describe('videollamada', () => {
    const join = async (user: any, meeting = createMeeting()) => {
      const { service } = setup(meeting);
      const res = createResponse();
      await service.joinMeeting(
        { user, body: { role: 1 } } as any,
        res,
        1,
        new Date(),
      );
      return res;
    };

    it('el paciente no puede pedir permisos de anfitrion', async () => {
      expect(tokenRole(await join(patient))).toBe(0);
    });

    it('el medico es el anfitrion', async () => {
      expect(tokenRole(await join(doctor))).toBe(1);
    });

    it('un tercero no puede entrar', async () => {
      await expect(join(stranger)).rejects.toThrow();
    });

    it('no se puede entrar a un turno cancelado', async () => {
      await expect(
        join(patient, createMeeting({ status: 'Cancelada' })),
      ).rejects.toThrow();
    });
  });

  describe('cancelacion', () => {
    const inHours = (hours: number) => ({
      startDatetime: new Date(Date.now() + hours * HOUR),
    });

    it.each([
      ['paciente con 48 horas', patient, 48, 9100],
      ['paciente con 2 horas', patient, 2, 0],
      ['medico con 2 horas', doctor, 2, 9100],
    ])('%s', async (_, user, hours, refund) => {
      const { service, repository } = setup(createMeeting(inHours(hours)));
      const result = await service.cancel(user, 1, new Date());
      expect(result.refund).toBe(refund);
      expect(repository.update).toHaveBeenCalledWith(expect.anything(), {
        status: 'Cancelada',
      });
    });

    it.each([
      ['ya empezado', inHours(-1)],
      ['finalizado', { status: 'Finalizada' }],
      ['ya cancelado', { status: 'Cancelada' }],
    ])('no cancela un turno %s', async (_, changes) => {
      const { service, repository } = setup(createMeeting(changes));
      await expect(service.cancel(patient, 1, new Date())).rejects.toThrow();
      expect(repository.update).not.toHaveBeenCalled();
    });
  });

  describe('proximo turno', () => {
    it('incluye el que esta en curso', async () => {
      const { service } = setup(
        createMeeting({ startDatetime: new Date(Date.now() - 15 * 60000) }),
      );
      expect(await service.findLastMeeting(1)).not.toBeNull();
    });

    it('descarta el que ya termino', async () => {
      const { service } = setup(
        createMeeting({ startDatetime: new Date(Date.now() - 2 * HOUR) }),
      );
      expect(await service.findLastMeeting(1)).toBeNull();
    });
  });
});
