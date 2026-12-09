import { HttpException, HttpStatus, Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { JwtService } from '@nestjs/jwt';
import MercadoPagoConfig, { Payment, Preference } from 'mercadopago';
import { v4 as uuid } from 'uuid';
import { jwtConstants } from 'src/auth/constants';

// Distinta de la de sesion: un comprobante no puede usarse para iniciar sesion
const PAYMENT_SECRET = `${jwtConstants.secret}:payment`;

export interface Booking {
  userId: number;
  doctorId: number;
  startDatetime: string;
  price: number;
}

export interface CheckoutDetail extends Booking {
  title: string;
}

/**
 * Cobro de los turnos. Con PAYMENT_MODE=demo el pago se simula, sin contactar a
 * Mercado Pago. Con cualquier otro valor se usa Mercado Pago y el pago se
 * verifica contra su API antes de dar el turno por pagado.
 */
@Injectable()
export class PaymentService {
  constructor(
    private configService: ConfigService,
    private jwtService: JwtService,
  ) {}

  get isDemo(): boolean {
    return this.configService.get('PAYMENT_MODE') === 'demo';
  }

  async createCheckout(detail: CheckoutDetail, idempotencyKey?: string) {
    const frontendUrl = this.configService.get<string>('FRONTEND_URL');

    if (this.isDemo) {
      const token = await this.sign({ ...detail, kind: 'demo-checkout' });
      return {
        id: `demo-${uuid()}`,
        init: `${frontendUrl}/demo-checkout?token=${token}`,
      };
    }

    const back = `${frontendUrl}/doctors/${detail.doctorId}`;
    const result = await new Preference(this.client()).create({
      body: {
        items: [
          {
            id: uuid(),
            title: detail.title,
            quantity: 1,
            currency_id: 'ARS',
            unit_price: detail.price,
          },
        ],
        external_reference: this.reference(detail),
        back_urls: { success: back, failure: back, pending: back },
        // Mercado Pago solo acepta auto_return con URLs publicas https
        ...(back.startsWith('https://') ? { auto_return: 'approved' } : {}),
        payment_methods: { installments: 1 },
      },
      requestOptions: { idempotencyKey },
    });

    return { id: result.id, init: result.sandbox_init_point };
  }

  /** Datos que muestra la pantalla de pago simulado. */
  async readDemoCheckout(token: string): Promise<CheckoutDetail> {
    const { title, doctorId, userId, startDatetime, price } = await this.verify(
      token,
      'demo-checkout',
    );
    return { title, doctorId, userId, startDatetime, price };
  }

  /** Aprueba un pago simulado y devuelve su comprobante. */
  async approveDemoCheckout(token: string, userId: number): Promise<string> {
    const detail = await this.readDemoCheckout(token);
    if (detail.userId !== userId) this.reject();
    return this.sign({ ...detail, kind: 'demo-payment', ref: uuid() });
  }

  /**
   * Lanza un error si el comprobante no corresponde a este turno. Devuelve el
   * identificador del pago.
   */
  async assertPaid(paymentId: string, booking: Booking): Promise<string> {
    if (!paymentId) this.reject();

    if (this.isDemo) {
      const paid = await this.verify(paymentId, 'demo-payment');
      if (
        this.reference(paid) !== this.reference(booking) ||
        paid.price !== booking.price
      ) {
        this.reject();
      }
      return `demo:${paid.ref}`;
    }

    const payment = await new Payment(this.client()).get({ id: paymentId });
    if (
      payment.status !== 'approved' ||
      payment.external_reference !== this.reference(booking) ||
      payment.transaction_amount < booking.price
    ) {
      this.reject();
    }
    return `mp:${payment.id}`;
  }

  private reference({ userId, doctorId, startDatetime }: Booking): string {
    return `${userId}|${doctorId}|${new Date(startDatetime).toISOString()}`;
  }

  private client() {
    return new MercadoPagoConfig({
      accessToken: this.configService.get<string>('MP_ACCESS_TOKEN'),
    });
  }

  private sign(payload: object): Promise<string> {
    return this.jwtService.signAsync(payload, {
      secret: PAYMENT_SECRET,
      expiresIn: '1h',
    });
  }

  private async verify(
    token: string,
    kind: string,
  ): Promise<CheckoutDetail & { ref?: string }> {
    if (!this.isDemo) this.reject();
    try {
      const payload = await this.jwtService.verifyAsync(token, {
        secret: PAYMENT_SECRET,
      });
      if (payload.kind === kind) return payload;
    } catch {
      // token vencido o adulterado
    }
    this.reject();
  }

  private reject(): never {
    throw new HttpException(
      'No se pudo verificar el pago',
      HttpStatus.PAYMENT_REQUIRED,
    );
  }
}
