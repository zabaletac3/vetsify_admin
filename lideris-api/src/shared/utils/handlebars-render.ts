import * as fs from 'fs';
import * as path from 'path';

import * as Handlebars from 'handlebars';
import * as svgHelper from 'handlebars-helper-svg';

/**
 * read a *.hbs* file and compile it with the received data.
 */
export async function renderTemplate<T>(templatePath: string, data: T): Promise<string> {
  const absolutePath = path.resolve(templatePath);
  const source = await fs.promises.readFile(absolutePath, 'utf8');

  Handlebars.registerHelper('subtotal', (qty: number, price: number) => (qty * price).toFixed(2));

  Handlebars.registerHelper('formatCurrency', (value: number) => `$${Number(value).toFixed(2)}`);

  Handlebars.registerHelper('formatDate', (date: string | Date) => {
    const d = typeof date === 'string' ? new Date(date) : date;

    return d.toLocaleDateString('es-ES');
  });

  Handlebars.registerHelper('svg', svgHelper);

  const template = Handlebars.compile(source);

  return template(data);
}
