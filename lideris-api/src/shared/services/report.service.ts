import { Injectable } from '@nestjs/common';
import { PDFDocument, rgb, StandardFonts } from 'pdf-lib';
import {
  PdfBuilderContext,
  PurchaseOrderPdfData,
  CompanyInfoData,
  DocumentMetadata,
  SupplierInfoData,
  ProductItemData,
  PaymentConditionsData,
  SummaryTotalsData,
  SignaturesData,
  FooterData,
} from '@shared/interfaces/interface-schemas/purchase-order-report.interface';

@Injectable()
export class ReportService {
  /**
   * Formatea un valor numérico como moneda colombiana (COP)
   * @param value - Valor numérico a formatear
   * @returns String con el valor formateado como moneda
   */
  private formatCurrency(value: number): string {
    return new Intl.NumberFormat('es-CO', {
      style: 'currency',
      currency: 'COP',
      minimumFractionDigits: 2,
    }).format(value);
  }

  /**
   * Descarga una imagen desde una URL y la convierte a ArrayBuffer
   */
  private async fetchImageAsArrayBuffer(url: string): Promise<ArrayBuffer> {
    const response = await fetch(url);

    if (!response.ok) {
      throw new Error(`Failed to fetch image: ${response.statusText}`);
    }

    return await response.arrayBuffer();
  }

  /**
   * Método principal para generar el PDF completo.
   *
   * Propósito: Crear un documento PDF con todas sus secciones utilizando
   * datos dinámicos y un contexto centralizado.
   *
   * Por qué recibir datos: Desacopla la generación del PDF de los datos específicos,
   * permitiendo generar PDFs para cualquier orden de compra.
   *
   * Para qué: Generar PDFs de órdenes de compra usando datos reales de la base de datos,
   * eliminando valores hardcodeados y haciendo el servicio verdaderamente reutilizable.
   *
   * @param data - Objeto completo con todos los datos necesarios para el PDF
   * @returns Buffer del PDF generado
   */
  public async generatePdf(data: PurchaseOrderPdfData): Promise<Buffer> {
    try {
      // Crear un nuevo documento PDF
      const pdfDoc = await PDFDocument.create();

      // Agregar una página con tamaño LETTER (612 x 792 puntos)
      const page = pdfDoc.addPage([612, 792]);

      // Cargar fuentes estándar
      const font = await pdfDoc.embedFont(StandardFonts.Helvetica);
      const fontBold = await pdfDoc.embedFont(StandardFonts.HelveticaBold);

      // Descargar y embedir el logo si está disponible
      let logoImage = null;

      if (data?.company?.logoUrl) {
        try {
          const logoImageBytes = await this.fetchImageAsArrayBuffer(data.company.logoUrl);

          logoImage = await pdfDoc.embedPng(logoImageBytes);
        } catch (error) {
          console.error('Error cargando logo:', error);
        }
      }

      // Obtener dimensiones de la página
      const { width, height } = page.getSize();

      // Crear el contexto de construcción del PDF
      const context: PdfBuilderContext = {
        page,
        doc: pdfDoc,
        fonts: {
          regular: font,
          bold: fontBold,
        },
        dimensions: {
          width,
          height,
        },
        margins: {
          left: 40,
          right: 40,
          top: 40,
          bottom: 40,
        },
        currentY: height - 40,
      };

      // Pintar header en la primera página (temporal, con paginación provisional)
      await this.buildCompleteHeader(
        context,
        data.company,
        data.metadata,
        data.supplier,
        logoImage,
        1,
        1,
      );

      // Construir tabla de productos
      await this.buildSummaryInfo(
        context,
        data.items,
        data.company,
        data.metadata,
        data.supplier,
        logoImage,
      );

      // Verificar espacio para secciones restantes
      const spaceNeeded = 280;

      if (context.currentY < context.margins.bottom + spaceNeeded) {
        // Crear nueva página para el resto de secciones
        const newPage = pdfDoc.addPage([width, height]);

        context.page = newPage;
        context.currentY = height - context.margins.top;

        // Pintar header en la nueva página (temporal)
        await this.buildCompleteHeader(
          context,
          data.company,
          data.metadata,
          data.supplier,
          logoImage,
          2,
          2,
        );
      }

      // console.log('DATA FOR PDF', data);

      // Construir payment summary y firmas
      await this.buildPaymentSummary(context, data.paymentConditions, data.summary);
      await this.buildSignatures(context, data.signatures);

      // ===== REPINTAR HEADERS EN TODAS LAS PÁGINAS CON PAGINACIÓN CORRECTA =====
      const pages = pdfDoc.getPages();
      const totalPages = pages.length;

      for (let i = 0; i < totalPages; i++) {
        const pageObj = pages[i];
        const headerContext = {
          ...context,
          page: pageObj,
          currentY: pageObj.getHeight() - context.margins.top,
        };

        await this.buildCompleteHeader(
          headerContext,
          data.company,
          data.metadata,
          data.supplier,
          logoImage,
          i + 1,
          totalPages,
        );
      }

      // ===== DIBUJAR FOOTER EN TODAS LAS PÁGINAS =====
      pages.forEach((pageObj, index) => {
        const pageContext = {
          ...context,
          page: pageObj,
        };

        this.buildFooter(pageContext, index + 1, pages.length, data.footer);
      });

      // Serializar el documento PDF a bytes
      const pdfBytes = await pdfDoc.save();

      return Buffer.from(pdfBytes);
    } catch (error) {
      console.error('Error generando PDF:', error);
      throw error;
    }
  }

