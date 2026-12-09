import {
  Injectable,
  HttpException,
  ForbiddenException,
  HttpStatus,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Between, In, IsNull, LessThan, MoreThan, Not, Repository } from 'typeorm';
import { updateMeetingDto } from './dto/update-meeting.dto';
import { Meeting } from 'src/entities/meeting.entity';
import { createMeetingDto } from './dto/create-meeting.dto';
import { v4 as uuidv4 } from 'uuid';
import { Request, Response } from 'express';
import { DoctorService } from 'src/doctor/doctor.service';
import { getMeetingsDto } from './dto/get-meetings.dto';
import { UserService } from 'src/user/user.service';
import * as Moment from 'moment';
import { extendMoment } from 'moment-range';
import { PaymentService } from 'src/payment/payment.service';
import * as moment from 'moment';
import { Cron, CronExpression } from '@nestjs/schedule';
import { Doctor } from 'src/entities/doctor.entity';
import { SpecialityService } from 'src/speciality/speciality.service';
import { pesos } from 'src/lib/formatCurrency';
import {
  inNumberArray,
  isBetween,
  isLengthLessThan,
  matchesStringArray,
  validateRequest,
} from 'src/validations';
import { toStringArray } from 'src/utils';
import { KJUR } from 'jsrsasign';

export interface RequestT extends Request {
  user: {
    id;
    role;
  };
}

@Injectable()
export class MeetingService {
  constructor(
    @InjectRepository(Meeting) private meetingRepository: Repository<Meeting>,
    private userService: UserService,
    private doctorService: DoctorService,
    private specialityService: SpecialityService,
    private paymentService: PaymentService,
  ) { }

  async findAll(): Promise<Meeting[]> {
    const meetings = await this.meetingRepository.find({
      relations: ['user', 'doctor'],
    });

    meetings.forEach((meeting) => delete meeting.user.password);

    return meetings;
  }

  /** Solo el paciente, el medico del turno o un admin pueden operarlo. */
  async findOneFor(
    user: RequestT['user'],
    userId: number,
    startDatetime: Date,
  ) {
    const meeting = await this.findOne(userId, startDatetime);

    if (
      user.role !== 'admin' &&
      meeting.user.id !== user.id &&
      meeting.doctor.user.id !== user.id
    ) {
      throw new ForbiddenException('No participás de esta reunión');
    }

    return meeting;
  }

  /** Precio del turno para el paciente, con el mejor descuento de obra social. */
  private async quote(userId: number, doctorId: number) {
    const [patient, doctor] = await Promise.all([
      this.userService.findOne(userId),
      this.doctorService.findOne(doctorId),
    ]);

    const accepted = doctor.user.healthInsurances.map(
      (hi) => hi.healthInsuranceId,
    );
    const best = patient.healthInsurances
      .map((hi) => hi.healthInsurance)
      .filter((hi) => hi && accepted.includes(hi.id))
      .sort((a, b) => Number(b.discount) - Number(a.discount))[0];

    const price =
      Math.round(
        doctor.priceMeeting * (1 - Number(best?.discount ?? 0)) * 100,
      ) / 100;

    return { patient, doctor, price, healthInsurance: best ?? null };
  }

  async findAllByUser(
    userId: number,
    query: getMeetingsDto,
  ): Promise<Meeting[]> {
    const { name, status, specialityId } = query;

    let meetingsFound = await this.meetingRepository.find({
      relations: {
        user: true,
        doctor: {
          user: true,
          specialities: true,
        },
      },
      where: {
        userId,
        status: In(['Pagada', 'Finalizada', 'Cancelada']),
      },
      order: {
        status: 'DESC',
        startDatetime: 'ASC',
      },
    });

    if (name) {
      meetingsFound = meetingsFound.filter((meeting) => {
        const fullName =
          `${meeting.doctor.user.name} ${meeting.doctor.user.surname}`.toLowerCase();
        const nameToSearch = name.toLowerCase();
        return fullName.includes(nameToSearch);
      });
    }

    if (status) {
      meetingsFound = meetingsFound.filter(
        (meeting) => meeting.status === status,
      );
    }

    if (specialityId) {
      meetingsFound = meetingsFound.filter((meeting) => {
        const s = meeting.doctor.specialities.map((spe) => spe.id);
        return s.includes(+specialityId);
      });
    }

    meetingsFound = meetingsFound.map((meeting) => {
      delete meeting.user.password;
      delete meeting.doctor.user.password;
      return meeting;
    });

    return meetingsFound;
  }

