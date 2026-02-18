import * as Joi from 'joi';

export const WebhookReceivedExpensesSheetAndSurgicalDescriptionSchema = Joi.object({
  patient: Joi.string().required(),
  eventNumber: Joi.string().required(),
  documentType: Joi.string().required(),
  documentNumber: Joi.string().required(),
  healthcareProviderId: Joi.number().required(),
  surgicalDescription: Joi.object({
    folioNumber: Joi.number().required(),
    date: Joi.date().required(),
    service: Joi.string().required(),
    code: Joi.number().required(),
    doctorId: Joi.string().required(),
    startTime: Joi.string().required(),
    endTime: Joi.string().required(),
    surgeon: Joi.string().required(),
    assistant: Joi.string().required(),
    anesthesiologist: Joi.string().required(),
    instrumentalist: Joi.string().required(),
    nursingAssistantRotator: Joi.string().required(),
    perfusionist: Joi.string().required(),
    anesthesiaType: Joi.string().required(),
    preOperativeDiagnosis: Joi.string().required(),
    interventionName: Joi.string().required(),
    histopathologyTissue: Joi.string().required(),
    findings: Joi.string().required(),
  }).required(),
  expenseSheet: Joi.object({
    folioNumber: Joi.number().required(),
    date: Joi.date().required(),
    medicinesAndSupplies: Joi.array()
      .items(
        Joi.object({
          idService: Joi.string().required(),
          amount: Joi.number().required(),
          description: Joi.string().required(),
        }),
      )
      .required(),
  }).required(),
});