  /**
   * Construye el HEADER COMPLETO (empresa + proveedor + VIGENTE)
   * Este método se reutiliza en todas las páginas
   *
   * @param context - Contexto con page, fonts, dimensions y margins
   * @param companyData - Información de la empresa emisora
   * @param metadata - Metadatos del documento
   * @param supplierData - Información del proveedor
   * @param logoImage - Imagen del logo
   * @param currentPageNum - Número de página actual (para la tabla de metadatos)
   * @param totalPages - Total de páginas (se actualiza al final)
   */
  private async buildCompleteHeader(
    context: PdfBuilderContext,
    companyData: CompanyInfoData,
    metadata: DocumentMetadata,
    supplierData: SupplierInfoData,
    logoImage: any,
    currentPageNum: number,
    totalPages: number,
  ): Promise<void> {
    const { page, fonts, dimensions, margins } = context;
    const { width: pageWidth, height: pageHeight } = dimensions;
    const { left: marginLeft, top: marginTop } = margins;

    let currentY = context.currentY;

    // ==================== SECCIÓN 1: INFO EMPRESA + LOGO ====================

    // --- COLUMNA 1: Logo ---
    const logoX = marginLeft;
    const logoWidth = 70;
    const logoHeight = 70;

    if (logoImage) {
      const logoDims = logoImage.scale(0.15);

      page.drawImage(logoImage, {
        x: logoX,
        y: currentY - logoHeight,
        width: logoDims.width,
        height: logoDims.height,
      });
    } else {
      page.drawText('[LOGO]', {
        x: logoX + (logoWidth - 40) / 2,
        y: currentY - 20,
        size: 10,
        font: fonts.regular,
        color: rgb(0, 0, 0),
      });
    }

    // --- COLUMNA 2: Info Clínica (centro) ---
    const centerStartX = marginLeft + logoWidth + 10;
    const centerWidth = pageWidth - marginLeft - 40 - logoWidth - 120 - 20;
    const centerX = centerStartX + centerWidth / 2;

    // Título principal
    const titleText = companyData.name;
    const titleWidth = fonts.bold.widthOfTextAtSize(titleText, 14);

    page.drawText(titleText, {
      x: centerX - titleWidth / 2,
      y: currentY - 10,
      size: 14,
      font: fonts.bold,
      color: rgb(0, 0, 0),
    });

    currentY -= 25;

    // Dirección
    const addressText = `Dirección: ${companyData.address}`;
    const addressWidth = fonts.regular.widthOfTextAtSize(addressText, 9);

    page.drawText(addressText, {
      x: centerX - addressWidth / 2,
      y: currentY,
      size: 9,
      font: fonts.regular,
      color: rgb(0, 0, 0),
    });

    currentY -= 12;

    // Telefono
    const phoneText = `TELS: ${companyData.phone}`;
    const phoneWidth = fonts.regular.widthOfTextAtSize(phoneText, 9);

    page.drawText(phoneText, {
      x: centerX - phoneWidth / 2,
      y: currentY,
      size: 9,
      font: fonts.regular,
      color: rgb(0, 0, 0),
    });

    currentY -= 12;

    // NIT
    const nitText = `Nit: ${companyData.nit}`;
    const nitWidth = fonts.regular.widthOfTextAtSize(nitText, 9);

    page.drawText(nitText, {
      x: centerX - nitWidth / 2,
      y: currentY,
      size: 9,
      font: fonts.regular,
      color: rgb(0, 0, 0),
    });

    currentY -= 12;

    // Ciudad
    const cityText = companyData.city;
    const cityWidth = fonts.regular.widthOfTextAtSize(cityText, 9);

    page.drawText(cityText, {
      x: centerX - cityWidth / 2,
      y: currentY,
      size: 9,
      font: fonts.regular,
      color: rgb(0, 0, 0),
    });

    currentY -= 22;

    // Título del documento
    const docTitleText = metadata.documentTitle;
    const docTitleWidth = fonts.bold.widthOfTextAtSize(docTitleText, 10);

    page.drawText(docTitleText, {
      x: centerX - docTitleWidth / 2,
      y: currentY,
      size: 10,
      font: fonts.bold,
      color: rgb(0, 0, 0),
    });

    currentY -= 15;

    // Número de documento
    const docNumberText = `No. - ${metadata.orderNumber}`;
    const docNumberWidth = fonts.bold.widthOfTextAtSize(docNumberText, 10);

    page.drawText(docNumberText, {
      x: centerX - docNumberWidth / 2,
      y: currentY,
      size: 10,
      font: fonts.bold,
      color: rgb(0, 0, 0),
    });

    // --- COLUMNA 3: Tabla de metadatos (DINÁMICA con paginación) ---
    const tableX = pageWidth - 40 - 130;
    const tableY = pageHeight - marginTop - 10;

    const tableData = [
      { label: 'CODIGO:', value: metadata.documentCode },
      { label: 'VERSION:', value: metadata.version },
      { label: 'FECHA:', value: metadata.issueDate },
      { label: 'PAGINA:', value: `${currentPageNum} DE ${totalPages}` }, // 🎯 DINÁMICO
    ];

    const rowHeight = 14;
    const labelWidth = 65;
    const valueWidth = 65;
    const totalTableWidth = labelWidth + valueWidth;
    const cellPadding = 3;

    tableData.forEach((row, index) => {
      const currentRowY = tableY - index * rowHeight;

      // Bordes de la tabla
      page.drawLine({
        start: { x: tableX, y: currentRowY + rowHeight },
        end: { x: tableX + totalTableWidth, y: currentRowY + rowHeight },
        thickness: 0.5,
        color: rgb(0, 0, 0),
      });

      page.drawLine({
        start: { x: tableX, y: currentRowY + rowHeight },
        end: { x: tableX, y: currentRowY },
        thickness: 0.5,
        color: rgb(0, 0, 0),
      });

      page.drawLine({
        start: { x: tableX + labelWidth, y: currentRowY + rowHeight },
        end: { x: tableX + labelWidth, y: currentRowY },
        thickness: 0.5,
        color: rgb(0, 0, 0),
      });

      page.drawLine({
        start: { x: tableX + totalTableWidth, y: currentRowY + rowHeight },
        end: { x: tableX + totalTableWidth, y: currentRowY },
        thickness: 0.5,
        color: rgb(0, 0, 0),
      });

      if (index === tableData.length - 1) {
        page.drawLine({
          start: { x: tableX, y: currentRowY },
          end: { x: tableX + totalTableWidth, y: currentRowY },
          thickness: 0.5,
          color: rgb(0, 0, 0),
        });
      }

      // Textos
      page.drawText(row.label, {
        x: tableX + cellPadding,
        y: currentRowY + (rowHeight - 8) / 2,
        size: 8,
        font: fonts.bold,
        color: rgb(0, 0, 0),
      });

      page.drawText(row.value, {
        x: tableX + labelWidth + cellPadding,
        y: currentRowY + (rowHeight - 7) / 2,
        size: 7,
        font: fonts.regular,
        color: rgb(0, 0, 0),
      });
    });

    currentY -= 50;

    // ==================== SECCIÓN 2: INFO PROVEEDOR ====================

    const labelX = marginLeft;
    const valueX = marginLeft + 90;
    const rightLabelX = pageWidth / 2 + 20;
    const rightValueX = rightLabelX + 70;
    const lineHeight = 14;

    // Línea 1: CIUDAD Y FECHA | NIT
    page.drawText('CIUDAD Y FECHA:', {
      x: labelX,
      y: currentY,
      size: 8,
      font: fonts.bold,
      color: rgb(0, 0, 0),
    });

    page.drawText(supplierData.cityDateTime, {
      x: valueX,
      y: currentY,
      size: 8,
      font: fonts.regular,
      color: rgb(0, 0, 0),
    });

    page.drawText('NIT:', {
      x: rightLabelX,
      y: currentY,
      size: 8,
      font: fonts.bold,
      color: rgb(0, 0, 0),
    });

    page.drawText(supplierData.nit, {
      x: rightValueX,
      y: currentY,
      size: 8,
      font: fonts.regular,
      color: rgb(0, 0, 0),
    });

    currentY -= lineHeight;

    // Línea 2: PROVEEDOR | CONTACTO
    page.drawText('PROVEEDOR:', {
      x: labelX,
      y: currentY,
      size: 8,
      font: fonts.bold,
      color: rgb(0, 0, 0),
    });

    page.drawText(supplierData.supplierName, {
      x: valueX,
      y: currentY,
      size: 8,
      font: fonts.regular,
      color: rgb(0, 0, 0),
    });

    page.drawText('CONTACTO:', {
      x: rightLabelX,
      y: currentY,
      size: 8,
      font: fonts.bold,
      color: rgb(0, 0, 0),
    });

    page.drawText(supplierData.contactPerson || '', {
      x: rightValueX,
      y: currentY,
      size: 8,
      font: fonts.regular,
      color: rgb(0, 0, 0),
    });

    currentY -= lineHeight;

    // Línea 3: DIRECCIÓN | TELÉFONO
    page.drawText('DIRECCION:', {
      x: labelX,
      y: currentY,
      size: 8,
      font: fonts.bold,
      color: rgb(0, 0, 0),
    });

    page.drawText(supplierData.address, {
      x: valueX,
      y: currentY,
      size: 8,
      font: fonts.regular,
      color: rgb(0, 0, 0),
    });

    page.drawText('TELEFONO:', {
      x: rightLabelX,
      y: currentY,
      size: 8,
      font: fonts.bold,
      color: rgb(0, 0, 0),
    });

    // console.log('SUPPLIER DATA', supplierData);

    page.drawText(supplierData.phone, {
      x: rightValueX,
      y: currentY,
      size: 8,
      font: fonts.regular,
      color: rgb(0, 0, 0),
    });

    currentY -= lineHeight;

    // Línea 4: ÁREA | CIUDAD
    page.drawText('AREA:', {
      x: labelX,
      y: currentY,
      size: 8,
      font: fonts.bold,
      color: rgb(0, 0, 0),
    });

    page.drawText(supplierData.requestingArea, {
      x: valueX,
      y: currentY,
      size: 8,
      font: fonts.regular,
      color: rgb(0, 0, 0),
    });

    page.drawText('CIUDAD:', {
      x: rightLabelX,
      y: currentY,
      size: 8,
      font: fonts.bold,
      color: rgb(0, 0, 0),
    });

    page.drawText(supplierData.city, {
      x: rightValueX,
      y: currentY,
      size: 8,
      font: fonts.regular,
      color: rgb(0, 0, 0),
    });

    currentY -= 35;

    // ==================== SECCIÓN 3: TÍTULO "VIGENTE" ====================

    const titleVigenteText = 'VIGENTE';
    const titleVigenteWidth = fonts.bold.widthOfTextAtSize(titleVigenteText, 10);

    page.drawText(titleVigenteText, {
      x: (pageWidth - titleVigenteWidth) / 2,
      y: currentY,
      size: 10,
      font: fonts.bold,
      color: rgb(0, 0, 0),
    });

    currentY -= 20;

    // Actualizar contexto
    context.currentY = currentY;
  }

