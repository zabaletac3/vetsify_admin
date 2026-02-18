import { Body, Controller, Post, Version } from '@nestjs/common';
import { ApiBody, ApiOkResponse, ApiOperation, ApiTags } from '@nestjs/swagger';
import { SupplierGetInformationByRutDto } from '@shared/dtos/suppliers/supplier-get-information-by-rut.dto';

import { RutExtractionService } from './rut-extraction.service';

@ApiTags('suppliers')
@Controller('suppliers')
export class RutExtractionController {
  constructor(private readonly rutExtractionService: RutExtractionService) {}

  @Post('rut/extract')
  @Version('1')
  @ApiOperation({
    summary: 'Extraer información de un RUT colombiano',
    description:
      'Recibe la URL pública de un RUT en PDF y retorna los datos extraídos. Incluye "schema" (objeto listo para enviar al endpoint de creación de proveedor), schemaFields, extraFields, confidence, warnings y extractedAt.',
  })
  @ApiBody({ type: SupplierGetInformationByRutDto })
  @ApiOkResponse({
    description: 'Datos extraídos del RUT. Use "schema" para crear/actualizar el proveedor.',
    schema: {
      example: {
        schema: {
          name: 'EMPRESA EJEMPLO S.A.S',
          typeIdentification: 'nit',
          identificationNumber: '900123456',
          verificationDigit: '7',
          address: 'CL 123 45 67',
          city: 'BOGOTÁ D.C.',
          contactPhone: '6011234567',
          email: 'contacto@empresa.com',
          typeSupplier: 'legal_entity',
          certificateRUT: 'https://...',
          personType: 'juridica',
          department: 'CUNDINAMARCA',
          municipality: 'BOGOTÁ D.C.',
          ciiuCode: '6201',
          primaryActivity: {
            code: '6201',
            name: 'Actividades de desarrollo de sistemas informáticos',
            startDate: '01/01/2020',
          },
          taxRegime: 'ordinary',
          declarantStatus: 'declarant',
          isSelfRetainer: false,
          isLargeContributor: false,
          isRetentionExempt: false,
          taxResponsibilities: [
            { code: '01', name: 'Descripción código 01' },
            { code: '14', name: 'Informante de exógena' },
          ],
          rutStatus: 'ACTIVO',
          rutRegistrationDate: '01/01/2020',
        },
        schemaFields: {
          name: 'EMPRESA EJEMPLO S.A.S',
          typeIdentification: 'nit',
          identificationNumber: '900123456',
          verificationDigit: '7',
          address: 'CL 123 45 67',
          city: 'BOGOTÁ D.C.',
          contactPhone: '6011234567',
          email: 'contacto@empresa.com',
          typeSupplier: 'legal_entity',
          certificateRUT: 'https://...',
        },
        extraFields: {
          personType: 'juridica',
          department: 'CUNDINAMARCA',
          municipality: 'BOGOTÁ D.C.',
          ciiuCode: '6201',
          primaryActivity: {
            code: '6201',
            name: 'Actividades de desarrollo de sistemas informáticos',
            startDate: '01/01/2020',
          },
          taxRegime: 'ordinary',
          declarantStatus: 'declarant',
          isSelfRetainer: false,
          isLargeContributor: false,
          isRetentionExempt: false,
          taxResponsibilities: [
            { code: '01', name: 'Descripción código 01' },
            { code: '14', name: 'Informante de exógena' },
          ],
          rutStatus: 'ACTIVO',
          rutRegistrationDate: '01/01/2020',
        },
        confidence: 0.95,
        warnings: [],
        extractedAt: '2026-02-14T00:00:00.000Z',
      },
    },
  })
  async extractRut(@Body() dto: SupplierGetInformationByRutDto) {
    return this.rutExtractionService.extractFromUrl(dto.rutUrl);
  }
}