  private getMonth(month: number): string {
    if ([1, 2, 3, 4, 5, 6, 7, 8, 9].includes(month)) return '0' + month;

    return month.toString();
  }

  private getMinAndMaxDatesOfMonth(month: number, year: number) {
    if ([1, 3, 5, 7, 8, 10, 12].includes(month))
      return moment(`${year}-${this.getMonth(month)}-31T23:59:59`).format(
        'YYYY-MM-DDTHH:mm:ss',
      );
    if ([4, 6, 9, 11].includes(month))
      return moment(`${year}-${this.getMonth(month)}-30T23:59:59`).format(
        'YYYY-MM-DDTHH:mm:ss',
      );
    if ([2].includes(month))
      return moment(`${year}-${this.getMonth(month)}-28T23:59:59`).format(
        'YYYY-MM-DDTHH:mm:ss',
      );
  }

  async findByMonthAndYear(month: number, year: number) {
    const min = moment(`${year}-${this.getMonth(month)}-01T00:00:00`).format(
      'YYYY-MM-DDTHH:mm:ss',
    );
    const max = this.getMinAndMaxDatesOfMonth(month, year);

    return this.meetingRepository.find({
      where: {
        startDatetime: Between(moment(min).toDate(), moment(max).toDate()),
        status: Not('Cancelada'),
      },
      relations: {
        doctor: {
          user: true,
        },
      },
    });
  }

  async findAllByDoctor(id: number, query: getMeetingsDto): Promise<Meeting[]> {
    const { name, status } = query;

    let doctorFound = await this.doctorService.findOneByUserId(id);

    if (!doctorFound) {
      throw new NotFoundException('doctor not found!');
    }

    let meetingsFound = await this.meetingRepository.find({
      relations: {
        user: true,
        doctor: {
          user: true,
          specialities: true,
          schedules: true,
        },
      },
      where: {
        doctorId: doctorFound.id,
        status: In(['Pagada', 'Finalizada', 'Cancelada']),
      },
      order: {
        status: 'DESC',
        startDatetime: 'ASC',
      },
    });

    if (name) {
      meetingsFound = meetingsFound.filter((meeting) => {
        const fullName =
          `${meeting.user.name} ${meeting.user.surname}`.toLowerCase();
        const nameToSearch = name.toLowerCase();
        return fullName.includes(nameToSearch);
      });
    }

    if (status) {
      meetingsFound = meetingsFound.filter(
        (meeting) => meeting.status === status,
      );
    }

    meetingsFound = meetingsFound.map((meeting) => {
      delete meeting.user.password;
      delete meeting.doctor.user.password;
      return meeting;
    });

    return meetingsFound;
  }

  async findByUser(userId: number): Promise<Meeting[]> {
    let meetingsFound = await this.meetingRepository.find({
      where: {
        userId,
        status: In(['Pagada', 'Finalizada']),
      },
      relations: ['user', 'doctor', 'medicalRecord'],
    });

    meetingsFound = meetingsFound.map((meeting) => {
      delete meeting.user.password;
      delete meeting.doctor.user.password;
      return meeting;
    });

    return meetingsFound;
  }

  async findByDoctor(doctorId: number): Promise<Meeting[]> {
    const moment = extendMoment(Moment);

    return this.meetingRepository.find({
      select: {
        startDatetime: true,
        doctor: {
          durationMeeting: true,
        },
      },
      where: {
        doctorId,
        status: Not('Cancelada'),
        startDatetime: Between(
          new Date(),
          moment(new Date()).add(7, 'days').toDate(),
        ),
      },
      relations: ['doctor'],
    });
  }

  /** El turno en curso o, si no hay, el proximo. */
  async findLastMeeting(userId: number, role = 'user') {
    const now = Date.now();
    const DAY_MS = 24 * 60 * 60 * 1000;

    const meetings = await this.meetingRepository.find({
      where: {
        ...(role === 'doctor' ? { doctorId: userId } : { userId }),
        status: 'Pagada',
        startDatetime: MoreThan(new Date(now - DAY_MS)),
      },
      relations: {
        user: {
          healthInsurances: true,
        },
        doctor: {
          user: true,
        },
      },
      order: {
        startDatetime: 'ASC',
      },
    });

    const meetingFound =
      meetings.find(
        ({ startDatetime, doctor }) =>
          startDatetime.getTime() + (doctor.durationMeeting + 10) * 60000 > now,
      ) ?? null;

    delete meetingFound?.user.password;
    delete meetingFound?.doctor.user.password;

    return meetingFound;
  }