  /**
   * Construye la tabla de productos con paginación automática
   * El header completo ya está dibujado antes de llamar a este método
   */
  private async buildSummaryInfo(
    context: PdfBuilderContext,
    items: ProductItemData[],
    companyData: CompanyInfoData,
    metadata: DocumentMetadata,
    supplierData: SupplierInfoData,
    logoImage: any,
  ): Promise<void> {
    const safetyMargin = 60;

    const { fonts, dimensions, margins } = context;
    const { width: pageWidth, height: pageHeight } = dimensions;
    const { left: marginLeft, top: marginTop } = margins;

    const pdfDoc = context.doc;
    let page = context.page;
    let currentY = context.currentY;

    // Definir dimensiones de la tabla
    const marginRight = 40;
    const tableStartX = marginLeft;
    const colWidths = {
      codigo: 38,
      descripcion: 145,
      unidad: 50,
      cantidad: 46,
      valor: 65,
      iva: 30,
      desc: 36,
      subtotal: 62,
      total: 60,
    };

    const totalWidth = Object.values(colWidths).reduce((a, b) => a + b, 0);
    const headerHeight = 20;
    const rowHeight = 14;

    // Transformar items a productos
    const products = items.map((item) => ({
      codigo: item?.itemCode,
      descripcion: item?.description || 'Sin descripción',
      unidad: item?.unit,
      cantidad: item?.quantity.toString(),
      valor: this.formatCurrency(item?.unitPrice),
      iva: item?.taxRate.toString(),
      desc: this.formatCurrency(item?.discount),
      subtotal: this.formatCurrency(item?.subtotal),
      total: this.formatCurrency(item?.totalWithTax),
    }));

    // Contador de páginas (se actualiza dinámicamente al final)
    let currentPageNumber = 1;

    // Función auxiliar para dibujar el encabezado de la tabla
    const drawTableHeader = () => {
      const headers = [
        { text: 'CODIGO', width: colWidths.codigo },
        { text: 'DESCRIPCION', width: colWidths.descripcion },
        { text: 'UNIDAD DE\nMEDIDA', width: colWidths.unidad },
        { text: 'CANTIDAD\n PEDIDA', width: colWidths.cantidad },
        { text: 'VALOR\nUNITARIO', width: colWidths.valor },
        { text: '%IVA', width: colWidths.iva },
        { text: 'DESC', width: colWidths.desc },
        { text: 'SUB TOTAL', width: colWidths.subtotal },
        { text: 'TOTAL + IVA', width: colWidths.total },
      ];

      let currentX = tableStartX;

      page.drawLine({
        start: { x: tableStartX, y: currentY },
        end: { x: tableStartX + totalWidth, y: currentY },
        thickness: 0.5,
        color: rgb(0, 0, 0),
      });

      headers.forEach((header, index) => {
        page.drawLine({
          start: { x: currentX, y: currentY },
          end: { x: currentX, y: currentY - headerHeight },
          thickness: 0.5,
          color: rgb(0, 0, 0),
        });

        const lines = header.text.split('\n');

        lines.forEach((line, lineIndex) => {
          const textWidth = fonts.bold.widthOfTextAtSize(line, 7);
          const textX = currentX + (header.width - textWidth) / 2;
          const textY = currentY - 8 - lineIndex * 8;

          page.drawText(line, {
            x: textX,
            y: textY,
            size: 7,
            font: fonts.bold,
            color: rgb(0, 0, 0),
          });
        });

        currentX += header.width;

        if (index === headers.length - 1) {
          page.drawLine({
            start: { x: currentX, y: currentY },
            end: { x: currentX, y: currentY - headerHeight },
            thickness: 0.5,
            color: rgb(0, 0, 0),
          });
        }
      });

      currentY -= headerHeight;
      page.drawLine({
        start: { x: tableStartX, y: currentY },
        end: { x: tableStartX + totalWidth, y: currentY },
        thickness: 0.5,
        color: rgb(0, 0, 0),
      });
    };

    // Dibujar encabezado inicial de la tabla
    drawTableHeader();

    // Dibujar filas de productos
    products.forEach((product) => {
      let currentX = tableStartX;

      const maxDescWidth = colWidths.descripcion - 6;
      const descLines = this.wrapText(product?.descripcion, fonts.regular, 7, maxDescWidth);
      const cellHeight = Math.max(rowHeight, descLines.length * 8 + 6);

      // ===== CHEQUEO DE SALTO DE PÁGINA =====
      if (currentY - cellHeight < margins.bottom + safetyMargin) {
        // Crear nueva página
        page = pdfDoc.addPage([pageWidth, pageHeight]);
        context.page = page;
        currentY = pageHeight - marginTop;
        currentPageNumber++;

        // Redibujar header completo en la nueva página
        const tempContext = { ...context, currentY };
        const tempTotalPages = currentPageNumber;

        this.buildCompleteHeader(
          tempContext,
          companyData,
          metadata,
          supplierData,
          logoImage,
          currentPageNumber,
          tempTotalPages,
        );

        currentY = tempContext.currentY;
        drawTableHeader();
        currentX = tableStartX;
      }

      // Dibujar contenido de cada celda
      const rowData = [
        { text: product.codigo, width: colWidths.codigo, align: 'center' },
        { text: descLines, width: colWidths.descripcion, align: 'left', multiline: true },
        { text: product.unidad, width: colWidths.unidad, align: 'center' },
        { text: product.cantidad, width: colWidths.cantidad, align: 'center' },
        { text: product.valor, width: colWidths.valor, align: 'right' },
        { text: product.iva, width: colWidths.iva, align: 'center' },
        { text: product.desc, width: colWidths.desc, align: 'right' },
        { text: product.subtotal, width: colWidths.subtotal, align: 'right' },
        { text: product.total, width: colWidths.total, align: 'right' },
      ];

      rowData.forEach((cell, index) => {
        page.drawLine({
          start: { x: currentX, y: currentY },
          end: { x: currentX, y: currentY - cellHeight },
          thickness: 0.5,
          color: rgb(0, 0, 0),
        });

        if (cell.multiline && Array.isArray(cell.text)) {
          cell.text.forEach((line: string, lineIndex: number) => {
            const textY = currentY - 8 - lineIndex * 8;

            page.drawText(line, {
              x: currentX + 2,
              y: textY,
              size: 7,
              font: fonts.regular,
              color: rgb(0, 0, 0),
            });
          });
        } else {
          const textStr = typeof cell.text === 'string' ? cell.text : String(cell.text);
          const textWidth = fonts.regular.widthOfTextAtSize(textStr, 7);
          let textX = currentX + 2;

          if (cell.align === 'center') {
            textX = currentX + (cell.width - textWidth) / 2;
          } else if (cell.align === 'right') {
            textX = currentX + cell.width - textWidth - 2;
          }

          page.drawText(textStr, {
            x: textX,
            y: currentY - 10,
            size: 7,
            font: fonts.regular,
            color: rgb(0, 0, 0),
          });
        }

        currentX += cell.width;

        if (index === rowData.length - 1) {
          page.drawLine({
            start: { x: currentX, y: currentY },
            end: { x: currentX, y: currentY - cellHeight },
            thickness: 0.5,
            color: rgb(0, 0, 0),
          });
        }
      });

      currentY -= cellHeight;
      page.drawLine({
        start: { x: tableStartX, y: currentY },
        end: { x: tableStartX + totalWidth, y: currentY },
        thickness: 0.5,
        color: rgb(0, 0, 0),
      });
    });

    currentY -= 35;
    context.currentY = currentY;
    context.page = page;
  }

