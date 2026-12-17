import {
  Injectable,
  InternalServerErrorException,
  Logger,
  OnModuleDestroy,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import nodemailer from 'nodemailer';
import type { EmailOutboxMessage } from '../../email/email-outbox-message.js';
import { EmailDeliveryError } from '../../email/email-delivery.error.js';

@Injectable()
export class SmtpVerificationEmailSender implements OnModuleDestroy {
  private readonly logger = new Logger(SmtpVerificationEmailSender.name);
  private transporter?: ReturnType<typeof nodemailer.createTransport>;

  constructor(private readonly config: ConfigService) {}

  async deliver(message: EmailOutboxMessage): Promise<void> {
    const frontendUrl = (
      this.config.get<string>('FRONTEND_URL') ?? 'http://localhost:5173'
    ).replace(/\/+$/, '');
    const escapeHtml = (value: string) =>
      value.replace(/[&<>"']/g, (character) =>
        ({
          '&': '&amp;',
          '<': '&lt;',
          '>': '&gt;',
          '"': '&quot;',
          "'": '&#39;',
        })[character] ?? character,
      );

    switch (message.kind) {
      case 'verification': {
        const verificationUrl = `${frontendUrl}/?verify=${encodeURIComponent(message.token)}`;
        const firstName = escapeHtml(message.firstName);
        await this.sendEmail(message.kind, {
          to: message.email,
          subject: 'Verifica tu correo institucional | IdeAgora',
          text: `Hola ${message.firstName}, confirma tu correo institucional en este enlace: ${verificationUrl}. El enlace vence en 24 horas.`,
          html: `<p>Hola ${firstName},</p><p>Confirma tu correo institucional para activar tu cuenta de IdeAgora.</p><p><a href="${verificationUrl}">Verificar correo</a></p><p>Este enlace vence en 24 horas.</p>`,
        });
        return;
      }
      case 'password-reset': {
        const resetUrl = `${frontendUrl}/restablecer-contrasena?token=${encodeURIComponent(message.token)}`;
        const firstName = escapeHtml(message.firstName);
        await this.sendEmail(message.kind, {
          to: message.email,
          subject: 'Restablece tu contraseña | IdeAgora',
          text: `Hola ${message.firstName}, recibimos una solicitud para restablecer tu contraseña de IdeAgora. Usa este enlace: ${resetUrl}. El enlace vence en 30 minutos y solo puede usarse una vez. Si no fuiste tú, ignora este correo.`,
          html: `<p>Hola ${firstName},</p><p>Recibimos una solicitud para restablecer tu contraseña de IdeAgora.</p><p><a href="${resetUrl}">Restablecer contraseña</a></p><p>Este enlace vence en 30 minutos y solo puede usarse una vez. Si no fuiste tú, ignora este correo.</p>`,
        });
        return;
      }
      case 'admin-invitation': {
        const setupUrl = `${frontendUrl}/?admin-setup=${encodeURIComponent(message.token)}`;
        const firstName = escapeHtml(message.firstName);
        const universityName = escapeHtml(message.universityName);
        await this.sendEmail(message.kind, {
          to: message.email,
          subject: `Invitación de administración | ${message.universityName}`,
          text: `Hola ${message.firstName}, fuiste invitado a administrar ${message.universityName} en IdeAgora. Acepta el cargo y asigna tu contraseña: ${setupUrl}. El enlace vence en 72 horas.`,
          html: `<p>Hola ${firstName},</p><p>Fuiste invitado a representar a <strong>${universityName}</strong> como administrador local en IdeAgora.</p><p><a href="${setupUrl}">Aceptar el cargo y asignar contraseña</a></p><p>Este enlace vence en 72 horas.</p>`,
        });
        return;
      }
      case 'user-status': {
        const suspended = message.status === 'SUSPENDED';
        const statusText = suspended ? 'suspendida' : 'reactivada';
        const duration = suspended
          ? message.endsAt
            ? `hasta el ${new Date(message.endsAt).toLocaleString('es-EC', {
                timeZone: 'America/Guayaquil',
              })}`
            : 'de forma permanente'
          : '';
        const firstName = escapeHtml(message.firstName);
        const reason = escapeHtml(message.reason);
        const actorName = escapeHtml(message.actorName);
        const durationText = escapeHtml(duration);
        await this.sendEmail(message.kind, {
          to: message.email,
          subject: `Tu cuenta fue ${statusText} | IdeAgora`,
          text: `Hola ${message.firstName}, tu cuenta de IdeAgora fue ${statusText}${duration ? ` ${duration}` : ''}. Motivo: ${message.reason}. Acción realizada por: ${message.actorName}.`,
          html: `<p>Hola ${firstName},</p><p>Tu cuenta de IdeAgora fue <strong>${statusText}</strong>${duration ? ` ${durationText}` : ''}.</p><p><strong>Motivo:</strong> ${reason}</p><p>Acción realizada por: ${actorName}.</p>`,
        });
      }
    }
  }

  onModuleDestroy(): void {
    this.transporter?.close();
  }

  private async sendEmail(
    kind: EmailOutboxMessage['kind'],
    message: { to: string; subject: string; text: string; html: string },
  ): Promise<void> {
    const startedAt = performance.now();
    try {
      const username = this.config.get<string>('MAIL_USER');
      await this.getTransporter().sendMail({
        from: this.config.get<string>('MAIL_FROM') ?? username,
        ...message,
      });
      this.logger.log(
        `Brevo aceptó el correo ${kind} en ${Math.round(performance.now() - startedAt)} ms.`,
      );
    } catch (error) {
      const elapsedMs = Math.round(performance.now() - startedAt);
      const responseCode =
        error instanceof Error &&
        'responseCode' in error &&
        typeof error.responseCode === 'number'
          ? error.responseCode
          : undefined;
      const errorCode =
        error instanceof Error && 'code' in error && typeof error.code === 'string'
          ? error.code
          : undefined;
      this.logger.error(
        `Falló el envío SMTP ${kind} después de ${elapsedMs} ms${responseCode ? ` (respuesta ${responseCode})` : ''}${errorCode ? ` (${errorCode})` : ''}.`,
      );
      throw new EmailDeliveryError(kind, responseCode, errorCode);
    }
  }

  private getTransporter(): ReturnType<typeof nodemailer.createTransport> {
    if (this.transporter) {
      return this.transporter;
    }

    const host = this.config.get<string>('MAIL_HOST');
    const username = this.config.get<string>('MAIL_USER');
    const password = this.config.get<string>('MAIL_PASSWORD');
    const from = this.config.get<string>('MAIL_FROM') ?? username;
    if (!host || !username || !password || !from) {
      throw new InternalServerErrorException(
        'El servicio de correo no está configurado.',
      );
    }

    const port = Number(this.config.get<string>('MAIL_PORT') ?? 587);
    const secure =
      this.config.get<string>('MAIL_SECURE') === 'true' || port === 465;
    this.transporter = nodemailer.createTransport({
      host,
      port,
      secure,
      pool: true,
      maxConnections: 3,
      maxMessages: 100,
      connectionTimeout: 10_000,
      greetingTimeout: 10_000,
      socketTimeout: 30_000,
      auth: { user: username, pass: password },
    });
    return this.transporter;
  }
}
