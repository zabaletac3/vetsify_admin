export const humanMessage = `Please analyze the attached Colombian banking document thoroughly.

TASK: Extract all transaction data and document metadata following the system instructions.

SPECIFIC REQUIREMENTS:
1. Identify the document type and issuing bank from visual elements (logos, headers, formatting)
2. Extract specific header metadata (Map from Spanish to keys):
   - "Clave Empresa" -> companyKey
   - "F.de proceso" -> processDate
   - "Referencia" -> fileReference
   - "Producto" -> product
   - "Cuenta de Cargo" -> sourceAccount
   - "Nombre Fichero" -> fileName
   - "Órdenes" -> totalOrders
   - Date/Time at top left -> reportDate
3. Extract EVERY transaction visible in the document - do not skip any
4. For each transaction, capture: account number, beneficiary name, amount, date, reference, description, status (e.g. AUTORIZADO), and payment form (e.g. Abono cuenta)
4. Ensure all amounts are converted to pure numbers (no formatting)
5. Ensure all dates are in YYYY-MM-DD format
6. Provide a comprehensive summary of the document contents

Return the extracted data as valid JSON only.`;