  /**
   * Construye la sección de información de pago y resumen
   *
   * Por qué recibir datos: Usa condiciones y totales reales de la orden
   * Para qué: Mostrar términos comerciales reales y cálculos financieros precisos
   *
   * @param context - Contexto con page, fonts, dimensions y margins
   * @param paymentData - Condiciones de pago y entrega
   * @param summaryData - Resumen de totales calculados
   */
  private async buildPaymentSummary(
    context: PdfBuilderContext,
    paymentData: PaymentConditionsData,
    summaryData: SummaryTotalsData,
  ): Promise<void> {
    // Extraer propiedades del contexto
    const { page, fonts, dimensions, margins } = context;
    const { width: pageWidth, height: pageHeight } = dimensions;
    const { left: marginLeft, top: marginTop } = margins;

    // Posición Y inicial (después de la tabla VIGENTE) - MÁS CERCA
    // Ajusta este valor según donde termine la tabla
    let currentY = context.currentY; // Cambiado de 380 a 320

    const lineHeight = 14;
    const sectionSpacing = 8;

    // Dividir la página en dos columnas principales
    const leftColumnX = marginLeft;
    const leftColumnWidth = (pageWidth - marginLeft - 40) * 0.55; // 55% para info
    const rightColumnX = leftColumnX + leftColumnWidth + 20; // Separación de 20pt
    const rightColumnWidth = (pageWidth - marginLeft - 40) * 0.45 - 20; // 45% para totales

    // ===== COLUMNA IZQUIERDA: INFORMACIÓN DE PAGO Y ENTREGA =====

    // 1. CONDICIONES DE PAGO
    page.drawText('CONDICIONES DE PAGO:', {
      x: leftColumnX,
      y: currentY,
      size: 8,
      font: fonts.bold,
      color: rgb(0, 0, 0),
    });

    const condicionesValueX = leftColumnX + 160;

    page.drawText(paymentData.paymentTerms, {
      x: condicionesValueX,
      y: currentY,
      size: 8,
      font: fonts.regular,
      color: rgb(0, 0, 0),
    });

    page.drawText(paymentData.additionalDays || '0', {
      x: condicionesValueX + 50,
      y: currentY,
      size: 8,
      font: fonts.regular,
      color: rgb(0, 0, 0),
    });

    currentY -= lineHeight;

    // 2. FECHA ENTREGA
    page.drawText('FECHA ENTREGA:', {
      x: leftColumnX,
      y: currentY,
      size: 8,
      font: fonts.bold,
      color: rgb(0, 0, 0),
    });

    page.drawText(paymentData.deliveryDate, {
      x: condicionesValueX,
      y: currentY,
      size: 8,
      font: fonts.regular,
      color: rgb(0, 0, 0),
    });

    currentY -= lineHeight;

    // 3. DIRECCIÓN Y CIUDAD DE ENTREGA
    page.drawText('DIRECCION Y CIUDAD DE ENTREGA:', {
      x: leftColumnX,
      y: currentY,
      size: 8,
      font: fonts.bold,
      color: rgb(0, 0, 0),
    });

    page.drawText(paymentData.deliveryCity, {
      x: condicionesValueX /* + 80 */,
      y: currentY,
      size: 8,
      font: fonts.regular,
      color: rgb(0, 0, 0),
    });

    currentY -= 10;

    page.drawText(paymentData.deliveryAddress, {
      x: condicionesValueX /* + 50 */,
      y: currentY,
      size: 8,
      font: fonts.regular,
      color: rgb(0, 0, 0),
    });

    currentY -= lineHeight + sectionSpacing;

    // 4. OBSERVACIONES (con borde)
    const observacionesBoxY = currentY;
    const observacionesBoxHeight = 45;

    page.drawText('OBSERVACIONES:', {
      x: leftColumnX,
      y: currentY,
      size: 8,
      font: fonts.bold,
      color: rgb(0, 0, 0),
    });

    currentY -= 5;

    // Dibujar rectángulo para observaciones
    page.drawRectangle({
      x: leftColumnX,
      y: currentY - observacionesBoxHeight,
      width: leftColumnWidth,
      height: observacionesBoxHeight,
      borderColor: rgb(0, 0, 0),
      borderWidth: 0.5,
    });

    // Texto de observaciones con word wrap
    const obsLines = this.wrapText(
      paymentData.observations,
      fonts.regular,
      8,
      leftColumnWidth - 10,
    );
    let obsY = currentY - 10;

    obsLines.forEach((line) => {
      page.drawText(line, {
        x: leftColumnX + 5,
        y: obsY,
        size: 8,
        font: fonts.regular,
        color: rgb(0, 0, 0),
      });
      obsY -= 10;
    });

    currentY -= observacionesBoxHeight + lineHeight;

    // 5. CÓDIGO CONTABLE
    page.drawText('CODIGO CONTABLE:', {
      x: leftColumnX,
      y: currentY,
      size: 8,
      font: fonts.bold,
      color: rgb(0, 0, 0),
    });

    page.drawText(paymentData.accountingCode, {
      x: leftColumnX + 110,
      y: currentY,
      size: 8,
      font: fonts.regular,
      color: rgb(0, 0, 0),
    });

    // ===== COLUMNA DERECHA: RESUMEN DE TOTALES =====
    let summaryY = observacionesBoxY + 60;

    // Crear un rectángulo de fondo suave para el resumen
    const summaryBoxHeight = 110;

    page.drawRectangle({
      x: rightColumnX,
      y: summaryY - summaryBoxHeight,
      width: rightColumnWidth,
      height: summaryBoxHeight,
      borderColor: rgb(0, 0, 0),
      borderWidth: 0.5,
      color: rgb(0.97, 0.97, 0.97), // Fondo gris muy claro
    });

    summaryY -= 12;

    const labelX = rightColumnX + 8;
    const valueX = rightColumnX + rightColumnWidth - 30;

    // SUB TOTAL
    page.drawText('SUB TOTAL', {
      x: labelX,
      y: summaryY,
      size: 8,
      font: fonts.bold,
      color: rgb(0, 0, 0),
    });

    const subtotalText = this.formatCurrency(summaryData.subtotal);
    const subtotalWidth = fonts.regular.widthOfTextAtSize(subtotalText, 8);

    page.drawText(subtotalText, {
      x: valueX - subtotalWidth,
      y: summaryY,
      size: 8,
      font: fonts.regular,
      color: rgb(0, 0, 0),
    });

    summaryY -= 14;

    // DESCUENTO
    page.drawText('DESCUENTO', {
      x: labelX,
      y: summaryY,
      size: 8,
      font: fonts.bold,
      color: rgb(0, 0, 0),
    });

    const descuentoText = this.formatCurrency(summaryData.discount);
    const descuentoWidth = fonts.regular.widthOfTextAtSize(descuentoText, 8);

    page.drawText(descuentoText, {
      x: valueX - descuentoWidth,
      y: summaryY,
      size: 8,
      font: fonts.regular,
      color: rgb(0, 0, 0),
    });

    summaryY -= 14;

    page.drawText('ENVÍO', {
      x: labelX,
      y: summaryY,
      size: 8,
      font: fonts.bold,
      color: rgb(0, 0, 0),
    });

    const envioText = this.formatCurrency(summaryData.shippingCost);
    const envioWidth = fonts.regular.widthOfTextAtSize(envioText, 8);

    page.drawText(envioText, {
      x: valueX - envioWidth,
      y: summaryY,
      size: 8,
      font: fonts.regular,
      color: rgb(0, 0, 0),
    });

    summaryY -= 14;

    // EXCENTO DE IVA
    page.drawText('EXCENTO DE IVA', {
      x: labelX,
      y: summaryY,
      size: 8,
      font: fonts.bold,
      color: rgb(0, 0, 0),
    });

    const excentoText = this.formatCurrency(summaryData.taxExemptAmount);
    const excentoWidth = fonts.regular.widthOfTextAtSize(excentoText, 8);

    page.drawText(excentoText, {
      x: valueX - excentoWidth,
      y: summaryY,
      size: 8,
      font: fonts.regular,
      color: rgb(0, 0, 0),
    });

    summaryY -= 14;

    // BASE IVA + porcentaje
    page.drawText('BASE IVA', {
      x: labelX,
      y: summaryY,
      size: 8,
      font: fonts.bold,
      color: rgb(0, 0, 0),
    });

    page.drawText(`${summaryData.taxPercentage}%`, {
      x: labelX + 55,
      y: summaryY,
      size: 8,
      font: fonts.bold,
      color: rgb(0, 0, 0),
    });

    const baseIvaText = this.formatCurrency(summaryData.taxableBase);
    const baseIvaWidth = fonts.regular.widthOfTextAtSize(baseIvaText, 8);

    page.drawText(baseIvaText, {
      x: valueX - baseIvaWidth,
      y: summaryY,
      size: 8,
      font: fonts.regular,
      color: rgb(0, 0, 0),
    });

    summaryY -= 14;

    // + IVA
    page.drawText('+ IVA', {
      x: labelX,
      y: summaryY,
      size: 8,
      font: fonts.bold,
      color: rgb(0, 0, 0),
    });

    const ivaText = this.formatCurrency(summaryData.taxAmount);
    const ivaWidth = fonts.regular.widthOfTextAtSize(ivaText, 8);

    page.drawText(ivaText, {
      x: valueX - ivaWidth,
      y: summaryY,
      size: 8,
      font: fonts.regular,
      color: rgb(0, 0, 0),
    });

    summaryY -= 18;

    // Línea divisoria antes del total
    page.drawLine({
      start: { x: rightColumnX + 5, y: summaryY + 5 },
      end: { x: rightColumnX + rightColumnWidth - 5, y: summaryY + 5 },
      thickness: 1,
      color: rgb(0, 0, 0),
    });

    summaryY -= 8;

    // TOTAL (destacado) - Usando datos reales formateados
    page.drawText('TOTAL', {
      x: labelX,
      y: summaryY,
      size: 10,
      font: fonts.bold,
      color: rgb(0, 0, 0),
    });

    const totalText = this.formatCurrency(summaryData.total);
    const totalWidth = fonts.bold.widthOfTextAtSize(totalText, 10);

    page.drawText(totalText, {
      x: valueX - totalWidth,
      y: summaryY,
      size: 10,
      font: fonts.bold,
      color: rgb(0, 0, 0),
    });

    const extraSignatureMargin = 40;

    currentY -= extraSignatureMargin;
    context.currentY = currentY;
  }