  async findOne(userId: number, startDatetime: Date) {
    const meetingFound = await this.meetingRepository.findOne({
      where: {
        userId,
        startDatetime,
      },
      relations: {
        user: {
          healthInsurances: {
            healthInsurance: true,
          },
        },
        doctor: {
          user: {
            healthInsurances: {
              healthInsurance: true,
            },
          },
          specialities: true,
        },
      },
    });

    if (!meetingFound) {
      throw new HttpException('Reunion no encontrada', HttpStatus.NOT_FOUND);
    }

    delete meetingFound.user.password;
    delete meetingFound.doctor.user.password;

    return meetingFound;
  }

  async findByMedicalRecords(userId: number, doctorId: number) {
    return this.meetingRepository.find({
      where: {
        medicalRecord: IsNull(),
        status: Not('Cancelada'),
        user: {
          id: userId,
        },
        doctor: {
          user: {
            id: doctorId,
          },
        },
      },
    });
  }

  async lastPayment(userId: number) {
    const meetingFound = await this.meetingRepository.findOne({
      where: {
        user: {
          id: userId,
        },
      },
      order: {
        created_at: 'DESC',
      },
    });

    if (meetingFound) {
      delete meetingFound.user.password;
    }

    return meetingFound;
  }

  async create(
    meeting: createMeetingDto,
    req: RequestT,
  ): Promise<Meeting | HttpException> {
    const moment = extendMoment(Moment);
    let sch: string[] = [];
    let band = false;

    if (
      moment(new Date(meeting.startDatetime)).diff(
        moment(new Date()),
        'days',
      ) >= 7
    ) {
      throw new HttpException('Fecha inválida', HttpStatus.BAD_REQUEST);
    } else if (
      moment(new Date()).diff(moment(new Date(meeting.startDatetime)), 'days') >
      0
    ) {
      throw new HttpException('Fecha inválida', HttpStatus.BAD_REQUEST);
    }

    const {
      patient,
      doctor: doctorFound,
      price,
      healthInsurance,
    } = await this.quote(req.user.id, meeting.doctorId);
    const { schedules } = doctorFound;

    const d = new Date(meeting.startDatetime).getDay();
    schedules.map((schedule) => {
      if (d === schedule.day) {
        const day_start = moment().startOf('day').hours(schedule.start_hour);
        const day_end = moment().startOf('day').hours(schedule.end_hour);
        const day = moment.range(day_start, day_end);
        const time_slots = Array.from(
          day.by('minutes', { step: doctorFound.durationMeeting }),
        );

        const t = time_slots.map((time) => time.format('HH:mm'));
        sch = sch.concat(t);
      }
    });

    sch.map((s) => {
      if (s === moment(new Date(meeting.startDatetime)).format('HH:mm')) {
        band = true;
      }
    });

    if (!band) {
      throw new HttpException(
        'Horario del doctor no definido',
        HttpStatus.NOT_FOUND,
      );
    }

    const startDatetime = new Date(meeting.startDatetime);

    // Ni el paciente ni el medico pueden tener dos turnos a la misma hora
    const sameTime = await this.meetingRepository.find({
      where: [
        { userId: patient.id, startDatetime },
        { doctorId: doctorFound.id, startDatetime },
      ],
    });

    if (sameTime.some(({ status }) => status !== 'Cancelada')) {
      throw new HttpException('Reunion existente', HttpStatus.BAD_REQUEST);
    }

    const paymentRef = await this.paymentService.assertPaid(meeting.paymentId, {
      userId: patient.id,
      doctorId: doctorFound.id,
      startDatetime: startDatetime.toISOString(),
      price,
    });

    if (await this.meetingRepository.findOne({ where: { paymentRef } })) {
      throw new HttpException(
        'Ese pago ya fue utilizado',
        HttpStatus.PAYMENT_REQUIRED,
      );
    }

    const speciality = meeting.specialityId
      ? await this.specialityService.findOne(meeting.specialityId)
      : doctorFound.specialities[0];

    const data = {
      doctorId: doctorFound.id,
      price,
      paymentRef,
      status: 'Pagada',
      repr: false,
      tpc: uuidv4(),
      healthInsurance: healthInsurance ? { id: healthInsurance.id } : null,
      speciality: { id: speciality.id },
    };
    const key = { userId: patient.id, startDatetime };

    // Si el paciente habia cancelado un turno a esa misma hora, se reutiliza
    if (sameTime.some(({ userId }) => userId === patient.id)) {
      await this.meetingRepository.update(key, data);
    } else {
      await this.meetingRepository.insert({ ...key, ...data });
    }

    return this.findOne(patient.id, startDatetime);
  }

