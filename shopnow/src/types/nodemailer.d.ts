declare module "nodemailer" {
  export interface TransporterOptions {
    host: string;
    port: number;
    secure?: boolean;
    auth?: {
      user: string;
      pass: string;
    };
    connectionTimeout?: number;
    greetingTimeout?: number;
    socketTimeout?: number;
  }

  export interface SendMailOptions {
    from?: string;
    to: string | string[];
    subject: string;
    html?: string;
    text?: string;
    replyTo?: string;
    headers?: Record<string, string>;
    attachments?: Array<{
      filename: string;
      content: Buffer | string;
      cid?: string;
    }>;
  }

  export interface SentMessageInfo {
    messageId?: string;
    accepted?: string[];
    rejected?: string[];
    response?: string;
  }

  export interface Transporter {
    sendMail(options: SendMailOptions): Promise<SentMessageInfo>;
  }

  const nodemailer: {
    createTransport(options: TransporterOptions): Transporter;
  };

  export default nodemailer;
}