  private async buildSignatures(
    context: PdfBuilderContext,
    signatures: SignaturesData,
  ): Promise<void> {
    // Extraer propiedades del contexto
    const { page, fonts, dimensions, margins } = context;
    const { width: pageWidth } = dimensions;
    const { left: marginLeft } = margins;

    // Solo una referencia Y
    const startY = context.currentY;

    // Ajuste adicional opcional para dejar más espacio arriba:
    // startY -= 30; // Descomenta esta línea si lo quieres más abajo

    const leftSignatureX = marginLeft;
    const rightSignatureX = pageWidth / 2 + 20;
    const signatureWidth = (pageWidth - marginLeft - 40) / 2 - 20;
    const lineWidth = signatureWidth - 20;

    // FIRMA LEFT
    page.drawLine({
      start: { x: leftSignatureX, y: startY },
      end: { x: leftSignatureX + lineWidth, y: startY },
      thickness: 0.5,
      color: rgb(0, 0, 0),
    });
    page.drawText(signatures.preparedByName, {
      x:
        leftSignatureX +
        (lineWidth - fonts.regular.widthOfTextAtSize(signatures.preparedByName, 8)) / 2,
      y: startY - 15,
      size: 8,
      font: fonts.regular,
      color: rgb(0, 0, 0),
    });
    page.drawText(signatures.preparedByLabel, {
      x:
        leftSignatureX +
        (lineWidth - fonts.bold.widthOfTextAtSize(signatures.preparedByLabel, 8)) / 2,
      y: startY - 30,
      size: 8,
      font: fonts.bold,
      color: rgb(0, 0, 0),
    });

    // FIRMA RIGHT (usa el mismo startY)
    page.drawLine({
      start: { x: rightSignatureX, y: startY },
      end: { x: rightSignatureX + lineWidth, y: startY },
      thickness: 0.5,
      color: rgb(0, 0, 0),
    });
    if (signatures.approvedByName) {
      page.drawText(signatures.approvedByName, {
        x:
          rightSignatureX +
          (lineWidth - fonts.regular.widthOfTextAtSize(signatures.approvedByName, 8)) / 2,
        y: startY - 15,
        size: 8,
        font: fonts.regular,
        color: rgb(0, 0, 0),
      });
    }
    page.drawText(signatures.approvedByLabel, {
      x:
        rightSignatureX +
        (lineWidth - fonts.bold.widthOfTextAtSize(signatures.approvedByLabel, 8)) / 2,
      y: startY - 30,
      size: 8,
      font: fonts.bold,
      color: rgb(0, 0, 0),
    });

    // Actualiza contexto para lo que viene abajo, si lo hubiera
    context.currentY = startY - 35;
  }

