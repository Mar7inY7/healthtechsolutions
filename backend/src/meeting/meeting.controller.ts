import {
  Controller,
  Get,
  Body,
  Param,
  Patch,
  HttpException,
  Post,
  UseGuards,
  Req,
  ParseIntPipe,
  Query,
  Res,
  Headers,
} from '@nestjs/common';
import { MeetingService, RequestT } from './meeting.service';
import { Meeting } from 'src/entities/meeting.entity';
import { createMeetingDto } from './dto/create-meeting.dto';
import { updateMeetingDto } from './dto/update-meeting.dto';
import { AuthGuard } from 'src/auth/auth.guard';
import { RolesGuard } from 'src/auth/roles.guard';
import { Roles } from 'src/auth/roles.decorator';
import { RoleEnum } from 'src/enums/role.enum';
import { getMeetingsDto } from './dto/get-meetings.dto';
import { Response } from 'express';
import { PaymentService } from 'src/payment/payment.service';

@Controller('meeting')
export class MeetingController {
  constructor(
    private meetingService: MeetingService,
    private paymentService: PaymentService,
  ) {}

  @Get()
  @UseGuards(AuthGuard, RolesGuard)
  @Roles(RoleEnum.Admin)
  getMeetings(): Promise<Meeting[]> {
    return this.meetingService.findAll();
  }

  @Get('user/:userId')
  @UseGuards(AuthGuard, RolesGuard)
  @Roles(RoleEnum.User, RoleEnum.Admin)
  getMeetingsByUser(
    @Param('userId', ParseIntPipe) userId: number,
    @Query() query: getMeetingsDto,
  ): Promise<Meeting[]> {
    return this.meetingService.findAllByUser(userId, query);
  }

  @Get('doctor/:userId')
  @UseGuards(AuthGuard, RolesGuard)
  @Roles(RoleEnum.Doctor, RoleEnum.Admin)
  getMeetingsByDoctor(
    @Param('userId', ParseIntPipe) userId: number,
    @Query() query: getMeetingsDto,
  ): Promise<Meeting[]> {
    return this.meetingService.findAllByDoctor(userId, query);
  }

  @Get('medicalRecord/:userId/:doctorId')
  @UseGuards(AuthGuard, RolesGuard)
  @Roles(RoleEnum.User, RoleEnum.Doctor, RoleEnum.Admin)
  getMeetingsNoMR(
    @Param('userId') userId: number,
    @Param('doctorId') doctorId: number,
  ): Promise<Meeting[] | HttpException> {
    return this.meetingService.findByMedicalRecords(userId, doctorId);
  }

  @Get('lastPayment/:userId')
  @UseGuards(AuthGuard, RolesGuard)
  @Roles(RoleEnum.User, RoleEnum.Admin)
  lastPayment(@Param('userId') userId: number) {
    return this.meetingService.lastPayment(userId);
  }

  @Get('lastMeeting/:id')
  @UseGuards(AuthGuard, RolesGuard)
  @Roles(RoleEnum.User, RoleEnum.Doctor, RoleEnum.Admin)
  getLastMeeting(
    @Param('id') id: number,
    @Req() req: any,
  ): Promise<Meeting | HttpException> {
    return this.meetingService.findLastMeeting(id, req.user.role);
  }

  // Va antes que ':id/:startDatetime' para que no la capture esa ruta
  @Get('demo-payment/detail')
  @UseGuards(AuthGuard, RolesGuard)
  @Roles(RoleEnum.User, RoleEnum.Admin)
  demoPaymentDetail(@Query('token') token: string) {
    return this.paymentService.readDemoCheckout(token);
  }

  @Get(':id/:startDatetime')
  @UseGuards(AuthGuard, RolesGuard)
  @Roles(RoleEnum.User, RoleEnum.Doctor, RoleEnum.Admin)
  getMeeting(
    @Param('id') id: number,
    @Param('startDatetime') startDatetime: Date,
    @Req() req: RequestT,
  ): Promise<Meeting | HttpException> {
    return this.meetingService.findOneFor(req.user, id, startDatetime);
  }

