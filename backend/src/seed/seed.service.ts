import { Injectable, Logger, OnApplicationBootstrap } from '@nestjs/common';
import { DataSource, QueryRunner } from 'typeorm';
import { UserService } from 'src/user/user.service';
import { v4 as uuid } from 'uuid';
import * as fs from 'fs';
import { join } from 'path';

const DAY_MS = 24 * 60 * 60 * 1000;

// Fecha del turno mas nuevo de defaultData.sql: se usa de referencia para
// traer los datos de ejemplo al presente.
const SEED_LAST_MEETING = new Date('2024-07-17T09:00:00');

// Los precios de ejemplo son de 2024
const PRICE_FACTOR = 2.5;

/**
 * Carga los datos de ejemplo, solo si la base esta vacia.
 * Corre antes de que el servidor empiece a atender pedidos.
 */
@Injectable()
export class SeedService implements OnApplicationBootstrap {
  private readonly logger = new Logger(SeedService.name);

  constructor(
    private dataSource: DataSource,
    private userService: UserService,
  ) {}

  async onApplicationBootstrap() {
    const queryRunner = this.dataSource.createQueryRunner();

    try {
      const [{ total }] = await queryRunner.query(
        'SELECT COUNT(*) AS total FROM user',
      );
      if (Number(total) > 0) {
        this.logger.log('La base ya tiene datos, se omite la carga inicial');
        return;
      }

      const defaultQueries = this.readSqlFile('public/defaultData.sql');
      const doctorsQueries = this.readSqlFile('public/doctors.sql');

      // El orden importa por las claves foraneas
      await this.runAll(queryRunner, defaultQueries.slice(0, 3));
      await this.userService.loadUsers();
      await this.runAll(queryRunner, doctorsQueries);
      await this.runAll(queryRunner, defaultQueries.slice(3));

      await this.bringDatesToPresent(queryRunner);
      await this.createUpcomingMeetings(queryRunner);

      this.logger.log('Datos iniciales cargados');
    } catch (error) {
      this.logger.error(
        `Fallo la carga de datos iniciales: ${error.message}`,
        error.stack,
      );
    } finally {
      await queryRunner.release();
    }
  }

  private async runAll(queryRunner: QueryRunner, queries: string[]) {
    for (const query of queries) {
      await queryRunner.query(query);
    }
  }

  /**
   * Los datos de ejemplo son de 2021-2024. Los corre una cantidad entera de
   * semanas (para conservar el dia de la semana) y renueva los planes: si no,
   * el cron de vencimiento los borra y el listado de medicos queda vacio.
   */
  private async bringDatesToPresent(queryRunner: QueryRunner) {
    const weeks = Math.floor(
      (Date.now() - SEED_LAST_MEETING.getTime()) / (7 * DAY_MS),
    );

    if (weeks > 0) {
      await queryRunner.query('SET FOREIGN_KEY_CHECKS = 0');
      try {
        await queryRunner.query(
          `UPDATE meeting
           SET startDatetime = DATE_ADD(startDatetime, INTERVAL ? WEEK),
               created_at = DATE_SUB(startDatetime, INTERVAL 2 DAY)
           ORDER BY startDatetime DESC`,
          [weeks],
        );
        await queryRunner.query(
          `UPDATE comment
           SET meetingStartDatetime = DATE_ADD(meetingStartDatetime, INTERVAL ? WEEK),
               datetime = DATE_ADD(datetime, INTERVAL ? WEEK)`,
          [weeks, weeks],
        );
        await queryRunner.query(
          `UPDATE medical_record
           SET datetime = DATE_ADD(datetime, INTERVAL ? WEEK)
           WHERE DATE_ADD(datetime, INTERVAL ? WEEK) <= ?
           ORDER BY datetime DESC`,
          // Algunos registros ya son posteriores a 2024: no llevarlos al futuro
          [weeks, weeks, new Date()],
        );
      } finally {
        await queryRunner.query('SET FOREIGN_KEY_CHECKS = 1');
      }
    }

    await queryRunner.query(
      `UPDATE doctor SET planSince = ?, planLastPayment = ?
       WHERE planId IS NOT NULL`,
      [new Date(Date.now() - 60 * DAY_MS), new Date()],
    );

    // Precios de ejemplo: valores ficticios, redondeados
    await queryRunner.query(
      'UPDATE doctor SET priceMeeting = ROUND(priceMeeting * ? / 500) * 500',
      [PRICE_FACTOR],
    );
    await queryRunner.query(
      'UPDATE plan SET price = ROUND(price * ? / 500) * 500',
      [PRICE_FACTOR],
    );
    await queryRunner.query(
      'UPDATE meeting SET price = ROUND(price * ? / 500) * 500',
      [PRICE_FACTOR],
    );

    // La videollamada necesita un nombre de sesion por turno
    await queryRunner.query('UPDATE meeting SET tpc = UUID() WHERE tpc IS NULL');
    // Los turnos que ya pasaron quedan finalizados
    await queryRunner.query(
      `UPDATE meeting SET status = 'Finalizada' WHERE startDatetime < ?`,
      [new Date(Date.now() - 4 * 60 * 60 * 1000)],
    );
  }

  /** Turnos de user@gmail.com con doctor@gmail.com para la demostracion. */
  private async createUpcomingMeetings(queryRunner: QueryRunner) {
    const [patient] = await queryRunner.query(
      'SELECT id FROM user WHERE email = ?',
      ['user@gmail.com'],
    );
    const [doctor] = await queryRunner.query(
      `SELECT d.id, d.priceMeeting, s.specialityId
       FROM doctor d
       JOIN user u ON u.id = d.userId
       JOIN doctor_specialities_speciality s ON s.doctorId = d.id
       WHERE u.email = ? LIMIT 1`,
      ['doctor@gmail.com'],
    );

    const now = new Date();
    // Uno en curso, para poder entrar a la videollamada apenas arranca
    const current = new Date(now);
    current.setMinutes(now.getMinutes() < 30 ? 0 : 30, 0, 0);

    for (const start of [
      current,
      this.nextWeekday(1, 10),
      this.nextWeekday(3, 15),
    ]) {
      await queryRunner.query(
        `INSERT INTO meeting
          (userId, startDatetime, doctorId, status, tpc, price, repr, specialityId)
         VALUES (?, ?, ?, 'Pagada', ?, ?, 0, ?)`,
        [
          patient.id,
          start,
          doctor.id,
          uuid(),
          doctor.priceMeeting,
          doctor.specialityId,
        ],
      );
    }
  }

  private nextWeekday(daysAhead: number, hour: number): Date {
    const date = new Date();
    date.setDate(date.getDate() + daysAhead);
    while (date.getDay() === 0 || date.getDay() === 6) {
      date.setDate(date.getDate() + 1);
    }
    date.setHours(hour, 0, 0, 0);
    return date;
  }

  private readSqlFile(filepath: string): string[] {
    return fs
      .readFileSync(join(process.cwd(), filepath))
      .toString()
      .replace(/\r?\n|\r/g, '')
      .split(';')
      .filter((query) => query?.trim().length);
  }
}
