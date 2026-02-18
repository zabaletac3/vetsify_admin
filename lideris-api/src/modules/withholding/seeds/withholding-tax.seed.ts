import {
  RetentionTaxType,
  TaxpayerCategory,
  DeclarantStatus,
  RateUnit,
  SpecialRateType,
} from '../enums/withholding.enum';
import { WithholdingTaxConcept } from '../schemas/withholding-tax-concept.schema';

/**
 * Seed: Tabla de Retención en la Fuente — Año gravable 2026
 * UVT 2026 = $52,374
 */

const UVT = 52_374;
const TAX_YEAR = 2026;

const base = (uvt: number) => ({ uvt, value: uvt * UVT });
const flat = (status: DeclarantStatus, rate: number): any => ({
  declarantStatus: status,
  rate,
  specialRateType: SpecialRateType.FLAT,
});
const NOT_APPLICABLE = DeclarantStatus.NOT_APPLICABLE;
const DECLARANT = DeclarantStatus.DECLARANT;
const NO_DECLARANT = DeclarantStatus.NON_DECLARANT;

export const WITHHOLDING_TAX_SEED_2026: Partial<WithholdingTaxConcept>[] = [
  // ═══════════════════════════════════════════════════════════
  // BIENES RAÍCES
  // ═══════════════════════════════════════════════════════════

  {
    code: 'REAL_ESTATE_HOUSING_BASE',
    name: 'Adquisición de bienes raíces para uso de vivienda de habitación por las primeras 10.000 UVT',
    description: 'Aplica sobre el valor de las primeras 10.000 UVT en compra de vivienda.',
    taxType: RetentionTaxType.INCOME,
    appliesTo: TaxpayerCategory.BOTH,
    rateUnit: RateUnit.PERCENTAGE,
    minimumBase: base(10),
    rates: [flat(NOT_APPLICABLE, 1)],
    legalArticle: 'Art. 401 ET',
    decree: 'Decreto 0572 de 2025',
    exogenaConceptCode: '5007',
    suggestedCiiuCodes: ['6810', '6820', '4100'],
    taxYear: TAX_YEAR,
    uvtValue: UVT,
    isActive: true,
    notes: 'Primeras 10.000 UVT al 1%. Antes eran 20.000 UVT.',
  },
  {
    code: 'REAL_ESTATE_HOUSING_EXCESS',
    name: 'Adquisición de bienes raíces para uso de vivienda de habitación — exceso de 10.000 UVT',
    description: 'Aplica sobre el excedente de 10.000 UVT en compra de vivienda.',
    taxType: RetentionTaxType.INCOME,
    appliesTo: TaxpayerCategory.BOTH,
    rateUnit: RateUnit.PERCENTAGE,
    minimumBase: base(10),
    rates: [flat(NOT_APPLICABLE, 2.5)],
    legalArticle: 'Art. 401 ET',
    decree: 'Decreto 0572 de 2025',
    exogenaConceptCode: '5007',
    suggestedCiiuCodes: ['6810', '6820', '4100'],
    taxYear: TAX_YEAR,
    uvtValue: UVT,
    isActive: true,
    notes: 'Al excedente de 10.000 UVT se aplica 2.5%.',
  },
  {
    code: 'REAL_ESTATE_NON_HOUSING',
    name: 'Adquisición de bienes raíces para uso diferente a vivienda de habitación',
    description:
      'Pagador persona jurídica, sociedad de hecho o persona natural agente de retención según Art. 368-2 ET.',
    taxType: RetentionTaxType.INCOME,
    appliesTo: TaxpayerCategory.BOTH,
    rateUnit: RateUnit.PERCENTAGE,
    minimumBase: base(10),
    rates: [flat(NOT_APPLICABLE, 2.5)],
    legalArticle: 'Art. 368-2 ET',
    exogenaConceptCode: '5007',
    suggestedCiiuCodes: ['6810', '6820', '4100'],
    taxYear: TAX_YEAR,
    uvtValue: UVT,
    isActive: true,
  },

  // ═══════════════════════════════════════════════════════════
  // VEHÍCULOS
  // ═══════════════════════════════════════════════════════════

  {
    code: 'VEHICLE_PURCHASE',
    name: 'Adquisición de vehículos',
    taxType: RetentionTaxType.INCOME,
    appliesTo: TaxpayerCategory.BOTH,
    rateUnit: RateUnit.PERCENTAGE,
    minimumBase: base(10),
    rates: [flat(NOT_APPLICABLE, 1)],
    exogenaConceptCode: '5007',
    suggestedCiiuCodes: ['4511', '4512'],
    taxYear: TAX_YEAR,
    uvtValue: UVT,
    isActive: true,
  },

  // ═══════════════════════════════════════════════════════════
  // ARRENDAMIENTOS
  // ═══════════════════════════════════════════════════════════

  {
    code: 'LEASE_REAL_ESTATE',
    name: 'Arrendamiento de bienes inmuebles (declarantes y no declarantes)',
    taxType: RetentionTaxType.INCOME,
    appliesTo: TaxpayerCategory.BOTH,
    rateUnit: RateUnit.PERCENTAGE,
    minimumBase: base(10),
    rates: [flat(NOT_APPLICABLE, 3.5)],
    exogenaConceptCode: '5005',
    suggestedCiiuCodes: ['6810', '6820'],
    taxYear: TAX_YEAR,
    uvtValue: UVT,
    isActive: true,
  },
  {
    code: 'LEASE_MOVABLE_PROPERTY',
    name: 'Arrendamiento de bienes muebles',
    taxType: RetentionTaxType.INCOME,
    appliesTo: TaxpayerCategory.BOTH,
    rateUnit: RateUnit.PERCENTAGE,
    minimumBase: base(0),
    rates: [flat(NOT_APPLICABLE, 4)],
    exogenaConceptCode: '5005',
    suggestedCiiuCodes: ['7710', '7721', '7730'],
    taxYear: TAX_YEAR,
    uvtValue: UVT,
    isActive: true,
  },

  // ═══════════════════════════════════════════════════════════
  // JUEGOS, LOTERÍAS, APUESTAS
  // ═══════════════════════════════════════════════════════════

  {
    code: 'GAMBLING_INDEPENDENT',
    name: 'Colocación independiente de juegos de suerte y azar',
    taxType: RetentionTaxType.INCOME,
    appliesTo: TaxpayerCategory.BOTH,
    rateUnit: RateUnit.PERCENTAGE,
    minimumBase: base(5),
    rates: [flat(NOT_APPLICABLE, 3)],
    exogenaConceptCode: '5009',
    suggestedCiiuCodes: ['9200'],
    taxYear: TAX_YEAR,
    uvtValue: UVT,
    isActive: true,
  },
  {
    code: 'LOTTERY_GAMBLING',
    name: 'Loterías, rifas, apuestas y similares',
    taxType: RetentionTaxType.INCOME,
    appliesTo: TaxpayerCategory.BOTH,
    rateUnit: RateUnit.PERCENTAGE,
    minimumBase: base(48),
    rates: [flat(NOT_APPLICABLE, 20)],
    exogenaConceptCode: '5009',
    suggestedCiiuCodes: ['9200'],
    taxYear: TAX_YEAR,
    uvtValue: UVT,
    isActive: true,
  },

  // ═══════════════════════════════════════════════════════════
  // COMISIONES
  // ═══════════════════════════════════════════════════════════

  {
    code: 'COMMISSION_STOCK_EXCHANGE',
    name: 'Comisiones Bolsa de Valores',
    taxType: RetentionTaxType.INCOME,
    appliesTo: TaxpayerCategory.BOTH,
    rateUnit: RateUnit.PERCENTAGE,
    minimumBase: base(0),
    rates: [flat(NOT_APPLICABLE, 3)],
    exogenaConceptCode: '5003',
    suggestedCiiuCodes: ['6611', '6612'],
    taxYear: TAX_YEAR,
    uvtValue: UVT,
    isActive: true,
  },
  {
    code: 'COMMISSION_FINANCIAL',
    name: 'Comisiones sector financiero',
    taxType: RetentionTaxType.INCOME,
    appliesTo: TaxpayerCategory.BOTH,
    rateUnit: RateUnit.PERCENTAGE,
    minimumBase: base(0),
    rates: [flat(NOT_APPLICABLE, 11)],
    exogenaConceptCode: '5003',
    suggestedCiiuCodes: ['6419', '6499'],
    taxYear: TAX_YEAR,
    uvtValue: UVT,
    isActive: true,
  },

  // ═══════════════════════════════════════════════════════════
  // COMPRAS
  // ═══════════════════════════════════════════════════════════

  {
    code: 'PURCHASE_CARD',
    name: 'Compras con tarjeta débito o crédito',
    taxType: RetentionTaxType.INCOME,
    appliesTo: TaxpayerCategory.BOTH,
    rateUnit: RateUnit.PERCENTAGE,
    minimumBase: base(0),
    rates: [flat(NOT_APPLICABLE, 1.5)],
    exogenaConceptCode: '5007',
    suggestedCiiuCodes: ['4711', '4719', '4722'],
    taxYear: TAX_YEAR,
    uvtValue: UVT,
    isActive: true,
  },
  {
    code: 'PURCHASE_AGRO_NO_PROCESS',
    name: 'Compras de bienes o productos agrícolas o pecuarios sin procesamiento industrial',
    taxType: RetentionTaxType.INCOME,
    appliesTo: TaxpayerCategory.BOTH,
    rateUnit: RateUnit.PERCENTAGE,
    minimumBase: base(70),
    rates: [flat(NOT_APPLICABLE, 1.5)],
    exogenaConceptCode: '5007',
    suggestedCiiuCodes: ['0111', '0121', '0141'],
    taxYear: TAX_YEAR,
    uvtValue: UVT,
    isActive: true,
  },
  {
    code: 'PURCHASE_COFFEE',
    name: 'Compras de café pergamino o cereza',
    taxType: RetentionTaxType.INCOME,
    appliesTo: TaxpayerCategory.BOTH,
    rateUnit: RateUnit.PERCENTAGE,
    minimumBase: base(70),
    rates: [flat(NOT_APPLICABLE, 0.5)],
    exogenaConceptCode: '5007',
    suggestedCiiuCodes: ['0127'],
    taxYear: TAX_YEAR,
    uvtValue: UVT,
    isActive: true,
  },
  {
    code: 'PURCHASE_FUEL',
    name: 'Compras de combustibles derivados del petróleo',
    taxType: RetentionTaxType.INCOME,
    appliesTo: TaxpayerCategory.BOTH,
    rateUnit: RateUnit.PERCENTAGE,
    minimumBase: base(0),
    rates: [flat(NOT_APPLICABLE, 0.1)],
    exogenaConceptCode: '5007',
    suggestedCiiuCodes: ['4661', '4731'],
    taxYear: TAX_YEAR,
    uvtValue: UVT,
    isActive: true,
  },
  {
    code: 'PURCHASE_GENERAL_DEC',
    name: 'Compras generales (declarantes renta)',
    taxType: RetentionTaxType.INCOME,
    appliesTo: TaxpayerCategory.BOTH,
    rateUnit: RateUnit.PERCENTAGE,
    minimumBase: base(10),
    rates: [flat(DECLARANT, 2.5)],
    exogenaConceptCode: '5007',
    suggestedCiiuCodes: ['4610', '4620', '4711'],
    taxYear: TAX_YEAR,
    uvtValue: UVT,
    isActive: true,
  },
  {
    code: 'PURCHASE_GENERAL_NDEC',
    name: 'Compras generales (no declarantes renta)',
    taxType: RetentionTaxType.INCOME,
    appliesTo: TaxpayerCategory.BOTH,
    rateUnit: RateUnit.PERCENTAGE,
    minimumBase: base(10),
    rates: [flat(NO_DECLARANT, 3.5)],
    exogenaConceptCode: '5007',
    suggestedCiiuCodes: ['4610', '4620', '4711'],
    taxYear: TAX_YEAR,
    uvtValue: UVT,
    isActive: true,
  },
  {
    code: 'PURCHASE_GOLD',
    name: 'Compras de oro',
    taxType: RetentionTaxType.INCOME,
    appliesTo: TaxpayerCategory.BOTH,
    rateUnit: RateUnit.PERCENTAGE,
    minimumBase: base(0),
    rates: [flat(NOT_APPLICABLE, 3)],
    exogenaConceptCode: '5007',
    suggestedCiiuCodes: ['4662'],
    taxYear: TAX_YEAR,
    uvtValue: UVT,
    isActive: true,
  },

  // ═══════════════════════════════════════════════════════════
  // CONTRATOS
  // ═══════════════════════════════════════════════════════════

  {
    code: 'CONTRACT_CONSTRUCTION',
    name: 'Contratos de construcción y urbanización',
    taxType: RetentionTaxType.INCOME,
    appliesTo: TaxpayerCategory.BOTH,
    rateUnit: RateUnit.PERCENTAGE,
    minimumBase: base(10),
    rates: [flat(NOT_APPLICABLE, 2)],
    taxYear: TAX_YEAR,
    uvtValue: UVT,
    isActive: true,
  },
  {
    code: 'CONTRACT_PUBLIC_WORKS_CONSULTING',
    name: 'Contratos de consultoría de obras públicas',
    taxType: RetentionTaxType.INCOME,
    appliesTo: TaxpayerCategory.BOTH,
    rateUnit: RateUnit.PERCENTAGE,
    minimumBase: base(0),
    rates: [flat(NOT_APPLICABLE, 2)],
    taxYear: TAX_YEAR,
    uvtValue: UVT,
    isActive: true,
  },
  {
    code: 'CONTRACT_INFRA_CONSULTING_NDEC',
    name: 'Contratos de consultoría en ingeniería de proyectos de infraestructura y edificaciones — personas naturales no declarantes',
    taxType: RetentionTaxType.INCOME,
    appliesTo: TaxpayerCategory.NATURAL_PERSON,
    rateUnit: RateUnit.PERCENTAGE,
    minimumBase: base(0),
    rates: [flat(NO_DECLARANT, 10)],
    taxYear: TAX_YEAR,
    uvtValue: UVT,
    isActive: true,
  },
  {
    code: 'CONTRACT_INFRA_CONSULTING_DEC',
    name: 'Contratos de consultoría en ingeniería de proyectos de infraestructura y edificaciones — declarantes',
    taxType: RetentionTaxType.INCOME,
    appliesTo: TaxpayerCategory.BOTH,
    rateUnit: RateUnit.PERCENTAGE,
    minimumBase: base(0),
    rates: [flat(DECLARANT, 6)],
    taxYear: TAX_YEAR,
    uvtValue: UVT,
    isActive: true,
  },

  // ═══════════════════════════════════════════════════════════
  // SOFTWARE / INFORMÁTICA
  // ═══════════════════════════════════════════════════════════

  {
    code: 'SOFTWARE_DEV_CONDITIONAL',
    name: 'Diseño, desarrollo, implementación y consultoría en programas de informática — tarifa condicional',
    description:
      'La tarifa depende de si el beneficiario cumple con las condiciones de los literales a) y b) del Art. 1.2.4.3.1 DUR 1625 de 2016.',
    taxType: RetentionTaxType.INCOME,
    appliesTo: TaxpayerCategory.BOTH,
    rateUnit: RateUnit.PERCENTAGE,
    minimumBase: base(0),
    rates: [
      {
        declarantStatus: NOT_APPLICABLE,
        rate: 11,
        specialRateType: SpecialRateType.CONDITIONAL,
        condition: 'Aplica 10% u 11% según condiciones Art. 1.2.4.3.1 DUR 1625 de 2016.',
      },
    ],
    legalArticle: 'Art. 1.2.4.3.1 DUR 1625 de 2016',
    taxYear: TAX_YEAR,
    uvtValue: UVT,
    isActive: true,
    notes: 'Tarifa 10% u 11% según si cumple o no condiciones del decreto.',
  },
  {
    code: 'SOFTWARE_DEV_DEC',
    name: 'Diseño, desarrollo, implementación y consultoría en programas de informática — declarante de renta',
    taxType: RetentionTaxType.INCOME,
    appliesTo: TaxpayerCategory.BOTH,
    rateUnit: RateUnit.PERCENTAGE,
    minimumBase: base(0),
    rates: [flat(DECLARANT, 3.5)],
    taxYear: TAX_YEAR,
    uvtValue: UVT,
    isActive: true,
  },
  {
    code: 'SOFTWARE_LICENSE',
    name: 'Licenciamiento y derecho de uso del software',
    taxType: RetentionTaxType.INCOME,
    appliesTo: TaxpayerCategory.BOTH,
    rateUnit: RateUnit.PERCENTAGE,
    minimumBase: base(0),
    rates: [flat(NOT_APPLICABLE, 3.5)],
    taxYear: TAX_YEAR,
    uvtValue: UVT,
    isActive: true,
  },

  // ═══════════════════════════════════════════════════════════
  // ENAJENACIÓN DE ACTIVOS FIJOS
  // ═══════════════════════════════════════════════════════════

  {
    code: 'FIXED_ASSET_SALE',
    name: 'Enajenación de activos fijos de personas naturales',
    description: 'En inmuebles la retención la realizan las notarías; en vehículos, tránsito.',
    taxType: RetentionTaxType.INCOME,
    appliesTo: TaxpayerCategory.NATURAL_PERSON,
    rateUnit: RateUnit.PERCENTAGE,
    minimumBase: base(0),
    rates: [flat(NOT_APPLICABLE, 1)],
    taxYear: TAX_YEAR,
    uvtValue: UVT,
    isActive: true,
  },

  // ═══════════════════════════════════════════════════════════
  // ESTUDIOS DE MERCADO
  // ═══════════════════════════════════════════════════════════

  {
    code: 'MARKET_RESEARCH',
    name: 'Estudios de mercado y la realización de encuestas de opinión pública',
    taxType: RetentionTaxType.INCOME,
    appliesTo: TaxpayerCategory.BOTH,
    rateUnit: RateUnit.PERCENTAGE,
    minimumBase: base(0),
    rates: [flat(NOT_APPLICABLE, 4)],
    taxYear: TAX_YEAR,
    uvtValue: UVT,
    isActive: true,
  },

  // ═══════════════════════════════════════════════════════════
  // HONORARIOS
  // ═══════════════════════════════════════════════════════════

  {
    code: 'FEES_NDEC',
    name: 'Honorarios y comisiones (no declarantes renta)',
    taxType: RetentionTaxType.INCOME,
    appliesTo: TaxpayerCategory.NATURAL_PERSON,
    rateUnit: RateUnit.PERCENTAGE,
    minimumBase: base(0),
    rates: [flat(NO_DECLARANT, 10)],
    taxYear: TAX_YEAR,
    uvtValue: UVT,
    isActive: true,
  },
  {
    code: 'FEES_DEC_OR_ABOVE_3300',
    name: 'Honorarios y comisiones — personas jurídicas o naturales con contratos/pagos superiores a 3.300 UVT',
    description:
      'Aplica a personas jurídicas y a personas naturales que suscriban contratos por más de 3.300 UVT o cuya sumatoria de pagos en el año supere 3.300 UVT.',
    taxType: RetentionTaxType.INCOME,
    appliesTo: TaxpayerCategory.BOTH,
    rateUnit: RateUnit.PERCENTAGE,
    minimumBase: base(0),
    rates: [flat(DECLARANT, 11)],
    legalArticle: 'Art. 392 ET',
    taxYear: TAX_YEAR,
    uvtValue: UVT,
    isActive: true,
  },
  {
    code: 'FEES_LEGAL_ENTITY',
    name: 'Honorarios y comisiones (personas jurídicas)',
    taxType: RetentionTaxType.INCOME,
    appliesTo: TaxpayerCategory.LEGAL_ENTITY,
    rateUnit: RateUnit.PERCENTAGE,
    minimumBase: base(0),
    rates: [flat(NOT_APPLICABLE, 11)],
    taxYear: TAX_YEAR,
    uvtValue: UVT,
    isActive: true,
  },
  {
    code: 'FEES_FOREIGN_PROFESSOR',
    name: 'Honorarios profesores extranjeros sin residencia en el país — contratos no superiores a 182 días',
    description: 'Contratados por instituciones de educación superior legalmente constituidas.',
    taxType: RetentionTaxType.INCOME,
    appliesTo: TaxpayerCategory.NATURAL_PERSON,
    rateUnit: RateUnit.PERCENTAGE,
    minimumBase: base(0),
    rates: [flat(NOT_APPLICABLE, 7)],
    taxYear: TAX_YEAR,
    uvtValue: UVT,
    isActive: true,
  },

  // ═══════════════════════════════════════════════════════════
  // INDEMNIZACIONES
  // ═══════════════════════════════════════════════════════════

  {
    code: 'INDEMNITY_NON_SALARY',
    name: 'Indemnizaciones diferentes a las salariales y a las percibidas en demandas contra el Estado',
    taxType: RetentionTaxType.INCOME,
    appliesTo: TaxpayerCategory.BOTH,
    rateUnit: RateUnit.PERCENTAGE,
    minimumBase: base(0),
    rates: [flat(NOT_APPLICABLE, 20)],
    taxYear: TAX_YEAR,
    uvtValue: UVT,
    isActive: true,
  },
  {
    code: 'INDEMNITY_LABOR_BELOW_204',
    name: 'Indemnizaciones de la relación laboral — trabajadores con ingresos inferiores a 204 UVT',
    taxType: RetentionTaxType.INCOME,
    appliesTo: TaxpayerCategory.NATURAL_PERSON,
    rateUnit: RateUnit.PERCENTAGE,
    minimumBase: base(0),
    rates: [flat(NOT_APPLICABLE, 0)],
    taxYear: TAX_YEAR,
    uvtValue: UVT,
    isActive: true,
    notes: 'Exento de retención.',
  },
  {
    code: 'INDEMNITY_LABOR_ABOVE_204',
    name: 'Indemnizaciones de la relación laboral — trabajadores con ingresos superiores a 204 UVT',
    taxType: RetentionTaxType.INCOME,
    appliesTo: TaxpayerCategory.NATURAL_PERSON,
    rateUnit: RateUnit.PERCENTAGE,
    minimumBase: base(0),
    rates: [flat(NOT_APPLICABLE, 20)],
    taxYear: TAX_YEAR,
    uvtValue: UVT,
    isActive: true,
  },

  // ═══════════════════════════════════════════════════════════
  // RENDIMIENTOS FINANCIEROS
  // ═══════════════════════════════════════════════════════════

  {
    code: 'FINANCIAL_RETURNS_GENERAL',
    name: 'Intereses y demás rendimientos financieros en general',
    taxType: RetentionTaxType.INCOME,
    appliesTo: TaxpayerCategory.BOTH,
    rateUnit: RateUnit.PERCENTAGE,
    minimumBase: base(0),
    rates: [flat(NOT_APPLICABLE, 7)],
    taxYear: TAX_YEAR,
    uvtValue: UVT,
    isActive: true,
  },
  {
    code: 'FINANCIAL_RETURNS_FIXED_INCOME',
    name: 'Rendimientos financieros (títulos de renta fija) — Incluye CDAT',
    taxType: RetentionTaxType.INCOME,
    appliesTo: TaxpayerCategory.BOTH,
    rateUnit: RateUnit.PERCENTAGE,
    minimumBase: base(0),
    rates: [flat(NOT_APPLICABLE, 4)],
    taxYear: TAX_YEAR,
    uvtValue: UVT,
    isActive: true,
  },

  // ═══════════════════════════════════════════════════════════
  // OTROS INGRESOS TRIBUTARIOS
  // ═══════════════════════════════════════════════════════════

  {
    code: 'OTHER_INCOME_DEC',
    name: 'Otros ingresos tributarios (declarantes)',
    taxType: RetentionTaxType.INCOME,
    appliesTo: TaxpayerCategory.BOTH,
    rateUnit: RateUnit.PERCENTAGE,
    minimumBase: base(10),
    rates: [flat(DECLARANT, 2.5)],
    taxYear: TAX_YEAR,
    uvtValue: UVT,
    isActive: true,
  },
  {
    code: 'OTHER_INCOME_NDEC',
    name: 'Otros ingresos tributarios (no declarantes)',
    taxType: RetentionTaxType.INCOME,
    appliesTo: TaxpayerCategory.BOTH,
    rateUnit: RateUnit.PERCENTAGE,
    minimumBase: base(10),
    rates: [flat(NO_DECLARANT, 3.5)],
    taxYear: TAX_YEAR,
    uvtValue: UVT,
    isActive: true,
  },

  // ═══════════════════════════════════════════════════════════
  // EMOLUMENTOS ECLESIÁSTICOS
  // ═══════════════════════════════════════════════════════════

  {
    code: 'ECCLESIASTICAL_DEC',
    name: 'Emolumentos eclesiásticos (declarantes)',
    taxType: RetentionTaxType.INCOME,
    appliesTo: TaxpayerCategory.BOTH,
    rateUnit: RateUnit.PERCENTAGE,
    minimumBase: base(10),
    rates: [flat(DECLARANT, 4)],
    taxYear: TAX_YEAR,
    uvtValue: UVT,
    isActive: true,
  },
  {
    code: 'ECCLESIASTICAL_NDEC',
    name: 'Emolumentos eclesiásticos (no declarantes)',
    taxType: RetentionTaxType.INCOME,
    appliesTo: TaxpayerCategory.BOTH,
    rateUnit: RateUnit.PERCENTAGE,
    minimumBase: base(10),
    rates: [flat(NO_DECLARANT, 3.5)],
    taxYear: TAX_YEAR,
    uvtValue: UVT,
    isActive: true,
  },

  // ═══════════════════════════════════════════════════════════
  // RENTAS DE TRABAJO (SALARIOS)
  // ═══════════════════════════════════════════════════════════

  {
    code: 'EMPLOYMENT_INCOME',
    name: 'Rentas de trabajo',
    description: 'Aplica tabla del Art. 383 ET. La retención se calcula según procedimiento 1 o 2.',
    taxType: RetentionTaxType.INCOME,
    appliesTo: TaxpayerCategory.NATURAL_PERSON,
    rateUnit: RateUnit.PERCENTAGE,
    minimumBase: base(95),
    rates: [
      {
        declarantStatus: NOT_APPLICABLE,
        rate: 0,
        specialRateType: SpecialRateType.TAX_TABLE,
        condition: 'Usar tabla Art. 383 ET. La tarifa varía según rango de ingreso.',
      },
    ],
    legalArticle: 'Art. 383 ET',
    taxYear: TAX_YEAR,
    uvtValue: UVT,
    isActive: true,
    notes: 'La tarifa no es fija, se calcula con la tabla del Art. 383 ET.',
  },

  // ═══════════════════════════════════════════════════════════
  // SERVICIOS
  // ═══════════════════════════════════════════════════════════

  {
    code: 'SERVICE_HOTEL_RESTAURANT',
    name: 'Servicios de hoteles y restaurantes',
    taxType: RetentionTaxType.INCOME,
    appliesTo: TaxpayerCategory.BOTH,
    rateUnit: RateUnit.PERCENTAGE,
    minimumBase: base(2),
    rates: [flat(NOT_APPLICABLE, 3.5)],
    taxYear: TAX_YEAR,
    uvtValue: UVT,
    isActive: true,
  },
  {
    code: 'SERVICE_SOFTWARE_LICENSE',
    name: 'Servicios de licenciamiento o derecho de uso de software',
    taxType: RetentionTaxType.INCOME,
    appliesTo: TaxpayerCategory.BOTH,
    rateUnit: RateUnit.PERCENTAGE,
    minimumBase: base(0),
    rates: [flat(NOT_APPLICABLE, 3.5)],
    taxYear: TAX_YEAR,
    uvtValue: UVT,
    isActive: true,
  },
  {
    code: 'SERVICE_SOFTWARE_DEV',
    name: 'Actividades de análisis, diseño, desarrollo, implementación, mantenimiento de programas de informática y diseño de páginas web',
    taxType: RetentionTaxType.INCOME,
    appliesTo: TaxpayerCategory.BOTH,
    rateUnit: RateUnit.PERCENTAGE,
    minimumBase: base(0),
    rates: [flat(NOT_APPLICABLE, 3.5)],
    taxYear: TAX_YEAR,
    uvtValue: UVT,
    isActive: true,
  },
  {
    code: 'SERVICE_CARGO_TRANSPORT',
    name: 'Servicios de transporte nacional de carga',
    taxType: RetentionTaxType.INCOME,
    appliesTo: TaxpayerCategory.BOTH,
    rateUnit: RateUnit.PERCENTAGE,
    minimumBase: base(2),
    rates: [flat(NOT_APPLICABLE, 1)],
    taxYear: TAX_YEAR,
    uvtValue: UVT,
    isActive: true,
  },
  {
    code: 'SERVICE_AIR_SEA_TRANSPORT',
    name: 'Servicios de transporte de pasajeros nacional por vía aérea o marítima',
    taxType: RetentionTaxType.INCOME,
    appliesTo: TaxpayerCategory.BOTH,
    rateUnit: RateUnit.PERCENTAGE,
    minimumBase: base(2),
    rates: [flat(NOT_APPLICABLE, 1)],
    taxYear: TAX_YEAR,
    uvtValue: UVT,
    isActive: true,
  },
  {
    code: 'SERVICE_LAND_PASSENGER_TRANSPORT',
    name: 'Servicios de transporte nacional de pasajeros por vía terrestre',
    taxType: RetentionTaxType.INCOME,
    appliesTo: TaxpayerCategory.BOTH,
    rateUnit: RateUnit.PERCENTAGE,
    minimumBase: base(10),
    rates: [flat(NOT_APPLICABLE, 3.5)],
    taxYear: TAX_YEAR,
    uvtValue: UVT,
    isActive: true,
  },
  {
    code: 'SERVICE_GENERAL_DEC',
    name: 'Servicios generales (declarantes renta)',
    taxType: RetentionTaxType.INCOME,
    appliesTo: TaxpayerCategory.BOTH,
    rateUnit: RateUnit.PERCENTAGE,
    minimumBase: base(2),
    rates: [flat(DECLARANT, 4)],
    taxYear: TAX_YEAR,
    uvtValue: UVT,
    isActive: true,
  },
  {
    code: 'SERVICE_GENERAL_NDEC',
    name: 'Servicios generales (no declarantes renta)',
    taxType: RetentionTaxType.INCOME,
    appliesTo: TaxpayerCategory.BOTH,
    rateUnit: RateUnit.PERCENTAGE,
    minimumBase: base(2),
    rates: [flat(NO_DECLARANT, 6)],
    taxYear: TAX_YEAR,
    uvtValue: UVT,
    isActive: true,
  },
  {
    code: 'SERVICE_NDEC_ABOVE_3300',
    name: 'Servicios persona natural no declarante — contratos o pagos que superen 3.300 UVT en el año',
    description:
      'Se aplicará el 4% a partir del pago o abono en cuenta del valor que exceda 3.300 UVT.',
    taxType: RetentionTaxType.INCOME,
    appliesTo: TaxpayerCategory.NATURAL_PERSON,
    rateUnit: RateUnit.PERCENTAGE,
    minimumBase: base(2),
    rates: [flat(NO_DECLARANT, 4)],
    taxYear: TAX_YEAR,
    uvtValue: UVT,
    isActive: true,
    notes: 'Aplica 4% sobre el exceso de 3.300 UVT.',
  },
  {
    code: 'SERVICE_HEALTH_IPS',
    name: 'Servicios integrales de salud prestados por IPS',
    taxType: RetentionTaxType.INCOME,
    appliesTo: TaxpayerCategory.LEGAL_ENTITY,
    rateUnit: RateUnit.PERCENTAGE,
    minimumBase: base(2),
    rates: [flat(NOT_APPLICABLE, 2)],
    taxYear: TAX_YEAR,
    uvtValue: UVT,
    isActive: true,
  },
  {
    code: 'SERVICE_TEMP_AGENCIES',
    name: 'Servicios prestados por empresas de servicios temporales (sobre AIU)',
    description: 'AIU no puede ser inferior al 10% del contrato.',
    taxType: RetentionTaxType.INCOME,
    appliesTo: TaxpayerCategory.LEGAL_ENTITY,
    rateUnit: RateUnit.PERCENTAGE,
    minimumBase: base(2),
    rates: [flat(NOT_APPLICABLE, 1)],
    taxYear: TAX_YEAR,
    uvtValue: UVT,
    isActive: true,
    notes: 'Se retiene sobre el AIU, que no puede ser inferior al 10% del contrato.',
  },
  {
    code: 'SERVICE_SECURITY_CLEANING',
    name: 'Servicios prestados por empresas de vigilancia y aseo (sobre AIU)',
    description: 'AIU no puede ser inferior al 10% del contrato.',
    taxType: RetentionTaxType.INCOME,
    appliesTo: TaxpayerCategory.LEGAL_ENTITY,
    rateUnit: RateUnit.PERCENTAGE,
    minimumBase: base(2),
    rates: [flat(NOT_APPLICABLE, 2)],
    taxYear: TAX_YEAR,
    uvtValue: UVT,
    isActive: true,
    notes: 'Se retiene sobre el AIU, que no puede ser inferior al 10% del contrato.',
  },
  {
    code: 'SERVICE_SEISMIC',
    name: 'Servicios de sísmica',
    taxType: RetentionTaxType.INCOME,
    appliesTo: TaxpayerCategory.BOTH,
    rateUnit: RateUnit.PERCENTAGE,
    minimumBase: base(0),
    rates: [flat(NOT_APPLICABLE, 6)],
    taxYear: TAX_YEAR,
    uvtValue: UVT,
    isActive: true,
  },

  // ═══════════════════════════════════════════════════════════
  // RETE IVA
  // ═══════════════════════════════════════════════════════════

  {
    code: 'VAT_RETENTION_PURCHASES',
    name: 'ReteIVA por compras (15% sobre el IVA)',
    description: 'Se retiene el 15% del IVA facturado en compras de bienes.',
    taxType: RetentionTaxType.VAT,
    appliesTo: TaxpayerCategory.BOTH,
    rateUnit: RateUnit.PERCENTAGE,
    minimumBase: base(10),
    rates: [flat(NOT_APPLICABLE, 15)],
    legalArticle: 'Art. 437-1 ET',
    taxYear: TAX_YEAR,
    uvtValue: UVT,
    isActive: true,
    notes: 'El 15% se aplica sobre el valor del IVA, no sobre la base gravable.',
  },
  {
    code: 'VAT_RETENTION_SERVICES',
    name: 'ReteIVA por servicios (15% sobre el IVA)',
    description: 'Se retiene el 15% del IVA facturado en servicios.',
    taxType: RetentionTaxType.VAT,
    appliesTo: TaxpayerCategory.BOTH,
    rateUnit: RateUnit.PERCENTAGE,
    minimumBase: base(2),
    rates: [flat(NOT_APPLICABLE, 15)],
    legalArticle: 'Art. 437-1 ET',
    taxYear: TAX_YEAR,
    uvtValue: UVT,
    isActive: true,
    notes: 'El 15% se aplica sobre el valor del IVA, no sobre la base gravable.',
  },
];