  @Get('charts')
  @UseGuards(AuthGuard, RolesGuard)
  @Roles(RoleEnum.Admin)
  charts() {
    return this.meetingService.charts();
  }

  @Post()
  @UseGuards(AuthGuard, RolesGuard)
  @Roles(RoleEnum.User, RoleEnum.Admin)
  createMeeting(
    @Body() meeting: createMeetingDto,
    @Req() req: RequestT,
  ): Promise<Meeting | HttpException> {
    return this.meetingService.create(meeting, req);
  }

  @Post('join/:id/:startDatetime')
  @UseGuards(AuthGuard, RolesGuard)
  @Roles(RoleEnum.User, RoleEnum.Doctor, RoleEnum.Admin)
  joinMeeting(
    @Req() req: RequestT,
    @Res() res: Response,
    @Param('id') id: number,
    @Param('startDatetime') startDatetime: Date,
  ) {
    return this.meetingService.joinMeeting(req, res, id, startDatetime);
  }

  @Post('create-preference/:doctorId')
  @UseGuards(AuthGuard, RolesGuard)
  @Roles(RoleEnum.User, RoleEnum.Doctor, RoleEnum.Admin)
  createPreference(
    @Body('startDatetime') startDatetime: string,
    @Param('doctorId', ParseIntPipe) doctorId: number,
    @Headers('x-idempotency-key') idKey: string,
    @Req() req: RequestT,
  ): Promise<any | HttpException> {
    return this.meetingService.createPreference(
      req.user.id,
      doctorId,
      startDatetime,
      idKey,
    );
  }

  @Post('demo-payment/approve')
  @UseGuards(AuthGuard, RolesGuard)
  @Roles(RoleEnum.User, RoleEnum.Admin)
  async approveDemoPayment(@Body('token') token: string, @Req() req: RequestT) {
    const paymentId = await this.paymentService.approveDemoCheckout(
      token,
      req.user.id,
    );
    return { paymentId };
  }

  @Patch(':id/:startDatetime')
  @UseGuards(AuthGuard, RolesGuard)
  @Roles(RoleEnum.User, RoleEnum.Doctor, RoleEnum.Admin)
  updateMeeting(
    @Param('id') id: number,
    @Param('startDatetime') startDatetime: Date,
    @Body() meeting: updateMeetingDto,
    @Req() req: RequestT,
  ) {
    return this.meetingService.update(req.user, id, startDatetime, meeting);
  }

  @Patch('repr/:id/:startDatetime')
  @UseGuards(AuthGuard, RolesGuard)
  @Roles(RoleEnum.User, RoleEnum.Admin)
  reprMeeting(
    @Param('id') id: number,
    @Param('startDatetime') startDatetime: Date,
    @Body() meeting: updateMeetingDto,
    @Req() req: RequestT,
  ) {
    return this.meetingService.repr(req.user, id, startDatetime, meeting);
  }

  @Patch('cancel/:id/:startDatetime')
  @UseGuards(AuthGuard, RolesGuard)
  @Roles(RoleEnum.User, RoleEnum.Doctor, RoleEnum.Admin)
  cancelMeeting(
    @Param('id') id: number,
    @Param('startDatetime') startDatetime: Date,
    @Req() req: RequestT,
  ) {
    return this.meetingService.cancel(req.user, id, startDatetime);
  }

  @Patch('finish/:id/:startDatetime')
  @UseGuards(AuthGuard, RolesGuard)
  @Roles(RoleEnum.User, RoleEnum.Doctor, RoleEnum.Admin)
  finishMeeting(
    @Param('id') id: number,
    @Param('startDatetime') startDatetime: Date,
    @Req() req: RequestT,
  ): Promise<Meeting | HttpException> {
    return this.meetingService.finish(req.user, id, startDatetime);
  }
}