  async joinMeeting(
    req: RequestT,
    res: Response,
    id: number,
    startDatetime: Date,
  ) {
    const { user } = req;
    const meeting = await this.findOneFor(user, id, startDatetime);

    if (meeting.status !== 'Pagada') {
      throw new HttpException(
        'La reunión no está activa',
        HttpStatus.BAD_REQUEST,
      );
    }

    const validator = {
      role: [inNumberArray([0, 1])],
      sessionName: [isLengthLessThan(200)],
      expirationSeconds: isBetween(1800, 172800),
      userIdentity: isLengthLessThan(35),
      sessionKey: isLengthLessThan(36),
      geoRegions: matchesStringArray([
        'AU',
        'BR',
        'CA',
        'CN',
        'DE',
        'HK',
        'IN',
        'JP',
        'MX',
        'NL',
        'SG',
        'US',
      ]),
      cloudRecordingOption: inNumberArray([0, 1]),
      cloudRecordingElection: inNumberArray([0, 1]),
      audioCompatibleMode: inNumberArray([0, 1]),
    };

    const coerceRequestBody = (body) => ({
      ...body,
      ...[
        'role',
        'expirationSeconds',
        'cloudRecordingOption',
        'cloudRecordingElection',
        'audioCompatibleMode',
      ].reduce(
        (acc, cur) => ({
          ...acc,
          [cur]:
            typeof body[cur] === 'string' ? parseInt(body[cur]) : body[cur],
        }),
        {},
      ),
    });

    const joinGeoRegions = (geoRegions) => toStringArray(geoRegions)?.join(',');

    const requestBody = coerceRequestBody(req.body);
    const validationErrors = validateRequest(requestBody, validator);

    if (validationErrors.length > 0) {
      return res.status(400).json({ errors: validationErrors });
    }

    const {
      expirationSeconds,
      userIdentity,
      sessionKey,
      geoRegions,
      cloudRecordingOption,
      cloudRecordingElection,
      audioCompatibleMode,
    } = requestBody;

    const iat = Math.floor(Date.now() / 1000);
    const exp = expirationSeconds ? iat + expirationSeconds : iat + 60 * 60 * 2;
    const oHeader = { alg: 'HS256', typ: 'JWT' };

    const oPayload = {
      app_key: process.env.ZOOM_VIDEO_SDK_KEY,
      // El medico es el anfitrion; el rol no lo elige el cliente
      role_type: user.role === 'doctor' ? 1 : 0,
      tpc: meeting.tpc,
      version: 1,
      iat,
      exp,
      user_identity: userIdentity,
      session_key: sessionKey,
      geo_regions: joinGeoRegions(geoRegions),
      cloud_recording_option: cloudRecordingOption,
      cloud_recording_election: cloudRecordingElection,
      audio_compatible_mode: audioCompatibleMode,
    };

    const sHeader = JSON.stringify(oHeader);
    const sPayload = JSON.stringify(oPayload);
    const sdkJWT = KJUR.jws.JWS.sign(
      'HS256',
      sHeader,
      sPayload,
      process.env.ZOOM_VIDEO_SDK_SECRET,
    );

    return res.status(200).json({
      tokenMeeting: sdkJWT,
      meeting,
    });
  }

  async finish(user: RequestT['user'], id: number, startDatetime: Date) {
    const meeting = await this.findOneFor(user, id, startDatetime);

    if (meeting.status !== 'Pagada') {
      throw new HttpException(
        'La reunión no está activa',
        HttpStatus.BAD_REQUEST,
      );
    }
    meeting.status = 'Finalizada';
    return this.meetingRepository.save(meeting);
  }