  /**
   * Construye el footer del documento con información legal y paginación
   *
   * Por qué recibir datos: Usa texto legal y configuración de fecha personalizables
   * Para qué: Permitir diferentes textos legales y formatos según necesidad
   *
   * @param context - Contexto con page, fonts, dimensions y margins
   * @param pageNumber - Número de página actual
   * @param totalPages - Total de páginas del documento
   * @param footerData - Configuración del footer (texto legal, locale de fecha, etc.)
   */
  private buildFooter(
    context: PdfBuilderContext,
    pageNumber: number,
    totalPages: number,
    footerData: FooterData,
  ): void {
    // Extraer propiedades del contexto
    const { page, fonts, dimensions, margins } = context;
    const { width: pageWidth } = dimensions;
    const { left: marginLeft, right: marginRight } = margins;

    // Posición Y del footer (parte inferior de la página)
    const footerY = 60; // 60 puntos desde el borde inferior

    // Texto legal - Ahora usa datos reales desde footerData
    const legalText = footerData.legalText;

    // Dividir el texto legal en líneas que se ajusten al ancho de la página
    const maxWidth = pageWidth - marginLeft - marginRight;
    const legalLines = this.wrapText(legalText, fonts.regular, 6, maxWidth);

    // Dibujar el texto legal (desde arriba hacia abajo)
    let currentY = footerY + 30; // Empezar un poco más arriba para el texto legal

    legalLines.forEach((line) => {
      page.drawText(line, {
        x: marginLeft,
        y: currentY,
        size: 6,
        font: fonts.regular,
        color: rgb(0, 0, 0),
      });
      currentY -= 8; // Espaciado entre líneas
    });

    // Posición para fecha y paginación
    const bottomY = 35;

    // Fecha a la izquierda - Solo si está configurado para mostrar
    if (footerData.includeGenerationDate) {
      const currentDate = new Date();
      const dateFormatter = new Intl.DateTimeFormat(footerData.dateLocale, {
        weekday: 'long',
        day: '2-digit',
        month: 'long',
        year: 'numeric',
      });
      const formattedDate = dateFormatter.format(currentDate);

      page.drawText(formattedDate, {
        x: marginLeft,
        y: bottomY,
        size: 8,
        font: fonts.bold,
        color: rgb(0, 0, 0),
      });
    }

    // Paginación a la derecha
    const pageText = `Página ${pageNumber} de ${totalPages}`;
    const pageTextWidth = fonts.bold.widthOfTextAtSize(pageText, 8);

    page.drawText(pageText, {
      x: pageWidth - marginRight - pageTextWidth,
      y: bottomY,
      size: 8,
      font: fonts.bold,
      color: rgb(0, 0, 0),
    });
  }

