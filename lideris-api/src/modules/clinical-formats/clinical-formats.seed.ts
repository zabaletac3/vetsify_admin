import {
  ClinicalFormatCategory,
  ClinicalArea,
  ClinicalFormatStatus,
} from '@shared/enum/clinical-format.enum';

export const seedClinicalFormats = [
  {
    code: 'FEF-087',
    name: 'Nursing Procedures Consent',
    description: 'Format for informed consent of nursing procedures',
    category: ClinicalFormatCategory.CONSENT,
    area: ClinicalArea.NURSING,
    version: 1,
    status: ClinicalFormatStatus.ACTIVE,
    isActive: true,
    effectiveFrom: new Date('2025-01-01'),
    plainText: `PERSONAL DATA
Patient full name: _________________________________________________________
Insurance Entity: _______________________________ 
Clinical history number: ________________ 
Admission date and time: ____________________________
Age: ________
Gender: __________________ 
Admission status: __________________
Service: _________________ 
Bed number: ____________ 
Companion name: __________________________________
Relationship: __________________ 
Head nurse who initiates care: _____________________________________________________

I, ____________________________________________________________________________________, 
of legal age, identified with citizenship card number _________________________ 
issued in __________________________________, acting on my own behalf or as legal 
representative of the patient (relationship: ______________________________), declare that:

I have been clearly and understandably informed by the Head Nurse about the care I will 
receive during my stay in the service. I understand that the care includes the provision 
of comprehensive Nursing services that have been ordered by my treating physician.

I know the common or frequent procedures that can be performed by the Nursing staff 
(Head Nurses and/or Auxiliaries) as part of my treatment. I understand that this list 
is not exhaustive and that other procedures may be performed according to what my 
condition requires.

The most common procedures include, but are not limited to:
- Vital signs monitoring
- Medication administration
- Wound care
- Patient positioning
- Hygiene care
- Feeding assistance

OBJECTIVE AND POTENTIAL RISKS OF TREATMENT

I have been informed by the Head Nurse in charge of my care that the objective of 
Nursing services is to contribute to the recovery of my health, following the indications 
of the treating physician. I understand that, as part of these services or medication 
administration, complications and/or adverse reactions may occur.

These can occur at any time: during the procedure, after it, or even after my hospital 
discharge. I recognize that such complications can generate negative effects on my health, 
including damage, injuries, or even fatal results.

Therefore, I expressly authorize the Head Nurse and the assigned nursing staff to provide 
me with all the necessary services and procedures to comply with medical orders. I assume 
exclusively all the risks of complications or adverse results that may arise, as long as 
these are not the consequence of a demonstrable failure or error on the part of the 
nursing staff.

COMMON COMPLICATIONS AND DELEGATION OF FUNCTIONS

I understand that, as part of nursing procedures, complications or unwanted results may 
occur. Although they are not limited to them, I have been informed about the following 
common risks:

- Phlebitis: Vein inflammation
- Fall risk
- Allergies
- Ecchymosis: Bruises
- Hematuria: Blood in urine
- Hematomas: Blood accumulation under the skin
- Extravasation: Leakage of medications or fluids to surrounding tissues

I also understand that, according to Law 911 of 2004, the Head Nurse can delegate certain 
procedures to Nursing Auxiliaries. I authorize this delegation, as I understand that it 
is carried out under the strict supervision of the Head Nurse, and is necessary to 
guarantee comprehensive and complete care.

GENERAL AUTHORIZATION AND REGULATORY COMPLIANCE

I understand that nursing services include a variety of procedures that will be provided 
to me depending on the area or department where I am located. I authorize all nursing 
staff (Head Nurses and/or delegated Auxiliaries) who are on duty during my care to 
perform the necessary procedures.

This document is governed by the security policies of IPS Clínica Reina Catalina S.A.S. 
and fully respects my rights and duties as a patient. I declare that I have read and 
understood all the content of this document, and that the information recorded here is 
truthful. With my signature, I confirm my consent.

Patient or responsible person signature: ________________
ID No. ________________

I certify that I have explained to the patient the nature, purpose, advantages, risks 
and alternatives of nursing procedures. I have answered all their questions and consider 
that he/she or their representative has fully understood the information provided.

Date: ________________
Head nurse and/or nursing auxiliary signature: _________________________________________

Patient or responsible person signature: ________________
Witness signature: ________________
ID No. ________________ ID No. ________________

INFORMED DISSENT

I declare with my signature that despite being clearly and exactly informed about the 
importance of the treatment or procedure to be performed on my physical integrity or 
that of the patient under my responsibility, I DO NOT ACCEPT and therefore reject it, 
being fully informed of the consequences of my decision.

Patient or responsible person signature: ________________
Witness signature: ________________
ID No. ________________ ID No. ________________

Head nurse and/or nursing auxiliary signature: ________________`,
    params: [
      {
        fromEntity: 'PATIENT',
        name: 'fullName',
        description: 'Patient full name',
        required: true,
      },
      {
        fromEntity: 'PATIENT',
        name: 'insuranceEntity',
        description: 'Insurance entity',
        required: true,
      },
      {
        fromEntity: 'SYSTEM',
        name: 'clinicalHistoryNumber',
        description: 'Clinical history number',
        required: true,
      },
      {
        fromEntity: 'SYSTEM',
        name: 'admissionDateTime',
        description: 'Admission date and time',
        required: true,
      },
      {
        fromEntity: 'PATIENT',
        name: 'age',
        description: 'Patient age',
        required: true,
      },
      {
        fromEntity: 'PATIENT',
        name: 'gender',
        description: 'Patient gender',
        required: true,
      },
      {
        fromEntity: 'DOCTOR',
        name: 'admissionStatus',
        description: 'Admission status',
        required: true,
      },
      {
        fromEntity: 'SYSTEM',
        name: 'service',
        description: 'Medical service',
        required: true,
      },
      {
        fromEntity: 'SYSTEM',
        name: 'bedNumber',
        description: 'Bed number',
        required: false,
      },
      {
        fromEntity: 'COMPANION',
        name: 'companionName',
        description: 'Companion name',
        required: false,
      },
      {
        fromEntity: 'COMPANION',
        name: 'relationship',
        description: 'Relationship to patient',
        required: false,
      },
      {
        fromEntity: 'NURSE',
        name: 'headNurseName',
        description: 'Head nurse name',
        required: true,
      },
    ],
    mustSign: ['PATIENT', 'NURSE', 'WITNESS'],
    signatures: [
      {
        role: 'PATIENT',
        label: 'Patient or responsible person signature',
        required: true,
        count: 1,
      },
      {
        role: 'NURSE',
        label: 'Head nurse and/or nursing auxiliary signature',
        required: true,
        count: 1,
      },
      {
        role: 'WITNESS',
        label: 'Witness signature',
        required: false,
        count: 1,
      },
    ],
    sections: [
      {
        key: 'personal_data',
        title: 'Personal Data',
        description: 'Basic patient information',
        gridColumns: 2,
        collapsible: false,
        fields: [
          {
            key: 'patient.fullName',
            label: 'Patient full name',
            type: 'TEXT',
            ui: {
              width: '100%',
              placeholder: 'Enter full name',
            },
            validators: {
              required: true,
              minLength: 2,
            },
            bind: {
              from: 'PATIENT',
              path: 'fullName',
            },
          },
          {
            key: 'patient.insuranceEntity',
            label: 'Insurance Entity',
            type: 'TEXT',
            ui: {
              width: '100%',
              placeholder: 'Enter insurance entity',
            },
            validators: {
              required: true,
            },
            bind: {
              from: 'PATIENT',
              path: 'insuranceEntity',
            },
          },
          {
            key: 'system.clinicalHistoryNumber',
            label: 'Clinical history number',
            type: 'TEXT',
            ui: {
              width: '100%',
              placeholder: 'Auto-generated',
            },
            validators: {
              required: true,
            },
            bind: {
              from: 'SYSTEM',
              path: 'clinicalHistoryNumber',
            },
          },
          {
            key: 'system.admissionDateTime',
            label: 'Admission date and time',
            type: 'DATETIME',
            ui: {
              width: '100%',
            },
            validators: {
              required: true,
            },
            bind: {
              from: 'SYSTEM',
              path: 'admissionDateTime',
            },
          },
          {
            key: 'patient.age',
            label: 'Age',
            type: 'NUMBER',
            ui: {
              width: '50%',
            },
            validators: {
              required: true,
              min: 0,
              max: 150,
            },
            bind: {
              from: 'PATIENT',
              path: 'age',
            },
          },
          {
            key: 'patient.gender',
            label: 'Gender',
            type: 'SELECT',
            ui: {
              width: '50%',
            },
            validators: {
              required: true,
            },
            options: [
              { value: 'M', label: 'Male' },
              { value: 'F', label: 'Female' },
              { value: 'OTHER', label: 'Other' },
            ],
            bind: {
              from: 'PATIENT',
              path: 'gender',
            },
          },
        ],
      },
      {
        key: 'consent',
        title: 'Consent Information',
        description: 'Consent and authorization details',
        gridColumns: 1,
        collapsible: false,
        fields: [
          {
            key: 'consent.understood',
            label: 'I have read and understood the information',
            type: 'CHECKBOX',
            ui: {
              width: '100%',
            },
            validators: {
              required: true,
            },
          },
          {
            key: 'consent.accepts',
            label: 'I accept the procedures described',
            type: 'CHECKBOX',
            ui: {
              width: '100%',
            },
            validators: {
              required: true,
            },
          },
          {
            key: 'consent.observations',
            label: 'Additional observations',
            type: 'TEXTAREA',
            ui: {
              width: '100%',
              rows: 3,
              placeholder: 'Enter any additional observations...',
            },
            validators: {
              required: false,
              maxLength: 500,
            },
          },
        ],
      },
    ],
    textBlocks: [
      {
        key: 'header',
        format: 'markdown',
        body: '# IPS Clínica Reina Catalina S.A.S.\n**FORMAT CODE:** {{template.code}} • **VERSION:** {{template.version}}\n---',
      },
      {
        key: 'footer',
        format: 'markdown',
        body: '_This document is governed by the security policies of IPS Clínica Reina Catalina S.A.S._',
      },
    ],
    layout: {
      showPageNumbers: true,
      pageOrientation: 'portrait',
      pageSize: 'A4',
      margins: {
        top: 24,
        right: 18,
        bottom: 24,
        left: 18,
      },
      theme: 'medical',
    },
    legal: {
      lawRefs: ['Ley 911 de 2004', 'Ley 1438 de 2011'],
      consentType: 'INFORMED_CONSENT',
      retentionYears: 15,
      allowsWithdrawal: true,
      withdrawalNotes: 'Patient can withdraw consent at any time by notifying the medical staff.',
    },
    tags: ['consent', 'nursing', 'procedures', 'informed-consent'],
  },
  {
    code: 'FEF-088',
    name: 'Surgical Procedure Authorization',
    description: 'Authorization format for surgical procedures',
    category: ClinicalFormatCategory.AUTHORIZATION,
    area: ClinicalArea.SURGERY,
    version: 1,
    status: ClinicalFormatStatus.ACTIVE,
    isActive: true,
    effectiveFrom: new Date('2025-01-01'),
    plainText: `SURGICAL PROCEDURE AUTHORIZATION

Patient Information:
Name: _________________________________________________________
ID: _________________________
Age: ________
Gender: __________________

Surgical Procedure:
Procedure name: _________________________________________________________
Surgeon: _________________________________________________________
Anesthesiologist: _________________________________________________________
Date: ________________
Time: ________________

I authorize the performance of the surgical procedure described above, understanding 
the risks and benefits involved.

Patient signature: ________________
Date: ________________

Surgeon signature: ________________
Date: ________________

Anesthesiologist signature: ________________
Date: ________________`,
    params: [
      {
        fromEntity: 'PATIENT',
        name: 'fullName',
        description: 'Patient full name',
        required: true,
      },
      {
        fromEntity: 'PATIENT',
        name: 'idNumber',
        description: 'Patient ID number',
        required: true,
      },
      {
        fromEntity: 'DOCTOR',
        name: 'surgeonName',
        description: 'Surgeon name',
        required: true,
      },
      {
        fromEntity: 'DOCTOR',
        name: 'anesthesiologistName',
        description: 'Anesthesiologist name',
        required: true,
      },
    ],
    mustSign: ['PATIENT', 'DOCTOR'],
    signatures: [
      {
        role: 'PATIENT',
        label: 'Patient signature',
        required: true,
        count: 1,
      },
      {
        role: 'DOCTOR',
        label: 'Surgeon signature',
        required: true,
        count: 1,
      },
      {
        role: 'DOCTOR',
        label: 'Anesthesiologist signature',
        required: true,
        count: 1,
      },
    ],
    sections: [
      {
        key: 'patient_info',
        title: 'Patient Information',
        gridColumns: 2,
        fields: [
          {
            key: 'patient.fullName',
            label: 'Patient full name',
            type: 'TEXT',
            validators: { required: true },
            bind: { from: 'PATIENT', path: 'fullName' },
          },
          {
            key: 'patient.idNumber',
            label: 'ID Number',
            type: 'TEXT',
            validators: { required: true },
            bind: { from: 'PATIENT', path: 'idNumber' },
          },
        ],
      },
      {
        key: 'procedure_info',
        title: 'Surgical Procedure Information',
        gridColumns: 1,
        fields: [
          {
            key: 'procedure.name',
            label: 'Procedure name',
            type: 'TEXT',
            validators: { required: true },
          },
          {
            key: 'doctor.surgeonName',
            label: 'Surgeon name',
            type: 'TEXT',
            validators: { required: true },
            bind: { from: 'DOCTOR', path: 'surgeonName' },
          },
          {
            key: 'doctor.anesthesiologistName',
            label: 'Anesthesiologist name',
            type: 'TEXT',
            validators: { required: true },
            bind: { from: 'DOCTOR', path: 'anesthesiologistName' },
          },
        ],
      },
    ],
    tags: ['surgery', 'authorization', 'procedures'],
  },
];