  /**
   * Reembolso total si cancela el medico o un admin, o si el paciente lo hace
   * con al menos 24 horas de anticipacion.
   */
  async cancel(user: RequestT['user'], id: number, startDatetime: Date) {
    const meeting = await this.findOneFor(user, id, startDatetime);
    const hoursLeft = (meeting.startDatetime.getTime() - Date.now()) / 3600000;

    if (meeting.status !== 'Pagada' || hoursLeft <= 0) {
      throw new HttpException(
        'La reunión ya no se puede cancelar',
        HttpStatus.BAD_REQUEST,
      );
    }

    await this.meetingRepository.update(
      { userId: meeting.userId, startDatetime: meeting.startDatetime },
      { status: 'Cancelada' },
    );

    const refundable = user.id !== meeting.user.id || hoursLeft >= 24;

    return {
      status: 'Cancelada',
      refund: refundable ? Number(meeting.price) : 0,
      // En modo real el reembolso todavia se hace a mano en Mercado Pago
      refundMode: this.paymentService.isDemo ? 'demo' : 'manual',
    };
  }

  async createPreference(
    userId: number,
    doctorId: number,
    startDatetime: string,
    idempotencyKey: string,
  ) {
    const { doctor, price } = await this.quote(userId, doctorId);
    const start = moment(startDatetime);

    return this.paymentService.createCheckout(
      {
        userId,
        doctorId,
        startDatetime,
        price,
        title: `Consulta médica del ${start.format(
          'DD/MM/YYYY',
        )} a las ${start.format('HH:mm')} con ${doctor.user.name} ${
          doctor.user.surname
        }`,
      },
      idempotencyKey,
    );
  }

  async update(
    user: RequestT['user'],
    userId: number,
    startDatetime: Date,
    meeting: updateMeetingDto,
  ) {
    await this.findOneFor(user, userId, startDatetime);

    const meetingFound = await this.meetingRepository.findOne({
      where: {
        userId,
        startDatetime,
      },
    });

    if (!meetingFound) {
      throw new HttpException('Reunion no encontrada', HttpStatus.NOT_FOUND);
    }

    if (!(meeting.rate >= 0 && meeting.rate <= 5)) {
      throw new HttpException(
        'Puntuacion invalida... [0-5]',
        HttpStatus.CONFLICT,
      );
    }

    const updateMeeting = Object.assign(meetingFound, {
      rate: meeting.rate,
    });
    await this.meetingRepository.save(updateMeeting);

    const doctor = await this.doctorService.findOne(meetingFound.doctorId);

    const avgRate = (doctor.count * doctor.avgRate + meeting.rate) / (doctor.count + 1);

    await this.doctorService.update(meetingFound.doctorId, {
      avgRate,
      count: doctor.count + 1,
    });

    return updateMeeting;
  }

  async detachMedicalRecord(userId: number, startDatetime: Date) {
    await this.meetingRepository.update(
      { userId, startDatetime },
      { medicalRecord: null },
    );
  }

  async repr(
    user: RequestT['user'],
    userId: number,
    startDatetime: Date,
    meeting: updateMeetingDto,
  ) {
    await this.findOneFor(user, userId, startDatetime);

    const meetingFound = await this.meetingRepository.findOne({
      where: {
        userId,
        startDatetime,
      },
    });

    if (!meetingFound) {
      throw new HttpException('Reunión no encontrada', HttpStatus.NOT_FOUND);
    }

    if (meetingFound.status !== 'Pagada')
      throw new HttpException(
        'La reunión ya no está activa y no se puede reprogramar',
        HttpStatus.BAD_REQUEST,
      );

    if (meetingFound.repr)
      throw new HttpException(
        'La reunión ya fue reprogramada',
        HttpStatus.BAD_REQUEST,
      );

    const newStart = new Date(meeting.startDatetime);

    if (!(newStart.getTime() > Date.now())) {
      throw new HttpException('Fecha inválida', HttpStatus.BAD_REQUEST);
    }

    const taken = await this.meetingRepository.findOne({
      where: [
        { userId, startDatetime: newStart },
        {
          doctorId: meetingFound.doctorId,
          startDatetime: newStart,
          status: Not('Cancelada'),
        },
      ],
    });

    if (taken) {
      throw new HttpException('Horario no disponible', HttpStatus.BAD_REQUEST);
    }

    await this.meetingRepository.update(
      { userId, startDatetime },
      { repr: true, startDatetime: newStart },
    );

    return this.findOne(userId, newStart);
  }