  /**
   * Divide un texto en múltiples líneas según el ancho máximo
   */
  private wrapText(text: string, font: any, fontSize: number, maxWidth: number): string[] {
    if (!text) {
      return [''];
    }

    const sanitizedText = this.sanitizeTextForPdf(text);

    const words = sanitizedText.split(' ');
    const lines: string[] = [];
    let currentLine = '';

    words.forEach((word) => {
      const testLine = currentLine ? `${currentLine} ${word}` : word;

      try {
        const testWidth = font.widthOfTextAtSize(testLine, fontSize);

        if (testWidth > maxWidth && currentLine) {
          lines.push(currentLine);
          currentLine = word;
        } else {
          currentLine = testLine;
        }
      } catch (error) {
        // Si falla, usar fallback
        console.warn(`Error calculating text width: ${error.message}`);
        if (currentLine) {
          lines.push(currentLine);
        }
        currentLine = word;
      }
    });

    if (currentLine) {
      lines.push(currentLine);
    }

    return lines.length > 0 ? lines : [''];
  }

  private sanitizeTextForPdf(text: string | null | undefined): string {
    if (!text) return '';

    return (
      String(text)
        // Reemplazar saltos de línea por espacios
        .replace(/[\r\n]+/g, ' ')
        // Reemplazar tabs por espacios
        .replace(/\t/g, ' ')
        // Remover caracteres de control (0x00-0x1F excepto espacio)
        .replace(/[\x00-\x08\x0B-\x0C\x0E-\x1F\x7F]/g, '')
        // Reemplazar múltiples espacios por uno solo
        .replace(/\s+/g, ' ')
        // Trim espacios al inicio y final
        .trim()
    );
  }
}
