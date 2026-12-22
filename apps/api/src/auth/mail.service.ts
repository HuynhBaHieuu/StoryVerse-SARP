import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { createTransport, type Transporter } from 'nodemailer';

/** Sends through SMTP_URL; without it, mails are written to the log (local dev). */
@Injectable()
export class MailService {
  private readonly log = new Logger(MailService.name);
  private readonly transport: Transporter | null;
  private readonly from: string;

  constructor(config: ConfigService) {
    const url = config.get<string>('SMTP_URL');
    this.transport = url ? createTransport(url) : null;
    this.from = config.get<string>('MAIL_FROM') || 'StoryVerse <no-reply@storyverse.local>';
  }

  async send(to: string, subject: string, html: string, text: string) {
    if (!this.transport) {
      this.log.warn(`SMTP_URL is not set; mail to ${to} not sent.\n${subject}\n${text}`);
      return;
    }
    await this.transport.sendMail({ from: this.from, to, subject, html, text });
  }
}
