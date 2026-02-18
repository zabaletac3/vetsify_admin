import { Injectable, BadRequestException } from '@nestjs/common';
import { BankAccount, BankAccountType } from '@shared/enum/supplier.enum';
import { UploadFilesService } from 'src/modules/upload-files/upload-files.service';

import { PaymentDocument } from '../../schemas/payment.schema';
import { IdentificationType, PaymentMethodType } from '../../enums/payment.enum';
import { ProcessPaymentFilesService } from '../process-payment-files.service';

@Injectable()
export class BbvaPaymentFileGeneratorService {
  constructor(
    private readonly uploadFilesService: UploadFilesService,
    private readonly processPaymentFilesService: ProcessPaymentFilesService,
  ) {}

  // Ejecutar el generador de archivo de pago bancario de BBVA por transferencia
  async execute(
    companyId: string,
    payments: PaymentDocument[],
    userId: string,
  ): Promise<{ url: string; fileName: string }> {
    try {
      // Se declaran las variables necesarias para el archivo de pago
      const direction1 = 'BOGOTA                              ';
      const direction2 = '                                    ';
      const limitYear = '0000';
      const limitMonth = '00';
      const limitDay = '00';

      const fileLines = [];

      for (const paymentData of payments) {
        // Se declaran las variables necesarias para el pago individual
        let nachaAccount = '';
        let nachaAccountType = '';
        let bbvaAccount = '';
        let bbvaAccountType = '';
        let bbvaOffice = '';
        let beneficiaryName = '';
        let beneficiaryEmail = '';
        let paymentConcept = '';
        let officeCode = '';
        let bankCode = '';

        // const paymentData = await this.paymentModel.findById(payment);

        const identificationNumber = this.ajustarAlfaNumerico(
          paymentData?.beneficiary?.identificationNumber?.toString() ?? '',
          15,
          '0',
          'left',
        );
        const identificationType = this.getIdentificationType(
          paymentData?.beneficiary?.identificationType,
        );
        // El digito de verificacion es 0 para todos excepto para el NIT
        let verificationDigit = '0';

        if (identificationType === '03') {
          verificationDigit = paymentData?.beneficiary?.verificationDigit || '0';
        }

        const paymentMethod = this.getPaymentMethod(paymentData.paymentMethod);

        paymentConcept = paymentData?.origin?.originType?.toString().toUpperCase() ?? '';

        beneficiaryName = paymentData?.beneficiary?.name;
        beneficiaryEmail = paymentData?.beneficiary?.email;

        // Se valida si el pago es por transferencia(Dejando la posibilidad de agregar otros medios de pago en el futuro)
        if (paymentData.paymentMethod === PaymentMethodType.TRANSFER) {
          // Obtener el código de banco
          bankCode = this.getBankCode(
            paymentData.beneficiary?.bankingInfo?.bankName as BankAccount,
          );
          // Se valida si el banco del beneficiario es BBVA
          if (paymentData.beneficiary?.bankingInfo?.bankName === BankAccount.BANCO_BBVA) {
            // Obtener el tipo de cuenta bancaria
            const _banckAccountType = this.getBankAccountType(
              paymentData.beneficiary?.bankingInfo?.accountType as BankAccountType,
            );
            // Obtener el número de cuenta bancaria
            const _bankAccount = paymentData.beneficiary?.bankingInfo?.accountNumber;

            // Se asignan los valores a las variables
            bbvaAccountType = _banckAccountType + '00';
            bbvaOffice = '0' + _bankAccount.slice(0, 3);
            bbvaAccount = bbvaOffice + '00' + bbvaAccountType + _bankAccount.slice(-6);
            nachaAccountType = '00';
            nachaAccount = '00000000000000000';
          } else {
            // Se asignan los valores a las variables para otros bancos
            bbvaAccount = '0000000000000000';
            nachaAccountType = this.getBankAccountType(
              paymentData.beneficiary?.bankingInfo?.accountType as BankAccountType,
            );
            nachaAccount = paymentData.beneficiary?.bankingInfo?.accountNumber;
          }

          const paymentValue = paymentData.approvedAmount;
          //se agrega 2 ceros al valor aprobado para tener 2 decimales y se ajusta a la longitud requerida
          const paymentValueFormatted = this.ajustarAlfaNumerico(
            paymentValue.toString() + '00',
            15,
            '0',
            'left',
          );

          // Se ajustan los valores a la longitud requerida
          nachaAccount = this.ajustarAlfaNumerico(nachaAccount, 17);
          beneficiaryName = this.ajustarAlfaNumerico(beneficiaryName, 36);
          beneficiaryEmail = this.ajustarAlfaNumerico(beneficiaryEmail, 48);
          if (paymentConcept !== '') {
            paymentConcept = this.ajustarAlfaNumerico(paymentConcept, 40);
          }

          // Se obtiene la oficina de pago
          officeCode = this.getOfficeCode(paymentData.paymentMethod);

          // Se genera la línea del archivo
          const fileLine = `${identificationType}${identificationNumber}${verificationDigit}${paymentMethod}${bankCode}${bbvaAccount}${nachaAccountType}${nachaAccount}${paymentValueFormatted}${limitYear}${limitMonth}${limitDay}${officeCode}${beneficiaryName}${direction1}${direction2}${beneficiaryEmail}${paymentConcept}`;

          fileLines.push(fileLine);
        }
      }

      const suffix = companyId.slice(-4).toUpperCase();
      const random = Math.random().toString(36).substring(2, 5).toUpperCase();

      const fileName = `PAY-BBVA-${suffix}${random}.txt`;

      // Generar contenido del archivo
      const fileContent = fileLines.join('\r\n');
      const buffer = Buffer.from(fileContent, 'utf8');

      // Subir a S3
      const url = await this.uploadFilesService.uploadGeneratedFile(
        buffer,
        fileName,
        'companies', // entityType (como manejas tu estructura)
        companyId,
        'bank-files', // bucketFolder (puedes poner lo que quieras)
      );

      await this.processPaymentFilesService.execute(
        {
          documentUrl: url,
          documentName: fileName,
          payments: payments,
          dateAt: new Date(),
        },
        userId,
      );

      return { url: url, fileName: fileName };
    } catch (error) {
      throw new BadRequestException(`ERROR_GENERATING_BANK_FILE`);
    }
  }