  @Cron(CronExpression.EVERY_30_MINUTES)
  async validateMeeting() {
    const meetings = await this.meetingRepository.find({
      where: {
        status: 'Pagada',
        startDatetime: LessThan(
          moment(new Date()).subtract(210, 'minutes').toDate(),
        ),
      },
    });

    if (meetings.length === 0) return;

    const m = meetings.map((meeting) => {
      meeting.status = 'Finalizada';

      return meeting;
    });

    await this.meetingRepository.save(m);
  }

  async getData(
    doctor: Doctor,
    month: number,
    year: number,
    hi: number,
  ): Promise<DataList[]> {
    moment.locale('es');

    const meetings = await this.meetingRepository.find({
      where: {
        status: Not('Cancelada'),
        doctor: {
          user: {
            id: !doctor ? null : +doctor.user.id,
          },
        },
        healthInsurance: {
          id: !hi ? null : +hi,
        },
      },
      relations: {
        user: {
          healthInsurances: {
            healthInsurance: true,
          },
        },
        doctor: {
          user: {
            healthInsurances: {
              healthInsurance: true,
            },
          },
        },
        healthInsurance: true,
      },
      order: {
        startDatetime: 'DESC',
      },
    });

    let filtered = meetings;
    if (month && year) {
      filtered = meetings.filter((meeting) => {
        return (
          meeting.startDatetime.getFullYear() === +year &&
          meeting.startDatetime.getMonth() + 1 === +month
        );
      });
    }

    const response: DataList[] = [];

    filtered.map((meeting: Meeting) => {
      response.push({
        hi: meeting.user.healthInsurances.filter(
          (hi) => hi.healthInsurance?.id === meeting.healthInsurance?.id,
        )[0]
          ? meeting.user.healthInsurances.filter(
            (hi) => hi.healthInsurance.id === meeting.healthInsurance.id,
          )[0].healthInsurance.name
          : '-',
        user: meeting.user.surname + ', ' + meeting.user.name,
        date: moment(meeting.startDatetime).format('LLL'),
        startDatetime: meeting.startDatetime,
        dni: meeting.user.dni,
        num: meeting.user.healthInsurances.filter(
          (hi) => hi.healthInsurance?.id === meeting.healthInsurance?.id,
        )[0]
          ? meeting.user.healthInsurances.filter(
            (hi) => hi.healthInsurance.id === meeting.healthInsurance.id,
          )[0].cod
          : '-',
        price: pesos.format(meeting.price),
        doctor: meeting.doctor.user.surname + ', ' + meeting.doctor.user.name,
      });
    });

    return response.sort((a, b) => {
      return moment(b.startDatetime).diff(moment(a.startDatetime));
    });
  }

  async charts() {
    const response = [];
    const meetings = await this.meetingRepository.find({
      where: { status: Not('Cancelada') },
      relations: {
        speciality: true,
      },
    });
    const specialities = await this.specialityService.findAll();

    const specialitiesResponse = specialities
      .map((sp) => {
        return {
          x: sp.name,
          y: meetings.filter((meeting) => meeting.speciality.id === sp.id)
            .length,
        };
      })
      .filter((sp) => sp.y !== 0)
      .sort((a, b) => {
        if (a.y > b.y) return -1;
      });

    const years = new Set(
      meetings.map((meeting) => meeting.startDatetime.getFullYear()),
    );
    const resp = [];
    years.forEach((year) => {
      resp.push({
        x: year,
        y: meetings.filter(
          (meeting) => meeting.startDatetime.getFullYear() === year,
        ).length,
      });
    });

    const resp2 = [];
    years.forEach((year) => {
      resp2.push({
        x: year,
        y: meetings
          .filter((meeting) => meeting.startDatetime.getFullYear() === year)
          .map((meeting) => +meeting.price)
          .reduce((prev, curr) => prev + curr, 0),
      });
    });

    response.push(
      specialitiesResponse,
      resp.sort((a, b) => {
        if (a.x < b.x) {
          return -1;
        }
      }),
      resp2.sort((a, b) => {
        if (a.x < b.x) {
          return -1;
        }
      }),
    );
    return response;
  }
}

export interface DataList {
  user: string;
  date: string;
  dni: string;
  hi: string;
  num: string;
  price: string;
  startDatetime: Date;
  doctor: string;
}