  // Generar un archivo de texto con las lineas del archivo y las guardo en la carpeta de este documento
  // async generateFile(fileName: string, fileLines: string[]): Promise<string> {
  //   const filePath = path.join(process.cwd(), 'files', fileName);

  //   // Crear carpeta si no existe
  //   await fs.mkdir(path.dirname(filePath), { recursive: true });

  //   // Usar CRLF para salto de linea
  //   const fileContent = fileLines.join('\r\n');

  //   await fs.writeFile(filePath, fileContent, 'utf8');

  //   return filePath;
  // }

  // Map de tipos de cuenta bancaria
  private readonly accountTypeMap: Record<BankAccountType, string> = {
    [BankAccountType.CHECKING]: '01',
    [BankAccountType.SAVINGS]: '02',
  };

  // Obtener el tipo de cuenta bancaria
  private getBankAccountType(type: BankAccountType): string {
    return this.accountTypeMap[type] ?? '00';
  }

  // Ajustar texto alfanumérico a la longitud requerida
  private ajustarAlfaNumerico(
    text: string,
    length: number,
    paddingCharacter: string = ' ',
    direction: 'left' | 'right' = 'right',
  ) {
    if (text.length > length) {
      throw new BadRequestException(
        `TEXT_LENGTH_EXCEEDED:"${text}" supera la longitud permitida (${length})`,
      );
    }

    const lengthToFill = length - text.length;

    if (direction === 'left') {
      return paddingCharacter.repeat(lengthToFill) + text;
    } else {
      return text + paddingCharacter.repeat(lengthToFill);
    }
  }

  // Map de oficinas de pago
  private readonly officeCodeMap: Record<PaymentMethodType, string> = {
    [PaymentMethodType.TRANSFER]: '0000',
    [PaymentMethodType.CHECK]: '',
    [PaymentMethodType.DEPOSIT]: '',
    [PaymentMethodType.PSE]: '',
    [PaymentMethodType.CARD]: '',
    [PaymentMethodType.CASH]: '',
    [PaymentMethodType.APPLIED_ADVANCE]: '',
  };

  // Obtener la oficina de pago
  private getOfficeCode(type: PaymentMethodType): string {
    return this.officeCodeMap[type] ?? '9999';
  }

  // Map de tipos de identificación
  private readonly identificationTypeMap: Record<IdentificationType, string> = {
    [IdentificationType.CC]: '01',
    [IdentificationType.CE]: '02',
    [IdentificationType.NIT]: '03',
    [IdentificationType.TI]: '04',
    [IdentificationType.PASSPORT]: '05',
    [IdentificationType.OTHER]: '99',
  };

  // Obtener el tipo de identificación
  private getIdentificationType(type: IdentificationType): string {
    return this.identificationTypeMap[type] ?? '99';
  }

  // Map de formas de pago
  private readonly paymentMethodMap: Record<PaymentMethodType, string> = {
    [PaymentMethodType.TRANSFER]: '1',
    [PaymentMethodType.CHECK]: '2',
    [PaymentMethodType.DEPOSIT]: '',
    [PaymentMethodType.PSE]: '',
    [PaymentMethodType.CARD]: '',
    [PaymentMethodType.CASH]: '3',
    [PaymentMethodType.APPLIED_ADVANCE]: '',
  };

  // Obtener el medio de pago
  private getPaymentMethod(type: PaymentMethodType): string {
    return this.paymentMethodMap[type] ?? '0';
  }

  // Map de bancos de pago
  private readonly bankMap: Record<BankAccount, string> = {
    [BankAccount.BANCO_DE_BOGOTA]: '0001',
    [BankAccount.BANCO_BBVA]: '0013',
    [BankAccount.BANCO_DE_OCCIDENTE]: '0023',
    [BankAccount.BANCO_DE_POPULAR]: '0002',
    [BankAccount.BANCO_DE_RAIZ]: '9999',
    [BankAccount.BANCO_DE_SANTANDER]: '0006',
    [BankAccount.BANCO_DAVIVIENDA]: '0051',
    [BankAccount.BANCO_FALABELLA]: '0062',
    [BankAccount.BANCO_FRANCISCO_DE_PAULA]: '9999',
    [BankAccount.BANCO_GITEN]: '9999',
    [BankAccount.BANCO_PICHINCHA]: '0034',
  };

  // Obtener el código de banco
  private getBankCode(type: BankAccount): string {
    return this.bankMap[type] ?? '9999';
  }
}
